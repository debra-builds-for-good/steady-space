import { esc, q } from "../lib/html";
import type { Store } from "../lib/store";

/**
 * <ss-data> Where entries are kept, passphrase, copy, download, delete.
 * Set `.store`; re-renders on the store's "change" event.
 */
export class SsData extends HTMLElement {
  private s: Store | null = null;
  private armed: number | null = null;     // delete needs a second press within 5 seconds
  private message = "";

  set store(s: Store) {
    this.s = s;
    s.addEventListener("change", () => this.render());
    this.render();
  }

  private say(text: string): void {
    this.message = text;
    const el = this.querySelector(".msg");
    if (el) el.textContent = text;
  }

  private async attempt(fn: () => Promise<void> | void, ok: string): Promise<void> {
    try {
      await fn();
      this.say(ok);
    } catch (e) {
      this.say(e instanceof Error ? e.message : "That didn't work. Nothing was changed.");
    }
  }

  private render(): void {
    const s = this.s;
    if (!s) return;
    const device = s.mode === "device";
    const lockedOut = s.locked || s.parked;
    const passphrase = !device ? "" : s.encrypted
      ? `<div class="pass">
          <p class="hint">Locked with your passphrase. Without it, nobody (including you) can read what's saved.</p>
          <div class="row">
            <button type="button" class="btn ghost" data-act="lock">Lock now</button>
            <button type="button" class="btn ghost" data-act="unencrypt">Remove passphrase</button>
          </div>
        </div>`
      : `<form class="pass" novalidate>
          <label class="label" for="ss-pass">Add a passphrase <span class="soft">(optional)</span></label>
          <p class="hint">Encrypts what's saved, so anyone using this browser can't read it. If you forget it, the entries can't be recovered.</p>
          <div class="row">
            <input id="ss-pass" type="password" autocomplete="new-password" minlength="8" placeholder="At least 8 characters">
            <button type="submit" class="btn ghost">Lock with passphrase</button>
          </div>
        </form>`;

    this.innerHTML = `<section class="card" aria-labelledby="data-title">
      <h3 id="data-title">Your data, your choice</h3>
      <p class="hint">Steady Space has no server and no account. These controls are the whole data policy.</p>
      <fieldset class="radio"><legend class="sr">Where entries are kept</legend>
        <label><input type="radio" name="ss-store" value="tab" ${device ? "" : "checked"} ${lockedOut ? "disabled" : ""}>
          <span>Only this tab<small>Gone when you close it. Nothing is written anywhere.</small></span></label>
        <label><input type="radio" name="ss-store" value="device" ${device ? "checked" : ""} ${lockedOut ? "disabled" : ""}>
          <span>Keep on this device<small>Saved in this browser only, so you can come back to it. Never sent anywhere.</small></span></label>
      </fieldset>
      ${passphrase}
      <div class="row">
        <button type="button" class="btn ghost" data-act="copy">Copy my entries</button>
        <button type="button" class="btn ghost" data-act="download">Download a copy</button>
        <button type="button" class="btn ghost danger" data-act="delete">${this.armed ? "Press again to delete" : "Delete everything"}</button>
      </div>
      <p class="hint msg" role="status" aria-live="polite">${esc(this.message)}</p>
    </section>`;

    this.querySelectorAll<HTMLInputElement>("input[name=ss-store]").forEach((r) => r.addEventListener("change", () => {
      const toDevice = r.value === "device";
      void this.attempt(() => s.setMode(toDevice ? "device" : "tab"), toDevice
        ? "Saved on this device. Switch back any time to remove them."
        : "Removed from this device. Entries now live only in this tab.");
    }));
    this.querySelector<HTMLFormElement>("form.pass")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = q<HTMLInputElement>(this, "#ss-pass");
      const value = input.value;
      input.value = "";
      void this.attempt(() => s.setPassphrase(value), "Encrypted. You'll need the passphrase next time you open Steady Space.");
    });
    this.querySelectorAll<HTMLButtonElement>("[data-act]").forEach((b) => b.addEventListener("click", () => this.act(b.dataset.act!)));
  }

  private act(a: string): void {
    const s = this.s!;
    if (a === "lock") { s.lock(); this.say("Locked. Enter your passphrase to see your entries again."); }
    if (a === "unencrypt") void this.attempt(() => s.removePassphrase(), "Passphrase removed. Entries are still kept on this device.");
    if (a === "copy") void this.copy();
    if (a === "download") this.download();
    if (a === "delete") {
      if (!this.armed) {
        this.armed = window.setTimeout(() => { this.armed = null; this.render(); }, 5000);
        this.render();
        q<HTMLButtonElement>(this, '[data-act="delete"]').focus();
        return;
      }
      window.clearTimeout(this.armed);
      this.armed = null;
      void this.attempt(() => s.deleteAll(), "Everything has been deleted, from this tab and this device.");
    }
  }

  private async copy(): Promise<void> {
    const s = this.s!;
    if (!s.entries.length) return this.say("No entries yet. Your own check-ins can be copied once you add some.");
    try {
      await navigator.clipboard.writeText(s.exportText());
      this.say("Copied. Paste it wherever you like, for example to share with a GP or therapist.");
    } catch {
      this.say("Your browser blocked copying. Try Download a copy instead.");
    }
  }

  private download(): void {
    const s = this.s!;
    if (!s.entries.length) return this.say("No entries yet. Your own check-ins can be downloaded once you add some.");
    const url = URL.createObjectURL(new Blob([s.exportText()], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `steady-space-${new Date().toISOString().slice(0, 10)}.txt` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.say("Downloaded as a text file. It isn't encrypted, so keep it somewhere private.");
  }
}
customElements.define("ss-data", SsData);
