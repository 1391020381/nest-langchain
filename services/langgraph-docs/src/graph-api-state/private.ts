/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * Private data passes between node1 and node2. invoke does not return it.
 */
import { END, START, StateGraph, StateSchema } from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const OverallState = new StateSchema({
  a: field(z.string()),
});

const Node2Input = new StateSchema({
  privateData: field(z.string()),
});

const node1 = (state: typeof OverallState.State) => {
  const output = { privateData: "set by node1" };
  console.log(
    `Entered node 'node1':\n\tInput: ${JSON.stringify(state)}.\n\tReturned: ${JSON.stringify(output)}`,
  );
  return output;
};

const node2 = (state: typeof Node2Input.State) => {
  const output = { a: "set by node2" };
  console.log(
    `Entered node 'node2':\n\tInput: ${JSON.stringify(state)}.\n\tReturned: ${JSON.stringify(output)}`,
  );
  return output;
};

const node3 = (state: typeof OverallState.State) => {
  const output = { a: "set by node3" };
  console.log(
    `Entered node 'node3':\n\tInput: ${JSON.stringify(state)}.\n\tReturned: ${JSON.stringify(output)}`,
  );
  return output;
};

const graph = new StateGraph(OverallState)
  .addNode("node1", node1)
  .addNode("node2", node2, { input: Node2Input })
  .addNode("node3", node3)
  .addEdge(START, "node1")
  .addEdge("node1", "node2")
  .addEdge("node2", "node3")
  .addEdge("node3", END)
  .compile();

const response = await graph.invoke({ a: "set at start" });
console.log(`\nOutput of graph invocation: ${JSON.stringify(response)}`);

if (response.a !== "set by node3" || "privateData" in response) {
  throw new Error(
    `Expected { a: set by node3 }, got ${JSON.stringify(response)}.`,
  );
}
