import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const categories = await prisma.category.findMany({
    where: { tenantId: user.tenantId },
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
  return ok(categories);
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  const { name } = await req.json();
  if (!name) return error("Kategoriya nomini kiriting");
  const cat = await prisma.category.create({ data: { tenantId: user.tenantId, name } });
  return ok(cat, 201);
}
