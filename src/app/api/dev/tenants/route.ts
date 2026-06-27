import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDevAuthenticated, hashPassword } from "@/lib/auth";
import { error, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  if (!isDevAuthenticated(req)) return unauthorized();

  const tenants = await prisma.tenant.findMany({
    include: {
      _count: { select: { users: true, tables: true, products: true, orders: true } },
      // Har bir tenantning ADMIN foydalanuvchisini ham olamiz
      users: {
        where: { role: "ADMIN" },
        select: { id: true, name: true, login: true, isActive: true },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return ok(tenants);
}

export async function POST(req: NextRequest) {
  if (!isDevAuthenticated(req)) return unauthorized();

  try {
    const { name, slug, adminLogin, adminPassword } = await req.json();

    if (!name || !slug || !adminLogin || !adminPassword) {
      return error("Barcha maydonlarni to'ldiring");
    }

    const slugClean = slug.toLowerCase().replace(/[^a-z0-9-]/g, "");
    const exists = await prisma.tenant.findUnique({ where: { slug: slugClean } });
    if (exists) return error("Bu slug allaqachon mavjud");

    const hashed = await hashPassword(adminPassword);

    const result = await prisma.$transaction(async (tx) => {
      const t = await tx.tenant.create({ data: { name, slug: slugClean } });
      const admin = await tx.user.create({
        data: {
          tenantId: t.id,
          name: "Administrator",
          login: adminLogin,
          password: hashed,
          role: "ADMIN",
        },
        select: { id: true, name: true, login: true },
      });
      return { tenant: t, admin };
    });

    return ok(result, 201);
  } catch (e) {
    console.error(e);
    return error("Server xatoligi", 500);
  }
}
