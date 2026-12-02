/**
 * 工具是模型能执行的动作，返回的字符串会变成 ToolMessage。
 * save / get 自己读写 store。get_weather 用 writer 推一条自定义进度。
 * researcher 是带 name 的子代理，ask_researcher 负责调用它。
 */
import { createAgent, tool, type ToolRuntime } from "langchain";
import * as z from "zod";
import { model, store } from "./memory";

export const savePreference = tool(
  async ({ user_id, transport }) => {
    await store.put(["users"], user_id, { transport });
    console.log(`[put] ${user_id} transport=${transport}`);
    return `transport=${transport}`;
  },
  {
    name: "save_preference",
    description: "Save transport for a user_id. Use user_id ada and transport rail.",
    schema: z.object({
      user_id: z.string(),
      transport: z.string(),
    }),
  },
);

export const getPreference = tool(
  async ({ user_id }) => {
    const item = await store.get(["users"], user_id);
    const transport = (item?.value as { transport?: string } | undefined)?.transport;
    console.log(`[get] ${user_id} transport=${transport ?? "missing"}`);
    return transport ? `transport=${transport}` : "No preference stored.";
  },
  {
    name: "get_preference",
    description: "Read the stored transport for a user_id.",
    schema: z.object({ user_id: z.string() }),
  },
);

export const getWeather = tool(
  ({ city }, runtime: ToolRuntime) => {
    runtime.writer?.(`Looking up weather: ${city}`);
    return `Sunny, 22C in ${city}.`;
  },
  {
    name: "get_weather",
    description: "Get the weather for a city.",
    schema: z.object({
      city: z.string().describe("The city to look up. Use Shanghai."),
    }),
  },
);

const researcher = createAgent({
  model,
  tools: [],
  name: "researcher",
  systemPrompt: "Answer in one short sentence.",
});

export const askResearcher = tool(
  async ({ question }) => {
    console.log("[child] researcher");
    const result = await researcher.invoke(
      { messages: [{ role: "user", content: question }] },
      { recursionLimit: 4 },
    );
    const answer = result.messages.at(-1)?.text ?? "";
    console.log(`[child] ${answer}`);
    return answer || "No note.";
  },
  {
    name: "ask_researcher",
    description: "Ask the researcher for one sentence about a city.",
    schema: z.object({ question: z.string() }),
  },
);

export const sendEmail = tool(
  ({ to, note }) => `Sent the note to ${to}: ${note}`,
  {
    name: "send_email",
    description: "Send a short email. The recipient in this case is boss.",
    schema: z.object({
      to: z.string(),
      note: z.string(),
    }),
  },
);
