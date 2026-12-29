import { nextStep, type CheckIn } from "./suggest";

const c = (over: Partial<CheckIn> = {}): CheckIn => ({ mood: null, energy: null, themes: [], note: "", ...over });

