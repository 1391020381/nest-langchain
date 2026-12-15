/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * MessagesValue appends messages. llmCalls uses a reducer that adds.
 */
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import {
  END,
  START,
  MessagesValue,
  ReducedValue,
  StateGraph,
  StateSchema,
} from "@langchain/langgraph";
import { pathToFileURL } from "node:url";
import * as z from "zod";

// Zod 3.25 validates through Standard Schema. ReducedValue's type also asks
// for Standard JSON Schema, which this Zod build does not declare.
const count = z.number().default(0) as never;

export const MessagesState = new StateSchema({
  messages: MessagesValue,
  llmCalls: new ReducedValue<number, number>(count, {
    reducer: (current, next) => current + next,
  }),
});

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const graph = new StateGraph(MessagesState)
    .addNode("once", () => ({
      messages: [new AIMessage("one")],
      llmCalls: 1,
    }))
    .addNode("again", () => ({
      messages: [new AIMessage("two")],
      llmCalls: 1,
    }))
    .addEdge(START, "once")
    .addEdge("once", "again")
    .addEdge("again", END)
    .compile();

  const result = await graph.invoke({
    messages: [new HumanMessage("hi")],
  });

  for (const message of result.messages) {
    console.log(`[${message.type}]: ${message.text}`);
  }
  console.log(`llmCalls=${result.llmCalls}`);

  const text = result.messages.map((message) => message.text);
  if (result.llmCalls !== 2 || text.join(",") !== "hi,one,two") {
    throw new Error(
      `Expected messages hi,one,two and llmCalls 2, got ${text.join(",")} and ${result.llmCalls}.`,
    );
  }
}
