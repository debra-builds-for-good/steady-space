/**
 * Where check-ins live. Nothing here ever touches the network.
 *
 *   tab      in memory only: gone when the tab closes (the default)
 *   device   IndexedDB in this browser, optionally encrypted with a passphrase
 *
 * Emits "change" whenever entries, mode or lock state change.
 */
import { deriveKey, newSalt, open, saltOf, seal, WrongPassphrase, type Sealed, ITERATIONS } from "./crypto";
import { MOODS, ENERGY, themeLabel } from "../data/checkin";

export interface Entry {
  id: string;
  t: number;
  mood: number | null;
  energy: number | null;
  themes: string[];
  note: string;
  helped?: string;
}

export type Mode = "tab" | "device";

type Vault =
  | { version: 1; encrypted: false; entries: Entry[] }
  | { version: 1; encrypted: true; sealed: Sealed };

export interface KV {
  get(): Promise<Vault | undefined>;
  set(v: Vault): Promise<void>;
  clear(): Promise<void>;
}

/** IndexedDB, one record. */
export class IdbKV implements KV {
  constructor(private readonly dbName = "steady-space", private readonly storeName = "vault") {}
  private db(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(this.storeName);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await this.db();
    try {
      return await new Promise<T>((resolve, reject) => {
        const req = fn(db.transaction(this.storeName, mode).objectStore(this.storeName));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  }
  get() { return this.run<Vault | undefined>("readonly", (s) => s.get("entries")); }
  async set(v: Vault) { await this.run("readwrite", (s) => s.put(v, "entries")); }
  async clear() { await this.run("readwrite", (s) => s.delete("entries")); }
}

