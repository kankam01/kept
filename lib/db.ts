import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/**
 * One SQLite file holds everything: users, cards, messages, sign-in codes.
 * The file lives in ./data/kept.db next to the project, so it survives restarts
 * and can be deleted at any time to start clean.
 */

const dataDir = path.join(process.cwd(), "data");
const dbFile = path.join(dataDir, "kept.db");

function openDatabase() {
  fs.mkdirSync(dataDir, { recursive: true });
  const db = new Database(dbFile);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      phone       TEXT NOT NULL UNIQUE,
      created_at  TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS login_codes (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      phone       TEXT NOT NULL,
      code        TEXT NOT NULL,
      expires_at  TEXT NOT NULL,
      used        INTEGER NOT NULL DEFAULT 0,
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
  `);

  return db;
}

// Next.js reloads modules in development. Keeping the connection on globalThis
// stops it opening a new handle on every reload.
const globalForDb = globalThis as unknown as { keptDb?: Database.Database };

export function getDb() {
  if (!globalForDb.keptDb) {
    globalForDb.keptDb = openDatabase();
  }
  return globalForDb.keptDb;
}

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
