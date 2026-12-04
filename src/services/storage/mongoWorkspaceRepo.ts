import type { CareerOSState } from "@/types/career";
import { getWorkspacesCollection } from "@/lib/mongodb";
import { createEmptyUserState } from "./emptyState";
import { sanitizeCareerOSState } from "./sanitizeState";

export interface WorkspaceUserIdentity {
  email: string;
  name?: string;
  image?: string;
  userId?: string;
}

function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

export async function ensureWorkspaceForUser(
  user: WorkspaceUserIdentity
): Promise<CareerOSState> {
  const email = normalizeEmail(user.email);
  const collection = await getWorkspacesCollection();
  const existing = await collection.findOne({ email });
  const now = new Date().toISOString();

  if (!existing) {
    const emptyState = createEmptyUserState({
      email,
      name: user.name,
      image: user.image,
    });
    await collection.insertOne({
      email,
      userId: user.userId,
      name: user.name ?? "",
      image: user.image,
      state: emptyState,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    });
    return emptyState;
  }

  await collection.updateOne(
    { email },
    {
      $set: {
        lastLoginAt: now,
        ...(user.image ? { image: user.image } : {}),
      },
    }
  );

  return sanitizeCareerOSState(existing.state, {
    fallback: createEmptyUserState({ email, name: user.name, image: user.image }),
    allowEmptyName: true,
    boundEmail: email,
  });
}

export async function loadWorkspaceByEmail(
  user: WorkspaceUserIdentity
): Promise<CareerOSState> {
  const email = normalizeEmail(user.email);
  const collection = await getWorkspacesCollection();
  const existing = await collection.findOne({ email });

  if (!existing) {
    return ensureWorkspaceForUser(user);
  }

  return sanitizeCareerOSState(existing.state, {
    fallback: createEmptyUserState({
      email,
      name: user.name,
      image: user.image,
    }),
    allowEmptyName: true,
    boundEmail: email,
  });
}

export async function saveWorkspaceByEmail(
  user: WorkspaceUserIdentity,
  rawState: unknown
): Promise<CareerOSState> {
  const email = normalizeEmail(user.email);
  const collection = await getWorkspacesCollection();
  const cleanState = sanitizeCareerOSState(rawState, {
    fallback: createEmptyUserState({
      email,
      name: user.name,
      image: user.image,
    }),
    allowEmptyName: true,
    boundEmail: email,
  });

  const now = new Date().toISOString();
  await collection.updateOne(
    { email },
    {
      $set: {
        state: cleanState,
        name: cleanState.profile.name,
        updatedAt: now,
      },
      $setOnInsert: {
        email,
        userId: user.userId,
        image: user.image,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return cleanState;
}

export async function resetWorkspaceByEmail(
  user: WorkspaceUserIdentity
): Promise<CareerOSState> {
  const email = normalizeEmail(user.email);
  const collection = await getWorkspacesCollection();
  const emptyState = createEmptyUserState({
    email,
    name: user.name,
    image: user.image,
  });
  const now = new Date().toISOString();

  await collection.updateOne(
    { email },
    {
      $set: {
        state: emptyState,
        name: emptyState.profile.name,
        updatedAt: now,
      },
      $setOnInsert: {
        email,
        userId: user.userId,
        image: user.image,
        createdAt: now,
      },
    },
    { upsert: true }
  );

  return emptyState;
}
