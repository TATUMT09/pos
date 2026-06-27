import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest, hashPassword } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const { id } = await params;
  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (body.name) data.name = body.name;
  if (body.phone !== undefined) data.phone = body.phone;
  if (body.login) data.login = body.login;
  if (body.password) data.password = await hashPassword(body.password);
  if (body.role) data.role = body.role;
  if (body.isActive !== undefined) data.isActive = body.isActive;

  try {
    const updated = await prisma.user.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data,
      select: { id: true, name: true, phone: true, login: true, role: true, isActive: true },
    });
    return ok(updated);
  } catch {
    return error("Foydalanuvchi topilmadi", 404);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const { id } = await params;
  if (user.userId === Number(id)) return error("O'zingizni o'chirib bo'lmaydi");

  try {
    await prisma.user.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data: { isActive: false },
    });
    return ok({ message: "Xodim o'chirildi" });
  } catch {
    return error("Foydalanuvchi topilmadi", 404);
  }
}
