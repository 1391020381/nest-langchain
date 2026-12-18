/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow
 * One edge from a to b and one from a to c run b and c in the same superstep.
 */
import {
  END,
  ReducedValue,
  START,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";

// Zod 3.25 validates through Standard Schema. ReducedValue's type also asks
// for Standard JSON Schema, which this Zod build does not declare.
const list = z.array(z.string()).default(() => []) as never;

const State = new StateSchema({
  aggregate: new ReducedValue<string[], string[]>(list, {
    reducer: (current, next) => current.concat(next),
  }),
});

function add(label: string): GraphNode<typeof State> {
  return (state) => {
    console.log(`Adding "${label}" to ${JSON.stringify(state.aggregate)}`);
    return { aggregate: [label] };
  };
}

const graph = new StateGraph(State)
  .addNode("a", add("A"))
  .addNode("b", add("B"))
  .addNode("c", add("C"))
  .addNode("d", add("D"))
  .addEdge(START, "a")
  .addEdge("a", "b")
  .addEdge("a", "c")
  .addEdge("b", "d")
  .addEdge("c", "d")
  .addEdge("d", END)
  .compile();

const result = await graph.invoke({ aggregate: [] });
console.log(result);

const [first, ...rest] = result.aggregate;
const last = rest.at(-1);
const middle = rest.slice(0, -1).slice().sort().join(",");
if (first !== "A" || last !== "D" || middle !== "B,C") {
  throw new Error(
    `Expected A, then B and C, then D, got ${result.aggregate.join(",")}.`,
  );
}
