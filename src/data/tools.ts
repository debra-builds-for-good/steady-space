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

