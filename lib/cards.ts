import { readStore, update } from "@/lib/store";
import type { Occasion, Visibility } from "@/lib/shared";

export type { Occasion, Visibility } from "@/lib/shared";
export {
  defaultVisibility,
  visibilityLabel,
  occasionLabel,
  formatDate,
  timeAgo,
} from "@/lib/shared";

export type Card = {
  id: string;
  owner_id: string;
  slug: string;
  occasion: Occasion;
  title: string;
  honorees: string;
  event_date: string | null;
  closes_on: string | null;
  cover_photo: string | null;
  created_at: string;
};

export type Message = {
  id: string;
  card_id: string;
  guest_name: string;
  body: string;
  visibility: Visibility;
  created_at: string;
};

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

export function getCardBySlug(slug: string): Card | null {
  return readStore().cards.find((card) => card.slug === slug) ?? null;
}

export function getCardForOwner(slug: string, ownerId: string): Card | null {
  return (
    readStore().cards.find((card) => card.slug === slug && card.owner_id === ownerId) ?? null
  );
}

export function getCardsForOwner(ownerId: string): Card[] {
  return readStore()
    .cards.filter((card) => card.owner_id === ownerId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function getMessages(cardId: string): Message[] {
  return readStore()
    .messages.filter((message) => message.card_id === cardId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** What the public page shows: only messages the guest chose to share. */
export function getSharedMessages(cardId: string): Message[] {
  return getMessages(cardId).filter((message) => message.visibility === "everyone");
}

export function countMessages(cardId: string): number {
  return readStore().messages.filter((message) => message.card_id === cardId).length;
}

export function createCard(input: {
  ownerId: string;
  occasion: Occasion;
  title: string;
  honorees: string;
  eventDate: string | null;
  closesOn: string | null;
  coverPhoto: string | null;
}): Card {
  return update((store) => {
    let slug = makeSlug(input.title);
    while (store.cards.some((card) => card.slug === slug)) slug = makeSlug(input.title);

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

    store.cards.push(card);
    return card;
  });
}

export function addMessage(input: {
  cardId: string;
  guestName: string;
  body: string;
  visibility: Visibility;
}): Message {
  return update((store) => {
    const message: Message = {
      id: newId(),
      card_id: input.cardId,
      guest_name: input.guestName.trim(),
      body: input.body.trim(),
      visibility: input.visibility,
      created_at: new Date().toISOString(),
    };
    store.messages.push(message);
    return message;
  });
}
