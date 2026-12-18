import { cookies, headers } from "next/headers";
import { getBackend } from "@/lib/store";
import { displayPhone } from "@/lib/shared";

export const SESSION_COOKIE = "kept_session";
const SESSION_DAYS = 30;

/**
 * The code that lets you in without an SMS provider.
 *
 * Locally the fixed code 123456 works. On a real deployment, set the
 * KEPT_DEV_CODE environment variable to your own six digits and that is the code
 * that works instead, so a public URL never accepts a code everyone knows.
 */
export const DEV_CODE = "123456";

export function devCode(): string | null {
  const fromEnv = process.env.KEPT_DEV_CODE?.trim();
  if (fromEnv && /^\d{6}$/.test(fromEnv)) return fromEnv;
  if (process.env.NODE_ENV !== "production") return DEV_CODE;
  return null;
}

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

export async function findOrCreateUser(phone: string): Promise<SessionUser> {
  const user = await getBackend().createUser(phone);
  return { id: user.id, phone: user.phone };
}

export async function createSession(userId: string) {
  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  await getBackend().createSession(token, userId);

  // Secure only when the request itself came over HTTPS, so the cookie still
  // sticks when you run a production build on plain http://localhost.
  const requestHeaders = await headers();
  const proto = (requestHeaders.get("x-forwarded-proto") ?? "http").split(",")[0].trim();

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: proto === "https",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const user = await getBackend().findUserBySessionToken(token);
  return user ? { id: user.id, phone: user.phone } : null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await getBackend().deleteSession(token);
  jar.delete(SESSION_COOKIE);
}

/** Six digits, valid for 10 minutes, only the newest one counts. */
export async function issueLoginCode(phone: string): Promise<string> {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expires = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await getBackend().issueLoginCode(phone, code, expires);

  // --- Replace this block with a real SMS provider (e.g. Hubtel, Arkesel, Twilio). ---
  console.log("");
  console.log("  ┌─────────────────────────────────────────┐");
  console.log("  │  KEPT sign-in code (no SMS provider yet) │");
  console.log(`  │  ${displayPhone(phone)}  ->  ${code}              │`);
  console.log("  │  The fixed dev code also works.          │");
  console.log("  └─────────────────────────────────────────┘");
  console.log("");
  // ------------------------------------------------------------------------------

  return code;
}

export async function verifyLoginCode(phone: string, code: string): Promise<boolean> {
  const fixed = devCode();
  if (fixed && code === fixed) return true;

  return getBackend().consumeLoginCode(phone, code, new Date().toISOString());
}
