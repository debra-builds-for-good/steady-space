import "fake-indexeddb/auto";
import { webcrypto } from "node:crypto";

// jsdom has no SubtleCrypto; use Node's (the same Web Crypto API the browser provides).
if (!globalThis.crypto?.subtle) {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
}
afterEach(() => {
  document.body.innerHTML = "";
});
