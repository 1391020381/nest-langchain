/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow
 * b returns to a. The conditional edge stops the loop at END.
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

const result = await graph.invoke({ aggregate: [] });
console.log(result);

if (result.aggregate.join(",") !== "A,B,A,B,A,B,A") {
  throw new Error(
    `Expected A,B,A,B,A,B,A, got ${result.aggregate.join(",")}.`,
  );
}
