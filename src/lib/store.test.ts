import { IdbKV, Store, WrongPassphrase } from "./store";

let n = 0;
const fresh = () => new Store(new IdbKV(`test-${++n}`), 1000);   // low PBKDF2 cost for speed in tests

const entry = (note = "walked the dog") => ({ mood: 3, energy: 2, themes: ["proud"], note, helped: "fresh air" });

test("tab mode keeps nothing on the device", async () => {
  const kv = new IdbKV(`test-${++n}`);
  const s = new Store(kv, 1000);
  await s.init();
  await s.add(entry());
  expect(s.entries).toHaveLength(1);
  expect(await kv.get()).toBeUndefined();
});

test("device mode survives a reload; going back to tab mode removes it", async () => {
  const kv = new IdbKV(`test-${++n}`);
  const a = new Store(kv, 1000);
  await a.init();
  await a.add(entry());
  await a.setMode("device");
  const b = new Store(kv, 1000);
  await b.init();
  expect(b.mode).toBe("device");
  expect(b.entries[0]?.note).toBe("walked the dog");
  await b.setMode("tab");
  expect(await kv.get()).toBeUndefined();
});

test("a passphrase encrypts what's stored; the right one unlocks, a wrong one doesn't", async () => {
  const kv = new IdbKV(`test-${++n}`);
  const a = new Store(kv, 1000);
  await a.init();
  await a.add(entry("private words"));
  await a.setPassphrase("correct horse");
  const raw = JSON.stringify(await kv.get());
  expect(raw).not.toContain("private words");             // ciphertext only
  const b = new Store(kv, 1000);
  await b.init();
  expect(b.locked).toBe(true);
  expect(b.entries).toEqual([]);
  await expect(b.unlock("wrong horse")).rejects.toBeInstanceOf(WrongPassphrase);
  await b.unlock("correct horse");
  expect(b.entries[0]?.note).toBe("private words");
  await b.add(entry("second"));
  const c = new Store(kv, 1000);
  await c.init();
  await c.unlock("correct horse");
  expect(c.entries.map((e) => e.note)).toEqual(["private words", "second"]);
});

test("short passphrases are refused", async () => {
  const s = fresh();
  await s.init();
  await expect(s.setPassphrase("short")).rejects.toThrow(/8 characters/);
});

test("locking forgets the entries in memory", async () => {
  const s = fresh();
  await s.init();
  await s.add(entry());
  await s.setPassphrase("a long passphrase");
  s.lock();
  expect(s.locked).toBe(true);
  expect(s.entries).toEqual([]);
  await expect(s.add(entry())).rejects.toThrow(/Unlock/);
});

test("delete everything clears memory and the device", async () => {
  const kv = new IdbKV(`test-${++n}`);
  const s = new Store(kv, 1000);
  await s.init();
  await s.add(entry());
  await s.setPassphrase("a long passphrase");
  await s.deleteAll();
  expect(s.entries).toEqual([]);
  expect(s.mode).toBe("tab");
  expect(await kv.get()).toBeUndefined();
});

test("export as text for a GP or therapist", async () => {
  const s = fresh();
  await s.init();
  await s.add({ ...entry(), t: Date.UTC(2026, 11, 27, 9, 0) });
  const txt = s.exportText();
  expect(txt).toContain("Mood: Okay");
  expect(txt).toContain("On my mind: Proud of something");
  expect(txt).toContain("Helped: fresh air");
  expect(JSON.parse(s.exportJSON()).entries).toHaveLength(1);
});

test("using the tab only while locked never overwrites the encrypted entries", async () => {
  const kv = new IdbKV(`test-${++n}`);
  const a = new Store(kv, 1000);
  await a.init();
  await a.add(entry("kept safe"));
  await a.setPassphrase("a long passphrase");
  const b = new Store(kv, 1000);
  await b.init();
  b.continueInTab();
  await b.add(entry("tab only"));
  await expect(b.setMode("device")).rejects.toThrow(/still locked/);
  await expect(b.setPassphrase("another passphrase")).rejects.toThrow(/still locked/);
  const c = new Store(kv, 1000);
  await c.init();
  await c.unlock("a long passphrase");
  expect(c.entries.map((e) => e.note)).toEqual(["kept safe"]);
});
