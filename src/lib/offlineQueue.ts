import { openDB } from 'idb';
import { SwarmError } from '@/lib/errors';
import type { SOSCategory } from '@/types/swarm';

export interface QueuedOfflineSOS {
  localId: string;
  citizenName: string;
  phone: string;
  lat: number;
  lng: number;
  category: SOSCategory;
  peopleCount: number;
  vulnerableCount: number;
  medicalSeverity: number;
  note: string;
  language: string;
  photoDataUrl?: string;
  queuedAt: string;
}

const DB_NAME = 'hive-relief-offline';
const STORE_NAME = 'sos-queue';

async function getDb() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'localId' });
      }
    },
  });
}

/**
 * Persists an offline Citizen SOS payload into IndexedDB for later automatic sync.
 * @param item Offline SOS record to store.
 */
export async function enqueueOfflineSos(item: QueuedOfflineSOS): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const db = await getDb();
    await db.put(STORE_NAME, item);
  } catch (err: unknown) {
    throw new SwarmError('IDB_ENQUEUE_FAILED', 'Unable to save offline SOS to IndexedDB', err);
  }
}

/**
 * Retrieves all queued offline SOS requests from IndexedDB.
 * @returns Array of queued `QueuedOfflineSOS` records (empty array if storage unavailable).
 */
export async function getQueuedOfflineSos(): Promise<QueuedOfflineSOS[]> {
  if (typeof window === 'undefined') return [];
  try {
    const db = await getDb();
    return await db.getAll(STORE_NAME);
  } catch (err: unknown) {
    void new SwarmError('IDB_READ_FAILED', 'Unable to read IndexedDB offline queue', err);
    return [];
  }
}

/**
 * Clears all queued offline SOS records from IndexedDB after successful sync.
 */
export async function clearOfflineSosQueue(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const db = await getDb();
    await db.clear(STORE_NAME);
  } catch (err: unknown) {
    void new SwarmError('IDB_CLEAR_FAILED', 'Unable to clear IndexedDB offline queue', err);
  }
}
