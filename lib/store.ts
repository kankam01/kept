import type { Occasion, Visibility } from "@/lib/shared";
import { createJsonBackend } from "@/lib/store-json";
import { createPgBackend } from "@/lib/store-pg";

/**
 * One small data layer with two backends, chosen by the environment.
 *
 * - No DATABASE_URL: records live in data/kept.json next to the project, which
 *   is how it runs on your machine.
 * - DATABASE_URL set: the same records go to Postgres. Serverless hosts such as
 *   Vercel have no writable disk, so they need this.
 *
 * Every function is async so both backends look the same to the rest of the app.
 */

export type UserRecord = {
  id: string;
  phone: string;
  created_at: string;
};

export type CardRecord = {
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

export type MessageRecord = {
  id: string;
  card_id: string;
  guest_name: string;
  body: string;
  visibility: Visibility;
  created_at: string;
};

export type Backend = {
  findUserByPhone(phone: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(phone: string): Promise<UserRecord>;

  issueLoginCode(phone: string, code: string, expiresAt: string): Promise<void>;
  consumeLoginCode(phone: string, code: string, nowIso: string): Promise<boolean>;

  createSession(token: string, userId: string): Promise<void>;
  findUserBySessionToken(token: string): Promise<UserRecord | null>;
  deleteSession(token: string): Promise<void>;

  findCardBySlug(slug: string): Promise<CardRecord | null>;
  findCardForOwner(slug: string, ownerId: string): Promise<CardRecord | null>;
  listCardsForOwner(ownerId: string): Promise<CardRecord[]>;
  slugExists(slug: string): Promise<boolean>;
  insertCard(card: CardRecord): Promise<void>;

  listMessages(cardId: string): Promise<MessageRecord[]>;
  insertMessage(message: MessageRecord): Promise<void>;
};

// Next.js reloads modules in development, so the backend is built once per process.
const globalForBackend = globalThis as unknown as { keptBackend?: Backend };

export function getBackend(): Backend {
  if (!globalForBackend.keptBackend) {
    const url = process.env.DATABASE_URL?.trim();
    globalForBackend.keptBackend = url ? createPgBackend(url) : createJsonBackend();
  }
  return globalForBackend.keptBackend;
}

/** A message a person can act on when storage itself is the problem. */
export function storageErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Could not save that. Please try again.";
}
