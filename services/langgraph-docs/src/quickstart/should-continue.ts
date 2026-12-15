/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * Tool calls route to toolNode. Otherwise the graph ends.
 */
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { END, type ConditionalEdgeRouter } from "@langchain/langgraph";
import { pathToFileURL } from "node:url";
import { MessagesState } from "./state";

export const shouldContinue: ConditionalEdgeRouter<{
  InputSchema: typeof MessagesState;
  Nodes: "toolNode";
}> = (state) => {
  const lastMessage = state.messages.at(-1);

  if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
    return END;
  }

  if (lastMessage.tool_calls?.length) {
    return "toolNode";
  }

  return END;
};

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const withTool = {
    messages: [
      new AIMessage({
        content: "",
        tool_calls: [
          { id: "call_add", name: "add", args: { a: 3, b: 4 }, type: "tool_call" as const },
        ],
      }),
    ],
    llmCalls: 0,
  };
  const answer = {
    messages: [new AIMessage("The sum is 7.")],
    llmCalls: 1,
  };
  const human = {
    messages: [new HumanMessage("Add 3 and 4.")],
    llmCalls: 0,
  };

  const toolRoute = await shouldContinue(withTool, {});
  const answerRoute = await shouldContinue(answer, {});
  const humanRoute = await shouldContinue(human, {});
  console.log(`tool call -> ${toolRoute}`);
  console.log(`answer -> ${answerRoute}`);
  console.log(`human -> ${humanRoute}`);

  if (toolRoute !== "toolNode" || answerRoute !== END || humanRoute !== END) {
    throw new Error("Conditional edge routed to the wrong node.");
  }
}
