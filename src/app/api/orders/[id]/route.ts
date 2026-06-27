import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: { id: Number(id), tenantId: user.tenantId },
    include: {
      table: true,
      waiter: { select: { id: true, name: true } },
      items: { include: { product: { select: { id: true, name: true } } } },
      payment: true,
    },
  });
  if (!order) return error("Buyurtma topilmadi", 404);
  return ok(order);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const { id } = await params;
  const { status, skipItemIds } = await req.json();

  try {
    // Agar pishirilmagan taomlar ro'yxati kelsa — ularni o'chirib, summani qayta hisobla
    if (status === "READY" && skipItemIds?.length) {
      const order = await prisma.$transaction(async (tx) => {
        await tx.orderItem.deleteMany({
          where: { id: { in: skipItemIds }, orderId: Number(id) },
        });
        const remaining = await tx.orderItem.findMany({
          where: { orderId: Number(id) },
        });
        const newTotal = remaining.reduce((s, i) => s + i.totalPrice, 0);
        return tx.order.update({
          where: { id: Number(id), tenantId: user.tenantId },
          data: { status, totalAmount: newTotal },
          include: {
            table: true,
            waiter: { select: { id: true, name: true } },
            items: { include: { product: { select: { id: true, name: true } } } },
          },
        });
      });
      return ok(order);
    }

    // Oddiy status o'zgarishi
    const order = await prisma.order.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data: { status },
      include: {
        table: true,
        waiter: { select: { id: true, name: true } },
        items: { include: { product: { select: { id: true, name: true } } } },
      },
    });
    return ok(order);
  } catch {
    return error("Buyurtma topilmadi", 404);
  }
}
