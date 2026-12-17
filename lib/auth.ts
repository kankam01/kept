import { cookies } from "next/headers";
import { readStore, update } from "@/lib/store";
import { displayPhone } from "@/lib/shared";

export const SESSION_COOKIE = "kept_session";
const SESSION_DAYS = 30;

/** The code that always works in local development. Documented in the README. */
export const DEV_CODE = "123456";

export { displayPhone };

export type SessionUser = { id: string; phone: string };

/**
 * Turns what a person types into one stored format: +233XXXXXXXXX.
 * Accepts 024 555 0198, 233245550198, +233245550198, and numbers with spaces.
 */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (digits.startsWith("233") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+233${digits.slice(1)}`;
  if (digits.length === 9) return `+233${digits}`;
  return null;
}

export function findOrCreateUser(phone: string): SessionUser {
  return update((store) => {
    const existing = store.users.find((user) => user.phone === phone);
    if (existing) return { id: existing.id, phone: existing.phone };

    const user = { id: crypto.randomUUID(), phone, created_at: new Date().toISOString() };
    store.users.push(user);
    return { id: user.id, phone: user.phone };
  });
}

export async function createSession(userId: string) {
  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  update((store) => {
    store.sessions.push({ token, user_id: userId, created_at: new Date().toISOString() });
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const store = readStore();
  const session = store.sessions.find((row) => row.token === token);
  if (!session) return null;

  const user = store.users.find((row) => row.id === session.user_id);
  return user ? { id: user.id, phone: user.phone } : null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    update((store) => {
      store.sessions = store.sessions.filter((row) => row.token !== token);
    });
  }
  jar.delete(SESSION_COOKIE);
}

/** Six digits, valid for 10 minutes, only the newest one counts. */
export function issueLoginCode(phone: string): string {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const now = new Date();
  const expires = new Date(now.getTime() + 10 * 60 * 1000);

  update((store) => {
    store.loginCodes.forEach((row) => {
      if (row.phone === phone && !row.used) row.used = true;
    });
    const nextId = store.loginCodes.reduce((max, row) => Math.max(max, row.id), 0) + 1;
    store.loginCodes.push({
      id: nextId,
      phone,
      code,
      expires_at: expires.toISOString(),
      used: false,
      created_at: now.toISOString(),
    });

    // Keep the file from growing forever: drop codes older than a day.
    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    store.loginCodes = store.loginCodes.filter((row) => row.created_at > cutoff);
  });

  // --- Replace this block with a real SMS provider (e.g. Hubtel, Arkesel, Twilio). ---
  console.log("");
  console.log("  ┌─────────────────────────────────────────┐");
  console.log("  │  KEPT sign-in code (local development)   │");
  console.log(`  │  ${displayPhone(phone)}  ->  ${code}              │`);
  console.log("  │  The fixed dev code 123456 also works.   │");
  console.log("  └─────────────────────────────────────────┘");
  console.log("");
  // ------------------------------------------------------------------------------

  return code;
}

export function verifyLoginCode(phone: string, code: string): boolean {
  if (code === DEV_CODE) return true;

  const now = new Date().toISOString();
  return update((store) => {
    const match = store.loginCodes
      .filter((row) => row.phone === phone && row.code === code && !row.used && row.expires_at > now)
      .sort((a, b) => b.id - a.id)[0];

    if (!match) return false;
    match.used = true;
    return true;
  });
}
