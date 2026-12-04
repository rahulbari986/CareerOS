import { MongoClient, type Collection, type Db } from "mongodb";
import type { CareerOSState } from "@/types/career";
import { getMongoDbName, getMongoUri } from "./env";

export interface UserWorkspaceDocument {
  email: string;
  userId?: string;
  name?: string;
  image?: string;
  state: CareerOSState;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export class MongoNotConfiguredError extends Error {
  constructor() {
    super(
      "MONGODB_URI is not configured. Add MONGODB_URI to .env.local to store per-user workspaces."
    );
    this.name = "MongoNotConfiguredError";
  }
}

declare global {
  var __careerosMongoClientPromise: Promise<MongoClient> | undefined;
  var __careerosMongoIndexReady: boolean | undefined;
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new MongoNotConfiguredError();
  }

  if (!globalThis.__careerosMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__careerosMongoClientPromise = client.connect().catch((err) => {
      globalThis.__careerosMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis.__careerosMongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(getMongoDbName());
}

export async function getWorkspacesCollection(): Promise<
  Collection<UserWorkspaceDocument>
> {
  const db = await getMongoDb();
  const collection = db.collection<UserWorkspaceDocument>("workspaces");

  if (!globalThis.__careerosMongoIndexReady) {
    await collection.createIndex({ email: 1 }, { unique: true });
    globalThis.__careerosMongoIndexReady = true;
  }

  return collection;
}
