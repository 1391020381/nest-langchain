/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api
 * Smallest graph. One node appends a character, then the run ends.
 */
import {
  END,
  START,
  StateGraph,
  StateSchema,
  type StateSchemaField,
} from "@langchain/langgraph";
import * as z from "zod";

// Zod 3.25 validates through Standard Schema. StateSchema's type also asks
// for Standard JSON Schema, which this Zod build does not declare.
const text = z.string() as unknown as StateSchemaField<string, string>;

const State = new StateSchema({
  text,
});

const graph = new StateGraph(State)
  .addNode("nodeA", (state) => ({ text: `${state.text}a` }))
  .addEdge(START, "nodeA")
  .addEdge("nodeA", END)
  .compile();

const result = await graph.invoke({ text: "11111" });
console.log(result);
