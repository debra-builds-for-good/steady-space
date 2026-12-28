/** Small coping tools. Each says why it was suggested, and every one can be ignored. */

export type ToolId = "grounding" | "urge" | "breathe" | "small" | "notice";

interface BaseTool {
  id: ToolId;
  title: string;
  for: string[];
  why: string;
}
export interface StepsTool extends BaseTool { kind: "steps"; steps: string[] }
export interface BreathTool extends BaseTool { kind: "breath" }
export interface PickTool extends BaseTool { kind: "pick"; options: string[] }
export interface ReflectTool extends BaseTool { kind: "reflect" }
export type Tool = StepsTool | BreathTool | PickTool | ReflectTool;

export const TOOLS: Record<ToolId, Tool> = {
  grounding: {
    id: "grounding", kind: "steps", title: "5-4-3-2-1 grounding", for: ["memories", "overwhelmed"],
    why: "you mentioned memories or feeling overwhelmed. Grounding brings attention back to the room you are in.",
    steps: [
      "Look around. Name 5 things you can see.",
      "Notice 4 things you can feel: your feet, the chair, your clothes.",
      "Listen for 3 things you can hear.",
      "Find 2 things you can smell, or 2 smells you like.",
      "Notice 1 thing you can taste, or take a sip of water.",
      "You are here, in this room, right now. Take one slow breath.",
    ],
  },
  urge: {
    id: "urge", kind: "steps", title: "Riding out an urge", for: ["cravings"],
    why: "you mentioned cravings. Urges usually rise, peak and pass, often within 20 to 30 minutes, even when they feel like they will last forever.",
    steps: [
      "Notice the urge without acting on it. You can just say: \u201cI am having an urge.\u201d",
      "Where do you feel it in your body? Describe it to yourself, like weather.",
      "Breathe slowly and imagine riding it like a wave, rising and then falling.",
      "Check in: is it the same, stronger or weaker than a minute ago?",
      "Do one thing with your hands for the next ten minutes: a drink, a walk, a message to someone.",
      "Whatever happens next, noticing the urge was a real step.",
    ],
  },
  breathe: {
    id: "breathe", kind: "breath", title: "Slow breathing", for: ["overwhelmed", "sleep", "low"],
    why: "slow, even breathing can calm a body that feels on edge. Breathe at whatever pace is comfortable.",
  },
  small: {
    id: "small", kind: "pick", title: "One small thing", for: ["low", "lonely"],
    why: "when mood is low, small actions often come before feeling better, not after. Pick one thing; done is enough.",
    options: [
      "Open a window or step outside for two minutes",
      "Drink a glass of water",
      "Send one message to someone, even just \u201chi\u201d",
      "Put on a song you used to like",
      "Have something small to eat",
      "Take a shower or wash your face",
    ],
  },
  notice: {
    id: "notice", kind: "reflect", title: "Notice what helped", for: ["proud"],
    why: "you said you are proud of something. Writing down what helped makes it easier to find again on a harder day.",
  },
};
