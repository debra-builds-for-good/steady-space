import { q } from "../lib/html";
import { Store } from "../lib/store";
import { nextStep, type CheckIn } from "../lib/suggest";
import type { SsCheckin } from "./ss-checkin";
import type { SsData } from "./ss-data";
import type { SsNextStep } from "./ss-next-step";
import type { SsTopbar } from "./ss-topbar";
import type { SsUnlock } from "./ss-unlock";
import type { SsWeek } from "./ss-week";
import "./ss-checkin";
import "./ss-data";
import "./ss-next-step";
import "./ss-support";
import "./ss-tool";
import "./ss-topbar";
import "./ss-unlock";
import "./ss-week";

/** <ss-app> Wires the pieces to one Store. Every component talks to it through events and properties. */
export class SsApp extends HTMLElement {
  readonly store: Store;

  constructor(store?: Store) {
    super();
    this.store = store ?? new Store();
  }

  async connectedCallback(): Promise<void> {
    this.innerHTML = `
      <ss-topbar></ss-topbar>
      <ss-unlock hidden></ss-unlock>
      <div class="app">
        <ss-checkin></ss-checkin>
        <ss-next-step></ss-next-step>
      </div>
      <div class="lowerapp">
        <ss-week></ss-week>
        <ss-data></ss-data>
      </div>`;
    const topbar = q<SsTopbar>(this, "ss-topbar");
    const checkin = q<SsCheckin>(this, "ss-checkin");
    const next = q<SsNextStep>(this, "ss-next-step");
    const week = q<SsWeek>(this, "ss-week");
    for (const el of [topbar, q<SsUnlock>(this, "ss-unlock"), q<SsData>(this, "ss-data")]) el.store = this.store;
    this.store.addEventListener("change", () => { week.entries = this.store.entries; });

    this.addEventListener("checkin-change", (e) => { next.step = nextStep((e as CustomEvent<CheckIn>).detail); });
    this.addEventListener("help-request", () => next.showHelp());
    this.addEventListener("checkin-save", (e) => void this.save((e as CustomEvent<CheckIn>).detail, checkin, next));

    await this.store.init();
  }

  private async save(c: CheckIn, checkin: SsCheckin, next: SsNextStep): Promise<void> {
    if (c.mood === null && !c.themes.length && !c.note) {
      checkin.status = "Nothing to save yet. Every question is optional, but pick at least one.";
      return;
    }
    if (this.store.locked) {
      checkin.status = "Your saved entries are locked. Unlock them above, or choose to use this tab only.";
      return;
    }
    const helped = next.helped;
    try {
      await this.store.add({ ...c, ...(helped ? { helped } : {}) });
    } catch {
      checkin.status = "This browser wouldn't save it. Your check-in is still on screen.";
      return;
    }
    const where = this.store.mode === "device" ? "Saved on this device." : "Saved in this tab.";
    checkin.reset();
    checkin.status = where;
  }
}
customElements.define("ss-app", SsApp);
