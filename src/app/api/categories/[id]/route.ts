import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  const { id } = await params;
  const { name } = await req.json();
  try {
    const cat = await prisma.category.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data: { name },
    });
    return ok(cat);
  } catch {
    return error("Kategoriya topilmadi", 404);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();
  const { id } = await params;
  try {
    await prisma.category.delete({ where: { id: Number(id), tenantId: user.tenantId } });
    return ok({ message: "Kategoriya o'chirildi" });
  } catch {
    return error("Kategoriya o'chirib bo'lmadi", 400);
  }
}
