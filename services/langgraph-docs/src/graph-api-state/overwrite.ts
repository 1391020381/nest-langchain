/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * No reducer: a returned field replaces the old value. Fields a node omits stay.
 */
import { END, START, StateGraph, StateSchema } from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const State = new StateSchema({
  name: field(z.string()),
  note: field(z.string()),
});

const graph = new StateGraph(State)
  .addNode("first", () => ({ name: "b" }))
  .addNode("second", () => ({ name: "c" }))
  .addEdge(START, "first")
  .addEdge("first", "second")
  .addEdge("second", END)
  .compile();

const result = await graph.invoke({ name: "a", note: "keep" });
console.log(result);

if (result.name !== "c" || result.note !== "keep") {
  throw new Error(
    `Expected name c and note keep, got name ${result.name} and note ${result.note}.`,
  );
}
