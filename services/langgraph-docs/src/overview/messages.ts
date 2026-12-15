/**
 * https://docs.langchain.com/oss/javascript/langgraph/overview
 * Same graph as graph-api. State is MessagesValue, and the node returns one AI message.
 */
import {
  END,
  START,
  StateGraph,
  StateSchema,
  MessagesValue,
  type GraphNode,
} from "@langchain/langgraph";

const State = new StateSchema({
  messages: MessagesValue,
});

const mockLlm: GraphNode<typeof State> = (state) => {
  return { messages: [{ role: "ai", content: "hello world" }] };
};

const graph = new StateGraph(State)
  .addNode("mock_llm", mockLlm)
  .addEdge(START, "mock_llm")
  .addEdge("mock_llm", END)
  .compile();

const result = await graph.invoke({
  messages: [{ role: "user", content: "hi!" }],
});

for (const message of result.messages) {
  const text =
    typeof message.content === "string"
      ? message.content
      : JSON.stringify(message.content);
  console.log(`[${message.type}] ${text}`);
}
