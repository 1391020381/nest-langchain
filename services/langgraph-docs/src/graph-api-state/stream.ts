/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * streamMode "values" still emits private channels. outputKeys can hide them.
 */
import { END, START, StateGraph, StateSchema } from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const InputState = new StateSchema({
  userInput: field(z.string()),
});

const OutputState = new StateSchema({
  graphOutput: field(z.string()),
});

const OverallState = new StateSchema({
  foo: field(z.string()),
  userInput: field(z.string()),
  graphOutput: field(z.string()),
});

const PrivateState = new StateSchema({
  bar: field(z.string()),
});

const graph = new StateGraph({
  state: OverallState,
  input: InputState,
  output: OutputState,
})
  .addNode("node1", (state) => {
    return { foo: state.userInput + " name" };
  })
  .addNode("node2", (state) => {
    return { bar: state.foo + " is" };
  })
  .addNode(
    "node3",
    (state) => {
      return { graphOutput: state.bar + " Lance" };
    },
    { input: PrivateState },
  )
  .addEdge(START, "node1")
  .addEdge("node1", "node2")
  .addEdge("node2", "node3")
  .addEdge("node3", END)
  .compile();

const result = await graph.invoke({ userInput: "My" });
console.log("invoke", result);

const snapshots: Record<string, unknown>[] = [];
for await (const snapshot of await graph.stream(
  { userInput: "My" },
  { streamMode: "values" },
)) {
  snapshots.push(snapshot);
  console.log("values", snapshot);
}

const filtered: Record<string, unknown>[] = [];
for await (const snapshot of await graph.stream(
  { userInput: "My" },
  { streamMode: "values", outputKeys: ["graphOutput"] },
)) {
  filtered.push(snapshot);
  console.log("outputKeys", snapshot);
}

if (result.graphOutput !== "My name is Lance" || "bar" in result) {
  throw new Error(
    `Expected invoke to return only graphOutput, got ${JSON.stringify(result)}.`,
  );
}

const sawPrivate = snapshots.some((snapshot) => snapshot.bar === "My name is");
if (!sawPrivate) {
  throw new Error("Expected values stream to include private bar.");
}

const leaked = filtered.some(
  (snapshot) => "bar" in snapshot || "foo" in snapshot || "userInput" in snapshot,
);
const showedOutput = filtered.some(
  (snapshot) => snapshot.graphOutput === "My name is Lance",
);
if (leaked || !showedOutput) {
  throw new Error(
    `Expected outputKeys to show only graphOutput, got ${JSON.stringify(filtered)}.`,
  );
}
