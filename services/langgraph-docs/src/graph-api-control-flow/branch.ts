/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow
 * A conditional edge reads state and returns the next node, or several nodes.
 */
import {
  END,
  ReducedValue,
  START,
  StateGraph,
  StateSchema,
  type ConditionalEdgeRouter,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const list = z.array(z.string()).default(() => []) as never;

const State = new StateSchema({
  aggregate: new ReducedValue<string[], string[]>(list, {
    reducer: (current, next) => current.concat(next),
  }),
  which: field(z.string()),
});

const nodeA: GraphNode<typeof State> = (state) => {
  console.log(`Adding "A" to ${JSON.stringify(state.aggregate)}`);
  return { aggregate: ["A"], which: state.which };
};

function add(label: string): GraphNode<typeof State> {
  return (state) => {
    console.log(`Adding "${label}" to ${JSON.stringify(state.aggregate)}`);
    return { aggregate: [label] };
  };
}

const one: ConditionalEdgeRouter<{
  InputSchema: typeof State;
  Nodes: "b" | "c";
}> = (state) => {
  return state.which === "c" ? "c" : "b";
};

const many: ConditionalEdgeRouter<{
  InputSchema: typeof State;
  Nodes: "b" | "c" | "d";
}> = (state) => {
  if (state.which === "cd") return ["c", "d"];
  return ["b", "c"];
};

const single = new StateGraph(State)
  .addNode("a", nodeA)
  .addNode("b", add("B"))
  .addNode("c", add("C"))
  .addEdge(START, "a")
  .addConditionalEdges("a", one)
  .addEdge("b", END)
  .addEdge("c", END)
  .compile();

const singleResult = await single.invoke({ aggregate: [], which: "c" });
console.log("one", singleResult);

const multi = new StateGraph(State)
  .addNode("a", nodeA)
  .addNode("b", add("B"))
  .addNode("c", add("C"))
  .addNode("d", add("D"))
  .addEdge(START, "a")
  .addConditionalEdges("a", many)
  .addEdge("b", END)
  .addEdge("c", END)
  .addEdge("d", END)
  .compile();

const multiResult = await multi.invoke({ aggregate: [], which: "cd" });
console.log("many", multiResult);

if (singleResult.aggregate.join(",") !== "A,C" || singleResult.which !== "c") {
  throw new Error(
    `Expected route c and aggregate A,C, got ${singleResult.which} and ${singleResult.aggregate.join(",")}.`,
  );
}

const chosen = multiResult.aggregate.slice(1).slice().sort().join(",");
if (multiResult.aggregate[0] !== "A" || chosen !== "C,D") {
  throw new Error(
    `Expected routes c and d, got ${multiResult.aggregate.join(",")}.`,
  );
}
