/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-send-command
 * A node inside a subgraph can update the parent and goto a parent node.
 */
import {
  Command,
  ReducedValue,
  START,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const text = z.string().default("") as never;

const State = new StateSchema({
  foo: new ReducedValue<string, string>(text, {
    reducer: (current, next) => current + next,
  }),
  choice: field(z.string()),
});

const nodeA: GraphNode<{
  InputSchema: typeof State;
  Nodes: "nodeB" | "nodeC";
}> = (state) => {
  const goto = state.choice === "b" ? "nodeB" : "nodeC";
  console.log(`Called A, goto ${goto}`);
  return new Command({
    update: { foo: state.choice },
    goto,
    graph: Command.PARENT,
  });
};

const subgraph = new StateGraph(State)
  .addNode("nodeA", nodeA)
  .addEdge(START, "nodeA")
  .compile();

const nodeB: GraphNode<typeof State> = () => {
  console.log("Called B");
  return { foo: "b" };
};

const nodeC: GraphNode<typeof State> = () => {
  console.log("Called C");
  return { foo: "c" };
};

const graph = new StateGraph(State)
  .addNode("subgraph", subgraph, { ends: ["nodeB", "nodeC"] })
  .addNode("nodeB", nodeB)
  .addNode("nodeC", nodeC)
  .addEdge(START, "subgraph")
  .compile();

const toB = await graph.invoke({ foo: "", choice: "b" });
const toC = await graph.invoke({ foo: "", choice: "c" });
console.log("toB", toB);
console.log("toC", toC);

if (toB.foo !== "bb" || toC.foo !== "cc") {
  throw new Error(`Expected bb and cc, got ${toB.foo} and ${toC.foo}.`);
}
