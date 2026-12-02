import type { CareerOSState } from "@/types/career";

/**
 * Abstract storage contract designed so localStorage can be swapped
 * for Cloud Firestore in a future phase without changing UI or hooks.
 */
export interface StorageRepository {
  loadState(): Promise<CareerOSState>;
  saveState(state: CareerOSState): Promise<void>;
  resetToDemo(): Promise<CareerOSState>;
}
