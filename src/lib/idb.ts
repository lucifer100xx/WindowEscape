import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { StateStorage } from 'zustand/middleware';

export interface StoredBlob {
  id: string;
  blob: Blob;
  name: string;
  type: string;
  size: number;
  createdAt: number;
}

export interface DownloadFileRecord {
  url: string;
  bytes: number;
  sha256: string;
  type: string;
  verified: boolean;
  /** Bytes fetched so far, for resuming. */
  received: number;
  chunks: number;
}

export interface DownloadRecord {
  sceneId: string;
  quality: string;
  files: DownloadFileRecord[];
  status: 'partial' | 'complete';
  bytes: number;
  updatedAt: number;
}

interface WindowEscapeDB extends DBSchema {
  kv: { key: string; value: string };
  blobs: { key: string; value: StoredBlob };
  chunks: { key: string; value: ArrayBuffer };
  downloads: { key: string; value: DownloadRecord };
}

let dbp: Promise<IDBPDatabase<WindowEscapeDB>> | null = null;

export function db(): Promise<IDBPDatabase<WindowEscapeDB>> {
  if (!dbp) {
    dbp = openDB<WindowEscapeDB>('windowescape', 1, {
      upgrade(d) {
        d.createObjectStore('kv');
        d.createObjectStore('blobs', { keyPath: 'id' });
        d.createObjectStore('chunks');
        d.createObjectStore('downloads', { keyPath: 'sceneId' });
      },
      blocked() {
        console.warn('WindowEscape: database upgrade blocked by another open tab.');
      },
    });
  }
  return dbp;
}

/**
 * A tiny synchronous write-ahead journal for library metadata. A fast reload
 * can otherwise abort IndexedDB before a just-clicked favorite is committed.
 * The journal is same-origin, contains no media, and is removed after IDB
 * commits. Existing IDB data is the fallback and does not need migration.
 */
const LIBRARY_JOURNAL = 'we-library-pending-v1';
const DELETED = '!deleted';
function readJournal(): string | null {
  try { return localStorage.getItem(LIBRARY_JOURNAL); } catch { return null; }
}
function stageJournal(value: string) {
  try { localStorage.setItem(LIBRARY_JOURNAL, value); } catch { /* IDB remains the fallback */ }
}
function clearJournal(expected?: string) {
  try {
    if (expected === undefined || localStorage.getItem(LIBRARY_JOURNAL) === expected) localStorage.removeItem(LIBRARY_JOURNAL);
  } catch { /* storage unavailable */ }
}

/** Zustand persistence backed by IndexedDB; journal only small library state. */
export const idbStorage: StateStorage = {
  async getItem(name) {
    if (name === 'we-library') {
      const d = await db();
      const pending = readJournal();
      if (pending !== null) {
        try {
          if (pending === DELETED) await d.delete('kv', name);
          else await d.put('kv', pending, name);
          clearJournal(pending);
        } catch { /* keep pending for a later successful commit */ }
        return pending === DELETED ? null : pending;
      }
      return (await d.get('kv', name)) ?? null;
    }
    return (await (await db()).get('kv', name)) ?? null;
  },
  async setItem(name, value) {
    if (name === 'we-library') stageJournal(value);
    await (await db()).put('kv', value, name);
    if (name === 'we-library') clearJournal(value);
  },
  async removeItem(name) {
    if (name === 'we-library') stageJournal(DELETED);
    await (await db()).delete('kv', name);
    if (name === 'we-library') clearJournal(DELETED);
  },
};

export async function putBlob(b: StoredBlob) {
  await (await db()).put('blobs', b);
}
export async function getBlob(id: string) {
  return (await db()).get('blobs', id);
}
export async function deleteBlob(id: string) {
  await (await db()).delete('blobs', id);
}
export async function allBlobs() {
  return (await db()).getAll('blobs');
}

/** Wipe everything WindowEscape stores in IndexedDB. */
export async function clearDatabase() {
  const d = await db();
  await Promise.all([d.clear('kv'), d.clear('blobs'), d.clear('chunks'), d.clear('downloads')]);
  clearJournal();
}

export const isQuotaError = (err: unknown) =>
  err instanceof DOMException && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
