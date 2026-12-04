import NextAuth from "next-auth";
import authConfig from "./auth.config";
import { isMongoConfigured } from "./lib/env";
import { ensureWorkspaceForUser } from "./services/storage/mongoWorkspaceRepo";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  events: {
    async signIn({ user }) {
      if (!user.email || !isMongoConfigured()) return;
      try {
        await ensureWorkspaceForUser({
          email: user.email,
          name: user.name ?? "",
          image: user.image ?? undefined,
          userId: user.id ?? undefined,
        });
      } catch {
        // Defer cleanly; /api/workspace GET will also create on demand
      }
    },
  },
});
