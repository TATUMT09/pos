import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const { id } = await params;
  const { status } = await req.json();
  try {
    const table = await prisma.table.update({
      where: { id: Number(id), tenantId: user.tenantId },
      data: { status },
    });
    return ok(table);
  } catch {
    return error("Stol topilmadi", 404);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return error("Ruxsat yo'q", 403);
  const { id } = await params;
  try {
    await prisma.table.delete({ where: { id: Number(id), tenantId: user.tenantId } });
    return ok({ message: "Stol o'chirildi" });
  } catch {
    return error("Stol topilmadi", 404);
  }
}
