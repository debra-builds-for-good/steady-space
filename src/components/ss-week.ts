import { MOODS, themeLabel } from "../data/checkin";
import { esc } from "../lib/html";
import { EXAMPLE_WEEK, reflection } from "../lib/reflect";
import type { Entry } from "../lib/store";

/** <ss-week> Set `.entries`. The last seven check-ins as words, and a gentle reflection. */
export class SsWeek extends HTMLElement {
  private list: Entry[] = [];

  set entries(e: Entry[]) {
    this.list = e;
    this.render();
  }

  connectedCallback(): void {
    this.render();
  }

  private render(): void {
    const real = this.list.length > 0;
    const data = real ? this.list.slice(-7) : EXAMPLE_WEEK;
    const hint = real
      ? `${data.length > 1 ? `Your last ${data.length} check-ins.` : "Your latest check-in."} Only you can see this.`
      : "An example week, so you can see how it works. Your own check-ins replace it as you add them.";
    const days = data.map((d, i) => {
      const label = "t" in d
        ? new Date(d.t).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })
        : d.day;
      return `<li class="day${real && i === data.length - 1 ? " latest" : ""}">
        <b>${esc(label)}</b>
        <span class="mood">${d.mood !== null ? esc(MOODS[d.mood]) : "Skipped"}</span>
        ${d.themes.length ? `<span class="t">${esc(d.themes.map(themeLabel).join(", "))}</span>` : ""}
        ${d.helped ? `<span class="t helped">Helped: ${esc(d.helped)}</span>` : ""}
      </li>`;
    }).join("");
    this.innerHTML = `<section class="card" aria-labelledby="week-title">
      <h3 id="week-title">Your week</h3>
      <p class="hint">${esc(hint)}</p>
      <ol class="week">${days}</ol>
      <p class="reflect"><strong>Reflection${real ? "" : " (example)"}:</strong> ${esc(reflection(data))}</p>
    </section>`;
  }
}
customElements.define("ss-week", SsWeek);
