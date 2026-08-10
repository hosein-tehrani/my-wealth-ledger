import { toAsciiDigits } from "@/lib/formatting/date";

/**
 * Identifier normalization (spec §71). Uniqueness is enforced on the
 * normalized columns, never on the display value.
 */

export type IdentifierKind = "username" | "email" | "phone";

export function normalizeUsername(input: string): string {
  return toAsciiDigits(input).trim().toLowerCase().replace(/\s+/g, "");
}

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

/**
 * Iranian-friendly phone normalization: Persian digits converted, spaces and
 * separators stripped, leading 0 mapped onto +98.
 */
export function normalizePhone(input: string): string {
  let value = toAsciiDigits(input).replace(/[\s()\-.]/g, "");
  if (value.startsWith("00")) value = `+${value.slice(2)}`;
  if (value.startsWith("0")) value = `+98${value.slice(1)}`;
  if (!value.startsWith("+")) value = `+${value}`;
  return value;
}

export function classifyIdentifier(input: string): IdentifierKind {
  const value = input.trim();
  if (value.includes("@")) return "email";
  const digits = toAsciiDigits(value).replace(/[\s()\-.+]/g, "");
  if (digits.length >= 8 && /^\d+$/.test(digits)) return "phone";
  return "username";
}

/** Builds the Prisma `where` clause for a universal identifier lookup. */
export function identifierWhere(input: string) {
  switch (classifyIdentifier(input)) {
    case "email":
      return { emailNorm: normalizeEmail(input) };
    case "phone":
      return { phoneNorm: normalizePhone(input) };
    default:
      return { usernameNorm: normalizeUsername(input) };
  }
}
