import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId");
  const activeOnly = searchParams.get("active") !== "false";

  const products = await prisma.product.findMany({
    where: {
      tenantId: user.tenantId,
      ...(activeOnly && { isActive: true }),
      ...(categoryId && { categoryId: Number(categoryId) }),
    },
    include: { category: { select: { id: true, name: true } } },
    orderBy: { name: "asc" },
  });
  return ok(products);
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  try {
    const { name, categoryId, price, image, description } = await req.json();
    if (!name || !categoryId || price === undefined) return error("Nomi, kategoriya va narxni kiriting");
    const product = await prisma.product.create({
      data: { tenantId: user.tenantId, name, categoryId: Number(categoryId), price: Number(price), image, description },
      include: { category: { select: { id: true, name: true } } },
    });
    return ok(product, 201);
  } catch (e) {
    console.error(e);
    return error("Server xatoligi", 500);
  }
}
