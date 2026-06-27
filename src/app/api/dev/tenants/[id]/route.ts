import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDevAuthenticated } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDevAuthenticated(req)) return unauthorized();
  const { id } = await params;
  const { isActive } = await req.json();
  try {
    const tenant = await prisma.tenant.update({
      where: { id: Number(id) },
      data: { isActive },
    });
    return ok(tenant);
  } catch {
    return error("Restoran topilmadi", 404);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isDevAuthenticated(req)) return unauthorized();
  const { id } = await params;
  try {
    await prisma.tenant.update({ where: { id: Number(id) }, data: { isActive: false } });
    return ok({ message: "Restoran o'chirildi" });
  } catch {
    return error("Restoran topilmadi", 404);
  }
}
