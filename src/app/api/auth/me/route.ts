import { NextRequest } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { ok, unauthorized } from "@/lib/response";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const payload = getUserFromRequest(req);
  if (!payload) return unauthorized();

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, name: true, login: true, role: true, phone: true },
  });

  if (!user) return unauthorized();
  return ok(user);
}
