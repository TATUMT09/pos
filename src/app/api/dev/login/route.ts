import { NextRequest, NextResponse } from "next/server";
import { signDevToken } from "@/lib/auth";
import { error, ok } from "@/lib/response";

const DEV_PASSWORD = process.env.DEV_PASSWORD || "dev2024super";

export async function POST(req: NextRequest) {
  const { password } = await req.json();
  if (!password || password !== DEV_PASSWORD) {
    return error("Parol noto'g'ri", 401);
  }
  const token = signDevToken();
  const res = ok({ message: "Kirish muvaffaqiyatli" });
  (res as NextResponse).cookies.set("dev_token", token, {
    httpOnly: true,
    maxAge: 43200,
    path: "/",
  });
  return res;
}
