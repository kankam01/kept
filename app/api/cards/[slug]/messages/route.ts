import { NextResponse } from "next/server";
import { addMessage, getCardBySlug, type Visibility } from "@/lib/cards";
import { storageErrorMessage } from "@/lib/store";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const card = await getCardBySlug(slug);
  if (!card) {
    return NextResponse.json({ error: "That card does not exist." }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const guestName = String(body.guestName ?? "").trim();
  const message = String(body.body ?? "").trim();
  const visibility = String(body.visibility ?? "everyone") as Visibility;

  if (!guestName) {
    return NextResponse.json({ error: "Add your name so they know who wrote it." }, { status: 400 });
  }
  if (message.length < 2) {
    return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  }
  if (message.length > 500) {
    return NextResponse.json({ error: "Messages are up to 500 characters." }, { status: 400 });
  }
  if (!["everyone", "family"].includes(visibility)) {
    return NextResponse.json({ error: "Choose who can read it." }, { status: 400 });
  }

  try {
    await addMessage({ cardId: card.id, guestName, body: message, visibility });
  } catch (error) {
    return NextResponse.json({ error: storageErrorMessage(error) }, { status: 500 });
  }

  return NextResponse.json({ ok: true, slug: card.slug });
}
