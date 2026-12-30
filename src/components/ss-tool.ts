import { TOOLS, type Tool, type ToolId } from "../data/tools";
import { esc, nextId, prefersReducedMotion, q } from "../lib/html";

const PHASES = ["Breathe in", "Hold", "Breathe out", "Hold"] as const;
const PHASE_MS = 4000;

/**
 * <ss-tool tool="grounding|urge|breathe|small|notice">
 * One coping tool. Keeps its own place (which step, whether breathing is running)
 * and stops any timer when it leaves the page.
 */
export class SsTool extends HTMLElement {
  private step = 0;
  private timer: number | null = null;
  private phase = 0;

  get tool(): Tool | undefined {
    return TOOLS[this.getAttribute("tool") as ToolId];
  }

  /** Text from "Notice what helped", saved with the check-in. */
  get helped(): string {
    return this.querySelector<HTMLTextAreaElement>("textarea")?.value.trim() ?? "";
  }

  connectedCallback(): void {
    if (!this.tool) return;
    this.render();
  }

  disconnectedCallback(): void {
    this.stopBreathing();
  }

  private render(): void {
    const t = this.tool!;
    const titleId = nextId("tool");
    let body = "";
    if (t.kind === "steps") {
      body = `
        <p class="step" aria-live="polite">${esc(t.steps[this.step])}</p>
        <div class="row">
          <button type="button" class="btn ghost" data-act="back" ${this.step === 0 ? "disabled" : ""}>Back</button>
          <button type="button" class="btn" data-act="next" ${this.step === t.steps.length - 1 ? "disabled" : ""}>Next</button>
          <span class="count">${this.step + 1} of ${t.steps.length}</span>
        </div>`;
    } else if (t.kind === "breath") {
      body = `
        <div class="breath" aria-live="polite">Ready when you are</div>
        <div class="row center"><button type="button" class="btn" data-act="breathe">Start breathing</button></div>`;
    } else if (t.kind === "pick") {
      const name = nextId("small");
      body = `<div class="choices">${t.options.map((o) =>
        `<label><input type="radio" name="${name}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</div>
        <p class="done" aria-live="polite"></p>`;
    } else {
      const id = nextId("helped");
      body = `<label class="sr" for="${id}">What helped today?</label>
        <textarea id="${id}" class="short" placeholder="What helped today, even a little? It's saved with your check-in."></textarea>`;
    }
    this.innerHTML = `<section class="tool" aria-labelledby="${titleId}">
      <h4 id="${titleId}">${esc(t.title)}</h4>
      <p class="why">Why this: ${esc(t.why)}</p>
      ${body}
    </section>`;
    this.querySelectorAll<HTMLButtonElement>("[data-act]").forEach((b) => b.addEventListener("click", () => this.act(b.dataset.act!)));
    this.querySelectorAll<HTMLInputElement>("input[type=radio]").forEach((r) => r.addEventListener("change", () => {
      q(this, ".done").textContent = "Done is enough. You don't have to do anything else.";
    }));
  }

  private act(a: string): void {
    const t = this.tool!;
    if (t.kind === "steps" && (a === "next" || a === "back")) {
      this.step = Math.max(0, Math.min(t.steps.length - 1, this.step + (a === "next" ? 1 : -1)));
      this.render();
      q<HTMLButtonElement>(this, a === "next" && this.step < t.steps.length - 1 ? '[data-act="next"]' : '[data-act="back"]').focus();
    }
    if (a === "breathe") this.timer === null ? this.startBreathing() : this.stopBreathing();
  }

  private startBreathing(): void {
    const circle = q(this, ".breath");
    const btn = q<HTMLButtonElement>(this, '[data-act="breathe"]');
    circle.classList.toggle("still", prefersReducedMotion());   // text only, no growing circle
    this.phase = 0;
    const tick = () => {
      const p = this.phase % 4;
      circle.textContent = PHASES[p]!;
      circle.classList.toggle("in", p < 2);
      this.phase++;
    };
    tick();
    this.timer = window.setInterval(tick, PHASE_MS);
    btn.textContent = "Stop";
  }

  stopBreathing(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    const circle = this.querySelector(".breath");
    const btn = this.querySelector('[data-act="breathe"]');
    if (circle) { circle.classList.remove("in"); circle.textContent = "Ready when you are"; }
    if (btn) btn.textContent = "Start breathing";
  }
}
customElements.define("ss-tool", SsTool);
