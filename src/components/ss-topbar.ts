import { q } from "../lib/html";
import type { Store } from "../lib/store";

export const EXIT_URL = "https://www.bbc.co.uk/weather";
const DOUBLE_ESC_MS = 600;

/** Leave at once: blank the page, then replace this entry in history so Back doesn't return here. */
export function quickExit(): void {
  document.title = "Weather";
  document.body.replaceChildren();
  window.location.replace(EXIT_URL);
}

/**
 * <ss-topbar> Where entries are kept, "Need help now?" and Quick exit.
 * Event: help-request. Pressing Escape twice quickly also exits.
 */
export class SsTopbar extends HTMLElement {
  private s: Store | null = null;
  private lastEsc = 0;
  private onKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    const now = performance.now();
    if (now - this.lastEsc < DOUBLE_ESC_MS) quickExit();
    this.lastEsc = now;
  };

  set store(s: Store) {
    this.s = s;
    s.addEventListener("change", () => this.status());
    this.status();
  }

  connectedCallback(): void {
    this.innerHTML = `<div class="topbar">
      <p class="state" role="status"></p>
      <div class="row">
        <button type="button" class="btn help" data-act="help">Need help now?</button>
        <button type="button" class="btn ghost" data-act="exit" title="Leaves this page straight away. You can also press Esc twice.">Quick exit</button>
      </div>
    </div>`;
    q(this, '[data-act="help"]').addEventListener("click", () => this.dispatchEvent(new CustomEvent("help-request", { bubbles: true })));
    q(this, '[data-act="exit"]').addEventListener("click", quickExit);
    document.addEventListener("keydown", this.onKey);
    this.status();
  }

  disconnectedCallback(): void {
    document.removeEventListener("keydown", this.onKey);
  }

  private status(): void {
    const el = this.querySelector(".state");
    const s = this.s;
    if (!el || !s) return;
    el.textContent = s.locked ? "Saved entries are locked on this device."
      : s.parked ? "This visit is kept in this tab only. Your locked entries are untouched."
      : s.mode === "device" ? `Entries are kept in this browser on this device${s.encrypted ? ", encrypted" : ""}. Never sent anywhere.`
      : "Entries are kept in this tab only. Close it and they're gone.";
  }
}
customElements.define("ss-topbar", SsTopbar);
