import { openDB } from 'idb';
import { SOSCategory } from '@/types/swarm';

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

export async function enqueueOfflineSos(item: QueuedOfflineSOS): Promise<void> {
  if (typeof window === 'undefined') return;
  const db = await getDb();
  await db.put(STORE_NAME, item);
}

export async function getQueuedOfflineSos(): Promise<QueuedOfflineSOS[]> {
  if (typeof window === 'undefined') return [];
  try {
    const db = await getDb();
    return await db.getAll(STORE_NAME);
  } catch {
    return [];
  }
}

export async function clearOfflineSosQueue(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const db = await getDb();
    await db.clear(STORE_NAME);
  } catch {
    // ignore
  }
}

