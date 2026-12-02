/**
 * 挂在循环上的自定义钩子。
 * ShowRedactedInput 和 TrimHistory 走 beforeModel。
 * ForceToolOrder 在每次模型调用前指定下一个工具，工具执行完才记入完成名单。
 */
import { RemoveMessage } from "@langchain/core/messages";
import { REMOVE_ALL_MESSAGES } from "@langchain/langgraph";
import { createMiddleware } from "langchain";
import { RECALL_THREAD } from "./messages";
import { completed, markDone, ran, rememberRedaction, threadOf, trimCut } from "./trace";

const PLAN_TOOLS = ["save_preference", "get_weather", "ask_researcher", "send_email", "TripPlan"];
const RECALL_TOOLS = ["get_preference", "TripPlan"];

function nextTool(threadId: string) {
  const queue = threadId === RECALL_THREAD ? RECALL_TOOLS : PLAN_TOOLS;
  return queue.find((name) => !completed(threadId).has(name));
}

export const showRedactedInput = createMiddleware({
  name: "ShowRedactedInput",
  beforeModel: (state) => {
    const human = [...state.messages].reverse().find((message) => message.type === "human");
    const text = typeof human?.content === "string" ? human.content : JSON.stringify(human?.content ?? "");
    rememberRedaction(text);
  },
});

export const trimHistory = createMiddleware({
  name: "TrimHistory",
  beforeModel: (state) => {
    const messages = state.messages;
    if (messages.length <= 8) return;
    const first = messages[0];
    if (!first) return;
    let kept: typeof messages | undefined;
    for (let start = 1; start < messages.length - 4; start += 1) {
      if (messages[start]?.type === "tool") continue;
      const next = [first, ...messages.slice(start)];
      if (next.length < messages.length) {
        kept = next;
        break;
      }
    }
    if (!kept) return;
    trimCut.from = messages.length;
    trimCut.to = kept.length;
    console.log(`[trim] ${messages.length} -> ${kept.length}`);
    return {
      messages: [new RemoveMessage({ id: REMOVE_ALL_MESSAGES }), ...kept],
    };
  },
});

export const forceToolOrder = createMiddleware({
  name: "ForceToolOrder",
  wrapModelCall: (request, handler) => {
    const threadId = threadOf(request.runtime.configurable?.thread_id);
    const next = nextTool(threadId);
    console.log(`[model] ${threadId} toolChoice=${next ?? "auto"}`);
    if (!next) return handler(request);
    return handler({
      ...request,
      toolChoice: { type: "function", function: { name: next } },
    });
  },
  wrapToolCall: async (request, handler) => {
    const result = await handler(request);
    const threadId = threadOf(request.runtime.configurable?.thread_id);
    markDone(threadId, request.toolCall.name);
    ran.push(request.toolCall.name);
    console.log(`[ran] ${request.toolCall.name}`);
    return result;
  },
});
