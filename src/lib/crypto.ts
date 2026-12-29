/**
 * Optional passphrase encryption for entries kept on the device.
 * AES-GCM 256 with a key derived by PBKDF2-SHA-256 (600,000 iterations, random
 * 16-byte salt). The passphrase and the key are never stored: forget the
 * passphrase and the entries cannot be recovered. Uses only the browser's Web
 * Crypto API.
 */
export const ITERATIONS = 600_000;

