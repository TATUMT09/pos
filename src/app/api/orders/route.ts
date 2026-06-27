import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const { searchParams } = new URL(req.url);
  const tableId = searchParams.get("tableId");
  const orderType = searchParams.get("orderType");
  const status = searchParams.get("status");
  const date = searchParams.get("date");

  const where: Record<string, unknown> = { tenantId: user.tenantId };
  if (tableId) where.tableId = Number(tableId);
  if (orderType) where.orderType = orderType;
  if (status) where.status = status.includes(",") ? { in: status.split(",") } : status;
  if (date) {
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    where.createdAt = { gte: start, lte: end };
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      table: true,
      waiter: { select: { id: true, name: true } },
      items: { include: { product: { select: { id: true, name: true } } } },
      payment: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return ok(orders);
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  try {
    const { tableId, orderType = "DINE_IN", items, note } = await req.json();

    if (!items?.length) return error("Taomlarni tanlang");
    if (orderType === "DINE_IN" && !tableId) return error("Stolni tanlang");

    const productIds = items.map((i: { productId: number }) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, tenantId: user.tenantId, isActive: true },
    });

    const orderItems = items.map((item: { productId: number; quantity: number }) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) throw new Error(`Mahsulot topilmadi: ${item.productId}`);
      return {
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
        totalPrice: product.price * item.quantity,
      };
    });

    const totalAmount = orderItems.reduce((s: number, i: { totalPrice: number }) => s + i.totalPrice, 0);

    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          tenantId: user.tenantId,
          orderType,
          tableId: orderType === "DINE_IN" ? Number(tableId) : null,
          waiterId: user.userId,
          totalAmount,
          note: note || null,
          items: { create: orderItems },
        },
        include: {
          table: true,
          waiter: { select: { id: true, name: true } },
          items: { include: { product: { select: { id: true, name: true } } } },
        },
      });
      // Faqat stolda o'tiruvchi buyurtmalarda stol statusini o'zgartir
      if (orderType === "DINE_IN" && tableId) {
        await tx.table.update({
          where: { id: Number(tableId), tenantId: user.tenantId },
          data: { status: "BUSY" },
        });
      }
      return newOrder;
    });
    return ok(order, 201);
  } catch (e) {
    console.error(e);
    return error("Buyurtma yaratishda xatolik", 500);
  }
}
