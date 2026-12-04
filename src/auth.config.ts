import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import { getAuthSecret, getGoogleOAuthCredentials } from "@/lib/env";

const { clientId, clientSecret } = getGoogleOAuthCredentials();

export const authConfig: NextAuthConfig = {
  secret: getAuthSecret(),
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Google({
      clientId: clientId || "unconfigured-google-client-id",
      clientSecret: clientSecret || "unconfigured-google-client-secret",
      authorization: {
        params: {
          prompt: "select_account",
          access_type: "offline",
          response_type: "code",
        },
      },
    }),
  ],
  callbacks: {
    signIn({ account, profile }) {
      if (account?.provider !== "google") return false;
      const verified = (profile as { email_verified?: boolean } | undefined)
        ?.email_verified;
      const email = profile?.email?.trim();
      return Boolean(verified && email);
    },
    jwt({ token, user, account, profile }) {
      if (user?.email) {
        token.email = user.email.toLowerCase().trim();
      }
      if (profile?.email) {
        token.email = profile.email.toLowerCase().trim();
      }
      if (user?.name) {
        token.name = user.name;
      }
      if (user?.image) {
        token.picture = user.image;
      }
      if (account?.providerAccountId) {
        token.sub = account.providerAccountId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.email) {
        session.user.email = String(token.email).toLowerCase().trim();
        session.user.name = token.name ? String(token.name) : "";
        if (token.picture) {
          session.user.image = String(token.picture);
        }
        if (token.sub) {
          session.user.id = String(token.sub);
        }
      }
      return session;
    },
  },
};

export default authConfig;
