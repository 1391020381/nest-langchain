/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * ReducedValue merges the update into the current value.
 * An empty array is merged in, so the list stays. Overwrite replaces it.
 */
import {
  END,
  Overwrite,
  ReducedValue,
  START,
  StateGraph,
  StateSchema,
} from "@langchain/langgraph";
import * as z from "zod";

// Zod 3.25 validates through Standard Schema. ReducedValue's type also asks
// for Standard JSON Schema, which this Zod build does not declare.
const items = z.array(z.string()).default(() => []) as never;
const total = z.number().default(0) as never;

const State = new StateSchema({
  items: new ReducedValue<string[], string[]>(items, {
    reducer: (current, next) => current.concat(next),
  }),
  total: new ReducedValue<number, number>(total, {
    reducer: (current, next) => current + next,
  }),
});

const merge = new StateGraph(State)
  .addNode("append", () => ({ items: ["a"], total: 2 }))
  .addNode("blank", () => ({ items: [] }))
  .addEdge(START, "append")
  .addEdge("append", "blank")
  .addEdge("blank", END)
  .compile();

const merged = await merge.invoke({ items: ["seed"], total: 1 });
console.log("merged", merged);

if (merged.items.join(",") !== "seed,a" || merged.total !== 3) {
  throw new Error(
    `Expected items seed,a and total 3, got ${merged.items.join(",")} and ${merged.total}.`,
  );
}

const replace = new StateGraph(State)
  .addNode("append", () => ({ items: ["a"], total: 2 }))
  .addNode("wipe", () => ({ items: new Overwrite([]) }))
  .addEdge(START, "append")
  .addEdge("append", "wipe")
  .addEdge("wipe", END)
  .compile();

const replaced = await replace.invoke({ items: ["seed"], total: 1 });
console.log("replaced", replaced);

if (replaced.items.length !== 0 || replaced.total !== 3) {
  throw new Error(
    `Expected items cleared and total 3, got ${replaced.items.join(",")} and ${replaced.total}.`,
  );
}
