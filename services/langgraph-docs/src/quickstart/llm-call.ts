/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * llmCall reads messages, calls the model, and appends the reply.
 */
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import {
  END,
  START,
  StateGraph,
  type GraphNode,
} from "@langchain/langgraph";
import { pathToFileURL } from "node:url";
import { arithmeticSystem, modelWithTools } from "./tools";
import { MessagesState } from "./state";

export const llmCall: GraphNode<typeof MessagesState> = async (state) => {
  const model = await modelWithTools();
  const response = await model.invoke([
    new SystemMessage(arithmeticSystem),
    ...state.messages,
  ]);
  return {
    messages: [response],
    llmCalls: 1,
  };
};

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const graph = new StateGraph(MessagesState)
    .addNode("llmCall", llmCall)
    .addEdge(START, "llmCall")
    .addEdge("llmCall", END)
    .compile();

  const result = await graph.invoke({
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

  const last = result.messages.at(-1);
  if (result.llmCalls !== 1 || !last || !AIMessage.isInstance(last)) {
    throw new Error("llmCall did not append one AI reply.");
  }
}
