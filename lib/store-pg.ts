import { Pool } from "pg";
import type { Backend, CardRecord, MessageRecord, UserRecord } from "@/lib/store";

/**
 * The Postgres backend, used when DATABASE_URL is set.
 *
 * Every timestamp column is TEXT holding an ISO-8601 UTC string, the same shape
 * the JSON file uses, so the two backends return identical records and
 * lexicographic sorting is still chronological.
 *
 * The tables are created on first use, so a brand-new empty database works with
 * no manual setup step.
 */

type LoginCodeRow = {
  id: string | number;
  phone: string;
  code: string;
  expires_at: string;
  used: boolean;
  created_at: string;
};

function poolConfig(connectionString: string) {
  const lower = connectionString.toLowerCase();
  let host = "";
  try {
    host = new URL(connectionString).hostname;
  } catch {
    host = "";
  }

  const local = host === "localhost" || host === "127.0.0.1" || host === "::1";
  const wantsSsl = lower.includes("sslmode=require") || lower.includes("sslmode=verify");
  const noSsl = lower.includes("sslmode=disable");

  return {
    connectionString,
    max: 3,
    ssl: noSsl ? undefined : wantsSsl || !local ? { rejectUnauthorized: false } : undefined,
  };
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    phone       TEXT NOT NULL UNIQUE,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS login_codes (
    id          BIGSERIAL PRIMARY KEY,
    phone       TEXT NOT NULL,
    code        TEXT NOT NULL,
    expires_at  TEXT NOT NULL,
    used        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token       TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cards (
    id          TEXT PRIMARY KEY,
    owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slug        TEXT NOT NULL UNIQUE,
    occasion    TEXT NOT NULL,
    title       TEXT NOT NULL,
    honorees    TEXT NOT NULL,
    event_date  TEXT,
    closes_on   TEXT,
    cover_photo TEXT,
    created_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id          TEXT PRIMARY KEY,
    card_id     TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    guest_name  TEXT NOT NULL,
    body        TEXT NOT NULL,
    visibility  TEXT NOT NULL,
    created_at  TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_messages_card ON messages(card_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_cards_owner ON cards(owner_id);
  CREATE INDEX IF NOT EXISTS idx_login_codes_phone ON login_codes(phone, created_at DESC);
`;

export function createPgBackend(connectionString: string): Backend {
  const globalForPool = globalThis as unknown as {
    keptPool?: Pool;
    keptSchema?: Promise<void>;
  };

  const pool = globalForPool.keptPool ?? new Pool(poolConfig(connectionString));
  globalForPool.keptPool = pool;

  function ready(): Promise<void> {
    if (!globalForPool.keptSchema) {
      globalForPool.keptSchema = pool.query(SCHEMA).then(() => undefined);
    }
    return globalForPool.keptSchema;
  }

  async function rows<T>(text: string, values: unknown[] = []): Promise<T[]> {
    await ready();
    const result = await pool.query(text, values);
    return result.rows as T[];
  }

  return {
    async findUserByPhone(phone) {
      const found = await rows<UserRecord>("SELECT id, phone, created_at FROM users WHERE phone = $1", [phone]);
      return found[0] ?? null;
    },

    async findUserById(id) {
      const found = await rows<UserRecord>("SELECT id, phone, created_at FROM users WHERE id = $1", [id]);
      return found[0] ?? null;
    },

    async createUser(phone) {
      const created = await rows<UserRecord>(
        `INSERT INTO users (id, phone, created_at) VALUES ($1, $2, $3)
         ON CONFLICT (phone) DO UPDATE SET phone = EXCLUDED.phone
         RETURNING id, phone, created_at`,
        [crypto.randomUUID(), phone, new Date().toISOString()],
      );
      return created[0];
    },

    async issueLoginCode(phone, code, expiresAt) {
      const now = new Date();
      const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

      await ready();
      await pool.query("UPDATE login_codes SET used = TRUE WHERE phone = $1 AND used = FALSE", [phone]);
      await pool.query("DELETE FROM login_codes WHERE created_at < $1", [cutoff]);
      await pool.query(
        "INSERT INTO login_codes (phone, code, expires_at, used, created_at) VALUES ($1, $2, $3, FALSE, $4)",
        [phone, code, expiresAt, now.toISOString()],
      );
    },

    async consumeLoginCode(phone, code, nowIso) {
      await ready();
      const used = await rows<{ id: string }>(
        `UPDATE login_codes SET used = TRUE
         WHERE id = (
           SELECT id FROM login_codes
           WHERE phone = $1 AND code = $2 AND used = FALSE AND expires_at > $3
           ORDER BY id DESC LIMIT 1
         )
         RETURNING id`,
        [phone, code, nowIso],
      );
      return used.length > 0;
    },

    async createSession(token, userId) {
      await rows("INSERT INTO sessions (token, user_id, created_at) VALUES ($1, $2, $3)", [
        token,
        userId,
        new Date().toISOString(),
      ]);
    },

    async findUserBySessionToken(token) {
      const found = await rows<UserRecord>(
        `SELECT u.id, u.phone, u.created_at
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = $1`,
        [token],
      );
      return found[0] ?? null;
    },

    async deleteSession(token) {
      await rows("DELETE FROM sessions WHERE token = $1", [token]);
    },

    async findCardBySlug(slug) {
      const found = await rows<CardRecord>("SELECT * FROM cards WHERE slug = $1", [slug]);
      return found[0] ?? null;
    },

    async findCardForOwner(slug, ownerId) {
      const found = await rows<CardRecord>("SELECT * FROM cards WHERE slug = $1 AND owner_id = $2", [
        slug,
        ownerId,
      ]);
      return found[0] ?? null;
    },

    async listCardsForOwner(ownerId) {
      return rows<CardRecord>("SELECT * FROM cards WHERE owner_id = $1 ORDER BY created_at DESC", [ownerId]);
    },

    async slugExists(slug) {
      const found = await rows<{ exists: boolean }>("SELECT EXISTS (SELECT 1 FROM cards WHERE slug = $1) AS exists", [
        slug,
      ]);
      return Boolean(found[0]?.exists);
    },

    async insertCard(card) {
      await rows(
        `INSERT INTO cards (id, owner_id, slug, occasion, title, honorees, event_date, closes_on, cover_photo, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          card.id,
          card.owner_id,
          card.slug,
          card.occasion,
          card.title,
          card.honorees,
          card.event_date,
          card.closes_on,
          card.cover_photo,
          card.created_at,
        ],
      );
    },

    async listMessages(cardId) {
      return rows<MessageRecord>("SELECT * FROM messages WHERE card_id = $1 ORDER BY created_at DESC", [cardId]);
    },

    async insertMessage(message) {
      await rows(
        `INSERT INTO messages (id, card_id, guest_name, body, visibility, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [message.id, message.card_id, message.guest_name, message.body, message.visibility, message.created_at],
      );
    },
  };
}

export type { LoginCodeRow };
