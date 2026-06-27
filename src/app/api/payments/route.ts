import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  try {
    const { orderId, paymentType } = await req.json();
    if (!orderId || !paymentType) return error("Buyurtma va to'lov turini tanlang");

    const order = await prisma.order.findFirst({
      where: { id: Number(orderId), tenantId: user.tenantId },
      include: { items: true, table: true, waiter: { select: { id: true, name: true } } },
    });
    if (!order) return error("Buyurtma topilmadi", 404);
    if (order.status === "PAID") return error("Bu buyurtma allaqachon to'langan");

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: { orderId: Number(orderId), amount: order.totalAmount, paymentType },
      });
      await tx.order.update({ where: { id: Number(orderId) }, data: { status: "PAID" } });

      // Faqat stol buyurtmalarida stol statusini o'zgartir
      if (order.tableId) {
        const unpaid = await tx.order.count({
          where: { tableId: order.tableId, tenantId: user.tenantId, status: { notIn: ["PAID"] }, id: { not: Number(orderId) } },
        });
        if (unpaid === 0) {
          await tx.table.update({ where: { id: order.tableId } , data: { status: "FREE" } });
        }
      }
      return { payment, order: { ...order, status: "PAID" } };
    });
    return ok(result, 201);
  } catch (e) {
    console.error(e);
    return error("To'lovda xatolik", 500);
  }
}

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN" && user.role !== "CASHIER") return error("Ruxsat yo'q", 403);

  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");
  const where: Record<string, unknown> = {};
  if (date) {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    where.createdAt = { gte: start, lte: end };
  }

  const payments = await prisma.payment.findMany({
    where: { ...where, order: { tenantId: user.tenantId } },
    include: {
      order: {
        include: {
          table: true,
          waiter: { select: { id: true, name: true } },
          items: { include: { product: { select: { id: true, name: true } } } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return ok(payments);
}
