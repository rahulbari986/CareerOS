/**
 * Server-side environment configuration helpers (never expose raw secret values).
 */
export function getGoogleOAuthCredentials(): {
  clientId: string;
  clientSecret: string;
} {
  const clientId =
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.AUTH_GOOGLE_ID?.trim() ||
    "";
  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    process.env.AUTH_GOOGLE_SECRET?.trim() ||
    "";
  return { clientId, clientSecret };
}

export function isGoogleOAuthConfigured(): boolean {
  const { clientId, clientSecret } = getGoogleOAuthCredentials();
  return clientId.length > 0 && clientSecret.length > 0;
}

export function getAuthSecret(): string | undefined {
  const configured =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  // Allow build/dev/test runs before AUTH_SECRET is provisioned; runtime production requires real AUTH_SECRET.
  if (
    process.env.NODE_ENV !== "production" ||
    process.env.NEXT_PHASE === "phase-production-build"
  ) {
    return "careeros-local-development-secret-only-replace-in-prod";
  }
  return undefined;
}

export function getMongoUri(): string {
  return process.env.MONGODB_URI?.trim() || "";
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB_NAME?.trim() || "careeros";
}

export function isMongoConfigured(): boolean {
  return getMongoUri().length > 0;
}
