/**
 * stream 不是 createAgent 的构造参数。
 * updates 看每步增量，custom 看工具 writer，values 留下最终的 structuredResponse。
 * 同一次暂停会同时出现在 updates 和 values 里，只记第一条。
 */
import { agent } from "./agent";
import { useThread } from "./trace";

export type ChatMessage = {
  type?: string;
  name?: string;
  text?: string;
  content?: unknown;
};

export type StreamTrace = {
  paused?: { name: string; args: Record<string, unknown> };
  custom: string[];
  structured?: unknown;
  messages: ChatMessage[];
};

export function textOf(message: ChatMessage) {
  if (typeof message.text === "string" && message.text.length > 0) return message.text;
  if (typeof message.content === "string") return message.content;
  return JSON.stringify(message.content ?? "");
}

export function findToolText(messages: ChatMessage[], name: string) {
  const message = [...messages].reverse().find((item) => item.type === "tool" && item.name === name);
  return message ? textOf(message) : "";
}

function readPause(chunk: unknown): StreamTrace["paused"] | undefined {
  if (!chunk || typeof chunk !== "object" || !("__interrupt__" in chunk)) return undefined;
  const interrupts = (chunk as { __interrupt__?: unknown[] }).__interrupt__;
  if (!Array.isArray(interrupts)) return undefined;
  for (const item of interrupts) {
    const value = item && typeof item === "object" && "value" in item ? item.value : item;
    if (!value || typeof value !== "object" || !("actionRequests" in value)) continue;
    const action = (value as { actionRequests?: Array<{ name?: string; args?: Record<string, unknown> }> }).actionRequests?.[0];
    if (action?.name) return { name: action.name, args: action.args ?? {} };
  }
  return undefined;
}

function streamEvent(event: unknown): { mode: string; chunk: unknown } | undefined {
  if (!Array.isArray(event)) return undefined;
  if (typeof event[0] === "string") return { mode: event[0], chunk: event[1] };
  if (Array.isArray(event[0]) && typeof event[1] === "string") return { mode: event[1], chunk: event[2] };
  return undefined;
}

export async function runStream(input: unknown, threadId: string): Promise<StreamTrace> {
  useThread(threadId);
  const trace: StreamTrace = { custom: [], messages: [] };
  for await (const event of await agent.stream(input as never, {
    configurable: { thread_id: threadId },
    // 每个 beforeModel / afterModel 都占一步，限额要盖住整段工具循环。
    recursionLimit: 48,
    streamMode: ["updates", "custom", "values"],
  })) {
    const parsed = streamEvent(event);
    if (!parsed) continue;
    const pause = readPause(parsed.chunk);
    if (pause) {
      if (!trace.paused) {
        trace.paused = pause;
        console.log(`[paused] ${pause.name} ${JSON.stringify(pause.args)}`);
      }
      continue;
    }
    if (parsed.mode === "custom") {
      const line = typeof parsed.chunk === "string" ? parsed.chunk : JSON.stringify(parsed.chunk);
      trace.custom.push(line);
      console.log(`[custom] ${line}`);
    } else if (parsed.mode === "values" && parsed.chunk && typeof parsed.chunk === "object") {
      const values = parsed.chunk as { structuredResponse?: unknown; messages?: ChatMessage[] };
      if (values.structuredResponse) trace.structured = values.structuredResponse;
      if (Array.isArray(values.messages)) trace.messages = values.messages;
    }
  }
  return trace;
}
