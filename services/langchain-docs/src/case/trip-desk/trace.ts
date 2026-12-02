/**
 * 同一次运行里，middleware 和 run 共用的记录。
 * 工具完成后才记入名单，发邮件在批准前不会被算作完成。
 */
import { PLAN_THREAD } from "./messages";

const doneByThread = new Map<string, Set<string>>();
let activeThread = PLAN_THREAD;
let seenByModel = "";

export const trimCut = { from: 0, to: 0 };
export const ran: string[] = [];

export function useThread(threadId: string) {
  activeThread = threadId;
}

export function threadOf(threadId: string | undefined) {
  return threadId && threadId.length > 0 ? threadId : activeThread;
}

export function markDone(threadId: string, name: string) {
  const done = doneByThread.get(threadId) ?? new Set<string>();
  done.add(name);
  doneByThread.set(threadId, done);
}

export function completed(threadId: string) {
  return doneByThread.get(threadId) ?? new Set<string>();
}

export function rememberRedaction(text: string) {
  if (seenByModel || !text.includes("[REDACTED_EMAIL]")) return;
  seenByModel = text;
  console.log(`[redact] ${text}`);
}

export function redactedInput() {
  return seenByModel;
}
