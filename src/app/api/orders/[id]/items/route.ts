import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

// Mavjud buyurtmaga yangi taom qo'shish
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();

  const { id } = await params;
  const { items } = await req.json();
  if (!items?.length) return error("Taomlarni tanlang");

  try {
    const order = await prisma.order.findFirst({
      where: { id: Number(id), tenantId: user.tenantId },
    });
    if (!order) return error("Buyurtma topilmadi", 404);
    if (order.status === "PAID") return error("To'langan buyurtmaga qo'shib bo'lmaydi");

    const productIds = items.map((i: { productId: number }) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, tenantId: user.tenantId, isActive: true },
    });

    const newItems = items.map((item: { productId: number; quantity: number }) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) throw new Error(`Mahsulot topilmadi: ${item.productId}`);
      return {
        orderId: Number(id),
        productId: item.productId,
        quantity: item.quantity,
        price: product.price,
        totalPrice: product.price * item.quantity,
      };
    });

    const addedTotal = newItems.reduce((s: number, i: { totalPrice: number }) => s + i.totalPrice, 0);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.orderItem.createMany({ data: newItems });
      return tx.order.update({
        where: { id: Number(id) },
        data: { totalAmount: { increment: addedTotal }, status: "NEW" },
        include: {
          table: true,
          waiter: { select: { id: true, name: true } },
          items: { include: { product: { select: { id: true, name: true } } } },
        },
      });
    });

    return ok(updated);
  } catch (e) {
    console.error(e);
    return error("Taom qo'shishda xatolik", 500);
  }
}
