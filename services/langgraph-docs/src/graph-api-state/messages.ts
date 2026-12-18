/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * MessagesValue appends messages and accepts { role, content }.
 */
import { AIMessage } from "@langchain/core/messages";
import {
  END,
  MessagesValue,
  START,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const State = new StateSchema({
  messages: MessagesValue,
  extraField: field(z.number()),
});

const node: GraphNode<typeof State> = () => {
  return { messages: [new AIMessage("Hello!")], extraField: 10 };
};

const graph = new StateGraph(State)
  .addNode("node", node)
  .addEdge(START, "node")
  .addEdge("node", END)
  .compile();

const result = await graph.invoke({
  messages: [{ role: "user", content: "Hi" }],
  extraField: 0,
});

for (const message of result.messages) {
  console.log(`${message.type}: ${message.text}`);
}
console.log(`extraField=${result.extraField}`);

const text = result.messages.map((message) => message.text);
if (text.join(",") !== "Hi,Hello!" || result.extraField !== 10) {
  throw new Error(
    `Expected messages Hi,Hello! and extraField 10, got ${text.join(",")} and ${result.extraField}.`,
  );
}
