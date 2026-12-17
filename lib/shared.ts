/**
 * Types and small helpers with no database behind them, so both the browser
 * and the server can use them.
 */

export type Occasion = "wedding" | "funeral";
export type Visibility = "everyone" | "family";

/**
 * Who can read a message is decided when the guest writes it, and the occasion
 * sets the default: a wedding is a wall everyone reads, a funeral is for the
 * family unless the guest chooses otherwise.
 */
export function defaultVisibility(occasion: Occasion): Visibility {
  return occasion === "wedding" ? "everyone" : "family";
}

export function visibilityLabel(visibility: Visibility): string {
  return visibility === "everyone" ? "Everyone with the link" : "Only the family";
}

export function occasionLabel(occasion: Occasion): string {
  return occasion === "wedding" ? "Wedding" : "Funeral";
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "2027-06-12" -> "12 June 2027" */
export function formatDate(iso: string | null): string {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "just now", "4 min ago", "2 hours ago", then the date. */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** +233245550198 -> "024 555 0198", the way it is said out loud in Ghana. */
export function displayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("233") && digits.length === 12) {
    return `0${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return phone;
}
