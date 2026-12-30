import { readdirSync } from "node:fs";
import { defineConfig, type Plugin } from "vitest/config";

/**
 * Production-only additions:
 *  - a Content Security Policy that blocks every request to another origin, so
 *    "nothing leaves the device" is enforced by the browser, not just promised
 *  - a service worker that caches the built app for offline use
 */
function privacyAndOffline(): Plugin {
  let isBuild = false;
  return {
    name: "steady-space-privacy-offline",
    configResolved(c) {
      isBuild = c.command === "build";
    },
    transformIndexHtml(html) {
      if (!isBuild) return html;
      const csp = [
        "default-src 'self'",
        "connect-src 'self'",          // no fetch, XHR or beacon to any other site
        "img-src 'self' data:",
        "style-src 'self'",
        "script-src 'self'",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "manifest-src 'self'",
        "worker-src 'self'",
      ].join("; ");
      return html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
    generateBundle(_, bundle) {
      if (!isBuild) return;
      const files = ["./", "./index.html", ...Object.keys(bundle).map((f) => `./${f}`),
        ...readdirSync("public", { recursive: true, withFileTypes: true })
          .filter((d) => d.isFile() && d.name !== "sw.js")
          .map((d) => `./${`${d.parentPath ?? d.path}/${d.name}`.replace(/^public\/?/, "")}`)];
      const version = Date.now().toString(36);
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: `// Generated at build time: caches the app so it works offline. It never fetches anything from another site.
const CACHE = "steady-space-${version}";
const FILES = ${JSON.stringify([...new Set(files)])};
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(e.request).catch(() =>
      e.request.mode === "navigate" ? caches.match("./index.html", { ignoreVary: true }) : Response.error())),
  );
});
`,
      });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [privacyAndOffline()],
  server: { port: 5175, strictPort: true },
  preview: { port: 5175, strictPort: true },
  build: { target: "es2022", sourcemap: false },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    include: ["src/**/*.test.ts", "eval/**/*.test.ts"],
  },
});
