/**
 * https://docs.langchain.com/oss/javascript/langgraph/quickstart
 * toolNode always returns to llmCall. Compiling the graph records that loop.
 */
import { END, START, StateGraph } from "@langchain/langgraph";
import { pathToFileURL } from "node:url";
import { llmCall } from "./llm-call";
import { shouldContinue } from "./should-continue";
import { MessagesState } from "./state";
import { toolNode } from "./tool-node";

export const agent = new StateGraph(MessagesState)
  .addNode("llmCall", llmCall)
  .addNode("toolNode", toolNode)
  .addEdge(START, "llmCall")
  .addConditionalEdges("llmCall", shouldContinue, ["toolNode", END])
  .addEdge("toolNode", "llmCall")
  .compile();

const isDirectRun =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const graph = await agent.getGraphAsync();
  console.log(graph.drawMermaid({ withStyles: false }));

  const loops = graph.edges.some(
    (edge) =>
      edge.source.endsWith("toolNode") &&
      edge.target.endsWith("llmCall") &&
      edge.conditional !== true,
  );
  if (!loops) {
    throw new Error(
      `Expected a fixed edge from toolNode to llmCall. Edges: ${JSON.stringify(graph.edges)}`,
    );
  }
  console.log("toolNode -> llmCall");
}
