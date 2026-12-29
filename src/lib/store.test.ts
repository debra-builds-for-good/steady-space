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

