import { IdbKV, Store } from "../lib/store";
import { SsApp } from "./ss-app";
import type { SsCheckin } from "./ss-checkin";

let n = 0;
async function mount(): Promise<SsApp> {
  const app = new SsApp(new Store(new IdbKV(`ui-${++n}`), 1000));
  document.body.append(app);
  await app.store.init();
  return app;
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const pick = (root: ParentNode, name: string, value: string) => {
  const input = root.querySelector<HTMLInputElement>(`input[name=${name}][value="${value}"]`)!;
  input.checked = true;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};
const typeNote = async (app: SsApp, text: string) => {
  const t = app.querySelector<HTMLTextAreaElement>("#ss-note")!;
  t.value = text;
  t.dispatchEvent(new Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 300));
};
const nextText = (app: SsApp) => app.querySelector("ss-next-step")!.textContent!.replace(/\s+/g, " ");

test("every control has a label and the page starts with an invitation, not a suggestion", async () => {
  const app = await mount();
  for (const input of app.querySelectorAll("input, textarea")) {
    const labelled = input.closest("label") || app.querySelector(`label[for="${input.id}"]`);
    expect(labelled, (input as HTMLInputElement).name).toBeTruthy();
  }
  expect(nextText(app)).toContain("Pick how you're feeling");
  expect(app.querySelectorAll("ss-tool")).toHaveLength(0);
});

test("themes bring matching tools, each saying why", async () => {
  const app = await mount();
  pick(app, "theme", "memories");
  const tools = app.querySelectorAll("ss-tool");
  expect([...tools].map((t) => t.getAttribute("tool"))).toEqual(["grounding"]);
  expect(nextText(app)).toContain("Why this:");
});

test("stepping through a tool isn't reset by typing a note", async () => {
  const app = await mount();
  pick(app, "theme", "cravings");
  app.querySelector<HTMLButtonElement>('ss-tool [data-act="next"]')!.click();
  expect(app.querySelector(".count")!.textContent).toBe("2 of 6");
  await typeNote(app, "long day");
  expect(app.querySelector(".count")!.textContent).toBe("2 of 6");
});

test("choosing the safety option replaces suggestions with people to call", async () => {
  const app = await mount();
  pick(app, "theme", "sleep");
  pick(app, "theme", "harm_thoughts");
  expect(app.querySelectorAll("ss-tool")).toHaveLength(0);
  const links = [...app.querySelectorAll<HTMLAnchorElement>("ss-next-step a.service")].map((a) => a.getAttribute("href"));
  expect(links).toEqual(["tel:999", "tel:111", "tel:116123", "sms:85258?&body=SHOUT"]);
});

test("not feeling safe shows abuse helplines and the silent 999 option", async () => {
  const app = await mount();
  pick(app, "theme", "unsafe_person");
  const text = nextText(app);
  expect(text).toContain("0808 2000 247");
  expect(text).toContain("0808 801 0327");
  expect(text).toContain("press 55");
});

test("a note with crisis words stops suggestions, and says why", async () => {
  const app = await mount();
  pick(app, "mood", "2");
  await typeNote(app, "honestly i dont want to be here anymore");
  expect(app.querySelectorAll("ss-tool")).toHaveLength(0);
  expect(nextText(app)).toContain("because of something you wrote");
});

test("Really struggling keeps help visible next to the suggestions", async () => {
  const app = await mount();
  pick(app, "mood", "0");
  expect(app.querySelectorAll("ss-tool").length).toBeGreaterThan(0);
  expect(nextText(app)).toContain("If it gets too much");
  expect(nextText(app)).toContain("116 123");
});

test("Need help now? works at any time and goes back", async () => {
  const app = await mount();
  pick(app, "theme", "proud");
  app.querySelector<HTMLButtonElement>('[data-act="help"]')!.click();
  expect(nextText(app)).toContain("You don't have to wait until it's an emergency.");
  expect(nextText(app)).toContain("0300 123 6600");
  app.querySelector<HTMLButtonElement>('ss-next-step [data-act="close"]')!.click();
  expect(app.querySelector('ss-tool[tool="notice"]')).toBeTruthy();
});

test("saving a check-in adds it to the week, with what helped, and escapes what was written", async () => {
  const app = await mount();
  pick(app, "mood", "3");
  pick(app, "theme", "proud");
  app.querySelector<HTMLTextAreaElement>('ss-tool[tool="notice"] textarea')!.value = "<b>a walk</b>";
  app.querySelector<HTMLFormElement>("ss-checkin form")!.requestSubmit();
  await flush(); await flush();
  expect(app.store.entries).toHaveLength(1);
  expect(app.querySelector("ss-week")!.textContent).toContain("Helped: <b>a walk</b>");
  expect(app.querySelector("ss-week b b")).toBeNull();                 // shown as text, never as markup
  expect(app.querySelector("ss-checkin .status")!.textContent).toBe("Saved in this tab.");
  expect((app.querySelector("ss-checkin") as SsCheckin).value.mood).toBeNull(); // form cleared
});

test("an empty check-in isn't saved", async () => {
  const app = await mount();
  app.querySelector<HTMLFormElement>("ss-checkin form")!.requestSubmit();
  await flush();
  expect(app.store.entries).toHaveLength(0);
  expect(app.querySelector("ss-checkin .status")!.textContent).toContain("Nothing to save yet");
});

test("delete everything needs a second press", async () => {
  const app = await mount();
  await app.store.add({ mood: 2, energy: null, themes: [], note: "" });
  const del = () => app.querySelector<HTMLButtonElement>('ss-data [data-act="delete"]')!;
  del().click();
  expect(app.store.entries).toHaveLength(1);
  expect(del().textContent).toBe("Press again to delete");
  del().click();
  await flush(); await flush();
  expect(app.store.entries).toHaveLength(0);
});

test("locked entries ask for the passphrase before anything else", async () => {
  const kv = new IdbKV(`ui-${++n}`);
  const first = new Store(kv, 1000);
  await first.init();
  await first.add({ mood: 1, energy: null, themes: [], note: "secret" });
  await first.setPassphrase("a long passphrase");
  const app = new SsApp(new Store(kv, 1000));
  document.body.append(app);
  await app.store.init();
  const unlock = app.querySelector<HTMLElement>("ss-unlock")!;
  expect(unlock.hidden).toBe(false);
  expect(app.querySelector("ss-week")!.textContent).not.toContain("secret");
  unlock.querySelector<HTMLInputElement>("input")!.value = "a long passphrase";
  unlock.querySelector<HTMLFormElement>("form")!.requestSubmit();
  await new Promise((r) => setTimeout(r, 200));
  expect(unlock.hidden).toBe(true);
  expect(app.store.entries[0]?.note).toBe("secret");
});
