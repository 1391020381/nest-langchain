/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow
 * Fixed edges run step1, then step2, then step3.
 */
import {
  START,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const State = new StateSchema({
  value1: field(z.string()),
  value2: field(z.number()),
});

const step1: GraphNode<typeof State> = () => {
  return { value1: "a" };
};

const step2: GraphNode<typeof State> = (state) => {
  return { value1: `${state.value1} b` };
};

const step3: GraphNode<typeof State> = () => {
  return { value2: 10 };
};

const graph = new StateGraph(State)
  .addNode("step1", step1)
  .addNode("step2", step2)
  .addNode("step3", step3)
  .addEdge(START, "step1")
  .addEdge("step1", "step2")
  .addEdge("step2", "step3")
  .compile();

const result = await graph.invoke({ value1: "c" });
console.log(result);

if (result.value1 !== "a b" || result.value2 !== 10) {
  throw new Error(
    `Expected value1 "a b" and value2 10, got ${result.value1} and ${result.value2}.`,
  );
}
