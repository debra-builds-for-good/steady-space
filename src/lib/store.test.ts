import { IdbKV, Store, WrongPassphrase } from "./store";

let n = 0;
const fresh = () => new Store(new IdbKV(`test-${++n}`), 1000);   // low PBKDF2 cost for speed in tests

const entry = (note = "walked the dog") => ({ mood: 3, energy: 2, themes: ["proud"], note, helped: "fresh air" });

