import fs from "node:fs";
import path from "node:path";
import type { Backend, CardRecord, MessageRecord, UserRecord } from "@/lib/store";

/**
 * Everything lives in one JSON file: data/kept.json.
 *
 * There is no database engine and nothing to compile, which is the point: this
 * is what runs on your own machine. Writes go to a temporary file first and are
 * then renamed over the real one, so a crash mid-write cannot leave a
 * half-written file behind.
 *
 * A serverless host has no writable disk. If a write is refused for that reason
 * the error says so plainly instead of failing as a mystery 500.
 */

type LoginCodeRow = {
  id: number;
  phone: string;
  code: string;
  expires_at: string;
  used: boolean;
  created_at: string;
};

type SessionRow = {
  token: string;
  user_id: string;
  created_at: string;
};

type Store = {
  users: UserRecord[];
  loginCodes: LoginCodeRow[];
  sessions: SessionRow[];
  cards: CardRecord[];
  messages: MessageRecord[];
};

const dataDir = path.join(process.cwd(), "data");
const file = path.join(dataDir, "kept.json");

function emptyStore(): Store {
  return { users: [], loginCodes: [], sessions: [], cards: [], messages: [] };
}

export function createJsonBackend(): Backend {
  const globalForStore = globalThis as unknown as { keptStore?: Store };

  function read(): Store {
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

  function save(store: Store) {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const temporary = `${file}.tmp`;
      fs.writeFileSync(temporary, JSON.stringify(store, null, 2), "utf8");
      fs.renameSync(temporary, file);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "EROFS" || code === "EACCES" || code === "EPERM") {
        throw new Error(
          "This server has no writable disk, so data/kept.json cannot be saved. Set DATABASE_URL to a Postgres connection string. See DEPLOY-VERCEL.md.",
        );
      }
      throw error;
    }
    globalForStore.keptStore = store;
  }

  return {
    async findUserByPhone(phone) {
      return read().users.find((user) => user.phone === phone) ?? null;
    },

    async findUserById(id) {
      return read().users.find((user) => user.id === id) ?? null;
    },

    async createUser(phone) {
      const store = read();
      const existing = store.users.find((user) => user.phone === phone);
      if (existing) return existing;

      const user: UserRecord = { id: crypto.randomUUID(), phone, created_at: new Date().toISOString() };
      store.users.push(user);
      save(store);
      return user;
    },

    async issueLoginCode(phone, code, expiresAt) {
      const store = read();
      const now = new Date();
      const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();

      store.loginCodes.forEach((row) => {
        if (row.phone === phone && !row.used) row.used = true;
      });
      store.loginCodes = store.loginCodes.filter((row) => row.created_at > cutoff);

      const nextId = store.loginCodes.reduce((max, row) => Math.max(max, row.id), 0) + 1;
      store.loginCodes.push({
        id: nextId,
        phone,
        code,
        expires_at: expiresAt,
        used: false,
        created_at: now.toISOString(),
      });
      save(store);
    },

    async consumeLoginCode(phone, code, nowIso) {
      const store = read();
      const match = store.loginCodes
        .filter((row) => row.phone === phone && row.code === code && !row.used && row.expires_at > nowIso)
        .sort((a, b) => b.id - a.id)[0];

      if (!match) return false;
      match.used = true;
      save(store);
      return true;
    },

    async createSession(token, userId) {
      const store = read();
      store.sessions.push({ token, user_id: userId, created_at: new Date().toISOString() });
      save(store);
    },

    async findUserBySessionToken(token) {
      const store = read();
      const session = store.sessions.find((row) => row.token === token);
      if (!session) return null;
      return store.users.find((row) => row.id === session.user_id) ?? null;
    },

    async deleteSession(token) {
      const store = read();
      store.sessions = store.sessions.filter((row) => row.token !== token);
      save(store);
    },

    async findCardBySlug(slug) {
      return read().cards.find((card) => card.slug === slug) ?? null;
    },

    async findCardForOwner(slug, ownerId) {
      return read().cards.find((card) => card.slug === slug && card.owner_id === ownerId) ?? null;
    },

    async listCardsForOwner(ownerId) {
      return read()
        .cards.filter((card) => card.owner_id === ownerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async slugExists(slug) {
      return read().cards.some((card) => card.slug === slug);
    },

    async insertCard(card) {
      const store = read();
      store.cards.push(card);
      save(store);
    },

    async listMessages(cardId) {
      return read()
        .messages.filter((message) => message.card_id === cardId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async insertMessage(message) {
      const store = read();
      store.messages.push(message);
      save(store);
    },
  };
}
