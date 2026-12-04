import { NextResponse } from "next/server";
import { auth } from "@/auth";

const MAX_DEFAULT_BYTES = 131_072; // 128 KB
const DEFAULT_WINDOW_MS = 60_000; // 1 minute
const DEFAULT_LIMIT = 30;
const MAX_BUCKETS = 500;

const rateBuckets = new Map<string, number[]>();

export async function parseJsonBody<T = unknown>(
  request: Request,
  maxBytes: number = MAX_DEFAULT_BYTES
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength) {
    const parsedLength = Number.parseInt(declaredLength, 10);
    if (!Number.isNaN(parsedLength) && parsedLength > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `Request payload exceeds ${Math.round(maxBytes / 1024)}KB limit.` },
          { status: 413 }
        ),
      };
    }
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to read request body." },
        { status: 400 }
      ),
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Request payload exceeds ${Math.round(maxBytes / 1024)}KB limit.` },
        { status: 413 }
      ),
    };
  }

  if (!rawText.trim()) {
    return { ok: true, data: {} as T };
  }

  try {
    const parsed = JSON.parse(rawText) as T;
    return { ok: true, data: parsed };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      ),
    };
  }
}

export async function requireAuthenticatedUser(): Promise<
  | { ok: true; email: string; name: string; image?: string }
  | { ok: false; response: NextResponse }
> {
  try {
    const session = await auth();
    const email = session?.user?.email?.toLowerCase().trim();
    if (!email) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Authentication required. Please sign in with Google." },
          { status: 401 }
        ),
      };
    }
    return {
      ok: true,
      email,
      name: session?.user?.name?.trim() || "",
      image: session?.user?.image ?? undefined,
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in with Google." },
        { status: 401 }
      ),
    };
  }
}

export function checkAIRateLimit(
  request: Request,
  bucket: string,
  userEmail?: string,
  limit: number = DEFAULT_LIMIT,
  windowMs: number = DEFAULT_WINDOW_MS
): NextResponse | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const clientIp =
    forwarded?.split(",")[0]?.trim() || realIp?.trim() || "local";
  const key = userEmail
    ? `${bucket}:${userEmail}:${clientIp}`
    : `${bucket}:${clientIp}`;
  const now = Date.now();
  const cutoff = now - windowMs;

  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, timestamps] of rateBuckets.entries()) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) {
        rateBuckets.delete(k);
      } else {
        rateBuckets.set(k, recent);
      }
    }
  }

  const existing = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff);
  if (existing.length >= limit) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSec) },
      }
    );
  }

  existing.push(now);
  rateBuckets.set(key, existing);
  return null;
}

export function sanitizeAIErrorReason(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const lower = raw.toLowerCase();

  if (lower.includes("429") || lower.includes("quota") || lower.includes("rate")) {
    return "Gemini API rate or quota limit reached";
  }
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("api key") ||
    lower.includes("permission")
  ) {
    return "Gemini API authentication unavailable";
  }
  if (
    lower.includes("timeout") ||
    lower.includes("abort") ||
    lower.includes("econn") ||
    lower.includes("fetch")
  ) {
    return "Upstream AI service connection timed out";
  }
  return "Upstream AI response unavailable";
}
