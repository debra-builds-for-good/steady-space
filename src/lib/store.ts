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

