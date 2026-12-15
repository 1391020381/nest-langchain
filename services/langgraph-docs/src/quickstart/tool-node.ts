/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * toolNode runs tool calls on the last AI message and returns ToolMessages.
 */
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import {
  END,
  START,
  StateGraph,
  type GraphNode,
} from "@langchain/langgraph";
import { pathToFileURL } from "node:url";
import { MessagesState } from "./state";
import { toolsByName } from "./tools";

export const toolNode: GraphNode<typeof MessagesState> = async (state) => {
  const lastMessage = state.messages.at(-1);

  if (lastMessage == null || !AIMessage.isInstance(lastMessage)) {
    return { messages: [] };
  }

  const result: ToolMessage[] = [];
  for (const toolCall of lastMessage.tool_calls ?? []) {
    const selected = toolsByName[toolCall.name as keyof typeof toolsByName];
    if (!selected) {
      throw new Error(`Unknown tool ${toolCall.name}`);
    }
    const observation = await selected.invoke(toolCall);
    if (!ToolMessage.isInstance(observation)) {
      throw new Error(`Tool ${toolCall.name} did not return a ToolMessage.`);
    }
    result.push(observation);
  }

  return { messages: result };
};

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const graph = new StateGraph(MessagesState)
    .addNode("toolNode", toolNode)
    .addEdge(START, "toolNode")
    .addEdge("toolNode", END)
    .compile();

  const result = await graph.invoke({
    messages: [
      new HumanMessage("Add 3 and 4."),
      new AIMessage({
        content: "",
        tool_calls: [
          {
            id: "call_add",
            name: "add",
            args: { a: 3, b: 4 },
            type: "tool_call",
          },
        ],
      }),
    ],
  });

  for (const message of result.messages) {
    console.log(`[${message.type}]: ${message.text}`);
  }

  const toolMessage = result.messages.find((message) => message.type === "tool");
  if (!toolMessage || toolMessage.text.trim() !== "7") {
    throw new Error(`Expected a tool result of 7, got ${toolMessage?.text ?? "(none)"}.`);
  }
}
