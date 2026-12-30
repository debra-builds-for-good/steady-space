import "./styles.css";
import "./components/ss-app";

// Offline support in the built app only. The service worker caches this app's own files and nothing else.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* offline mode is a bonus, never required */ });
  });
}
