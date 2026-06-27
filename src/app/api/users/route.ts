import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest, hashPassword } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const users = await prisma.user.findMany({
    where: { tenantId: user.tenantId },
    select: { id: true, name: true, phone: true, login: true, role: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return ok(users);
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  try {
    const { name, phone, login, password, role } = await req.json();
    if (!name || !login || !password || !role) return error("Barcha maydonlarni to'ldiring");

    // Admin rol faqat dev orqali yaratiladi
    if (role === "ADMIN") return error("Admin faqat tizim orqali yaratiladi", 403);

    const exists = await prisma.user.findUnique({
      where: { tenantId_login: { tenantId: user.tenantId, login } },
    });
    if (exists) return error("Bu login allaqachon mavjud");

    const hashed = await hashPassword(password);
    const newUser = await prisma.user.create({
      data: { tenantId: user.tenantId, name, phone, login, password: hashed, role },
      select: { id: true, name: true, phone: true, login: true, role: true, isActive: true },
    });
    return ok(newUser, 201);
  } catch (e) {
    console.error(e);
    return error("Server xatoligi", 500);
  }
}
