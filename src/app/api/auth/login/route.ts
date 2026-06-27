import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, signToken } from "@/lib/auth";
import { error, ok } from "@/lib/response";

export async function POST(req: NextRequest) {
  try {
    const { slug, login, password } = await req.json();

    if (!slug || !login || !password) {
      return error("Restoran kodi, login va parol kiriting");
    }

    // Tenant topish
    const tenant = await prisma.tenant.findUnique({ where: { slug } });
    if (!tenant || !tenant.isActive) {
      return error("Restoran topilmadi yoki faol emas", 401);
    }

    // Foydalanuvchi topish (tenant ichida)
    const user = await prisma.user.findUnique({
      where: { tenantId_login: { tenantId: tenant.id, login } },
    });

    if (!user || !user.isActive) {
      return error("Login yoki parol noto'g'ri", 401);
    }

    const valid = await comparePassword(password, user.password);
    if (!valid) {
      return error("Login yoki parol noto'g'ri", 401);
    }

    const token = signToken({
      userId: user.id,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      login: user.login,
      role: user.role,
      name: user.name,
    });

    const res = ok({
      token,
      user: { id: user.id, name: user.name, login: user.login, role: user.role, tenantSlug: tenant.slug },
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
    });

    (res as NextResponse).cookies.set("token", token, {
      httpOnly: true,
      maxAge: 86400,
      path: "/",
    });

    return res;
  } catch (e) {
    console.error(e);
    return error("Server xatoligi", 500);
  }
}
