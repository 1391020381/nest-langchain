type Page = {
  dir: string;
  doc: string;
  run?: string;
  runs?: string[];
};

type Group = {
  label: string;
  pages: Page[];
};

type Stage = {
  title: string;
  summary: string;
  pages?: Page[];
  groups?: Group[];
};

const base = "https://docs.langchain.com/oss/javascript/langgraph";

function page(dir: string): Page {
  return { dir: `src/${dir}`, doc: `${base}/${dir}` };
}

const stages: Stage[] = [
  {
    title: "0 最小图",
    summary: "StateSchema、addNode、addEdge、compile，然后 invoke",
    pages: [
      { ...page("graph-api"), run: "bun run graph-api" },
      { ...page("overview"), run: "bun run overview" },
    ],
  },
  {
    title: "1 Quickstart",
    summary: "计算器。模型节点、工具节点、条件边，工具结果回到 messages",
    pages: [
      {
        ...page("quickstart"),
        runs: [
          "bun run quickstart:tools",
          "bun run quickstart:state",
          "bun run quickstart:llm-call",
          "bun run quickstart:tool-node",
          "bun run quickstart:should-continue",
          "bun run quickstart:loop",
          "bun run quickstart",
        ],
      },
    ],
  },
  {
    title: "2 State",
    summary: "reducer、MessagesValue、输入输出 schema、私有字段",
    pages: [
      {
        ...page("graph-api-state"),
        runs: [
          "bun run graph-api-state:overwrite",
          "bun run graph-api-state:reducer",
          "bun run graph-api-state:messages",
          "bun run graph-api-state:untracked",
          "bun run graph-api-state:input-output",
          "bun run graph-api-state:private",
          "bun run graph-api-state:stream",
          "bun run graph-api-state",
        ],
      },
    ],
  },
  {
    title: "3 控制流",
    summary: "顺序、并行、条件边、循环",
    pages: [
      {
        ...page("graph-api-control-flow"),
        runs: [
          "bun run graph-api-control-flow:sequence",
          "bun run graph-api-control-flow:parallel",
          "bun run graph-api-control-flow:defer",
          "bun run graph-api-control-flow:branch",
          "bun run graph-api-control-flow:loop",
          "bun run graph-api-control-flow:recursion",
          "bun run graph-api-control-flow",
        ],
      },
    ],
  },
  {
    title: "4 Send 与 Command",
    summary: "Send 动态扇出。Command 同时改 state 并指定下一节点",
    pages: [
      {
        ...page("graph-api-send-command"),
        runs: [
          "bun run graph-api-send-command:send",
          "bun run graph-api-send-command:command",
          "bun run graph-api-send-command:parent",
          "bun run graph-api-send-command",
        ],
      },
    ],
  },
  {
    title: "5 节点选项",
    summary: "重试、超时、缓存、出错后怎么继续",
    groups: [
      {
        label: "节点",
        pages: [page("graph-api-nodes")],
      },
      {
        label: "失败",
        pages: [page("fault-tolerance")],
      },
    ],
  },
  {
    title: "6 checkpointer",
    summary: "compile({ checkpointer })。thread_id 选出同一条线程上的短期记忆",
    groups: [
      {
        label: "持久化",
        pages: [page("persistence"), page("checkpointers")],
      },
      {
        label: "短期记忆",
        pages: [page("add-memory")],
      },
    ],
  },
  {
    title: "7 stream 与 streamEvents",
    summary: "同一次运行的两种看法。调用方式，构造参数在前面",
    groups: [
      {
        label: "Streaming",
        pages: [page("streaming")],
      },
      {
        label: "Event streaming",
        pages: [page("event-streaming")],
      },
    ],
  },
  {
    title: "8 interrupt",
    summary: "节点里暂停。恢复时用同一个 thread_id 和 Command",
    pages: [page("interrupts")],
  },
  {
    title: "9 store",
    summary: "compile({ store })。跨 thread 的键值。add-memory 的长期一节也在这一步",
    pages: [page("stores")],
  },
  {
    title: "10 时间旅行",
    summary: "从已经写下的 checkpoint 重放或分叉",
    pages: [page("use-time-travel")],
  },
  {
    title: "11 子图",
    summary: "编译过的图嵌进父图。跨图的数据走 store，或写回父图的 checkpoint",
    pages: [page("use-subgraphs")],
  },
  {
    title: "12 工作流和 agent",
    summary: "路径预先写死，或交给模型选工具",
    pages: [page("workflows-agents")],
  },
  {
    title: "13 Functional API",
    summary: "entrypoint 和 task，把现成函数接上同一套运行时",
    pages: [page("functional-api")],
  },
  {
    title: "14 教程",
    summary: "把前面的图用在检索和 SQL 上。仓库自己的综合案例还没写",
    pages: [page("agentic-rag"), page("sql-agent")],
  },
  {
    title: "图的形状之外",
    summary: "走查、运行时、交付、前端、案例。这些页不改变 StateGraph 的组成",
    groups: [
      {
        label: "走查",
        pages: [page("thinking-in-graph-api"), page("use-graph-api")],
      },
      {
        label: "运行时和可视化",
        pages: [page("graph-api-visualize"), page("pregel")],
      },
      {
        label: "交付",
        pages: [
          page("local-server"),
          page("application-structure"),
          page("test"),
          page("backward-compatibility"),
          page("studio"),
          page("ui"),
          page("deploy"),
          page("observability"),
        ],
      },
      {
        label: "前端",
        pages: [
          page("frontend/overview"),
          page("frontend/graph-execution"),
          page("frontend/custom-stream-channels"),
        ],
      },
      {
        label: "案例",
        pages: [page("case-studies")],
      },
    ],
  },
];

console.log("LangGraph 学习路径");
console.log("Graph = State + Nodes + Edges。按 StateGraph 的组成往下走。\n");
for (const stage of stages) {
  console.log(stage.title);
  console.log(`  ${stage.summary}`);
  const groups = stage.groups ?? [{ label: "", pages: stage.pages ?? [] }];
  for (const group of groups) {
    if (group.label) console.log(`  ${group.label}`);
    const pad = group.label ? "    " : "  ";
    for (const item of group.pages) {
      console.log(`${pad}${item.dir}`);
      const commands = item.runs ?? (item.run === undefined ? [] : [item.run]);
      for (const command of commands) console.log(`${pad}  ${command}`);
      console.log(`${pad}  ${item.doc}`);
    }
  }
  console.log("");
}
