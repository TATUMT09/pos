import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return error("Ruxsat yo'q", 403);

  const { searchParams } = new URL(req.url);
  const period = searchParams.get("period") || "day";
  const now = new Date();
  let startDate: Date;
  if (period === "week") { startDate = new Date(now); startDate.setDate(now.getDate() - 7); }
  else if (period === "month") { startDate = new Date(now.getFullYear(), now.getMonth(), 1); }
  else { startDate = new Date(now); startDate.setHours(0, 0, 0, 0); }

  const tid = user.tenantId;

  const [totalOrders, paidOrders, totalRevenue, tables, topProducts, waiterStats] = await Promise.all([
    prisma.order.count({ where: { tenantId: tid, createdAt: { gte: startDate } } }),
    prisma.order.count({ where: { tenantId: tid, createdAt: { gte: startDate }, status: "PAID" } }),
    prisma.payment.aggregate({
      where: { createdAt: { gte: startDate }, order: { tenantId: tid } },
      _sum: { amount: true },
    }),
    prisma.table.groupBy({ by: ["status"], where: { tenantId: tid }, _count: true }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: { tenantId: tid, createdAt: { gte: startDate }, status: "PAID" } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.order.groupBy({
      by: ["waiterId"],
      where: { tenantId: tid, createdAt: { gte: startDate } },
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
  ]);

  const productIds = topProducts.map((p) => p.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true },
  });
  const topProductsWithNames = topProducts.map((p) => ({
    ...p,
    product: products.find((prod) => prod.id === p.productId),
  }));

  const waiterIds = waiterStats.map((w) => w.waiterId);
  const waiters = await prisma.user.findMany({
    where: { id: { in: waiterIds } },
    select: { id: true, name: true },
  });
  const waiterStatsWithNames = waiterStats.map((w) => ({
    ...w,
    waiter: waiters.find((u) => u.id === w.waiterId),
  }));

  return ok({
    period,
    totalOrders,
    paidOrders,
    totalRevenue: totalRevenue._sum.amount || 0,
    tableStatus: {
      free: tables.find((t) => t.status === "FREE")?._count || 0,
      busy: tables.find((t) => t.status === "BUSY")?._count || 0,
    },
    topProducts: topProductsWithNames,
    waiterStats: waiterStatsWithNames,
  });
}
