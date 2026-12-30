import type { SupportContext } from "../data/support";
import { esc, prefersReducedMotion, q } from "../lib/html";
import { EMPTY_HINT, type NextStep } from "../lib/suggest";
import type { SsTool } from "./ss-tool";

const LEAD: Record<"crisis" | "unsafe", string> = {
  crisis: "You don't have to get through this on your own. Steady Space has stopped suggesting exercises, because talking to a person matters more right now. These services are there to listen, day or night:",
  unsafe: "Nobody should have to feel unsafe with someone. If someone might see your screen, use Quick exit at the top. These services can help you think through what to do, in your own time:",
};

/**
 * <ss-next-step>
 * Shows either one or two tools, or the people to contact. Set `.step`.
 * Call `.showHelp()` for the "Need help now?" view; `.closeHelp()` goes back.
 */
export class SsNextStep extends HTMLElement {
  private current: NextStep = { mode: "empty", hint: EMPTY_HINT };
  private key = "";
  private helpOpen = false;

  connectedCallback(): void {
    if (!this.firstElementChild) {
      this.innerHTML = `<section class="card next" aria-labelledby="next-title">
        <h3 id="next-title" tabindex="-1">A gentle next step</h3>
        <p class="hint"></p>
        <div class="body"></div>
      </section>`;
    }
    this.draw(true);
  }

  set step(s: NextStep) {
    this.current = s;
    this.helpOpen = false;
    this.draw();
  }
  get step(): NextStep {
    return this.current;
  }

  /** Whatever the "Notice what helped" tool holds. */
  get helped(): string {
    return (this.querySelector<SsTool>('ss-tool[tool="notice"]'))?.helped ?? "";
  }

  showHelp(): void {
    this.helpOpen = true;
    this.draw(true);
    const title = q(this, "#next-title");
    title.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    title.focus({ preventScroll: true });
  }

  closeHelp(): void {
    this.helpOpen = false;
    this.draw(true);
  }

  private supportPanel(context: SupportContext, heading: string, lead: string, extra = ""): string {
    return `<div class="support" role="region" aria-label="People who can help">
      <h4>${esc(heading)}</h4>
      <p>${esc(lead)}</p>
      <ss-support context="${context}"></ss-support>
      ${extra}
    </div>`;
  }

  /** Re-render only when what's shown actually changes, so typing doesn't reset a tool half way through. */
  private draw(force = false): void {
    if (!this.firstElementChild) return;
    const s = this.current;
    const key = this.helpOpen ? "help" : JSON.stringify(s);
    if (!force && key === this.key) return;
    this.key = key;
    const hint = q(this, ".hint");
    const body = q(this, ".body");
    this.querySelectorAll<SsTool>("ss-tool").forEach((t) => t.stopBreathing());

    if (this.helpOpen) {
      hint.textContent = "";
      body.innerHTML = this.supportPanel("general", "You don't have to wait until it's an emergency.",
        "These services are confidential and there to listen. Most are free.",
        `<div class="row"><button type="button" class="btn ghost" data-act="close">Back to my check-in</button></div>`);
      q(body, '[data-act="close"]').addEventListener("click", () => this.closeHelp());
      return;
    }
    if (s.mode === "empty") {
      hint.textContent = s.hint;
      body.innerHTML = "";
      return;
    }
    if (s.mode === "support") {
      hint.textContent = "";
      const text = LEAD[s.context === "unsafe" ? "unsafe" : "crisis"];
      const note = s.reason === "written"
        ? `<p class="small">This appeared because of something you wrote. If that isn't how things are, you can change your note and the suggestions will come back. Nothing you wrote has left this device.</p>`
        : `<p class="small">Thank you for saying so. If you can, tell someone you trust how you're feeling. Nothing here has left this device.</p>`;
      body.innerHTML = this.supportPanel(s.context, s.heading, text, note);
      return;
    }
    hint.textContent = s.hint;
    const support = s.support
      ? `<div class="support compact"><h4>If it gets too much</h4><ss-support context="${s.support}"></ss-support></div>`
      : "";
    body.innerHTML = s.tools.map((t) => `<ss-tool tool="${t}"></ss-tool>`).join("") + support;
  }
}
customElements.define("ss-next-step", SsNextStep);
