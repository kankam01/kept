import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { storageErrorMessage } from "@/lib/store";

export async function POST() {
  try {
    await destroySession();
  } catch (error) {
    return NextResponse.json({ error: storageErrorMessage(error) }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
