/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-state
 * UntrackedValue is visible on this run. The checkpoint does not store it.
 */
import {
  END,
  MemorySaver,
  START,
  StateGraph,
  StateSchema,
  UntrackedValue,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const State = new StateSchema({
  kept: field(z.string()),
  scratch: new UntrackedValue<string>(z.string() as never),
});

const checkpointer = new MemorySaver();
const config = { configurable: { thread_id: "graph-api-state-untracked" } };

const graph = new StateGraph(State)
  .addNode("write", () => ({ kept: "saved", scratch: "temp" }))
  .addEdge(START, "write")
  .addEdge("write", END)
  .compile({ checkpointer });

const live = await graph.invoke({ kept: "start", scratch: "gone" }, config);
const saved = await checkpointer.getTuple(config);
const checkpoint = saved?.checkpoint.channel_values ?? {};

console.log("live", { kept: live.kept, scratch: live.scratch });
console.log("checkpoint", { kept: checkpoint.kept, scratch: checkpoint.scratch });

if (live.scratch !== "temp" || live.kept !== "saved") {
  throw new Error(
    `Expected live kept saved and scratch temp, got kept ${live.kept} and scratch ${String(live.scratch)}.`,
  );
}
if (checkpoint.kept !== "saved" || checkpoint.scratch != null) {
  throw new Error(
    `Expected checkpoint kept saved and scratch empty, got kept ${String(checkpoint.kept)} and scratch ${String(checkpoint.scratch)}.`,
  );
}
