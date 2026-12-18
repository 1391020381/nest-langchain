/**
 * https://docs.langchain.com/oss/javascript/langgraph/graph-api-send-command
 * A conditional edge returns one Send per subject. Each worker sees only that input.
 */
import {
  END,
  ReducedValue,
  START,
  Send,
  StateGraph,
  StateSchema,
  type GraphNode,
} from "@langchain/langgraph";
import * as z from "zod";
import { field } from "./field";

const list = z.array(z.string()).default(() => []) as never;

const OverallState = new StateSchema({
  topic: field(z.string()),
  subjects: field(z.array(z.string())),
  jokes: new ReducedValue<string[], string[]>(list, {
    reducer: (current, next) => current.concat(next),
  }),
  bestSelectedJoke: field(z.string()),
});

const SubjectState = new StateSchema({
  subject: field(z.string()),
});

const jokeBySubject: Record<string, string> = {
  lions: "Why don't lions like fast food? Because they can't catch it!",
  elephants: "Why don't elephants use computers? They're afraid of the mouse!",
  penguins:
    "Why don't penguins like talking to strangers at parties? Because they find it hard to break the ice.",
};

const generateTopics: GraphNode<typeof OverallState> = () => {
  return { subjects: ["lions", "elephants", "penguins"] };
};

const generateJoke = (state: { subject: string }) => {
  const joke = jokeBySubject[state.subject];
  if (joke === undefined) {
    throw new Error(`No joke for ${state.subject}.`);
  }
  console.log(`joke for ${state.subject}`);
  return { jokes: [joke] };
};

const bestJoke: GraphNode<typeof OverallState> = () => {
  return { bestSelectedJoke: "penguins" };
};

const graph = new StateGraph(OverallState)
  .addNode("generateTopics", generateTopics)
  .addNode("generateJoke", generateJoke, { input: SubjectState })
  .addNode("bestJoke", bestJoke)
  .addEdge(START, "generateTopics")
  .addConditionalEdges("generateTopics", (state) => {
    return state.subjects.map((subject) => new Send("generateJoke", { subject }));
  })
  .addEdge("generateJoke", "bestJoke")
  .addEdge("bestJoke", END)
  .compile();

const result = await graph.invoke({ topic: "animals" });
console.log(result);

const jokes = result.jokes.slice().sort();
const expected = Object.values(jokeBySubject).sort();
if (
  result.subjects.join(",") !== "lions,elephants,penguins" ||
  jokes.join("\n") !== expected.join("\n") ||
  result.bestSelectedJoke !== "penguins"
) {
  throw new Error(
    `Expected three jokes and penguins, got subjects ${result.subjects.join(",")} and ${result.jokes.join(" | ")}.`,
  );
}
