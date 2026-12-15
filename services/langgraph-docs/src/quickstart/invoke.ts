/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * Run the compiled calculator. "Add 3 and 4." returns a tool result of 7.
 */
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { agent } from "./loop";

const result = await agent.invoke({
  messages: [new HumanMessage("Add 3 and 4.")],
});

for (const message of result.messages) {
  console.log(`[${message.type}]: ${message.text}`);
  if (AIMessage.isInstance(message)) {
    for (const call of message.tool_calls ?? []) {
      console.log(`[call] ${call.name} ${JSON.stringify(call.args)}`);
    }
  }
}
console.log(`llmCalls=${result.llmCalls}`);

const toolText = result.messages
  .filter((message) => message.type === "tool")
  .map((message) => message.text.trim());
if (!toolText.includes("7")) {
  throw new Error(`Expected a tool result of 7, got ${toolText.join(", ") || "(none)"}.`);
}
