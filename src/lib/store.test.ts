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

