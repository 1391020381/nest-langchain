/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow
 * recursionLimit counts supersteps. Passing it raises GraphRecursionError.
 */
import {
  END,
  GraphRecursionError,
  ReducedValue,
  START,
  StateGraph,
  StateSchema,
  type ConditionalEdgeRouter,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";

const list = z.array(z.string()).default(() => []) as never;

const State = new StateSchema({
  aggregate: new ReducedValue<string[], string[]>(list, {
    reducer: (current, next) => current.concat(next),
  }),
});

function add(label: string): GraphNode<typeof State> {
  return (state) => {
    console.log(`Node ${label} sees ${JSON.stringify(state.aggregate)}`);
    return { aggregate: [label] };
  };
}

const route: ConditionalEdgeRouter<{
  InputSchema: typeof State;
  Nodes: "b";
}> = (state) => {
  if (state.aggregate.length < 7) return "b";
  return END;
};

const graph = new StateGraph(State)
  .addNode("a", add("A"))
  .addNode("b", add("B"))
  .addEdge(START, "a")
  .addConditionalEdges("a", route)
  .addEdge("b", "a")
  .compile();

let caught = false;
try {
  await graph.invoke({ aggregate: [] }, { recursionLimit: 4 });
} catch (error) {
  if (!(error instanceof GraphRecursionError)) throw error;
  caught = true;
  console.log("Recursion Error");
}

if (!caught) {
  throw new Error("Expected GraphRecursionError once recursionLimit is hit.");
}
