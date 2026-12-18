/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * Input and output schemas are narrower than the state nodes share.
 */
import {
  END,
  START,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const InputState = new StateSchema({
  question: field(z.string()),
});

const OutputState = new StateSchema({
  answer: field(z.string()),
});

const OverallState = new StateSchema({
  question: field(z.string()),
  answer: field(z.string()),
});

const answerNode: GraphNode<typeof OverallState> = (state) => {
  return { answer: "bye", question: state.question };
};

const graph = new StateGraph({
  input: InputState,
  output: OutputState,
  state: OverallState,
})
  .addNode("answerNode", answerNode)
  .addEdge(START, "answerNode")
  .addEdge("answerNode", END)
  .compile();

const result = await graph.invoke({ question: "hi" });
console.log(result);

const keys = Object.keys(result);
if (result.answer !== "bye" || keys.join(",") !== "answer") {
  throw new Error(
    `Expected { answer: bye }, got ${JSON.stringify(result)}.`,
  );
}
