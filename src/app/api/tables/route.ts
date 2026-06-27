import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth";
import { error, forbidden, ok, unauthorized } from "@/lib/response";

export async function GET(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  const tables = await prisma.table.findMany({
    where: { tenantId: user.tenantId },
    orderBy: { number: "asc" },
  });
  return ok(tables);
}

export async function POST(req: NextRequest) {
  const user = getUserFromRequest(req);
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const { number } = await req.json();
  if (!number) return error("Stol raqamini kiriting");

  try {
    const table = await prisma.table.create({ data: { tenantId: user.tenantId, number } });
    return ok(table, 201);
  } catch {
    return error("Bu raqamdagi stol allaqachon mavjud");
  }
}
