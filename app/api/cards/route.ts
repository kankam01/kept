import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createCard, type Occasion } from "@/lib/cards";
import { storageErrorMessage } from "@/lib/store";

const OCCASIONS: Occasion[] = ["wedding", "funeral"];

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const occasion = String(body.occasion ?? "") as Occasion;
  const title = String(body.title ?? "").trim();
  const honorees = String(body.honorees ?? "").trim();
  const eventDate = String(body.eventDate ?? "").trim() || null;
  const closesOn = String(body.closesOn ?? "").trim() || null;

  if (!OCCASIONS.includes(occasion)) {
    return NextResponse.json({ error: "Choose wedding or funeral." }, { status: 400 });
  }
  if (!title) {
    return NextResponse.json({ error: "Give the card a title." }, { status: 400 });
  }
  if (!honorees) {
    return NextResponse.json({ error: "Say who the card is for." }, { status: 400 });
  }

  try {
    const card = await createCard({
      ownerId: user.id,
      occasion,
      title,
      honorees,
      eventDate,
      closesOn,
      coverPhoto: null,
    });

    return NextResponse.json({ ok: true, slug: card.slug });
  } catch (error) {
    return NextResponse.json({ error: storageErrorMessage(error) }, { status: 500 });
  }
}
