import { NextResponse } from "next/server";
import {
  createSession,
  findOrCreateUser,
  normalizePhone,
  verifyLoginCode,
} from "@/lib/auth";
import { storageErrorMessage } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const phone = normalizePhone(String(body.phone ?? ""));
  const code = String(body.code ?? "").trim();

  if (!phone) {
    return NextResponse.json({ error: "Enter your phone number again." }, { status: 400 });
  }
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "The code is six digits." }, { status: 400 });
  }

  try {
    if (!(await verifyLoginCode(phone, code))) {
      return NextResponse.json(
        { error: "That code is wrong or has expired. Ask for a new one." },
        { status: 400 },
      );
    }

    const user = await findOrCreateUser(phone);
    await createSession(user.id);
  } catch (error) {
    return NextResponse.json({ error: storageErrorMessage(error) }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
