import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.categoryId !== undefined) data.categoryId = Number(body.categoryId);
  if (body.price !== undefined) data.price = Number(body.price);
  if (body.image !== undefined) data.image = body.image;
  if (body.description !== undefined) data.description = body.description;
  if (body.isActive !== undefined) data.isActive = body.isActive;
  try {
    const product = await prisma.product.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data,
      include: { category: { select: { id: true, name: true } } },
    });
    return ok(product);
  } catch {
    return error("Mahsulot topilmadi", 404);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  const { id } = await params;
  try {
    await prisma.product.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data: { isActive: false },
    });
    return ok({ message: "Mahsulot o'chirildi" });
  } catch {
    return error("Mahsulot topilmadi", 404);
  }
}
