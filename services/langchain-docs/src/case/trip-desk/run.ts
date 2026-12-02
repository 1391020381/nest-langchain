/**
 * 规划线程跑到 send_email 时停住，等终端输入 approve 或 reject 后再继续。
 * 回忆线程换一个 thread_id，只通过 store 读出已经写下的偏好。
 */
import { Command } from "@langchain/langgraph";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { agent } from "./agent";
import { checkpointer, store } from "./memory";
import { EMAIL, PLAN_THREAD, RECALL_THREAD, USER_ID, USER_PLAN, USER_RECALL } from "./messages";
import { readPlan } from "./plan";
import { findToolText, runStream, type StreamTrace } from "./stream";
import { ran, redactedInput, trimCut, useThread } from "./trace";

type Decision = { type: "approve" } | { type: "reject"; message: string };

const STDIN_HINT = [
  "人工接入要从终端读入 approve 或 reject。",
  "bun run --filter 不会把键盘交给这个脚本。",
  "请在仓库根目录执行：bun services/langchain-docs/src/case/trip-desk.ts",
].join(" ");

function readLine(): Promise<string> {
  if (stdin.readableEnded) return Promise.reject(new Error(STDIN_HINT));
  const rl = createInterface({ input: stdin, output: stdout });
  return new Promise((resolve, reject) => {
    const finish = (value: string | Error) => {
      stdin.off("end", onEnd);
      rl.close();
      if (value instanceof Error) reject(value);
      else resolve(value);
    };
    const onEnd = () => finish(new Error(STDIN_HINT));
    rl.once("line", (line) => finish(line));
    stdin.once("end", onEnd);
  });
}

async function readDecision(paused: NonNullable<StreamTrace["paused"]>): Promise<Decision> {
  console.log("\n== 人工接入 ==");
  console.log(`${paused.name} 已暂停，邮件还没有发出。`);
  console.log(JSON.stringify(paused.args, null, 2));
  while (true) {
    console.log("输入 approve 发送，或 reject 拒绝：");
    const answer = (await readLine()).trim().toLowerCase();
    if (answer === "approve") return { type: "approve" };
    if (answer === "reject") return { type: "reject", message: "Do not send the email." };
    console.log("请输入 approve 或 reject。");
  }
}

export async function main() {
  console.log("== plan ==");
  const plan = await runStream(
    { messages: [{ role: "user", content: USER_PLAN }] },
    PLAN_THREAD,
  );
  const seenByModel = redactedInput();
  if (!seenByModel.includes("[REDACTED_EMAIL]") || seenByModel.includes(EMAIL)) {
    throw new Error(`Email was not redacted before the model call: ${seenByModel}`);
  }
  if (!plan.custom.some((line) => /Looking up weather:\s*shanghai/i.test(line))) {
    throw new Error(`get_weather did not write Shanghai progress (${plan.custom.join(" | ")})`);
  }
  if (plan.paused?.name !== "send_email") {
    throw new Error(`send_email did not pause (${plan.paused?.name ?? "none"})`);
  }

  const decision = await readDecision(plan.paused);
  console.log(`\n== resume:${decision.type} ==`);
  const resume = await runStream(
    new Command({ resume: { decisions: [decision] } }),
    PLAN_THREAD,
  );
  const sent = findToolText(resume.messages, "send_email");
  console.log(`[tool] ${sent}`);
  const planned = readPlan(resume.structured);
  console.log(`[plan] ${JSON.stringify(planned)}`);
  if (decision.type === "approve") {
    if (!sent.includes("Sent")) throw new Error(`send_email did not run after approve: ${sent}`);
    if (!planned.emailSent) throw new Error(`TripPlan did not record the sent email: ${JSON.stringify(planned)}`);
    if (!ran.includes("send_email")) throw new Error("send_email did not run");
  } else if (sent.includes("Sent") || planned.emailSent) {
    throw new Error(`send_email ran after reject: ${sent} ${JSON.stringify(planned)}`);
  }
  if (!/shanghai/i.test(planned.city) || !/rail/i.test(planned.transport)) {
    throw new Error(`TripPlan did not record the trip: ${JSON.stringify(planned)}`);
  }
  if (planned.weather.length === 0 || planned.note.length === 0) {
    throw new Error(`TripPlan is missing weather or note: ${JSON.stringify(planned)}`);
  }
  if (trimCut.from === 0 || trimCut.to >= trimCut.from) {
    throw new Error(`history was not trimmed (${trimCut.from} -> ${trimCut.to})`);
  }
  for (const name of ["save_preference", "get_weather", "ask_researcher"]) {
    if (!ran.includes(name)) throw new Error(`${name} did not run`);
  }

  const saved = await store.get(["users"], USER_ID);
  const storedTransport = (saved?.value as { transport?: string } | undefined)?.transport ?? "";
  console.log(`[store] ${USER_ID} transport=${storedTransport}`);
  if (!/rail/i.test(storedTransport)) {
    throw new Error(`store is missing the preference: ${storedTransport}`);
  }

  const tuple = await checkpointer.getTuple({ configurable: { thread_id: PLAN_THREAD } });
  const storedMessages = tuple?.checkpoint.channel_values.messages;
  console.log(`[checkpoint] ${PLAN_THREAD} messages=${Array.isArray(storedMessages) ? storedMessages.length : 0}`);

  console.log("\n== recall ==");
  useThread(RECALL_THREAD);
  const recall = await agent.invoke(
    { messages: [{ role: "user", content: USER_RECALL }] },
    { configurable: { thread_id: RECALL_THREAD }, recursionLimit: 24 },
  );
  const recalledTool = findToolText(recall.messages, "get_preference");
  const recalled = readPlan(recall.structuredResponse);
  console.log(`[tool] ${recalledTool}`);
  console.log(`[recall] ${JSON.stringify(recalled)}`);
  if (!/rail/i.test(recalledTool) || !/rail/i.test(recalled.transport) || recalled.emailSent) {
    throw new Error(`recall did not read the stored preference: ${recalledTool} ${JSON.stringify(recalled)}`);
  }
}
