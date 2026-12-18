import { getBackend } from "@/lib/store";
import type { CardRecord, MessageRecord } from "@/lib/store";
import type { Occasion, Visibility } from "@/lib/shared";

export type { Occasion, Visibility } from "@/lib/shared";
export {
  defaultVisibility,
  visibilityLabel,
  occasionLabel,
  formatDate,
  timeAgo,
} from "@/lib/shared";

export type Card = CardRecord;
export type Message = MessageRecord;

/** A short, readable, URL-safe id for a card link. */
export function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 6);
  return base ? `${base}-${suffix}` : `card-${suffix}`;
}

export function newId() {
  return crypto.randomUUID();
}

export async function getCardBySlug(slug: string): Promise<Card | null> {
  return getBackend().findCardBySlug(slug);
}

export async function getCardForOwner(slug: string, ownerId: string): Promise<Card | null> {
  return getBackend().findCardForOwner(slug, ownerId);
}

export async function getCardsForOwner(ownerId: string): Promise<Card[]> {
  return getBackend().listCardsForOwner(ownerId);
}

export async function getMessages(cardId: string): Promise<Message[]> {
  return getBackend().listMessages(cardId);
}

/** What the public page shows: only messages the guest chose to share. */
export async function getSharedMessages(cardId: string): Promise<Message[]> {
  const messages = await getMessages(cardId);
  return messages.filter((message) => message.visibility === "everyone");
}

export async function countMessages(cardId: string): Promise<number> {
  const messages = await getMessages(cardId);
  return messages.length;
}

export async function createCard(input: {
  ownerId: string;
  occasion: Occasion;
  title: string;
  honorees: string;
  eventDate: string | null;
  closesOn: string | null;
  coverPhoto: string | null;
}): Promise<Card> {
  const backend = getBackend();

  let slug = makeSlug(input.title);
  while (await backend.slugExists(slug)) slug = makeSlug(input.title);

  const card: Card = {
    id: newId(),
    owner_id: input.ownerId,
    slug,
    occasion: input.occasion,
    title: input.title.trim(),
    honorees: input.honorees.trim(),
    event_date: input.eventDate,
    closes_on: input.closesOn,
    cover_photo: input.coverPhoto,
    created_at: new Date().toISOString(),
  };

  await backend.insertCard(card);
  return card;
}

export async function addMessage(input: {
  cardId: string;
  guestName: string;
  body: string;
  visibility: Visibility;
}): Promise<Message> {
  const message: Message = {
    id: newId(),
    card_id: input.cardId,
    guest_name: input.guestName.trim(),
    body: input.body.trim(),
    visibility: input.visibility,
    created_at: new Date().toISOString(),
  };

  await getBackend().insertMessage(message);
  return message;
}
