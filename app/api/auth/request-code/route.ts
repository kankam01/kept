import { NextResponse } from "next/server";
import { issueLoginCode, normalizePhone } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const phone = normalizePhone(String(body.phone ?? ""));

  if (!phone) {
    return NextResponse.json(
      { error: "That does not look like a Ghana phone number. Try 024 555 0198." },
      { status: 400 },
    );
  }

  issueLoginCode(phone);
  return NextResponse.json({ ok: true, phone });
}
