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

