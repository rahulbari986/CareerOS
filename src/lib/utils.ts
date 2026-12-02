import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Validates and normalizes an external HTTP/HTTPS URL.
 * Returns normalized href when valid, null when blank, or throws/flags invalid protocols.
 */
export function parseSafeHttpUrl(
  raw?: string | null
): { valid: boolean; normalized?: string; error?: string } {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { valid: true, normalized: undefined };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        valid: false,
        error: "URL must use https:// or http:// protocol.",
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes(".")) {
      return {
        valid: false,
        error: "Please enter a valid web domain (e.g. https://nextjs.org/docs).",
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return {
      valid: false,
      error: "Please enter a complete URL starting with https:// or http://.",
    };
  }
}
