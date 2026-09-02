import { toAsciiDigits } from "./date";

/**
 * Normalizes input string by converting Persian/Arabic digits to ASCII,
 * converting Persian decimal points to standard '.', and stripping all commas and spaces.
 * Returns clean decimal string e.g. "10000000.5"
 */
export function cleanNumericValue(input: string): string {
  if (!input) return "";
  // Convert Persian/Arabic digits
  let ascii = toAsciiDigits(input);
  // Replace Persian decimal '٫' with '.'
  ascii = ascii.replace(/٫/g, ".");
  // Strip commas and whitespace
  ascii = ascii.replace(/[,٬]/g, "").replace(/\s+/g, "");

  // Keep digits and at most one decimal point
  const parts = ascii.split(".");
  const intPart = parts[0]!.replace(/[^\d]/g, "");
  if (parts.length > 1) {
    const decPart = parts.slice(1).join("").replace(/[^\d]/g, "");
    return `${intPart}.${decPart}`;
  }
  return intPart;
}

/**
 * Formats a raw or partially typed numeric string with grouping commas for display.
 * Example: "10000000" -> "10,000,000", "12.5000" -> "12.5000"
 */
export function formatNumericInput(input: string): string {
  if (!input) return "";
  const cleaned = cleanNumericValue(input);
  if (!cleaned) return "";

  const hasTrailingDot = input.endsWith(".") || input.endsWith("٫");
  const parts = cleaned.split(".");
  const intFormatted = parts[0] ? parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "0";

  if (parts.length > 1) {
    return `${intFormatted}.${parts[1]}`;
  }
  if (hasTrailingDot) {
    return `${intFormatted}.`;
  }
  return intFormatted;
}
