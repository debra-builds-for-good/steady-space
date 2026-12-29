/**
 * Optional passphrase encryption for entries kept on the device.
 * AES-GCM 256 with a key derived by PBKDF2-SHA-256 (600,000 iterations, random
 * 16-byte salt). The passphrase and the key are never stored: forget the
 * passphrase and the entries cannot be recovered. Uses only the browser's Web
 * Crypto API.
 */
export const ITERATIONS = 600_000;

export interface Sealed {
  salt: string;   // base64
  iv: string;     // base64
  data: string;   // base64 ciphertext (includes the GCM tag)
}

const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
};
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function deriveKey(passphrase: string, salt: Uint8Array, iterations = ITERATIONS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function newSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(16));
}

export async function seal(plain: string, key: CryptoKey, salt: Uint8Array): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plain));
  return { salt: b64(salt), iv: b64(iv), data: b64(data) };
}

export class WrongPassphrase extends Error {
  constructor() {
    super("That passphrase doesn't open these entries.");
  }
}

export async function open(sealed: Sealed, key: CryptoKey): Promise<string> {
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(sealed.iv) }, key, unb64(sealed.data));
    return dec.decode(plain);
  } catch {
    throw new WrongPassphrase();   // GCM authentication fails on a wrong key
  }
}

export const saltOf = (sealed: Sealed): Uint8Array => unb64(sealed.salt);
