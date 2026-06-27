import { NextResponse } from "next/server";

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function error(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export function unauthorized() {
  return NextResponse.json(
    { success: false, message: "Ruxsat yo'q" },
    { status: 401 }
  );
}

export function forbidden() {
  return NextResponse.json(
    { success: false, message: "Bu amalni bajarishga ruxsat yo'q" },
    { status: 403 }
  );
}
