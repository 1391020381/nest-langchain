/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow
 * Unequal branches. defer and a list-form edge both wait before running d.
 * Separate edges run d once for each branch that arrives.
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

const list = z.array(z.string()).default(() => []) as never;

const State = new StateSchema({
  aggregate: new ReducedValue<string[], string[]>(list, {
    reducer: (current, next) => current.concat(next),
  }),
});

function add(label: string): GraphNode<typeof State> {
  return (state) => {
    console.log(`${label} sees ${JSON.stringify(state.aggregate)}`);
    return { aggregate: [label] };
  };
}

function count(items: string[], label: string): number {
  return items.filter((item) => item === label).length;
}

const deferred = new StateGraph(State)
  .addNode("a", add("A"))
  .addNode("b", add("B"))
  .addNode("b_2", add("B_2"))
  .addNode("c", add("C"))
  .addNode("d", add("D"), { defer: true })
  .addEdge(START, "a")
  .addEdge("a", "b")
  .addEdge("a", "c")
  .addEdge("b", "b_2")
  .addEdge("b_2", "d")
  .addEdge("c", "d")
  .addEdge("d", END)
  .compile();

const deferredResult = await deferred.invoke({ aggregate: [] });
console.log("defer", deferredResult.aggregate);

const waited = new StateGraph(State)
  .addNode("a", add("A"))
  .addNode("b", add("B"))
  .addNode("b_2", add("B_2"))
  .addNode("c", add("C"))
  .addNode("d", add("D"))
  .addEdge(START, "a")
  .addEdge("a", "b")
  .addEdge("a", "c")
  .addEdge("b", "b_2")
  .addEdge(["b_2", "c"], "d")
  .addEdge("d", END)
  .compile();

const waitedResult = await waited.invoke({ aggregate: [] });
console.log("list edge", waitedResult.aggregate);

const separate = new StateGraph(State)
  .addNode("a", add("A"))
  .addNode("b", add("B"))
  .addNode("b_2", add("B_2"))
  .addNode("c", add("C"))
  .addNode("d", add("D"))
  .addEdge(START, "a")
  .addEdge("a", "b")
  .addEdge("a", "c")
  .addEdge("b", "b_2")
  .addEdge("b_2", "d")
  .addEdge("c", "d")
  .addEdge("d", END)
  .compile();

const separateResult = await separate.invoke({ aggregate: [] });
console.log("separate edges", separateResult.aggregate);

for (const [name, items] of [
  ["defer", deferredResult.aggregate],
  ["list edge", waitedResult.aggregate],
] as const) {
  if (
    items[0] !== "A" ||
    count(items, "D") !== 1 ||
    items.indexOf("B_2") > items.indexOf("D") ||
    !items.includes("B") ||
    !items.includes("C")
  ) {
    throw new Error(`${name} did not wait for both branches: ${items.join(",")}.`);
  }
}

if (count(separateResult.aggregate, "D") !== 2) {
  throw new Error(
    `Expected separate edges to run D twice, got ${separateResult.aggregate.join(",")}.`,
  );
}
