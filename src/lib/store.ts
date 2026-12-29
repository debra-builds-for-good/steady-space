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

export class Store extends EventTarget {
  entries: Entry[] = [];
  mode: Mode = "tab";
  encrypted = false;
  locked = false;
  /** Encrypted entries left locked on the device while this visit uses the tab only. */
  parked = false;
  private key: CryptoKey | null = null;
  private salt: Uint8Array | null = null;
  private sealed: Sealed | null = null;

  constructor(private readonly kv: KV = new IdbKV(), private readonly iterations = ITERATIONS) {
    super();
  }

  private changed() {
    this.dispatchEvent(new Event("change"));
  }

  /** Read whatever was kept on this device last time. */
  async init(): Promise<void> {
    let v: Vault | undefined;
    try {
      v = await this.kv.get();
    } catch {
      v = undefined;          // storage blocked (private mode, settings): stay in the tab
    }
    if (v?.encrypted) {
      this.mode = "device"; this.encrypted = true; this.locked = true; this.sealed = v.sealed;
    } else if (v) {
      this.mode = "device"; this.entries = v.entries;
    }
    this.changed();
  }

  private async persist(): Promise<void> {
    if (this.mode !== "device" || this.locked) return;
    if (this.encrypted && this.key && this.salt) {
      this.sealed = await seal(JSON.stringify(this.entries), this.key, this.salt);
      await this.kv.set({ version: 1, encrypted: true, sealed: this.sealed });
    } else {
      await this.kv.set({ version: 1, encrypted: false, entries: this.entries });
    }
  }

  async add(e: Omit<Entry, "id" | "t"> & Partial<Pick<Entry, "t">>): Promise<Entry> {
    if (this.locked) throw new Error("Unlock your saved entries first.");
    const entry: Entry = { id: crypto.randomUUID(), t: e.t ?? Date.now(), mood: e.mood, energy: e.energy,
      themes: [...e.themes], note: e.note, ...(e.helped ? { helped: e.helped } : {}) };
    this.entries = [...this.entries, entry];
    await this.persist();
    this.changed();
    return entry;
  }

  /** Keep on this device, or go back to this tab only (which removes them from the device). */
  async setMode(mode: Mode): Promise<void> {
    if (mode === this.mode) return;
    if (this.locked) throw new Error("Unlock your saved entries first.");
    if (this.parked) throw new Error("Entries saved earlier are still locked on this device. Reload and unlock them, or delete everything to start again.");
    this.mode = mode;
    if (mode === "device") await this.persist();
    else {
      await this.kv.clear();
      this.encrypted = false; this.key = null; this.salt = null; this.sealed = null;
    }
    this.changed();
  }

  async setPassphrase(passphrase: string): Promise<void> {
    if (this.parked) throw new Error("Entries saved earlier are still locked on this device. Reload and unlock them, or delete everything to start again.");
    if (passphrase.length < 8) throw new Error("Use at least 8 characters.");
    this.salt = newSalt();
    this.key = await deriveKey(passphrase, this.salt, this.iterations);
    this.encrypted = true;
    if (this.mode !== "device") this.mode = "device";
    await this.persist();
    this.changed();
  }

  async removePassphrase(): Promise<void> {
    if (this.locked) throw new Error("Unlock your saved entries first.");
    this.encrypted = false; this.key = null; this.salt = null; this.sealed = null;
    await this.persist();
    this.changed();
  }

  /** Forget the key and the decrypted entries; they stay encrypted on the device. */
  lock(): void {
    if (!this.encrypted) return;
    this.key = null; this.entries = []; this.locked = true;
    this.changed();
  }

  async unlock(passphrase: string): Promise<void> {
    if (!this.sealed) return;
    const salt = saltOf(this.sealed);
    const key = await deriveKey(passphrase, salt, this.iterations);
    const plain = await open(this.sealed, key);          // throws WrongPassphrase
    this.entries = JSON.parse(plain) as Entry[];
    this.key = key; this.salt = salt; this.locked = false;
    this.changed();
  }

  /** Leave saved entries locked and use this tab only, without deleting anything. */
  continueInTab(): void {
    if (!this.locked) return;
    this.locked = false; this.parked = true; this.entries = []; this.mode = "tab"; this.encrypted = false;
    this.key = null; this.salt = null;          // `sealed` stays: nothing is written over it
    this.changed();
  }

  async deleteAll(): Promise<void> {
    this.entries = [];
    this.key = null; this.salt = null; this.sealed = null;
    this.encrypted = false; this.locked = false; this.parked = false; this.mode = "tab";
    try { await this.kv.clear(); } catch { /* nothing stored */ }
    this.changed();
  }

  /** Plain text, for pasting to a GP or therapist. */
  exportText(): string {
    return this.entries.map((d) => [
      new Date(d.t).toLocaleString("en-GB"),
      `Mood: ${d.mood !== null ? MOODS[d.mood] : "-"}   Energy: ${d.energy !== null ? ENERGY[d.energy] : "-"}`,
      `On my mind: ${d.themes.map(themeLabel).join(", ") || "-"}`,
      ...(d.note ? [`Note: ${d.note}`] : []),
      ...(d.helped ? [`Helped: ${d.helped}`] : []),
    ].join("\n")).join("\n\n");
  }

  exportJSON(): string {
    return JSON.stringify({ app: "Steady Space", exported_at: new Date().toISOString(), entries: this.entries }, null, 2);
  }
}

export { WrongPassphrase };
