import { ENERGY, MOODS, SAFETY_THEMES, THEMES } from "../data/checkin";
import { esc, q } from "../lib/html";
import type { CheckIn } from "../lib/suggest";

const choice = (type: "radio" | "checkbox", name: string, value: string | number, label: string) =>
  `<label><input type="${type}" name="${name}" value="${esc(value)}"><span>${esc(label)}</span></label>`;

/**
 * <ss-checkin>
 * Events:  checkin-change (detail: CheckIn) while the person fills it in
 *          checkin-save   (detail: CheckIn) when they press Save
 */
export class SsCheckin extends HTMLElement {
  private debounce: number | undefined;

  connectedCallback(): void {
    if (this.firstElementChild) return;
    this.innerHTML = `
      <form class="card checkin" novalidate>
        <h3>How are you, right now?</h3>
        <p class="hint">Every question is optional. Skip anything you'd rather not answer.</p>
        <fieldset><legend>Mood</legend>
          <div class="choices">${MOODS.map((m, i) => choice("radio", "mood", i, m)).join("")}</div></fieldset>
        <fieldset><legend>Energy</legend>
          <div class="choices">${ENERGY.map((m, i) => choice("radio", "energy", i, m)).join("")}</div></fieldset>
        <fieldset><legend>What's on your mind? <span class="soft">(pick any)</span></legend>
          <div class="choices">${Object.entries(THEMES).map(([k, v]) => choice("checkbox", "theme", k, v)).join("")}</div></fieldset>
        <fieldset class="safety"><legend>Is any of this true right now? <span class="soft">(optional)</span></legend>
          <p class="hint">Choosing one shows people who can help, straight away. Nothing is sent anywhere.</p>
          <div class="choices">${Object.entries(SAFETY_THEMES).map(([k, v]) => choice("checkbox", "theme", k, v)).join("")}</div></fieldset>
        <label class="label" for="ss-note">Anything you want to put down? <span class="soft">(optional)</span></label>
        <textarea id="ss-note" name="note" placeholder="A few words is enough."></textarea>
        <div class="row actions">
          <button type="submit" class="btn">Save check-in</button>
          <span class="status" role="status" aria-live="polite"></span>
        </div>
      </form>`;
    const form = q<HTMLFormElement>(this, "form");
    form.addEventListener("change", () => this.emit("checkin-change"));
    form.addEventListener("input", (e) => {
      if ((e.target as HTMLElement).tagName !== "TEXTAREA") return;
      window.clearTimeout(this.debounce);
      this.debounce = window.setTimeout(() => this.emit("checkin-change"), 250);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      window.clearTimeout(this.debounce);
      this.emit("checkin-save");
    });
  }

  get value(): CheckIn {
    const form = q<HTMLFormElement>(this, "form");
    const picked = (name: string) => form.querySelector<HTMLInputElement>(`input[name=${name}]:checked`);
    const mood = picked("mood");
    const energy = picked("energy");
    return {
      mood: mood ? Number(mood.value) : null,
      energy: energy ? Number(energy.value) : null,
      themes: [...form.querySelectorAll<HTMLInputElement>("input[name=theme]:checked")].map((i) => i.value),
      note: q<HTMLTextAreaElement>(form, "textarea").value.trim(),
    };
  }

  set status(text: string) {
    q(this, ".status").textContent = text;
  }

  reset(): void {
    q<HTMLFormElement>(this, "form").reset();
    this.emit("checkin-change");
  }

  private emit(type: string): void {
    this.dispatchEvent(new CustomEvent<CheckIn>(type, { detail: this.value, bubbles: true }));
  }
}
customElements.define("ss-checkin", SsCheckin);
