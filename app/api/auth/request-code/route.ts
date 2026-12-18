import { NextResponse } from "next/server";
import { issueLoginCode, normalizePhone } from "@/lib/auth";
import { storageErrorMessage } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const phone = normalizePhone(String(body.phone ?? ""));

  if (!phone) {
    return NextResponse.json(
      { error: "That does not look like a Ghana phone number. Try 024 555 0198." },
      { status: 400 },
    );
  }

  try {
    await issueLoginCode(phone);
  } catch (error) {
    return NextResponse.json({ error: storageErrorMessage(error) }, { status: 500 });
  }

  return NextResponse.json({ ok: true, phone });
}
