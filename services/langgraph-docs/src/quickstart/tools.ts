/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * Calculator tools. bindTools lets the model emit tool calls.
 */
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { config } from "dotenv";
import { initChatModel } from "langchain";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as z from "zod";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function loadDocsEnv() {
  config({ path: resolve(packageRoot, ".env"), quiet: true });
}

const add = tool(({ a, b }) => a + b, {
  name: "add",
  description: "Add two numbers",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

const multiply = tool(({ a, b }) => a * b, {
  name: "multiply",
  description: "Multiply two numbers",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

const divide = tool(({ a, b }) => a / b, {
  name: "divide",
  description: "Divide two numbers",
  schema: z.object({
    a: z.number().describe("First number"),
    b: z.number().describe("Second number"),
  }),
});

export const toolsByName = {
  [add.name]: add,
  [multiply.name]: multiply,
  [divide.name]: divide,
};
export const tools = Object.values(toolsByName);

export const arithmeticSystem =
  "You are a helpful assistant tasked with performing arithmetic on a set of inputs.";

async function createBoundModel() {
  loadDocsEnv();
  const modelName = process.env.LANGCHAIN_MODEL?.trim();
  if (!modelName) {
    throw new Error(
      "Set LANGCHAIN_MODEL in services/langgraph-docs/.env (see .env.example).",
    );
  }

  const baseURL = process.env.OPENAI_BASE_URL?.trim();
  const usesOpenAi = !modelName.includes(":") || modelName.startsWith("openai:");
  const openAiCompatible = Boolean(baseURL) && usesOpenAi;

  const model = await initChatModel(
    openAiCompatible ? modelName.replace(/^openai:/, "") : modelName,
    {
      ...(openAiCompatible
        ? {
            modelProvider: "openai",
            apiKey: process.env.OPENAI_API_KEY,
            configuration: { baseURL },
          }
        : {}),
      temperature: 0,
      timeout: 120_000,
      maxRetries: 6,
    },
  );
  return model.bindTools(tools);
}

let pending: ReturnType<typeof createBoundModel> | undefined;

export function modelWithTools() {
  pending ??= createBoundModel();
  return pending;
}

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const model = await modelWithTools();
  const response = await model.invoke([
    new SystemMessage(arithmeticSystem),
    new HumanMessage("Add 3 and 4."),
  ]);
  if (!AIMessage.isInstance(response)) {
    throw new Error("Expected an AI message.");
  }
  if (response.text) console.log(`[ai]: ${response.text}`);
  const calls = response.tool_calls ?? [];
  if (calls.length === 0) {
    throw new Error(`Model returned no tool calls: ${response.text}`);
  }
  for (const call of calls) {
    console.log(`[call] ${call.name} ${JSON.stringify(call.args)}`);
  }
}
