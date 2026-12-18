/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-send-command
 * Command updates state and chooses the next node in the same return.
 * The official sample picks at random. This script passes the letter so the path can be checked.
 */
import {
  Command,
  START,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const State = new StateSchema({
  foo: field(z.string()),
});

const nodeA: GraphNode<{
  InputSchema: typeof State;
  Nodes: "nodeB" | "nodeC";
}> = (state) => {
  const goto = state.foo === "b" ? "nodeB" : "nodeC";
  console.log(`Called A, goto ${goto}`);
  return new Command({
    update: { foo: state.foo },
    goto,
  });
};

const nodeB: GraphNode<typeof State> = (state) => {
  console.log("Called B");
  return { foo: `${state.foo}b` };
};

const nodeC: GraphNode<typeof State> = (state) => {
  console.log("Called C");
  return { foo: `${state.foo}c` };
};

const graph = new StateGraph(State)
  .addNode("nodeA", nodeA, { ends: ["nodeB", "nodeC"] })
  .addNode("nodeB", nodeB)
  .addNode("nodeC", nodeC)
  .addEdge(START, "nodeA")
  .compile();

const toB = await graph.invoke({ foo: "b" });
const toC = await graph.invoke({ foo: "c" });
console.log("toB", toB);
console.log("toC", toC);

if (toB.foo !== "bb" || toC.foo !== "cc") {
  throw new Error(`Expected bb and cc, got ${toB.foo} and ${toC.foo}.`);
}
