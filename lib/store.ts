import fs from "node:fs";
import path from "node:path";
import type { Occasion, Visibility } from "@/lib/shared";

/**
 * Everything lives in one JSON file: data/kept.json.
 *
 * There is no database engine and nothing to compile, which is the whole point:
 * `npm install` on Windows never needs node-gyp or the Visual Studio build
 * tools. Writes go to a temporary file first and are then renamed over the real
 * one, so a crash mid-write cannot leave a half-written file behind.
 */

export type UserRecord = {
  id: string;
  phone: string;
  created_at: string;
};

export type LoginCodeRecord = {
  id: number;
  phone: string;
  code: string;
  expires_at: string;
  used: boolean;
  created_at: string;
};

export type SessionRecord = {
  token: string;
  user_id: string;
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

export type Store = {
  users: UserRecord[];
  loginCodes: LoginCodeRecord[];
  sessions: SessionRecord[];
  cards: CardRecord[];
  messages: MessageRecord[];
};

const dataDir = path.join(process.cwd(), "data");
const file = path.join(dataDir, "kept.json");

function emptyStore(): Store {
  return { users: [], loginCodes: [], sessions: [], cards: [], messages: [] };
}

// Next.js reloads modules in development; keeping the parsed file on globalThis
// means it is read once per process, not once per import.
const globalForStore = globalThis as unknown as { keptStore?: Store };

export function readStore(): Store {
  if (globalForStore.keptStore) return globalForStore.keptStore;

  try {
    const raw = fs.readFileSync(file, "utf8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    globalForStore.keptStore = { ...emptyStore(), ...parsed };
  } catch {
    globalForStore.keptStore = emptyStore();
  }
  return globalForStore.keptStore;
}

export function writeStore(store: Store) {
  fs.mkdirSync(dataDir, { recursive: true });
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(temporary, file);
  globalForStore.keptStore = store;
}

/** Read, change, save. Returns whatever the change function returns. */
export function update<T>(change: (store: Store) => T): T {
  const store = readStore();
  const result = change(store);
  writeStore(store);
  return result;
}
