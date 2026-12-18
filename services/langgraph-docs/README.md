# langgraph-docs

对照 [LangGraph JavaScript 文档](https://docs.langchain.com/oss/javascript/langgraph/overview)。`src/` 的文件夹名是官网 URL 的章节名。

学习顺序按 `StateGraph` 的组成展开，写在 [learning-path.md](learning-path.md)。官网侧栏按能力分组。学习路线按依赖重排。

`src/graph-api` 和 `src/overview` 可以跑最小图。`src/quickstart` 是计算器。`src/graph-api-state` 是状态怎么合并。`src/graph-api-control-flow` 是边怎么走。`src/graph-api-send-command` 是运行时扇出，以及一次返回里改状态并指定下一节点。分步脚本见 [learning-path.md](learning-path.md)。其余示例还没写。`list` 打印目录和官网链接。

模型名和密钥放在本目录的 `.env`。

```bash
cp services/langgraph-docs/.env.example services/langgraph-docs/.env
# 填写 LANGCHAIN_MODEL 和对应厂商的 API Key

bun run --filter @autix/langgraph-docs list
bun run --filter @autix/langgraph-docs graph-api
bun run --filter @autix/langgraph-docs overview
bun run --filter @autix/langgraph-docs quickstart
bun run --filter @autix/langgraph-docs graph-api-state
bun run --filter @autix/langgraph-docs graph-api-control-flow
bun run --filter @autix/langgraph-docs graph-api-send-command
```

## 目录

| 目录 | 文档 | 学习顺序 |
| --- | --- | --- |
| `src/graph-api` | [Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api) | 0 |
| `src/overview` | [Overview](https://docs.langchain.com/oss/javascript/langgraph/overview) | 0 |
| `src/quickstart` | [Quickstart](https://docs.langchain.com/oss/javascript/langgraph/quickstart) | 1 |
| `src/graph-api-state` | [Define and update state](https://docs.langchain.com/oss/javascript/langgraph/graph-api-state) | 2 |
| `src/graph-api-control-flow` | [Control flow](https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow) | 3 |
| `src/graph-api-send-command` | [Send and Command](https://docs.langchain.com/oss/javascript/langgraph/graph-api-send-command) | 4 |
| `src/graph-api-nodes` | [Nodes](https://docs.langchain.com/oss/javascript/langgraph/graph-api-nodes) | 5 |
| `src/fault-tolerance` | [Fault tolerance](https://docs.langchain.com/oss/javascript/langgraph/fault-tolerance) | 5 |
| `src/persistence` | [Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence) | 6 |
| `src/checkpointers` | [Checkpointers](https://docs.langchain.com/oss/javascript/langgraph/checkpointers) | 6 |
| `src/add-memory` | [Memory](https://docs.langchain.com/oss/javascript/langgraph/add-memory) | 6，长期一节在 9 |
| `src/streaming` | [Streaming](https://docs.langchain.com/oss/javascript/langgraph/streaming) | 7 |
| `src/event-streaming` | [Event streaming](https://docs.langchain.com/oss/javascript/langgraph/event-streaming) | 7 |
| `src/interrupts` | [Interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts) | 8 |
| `src/stores` | [Stores](https://docs.langchain.com/oss/javascript/langgraph/stores) | 9 |
| `src/use-time-travel` | [Time travel](https://docs.langchain.com/oss/javascript/langgraph/use-time-travel) | 10 |
| `src/use-subgraphs` | [Subgraphs](https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs) | 11 |
| `src/workflows-agents` | [Workflows and agents](https://docs.langchain.com/oss/javascript/langgraph/workflows-agents) | 12 |
| `src/functional-api` | [Functional API](https://docs.langchain.com/oss/javascript/langgraph/functional-api) | 13 |
| `src/agentic-rag` | [Agentic RAG](https://docs.langchain.com/oss/javascript/langgraph/agentic-rag) | 14 |
| `src/sql-agent` | [SQL agent](https://docs.langchain.com/oss/javascript/langgraph/sql-agent) | 14 |
| `src/thinking-in-graph-api` | [Thinking in the Graph API](https://docs.langchain.com/oss/javascript/langgraph/thinking-in-graph-api) | 形状之外 |
| `src/use-graph-api` | [Build checklist](https://docs.langchain.com/oss/javascript/langgraph/use-graph-api) | 形状之外 |
| `src/graph-api-visualize` | [Visualize](https://docs.langchain.com/oss/javascript/langgraph/graph-api-visualize) | 形状之外 |
| `src/pregel` | [Pregel](https://docs.langchain.com/oss/javascript/langgraph/pregel) | 形状之外 |
| `src/local-server` | [Local server](https://docs.langchain.com/oss/javascript/langgraph/local-server) | 形状之外 |
| `src/application-structure` | [Application structure](https://docs.langchain.com/oss/javascript/langgraph/application-structure) | 形状之外 |
| `src/test` | [Test](https://docs.langchain.com/oss/javascript/langgraph/test) | 形状之外 |
| `src/backward-compatibility` | [Backward compatibility](https://docs.langchain.com/oss/javascript/langgraph/backward-compatibility) | 形状之外 |
| `src/studio` | [Studio](https://docs.langchain.com/oss/javascript/langgraph/studio) | 形状之外 |
| `src/ui` | [Agent Chat UI](https://docs.langchain.com/oss/javascript/langgraph/ui) | 形状之外 |
| `src/deploy` | [Deployment](https://docs.langchain.com/oss/javascript/langgraph/deploy) | 形状之外 |
| `src/observability` | [Observability](https://docs.langchain.com/oss/javascript/langgraph/observability) | 形状之外 |
| `src/frontend/overview` | [Frontend](https://docs.langchain.com/oss/javascript/langgraph/frontend/overview) | 形状之外 |
| `src/frontend/graph-execution` | [Graph execution](https://docs.langchain.com/oss/javascript/langgraph/frontend/graph-execution) | 形状之外 |
| `src/frontend/custom-stream-channels` | [Custom stream channels](https://docs.langchain.com/oss/javascript/langgraph/frontend/custom-stream-channels) | 形状之外 |
| `src/case-studies` | [Case studies](https://docs.langchain.com/oss/javascript/langgraph/case-studies) | 形状之外 |
