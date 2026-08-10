import { format as formatJalali } from "date-fns-jalali";

/**
 * Timestamps are ALWAYS stored in UTC. Jalali strings are presentation only and
 * are never persisted as canonical values (spec §72).
 */

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function toFaDigits(input: string): string {
  return input.replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

/** Converts Persian/Arabic digits to ASCII so form input can be parsed. */
export function toAsciiDigits(input: string): string {
  return input
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function formatJalaliDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return toFaDigits(formatJalali(date, "d MMMM yyyy"));
}

export function formatJalaliTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return toFaDigits(formatJalali(date, "HH:mm"));
}

export function formatJalaliDateTime(value: string | Date): string {
  return `${formatJalaliDate(value)} • ${formatJalaliTime(value)}`;
}
