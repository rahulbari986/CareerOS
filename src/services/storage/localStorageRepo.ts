import type { CareerOSState } from "@/types/career";
import type { StorageRepository } from "./repository";
import { createEmptyUserState } from "./emptyState";
import { isPlainRecord, sanitizeCareerOSState } from "./sanitizeState";

const STORAGE_KEY_PREFIX = "careeros_ai_state_v2";

function getStorageKey(email?: string): string {
  if (!email) return `${STORAGE_KEY_PREFIX}_guest`;
  return `${STORAGE_KEY_PREFIX}_${email.toLowerCase().trim()}`;
}

export function sanitizeLoadedCareerOSState(
  rawInput: unknown,
  email?: string
): CareerOSState {
  return sanitizeCareerOSState(rawInput, {
    fallback: createEmptyUserState(email ? { email } : undefined),
    allowEmptyName: true,
    boundEmail: email,
  });
}

export class LocalStorageRepository implements StorageRepository {
  async loadState(email?: string): Promise<CareerOSState> {
    if (typeof window === "undefined") {
      return createEmptyUserState(email ? { email } : undefined);
    }

    const storageKey = getStorageKey(email);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        return createEmptyUserState(email ? { email } : undefined);
      }

      const parsed: unknown = JSON.parse(raw);
      const sanitized = sanitizeLoadedCareerOSState(parsed, email);
      if (!isPlainRecord(parsed) || !isPlainRecord(parsed.profile)) {
        window.localStorage.setItem(storageKey, JSON.stringify(sanitized));
      }
      return sanitized;
    } catch {
      return createEmptyUserState(email ? { email } : undefined);
    }
  }

  async saveState(state: CareerOSState, email?: string): Promise<void> {
    if (typeof window === "undefined") return;
    const storageKey = getStorageKey(email || state.profile.email);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore browser quota errors
    }
  }

  async resetToDemo(email?: string): Promise<CareerOSState> {
    const empty = createEmptyUserState(email ? { email } : undefined);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(getStorageKey(email), JSON.stringify(empty));
      } catch {
        // Ignore storage write errors
      }
    }
    return empty;
  }
}

export const careerStorageRepo: StorageRepository = new LocalStorageRepository();
