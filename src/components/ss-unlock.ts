import { q } from "../lib/html";
import { WrongPassphrase, type Store } from "../lib/store";

/** <ss-unlock> Shown while saved entries are locked. Set `.store`. */
export class SsUnlock extends HTMLElement {
  private s: Store | null = null;

  set store(s: Store) {
    this.s = s;
    s.addEventListener("change", () => this.render());
    this.render();
  }

  private render(): void {
    const s = this.s;
    if (!s?.locked) {
      this.hidden = true;
      this.innerHTML = "";
      return;
    }
    if (!this.hidden && this.firstElementChild) return;
    this.hidden = false;
    this.innerHTML = `<form class="card unlock" novalidate aria-labelledby="unlock-title">
      <h3 id="unlock-title">Your saved entries are locked</h3>
      <p class="hint">Enter your passphrase to open them. It's checked here on this device; it isn't sent anywhere.</p>
      <div class="row">
        <label class="sr" for="ss-unlock-pass">Passphrase</label>
        <input id="ss-unlock-pass" type="password" autocomplete="current-password">
        <button type="submit" class="btn">Unlock</button>
        <button type="button" class="btn ghost" data-act="tab">Use this tab only for now</button>
      </div>
      <p class="hint msg" role="status" aria-live="polite"></p>
    </form>`;
    const form = q<HTMLFormElement>(this, "form");
    const msg = q(this, ".msg");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = q<HTMLInputElement>(this, "input");
      msg.textContent = "Opening...";
      try {
        await s.unlock(input.value);
      } catch (err) {
        msg.textContent = err instanceof WrongPassphrase ? err.message : "Couldn't open the saved entries.";
        input.select();
      }
    });
    q(this, '[data-act="tab"]').addEventListener("click", () => s.continueInTab());
  }
}
customElements.define("ss-unlock", SsUnlock);
