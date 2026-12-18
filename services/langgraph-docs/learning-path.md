# 按 StateGraph 的组成学习

官网的主线是一句话：**Graph = State + Nodes + Edges**。节点读共享状态，做完事返回一部分更新。边决定下一步跑哪个节点。`StateGraph` 把这三样装在一起。`compile` 检查图的结构，并接上 `checkpointer` 和 `store`。`invoke` 和 `stream` 在 `compile` 之后。

先跑通最小图，再一次只加一块。短期记忆、暂停、时间旅行都挂在同一个 `checkpointer` 上。跨线程的数据是 `store`。

```ts
const graph = new StateGraph(State)
  .addNode("nodeA", nodeA)
  .addEdge(START, "nodeA")
  .addEdge("nodeA", END)
  .compile({ checkpointer, store });

await graph.invoke(
  input, // 这一轮写入的状态
  { configurable: { thread_id } }, // checkpointer 按这条线程读写
);
```

```mermaid
flowchart TD
  compile["compile：检查结构，接上 checkpointer 和 store"] --> invoke["invoke / stream"]
  invoke --> node["node：读 state，返回部分更新"]
  node --> edge{"edge 选择下一节点"}
  edge -->|还有节点| node
  edge -->|END| done["结束，或停在 interrupt"]
```

命令在仓库根目录执行。`bun run --filter @autix/langgraph-docs list` 按下面的顺序打印目录和官网链接。`src/graph-api`、`src/overview`、`src/quickstart`、`src/graph-api-state`、`src/graph-api-control-flow` 和 `src/graph-api-send-command` 可以跑。其余目录还没有脚本。`src/` 里的文件夹名是官网 URL 的章节名。

官网侧栏按能力分组。下面按依赖重排。走查和清单在 [Thinking in the Graph API](https://docs.langchain.com/oss/javascript/langgraph/thinking-in-graph-api) 和 [Build checklist](https://docs.langchain.com/oss/javascript/langgraph/use-graph-api)。

| 顺序 | 组成 | 目录 | 作用 | 官网 |
| --- | --- | --- | --- | --- |
| 0 | `State` + `addNode` + `addEdge` + `compile` | `src/graph-api`、`src/overview` | 最小图能跑起来 | [Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api)、[Overview](https://docs.langchain.com/oss/javascript/langgraph/overview) |
| 1 | Quickstart 的两个节点和条件边 | `src/quickstart` | 模型决定调工具，工具结果回到 `messages` | [Quickstart](https://docs.langchain.com/oss/javascript/langgraph/quickstart) |
| 2 | `StateSchema` | `src/graph-api-state` | reducer、`MessagesValue`、输入输出 schema | [Define and update state](https://docs.langchain.com/oss/javascript/langgraph/graph-api-state) |
| 3 | 边 | `src/graph-api-control-flow` | 顺序、并行、分支、循环 | [Control flow](https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow) |
| 4 | `Send`、`Command` | `src/graph-api-send-command` | 动态扇出。更新状态并指定下一节点 | [Send and Command](https://docs.langchain.com/oss/javascript/langgraph/graph-api-send-command) |
| 5 | 节点选项 | `src/graph-api-nodes`、`src/fault-tolerance` | 重试、超时、缓存、出错后怎么继续 | [Nodes](https://docs.langchain.com/oss/javascript/langgraph/graph-api-nodes)、[Fault tolerance](https://docs.langchain.com/oss/javascript/langgraph/fault-tolerance) |
| 6 | `checkpointer` | `src/persistence`、`src/checkpointers`、`src/add-memory` | 同一条 `thread_id` 上的短期记忆 | [Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence)、[Checkpointers](https://docs.langchain.com/oss/javascript/langgraph/checkpointers)、[Memory](https://docs.langchain.com/oss/javascript/langgraph/add-memory) |
| 7 | `stream` / `streamEvents` | `src/streaming`、`src/event-streaming` | 看见同一次运行的中间结果。这是调用方式 | [Streaming](https://docs.langchain.com/oss/javascript/langgraph/streaming)、[Event streaming](https://docs.langchain.com/oss/javascript/langgraph/event-streaming) |
| 8 | `interrupt` | `src/interrupts` | 节点里暂停。恢复用 `Command` | [Interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts) |
| 9 | `store` | `src/stores` | 跨 thread 的键值。`src/add-memory` 的长期一节也在这一步 | [Stores](https://docs.langchain.com/oss/javascript/langgraph/stores) |
| 10 | 历史 checkpoint | `src/use-time-travel` | 重放或分叉 | [Time travel](https://docs.langchain.com/oss/javascript/langgraph/use-time-travel) |
| 11 | 子图 | `src/use-subgraphs` | 编译过的图嵌进父图 | [Subgraphs](https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs) |
| 12 | 工作流和 agent | `src/workflows-agents` | 路径预先写死，或交给模型选工具 | [Workflows and agents](https://docs.langchain.com/oss/javascript/langgraph/workflows-agents) |
| 13 | `entrypoint`、`task` | `src/functional-api` | 现成函数接上同一套运行时 | [Functional API](https://docs.langchain.com/oss/javascript/langgraph/functional-api) |
| 14 | 教程 | `src/agentic-rag`、`src/sql-agent` | 检索和 SQL | [Agentic RAG](https://docs.langchain.com/oss/javascript/langgraph/agentic-rag)、[SQL agent](https://docs.langchain.com/oss/javascript/langgraph/sql-agent) |

## 0. 最小图

[Graph API](https://docs.langchain.com/oss/javascript/langgraph/graph-api) 上的最小例子没有模型。`StateSchema` 里放一个字符串字段。一个节点在这个字段后面拼一个字符。`START` 进入这个节点，节点再接到 `END`。`compile()` 之后 `invoke`，字段上多了这个字符。

[Overview](https://docs.langchain.com/oss/javascript/langgraph/overview) 是同一条路径。状态改成 `MessagesValue`，节点返回一条 AI 消息。先读 `src/graph-api/minimal.ts`，再读 `src/overview/messages.ts`。

```bash
bun run --filter @autix/langgraph-docs graph-api
bun run --filter @autix/langgraph-docs overview
```

## 1. Quickstart

[Quickstart](https://docs.langchain.com/oss/javascript/langgraph/quickstart) 把最小图换成计算器。工具是 `add`、`multiply`、`divide`。状态是 `MessagesValue`，再加上一个用 `ReducedValue` 累加的 `llmCalls`。

这一页在同一个文件里往下叠：

1. 工具和模型。`bindTools` 之后模型可以发出工具调用。
2. 状态。消息列表用 `MessagesValue`。调用次数用 reducer 相加。
3. `llmCall`。读 `messages`，调模型，把回复追加进状态。
4. `toolNode`。读最后一条 AI 消息上的工具调用，执行工具，结果变成 `ToolMessage`。
5. 条件边。有工具调用就去 `toolNode`，否则 `END`。
6. `toolNode` 固定回到 `llmCall`。这就是循环。
7. `compile` 之后 `invoke`。输入是 `Add 3 and 4.`，工具结果是 `7`。

LangSmith 追踪是可选的环境变量，不单独立一步。

脚本在 `src/quickstart`，按上面的步拆开。`quickstart` 跑最后一步。

```bash
bun run --filter @autix/langgraph-docs quickstart:tools
bun run --filter @autix/langgraph-docs quickstart:state
bun run --filter @autix/langgraph-docs quickstart:llm-call
bun run --filter @autix/langgraph-docs quickstart:tool-node
bun run --filter @autix/langgraph-docs quickstart:should-continue
bun run --filter @autix/langgraph-docs quickstart:loop
bun run --filter @autix/langgraph-docs quickstart
```

模型名放在 `services/langgraph-docs/.env`（见 `.env.example`）。变量和读法与 `services/langchain-docs` 相同，读取写在 `src/quickstart/tools.ts`。这一轮还没有 `model.ts`。

## 2. `StateSchema`

[Define and update state](https://docs.langchain.com/oss/javascript/langgraph/graph-api-state) 规定节点怎么改共享状态。没有 reducer 时，节点返回的字段覆盖旧值。节点只返回它改的那几项，其它字段留着。

reducer 是一个二元函数。左边是这个字段的当前值，右边是节点这次返回的更新。`ReducedValue` 把这个函数挂到字段上，用来追加列表或累加数字。返回的空数组会并进左边，字段不会被清空。这一次要整段换掉时，用 `Overwrite`。`MessagesValue` 是消息列表自带的 reducer。`UntrackedValue` 不写进 checkpoint。

输入 schema 和输出 schema 可以比内部状态窄。私有字段给内部节点用。`invoke` 的参数和返回值看不到这些字段。流默认仍能看见它们。目录是 `src/graph-api-state`。

本仓库和 `langchain-docs` 一样使用 Zod 3.25。官网这一页有几处从 `zod/v4` 导入。示例落地时用本包的 `zod`。

脚本按这些概念拆开。`graph-api-state` 按顺序跑完。

1. 没有 reducer。返回的字段覆盖旧值，没返回的字段留着。
2. `ReducedValue`。空数组不清空。`Overwrite` 整段换掉。
3. `MessagesValue`。`{ role, content }` 也能追加。
4. `UntrackedValue`。这一轮读得到，checkpoint 里没有。
5. 输入 schema 和输出 schema 比内部状态窄。
6. 私有字段只在节点之间传递。`invoke` 的返回值看不到。
7. `streamMode: "values"` 默认仍能看见私有字段。`outputKeys` 可以收窄。

```bash
bun run --filter @autix/langgraph-docs graph-api-state:overwrite
bun run --filter @autix/langgraph-docs graph-api-state:reducer
bun run --filter @autix/langgraph-docs graph-api-state:messages
bun run --filter @autix/langgraph-docs graph-api-state:untracked
bun run --filter @autix/langgraph-docs graph-api-state:input-output
bun run --filter @autix/langgraph-docs graph-api-state:private
bun run --filter @autix/langgraph-docs graph-api-state:stream
bun run --filter @autix/langgraph-docs graph-api-state
```

## 3. 控制流

[Control flow](https://docs.langchain.com/oss/javascript/langgraph/graph-api-control-flow) 是边。固定边用 `addEdge`。条件边用 `addConditionalEdges`，函数读 state，返回下一个节点的名字或 `END`。

顺序是多条固定边。并行是同一个超步里，多个节点都从同一个起点出发。两条分支不等长时，`defer: true` 或列表形式的 `addEdge` 等两边都到了再汇合。分开写的两条边则会每到一边就汇合一次。循环是一条边指回前面的节点。条件边在达到停止条件时返回 `END`。`recursionLimit` 限制超步次数，超出后抛出 `GraphRecursionError`。Quickstart 里 `toolNode` 回到 `llmCall` 就是循环。目录是 `src/graph-api-control-flow`。

脚本按这些走法拆开。`graph-api-control-flow` 按顺序跑完。

1. 顺序。`step1` 到 `step3`。
2. 并行。`b` 和 `c` 在同一个超步，然后汇合到 `d`。
3. 不等长分支。`defer` 和列表边等齐再跑 `d`。分开的边让 `d` 跑两次。
4. 条件边。返回一个节点，或同时返回多个节点。
5. 循环。`b` 回到 `a`，长度够了就 `END`。
6. `recursionLimit`。超步次数到了就抛出 `GraphRecursionError`。

```bash
bun run --filter @autix/langgraph-docs graph-api-control-flow:sequence
bun run --filter @autix/langgraph-docs graph-api-control-flow:parallel
bun run --filter @autix/langgraph-docs graph-api-control-flow:defer
bun run --filter @autix/langgraph-docs graph-api-control-flow:branch
bun run --filter @autix/langgraph-docs graph-api-control-flow:loop
bun run --filter @autix/langgraph-docs graph-api-control-flow:recursion
bun run --filter @autix/langgraph-docs graph-api-control-flow
```

## 4. `Send` 与 `Command`

[Send and Command](https://docs.langchain.com/oss/javascript/langgraph/graph-api-send-command) 在运行时决定工作怎么散开、怎么汇合。

`Send` 指定节点名，并带上给这个节点的一份输入。映射再归约时，有多少项就发多少个 `Send`。`Command` 在一次返回里同时改 state，并指定下一个节点。

`interrupt` 恢复时，外面传入的 `Command({ resume })` 变成节点里 `interrupt()` 的返回值。暂停本身依赖第 6 步的 checkpointer，放在第 8 步。从子图跳到父图用 `Command.PARENT`。子图本身的更多用法在第 11 步。目录是 `src/graph-api-send-command`。

官网示例里 `Command` 用随机数选路。这里改成传入字母，断言才能固定。

脚本按这三样拆开。`graph-api-send-command` 按顺序跑完。

1. `Send`。有多少个 subject，就发多少个 `Send`。每个 worker 只看到 `{ subject }`。
2. `Command`。一次返回里改 `foo`，并 `goto` 下一个节点。`ends` 声明可以去哪些节点。
3. `Command.PARENT`。子图节点改父图的状态，并跳到父图的节点。

```bash
bun run --filter @autix/langgraph-docs graph-api-send-command:send
bun run --filter @autix/langgraph-docs graph-api-send-command:command
bun run --filter @autix/langgraph-docs graph-api-send-command:parent
bun run --filter @autix/langgraph-docs graph-api-send-command
```

## 5. 节点选项

[Nodes](https://docs.langchain.com/oss/javascript/langgraph/graph-api-nodes) 给单个节点加运行时选项：重试、超时、缓存、默认值，以及出错时怎么继续。

[Fault tolerance](https://docs.langchain.com/oss/javascript/langgraph/fault-tolerance) 把同一组选项用在失败场景上：超时、重试、错误处理、恢复。先看 `src/graph-api-nodes`，再看 `src/fault-tolerance`。

## 6. `checkpointer`

[Persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence) 把两套存储分开。Checkpointer 保存一条线程上的图状态。Store 保存跨线程的键值。这一步只加 checkpointer。Store 在第 9 步。

[Checkpointers](https://docs.langchain.com/oss/javascript/langgraph/checkpointers) 在每一步把 state 写成 checkpoint。`compile({ checkpointer })` 接上它。`configurable.thread_id` 选出哪一条。`MemorySaver` 放在进程内存里，进程退出就没了。生产换成数据库实现。人工接入和时间旅行的暂停点也存在这里。

[Memory](https://docs.langchain.com/oss/javascript/langgraph/add-memory) 的短期部分就是上面这两步：`compile({ checkpointer })`，调用时带 `thread_id`。对话变长之后，在进模型之前裁剪、删除或摘要消息，再写回这条线程。这一页的长期部分留到第 9 步。目录仍是 `src/add-memory`。另外两个目录是 `src/persistence` 和 `src/checkpointers`。

## 7. `stream` 与 `streamEvents`

这两页都在看同一次运行，入口不同。它们是调用方式。`StateGraph` 的构造参数在前面几步。带 `thread_id` 时仍然需要第 6 步的 checkpointer。

**Streaming。** [Streaming](https://docs.langchain.com/oss/javascript/langgraph/streaming) 用 `graph.stream`。`streamMode` 决定看什么。目录是 `src/streaming`。

**Event streaming。** [Event streaming](https://docs.langchain.com/oss/javascript/langgraph/event-streaming) 用 `streamEvents`，把同一次运行投影成消息、状态、子图、输出和扩展。目录是 `src/event-streaming`。

## 8. `interrupt`

[Interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts) 在节点里的任意位置调用 `interrupt()`。Checkpointer 写下当前 state，调用方在返回值的 `__interrupt__` 里看到传入的载荷。恢复时用同一个 `thread_id` 再 `invoke`，传入 `Command({ resume })`。这个值成为节点里 `interrupt()` 的返回值。

静态断点停在节点之前或之后。`interrupt()` 停在你写它的那一行，可以按状态决定要不要停。它依赖第 6 步的 checkpointer，恢复用的是第 4 步的 `Command`。

这一页的规则：

- 不要把 `interrupt()` 包进 `try/catch`。
- 同一次节点执行里，多个 `interrupt()` 的顺序保持不变。
- `interrupt()` 的参数要能序列化成 JSON。
- `interrupt()` 之前的副作用要能重复执行。恢复时节点会从头再跑到这一行。

常见决定是批准、拒绝、改状态之后再继续。目录是 `src/interrupts`。

## 9. `store`

[Stores](https://docs.langchain.com/oss/javascript/langgraph/stores) 是 `compile({ store })`，可以和 checkpointer 一起传。Store 里的键值不跟 `thread_id` 走。节点里直接读它。适合偏好、事实，以及要跨线程共享的数据。

[Memory](https://docs.langchain.com/oss/javascript/langgraph/add-memory) 的长期一节是同一件事，包括在节点里访问 store。`MemorySaver` 对应的内存实现是 `InMemoryStore`。目录是 `src/stores`。短期和裁剪仍在 `src/add-memory`。

## 10. 时间旅行

[Time travel](https://docs.langchain.com/oss/javascript/langgraph/use-time-travel) 读取一条线程上已经写下的 checkpoint，从某一步重放，或分叉出另一条路径。这依赖第 6 步的历史。目录是 `src/use-time-travel`。

## 11. 子图

[Subgraphs](https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs) 把一个编译过的图放进父图。父图可以把它当成节点，也可以在节点里当函数调用。

子图有自己的 checkpoint 命名空间。父图不会自动看见子图刚写的 state。要跨过这道边界，用第 9 步的 store，或让子图写回父图的 checkpoint。目录是 `src/use-subgraphs`。

## 12. 工作流和 agent

[Workflows and agents](https://docs.langchain.com/oss/javascript/langgraph/workflows-agents) 把前面的零件按控制权分成两类。Workflow 的路径是代码先定好的。Agent 由模型决定下一步和调用哪些工具。

这一页有六种：

| 模式 | 控制权在哪 |
| --- | --- |
| Prompt chaining | 代码按固定顺序把上一步的输出交给下一步 |
| Parallelization | 代码让多个节点处在同一个超步 |
| Routing | 代码或一次分类决定走哪条分支 |
| Orchestrator-worker | 编排节点用 `Send` 起一组 worker |
| Evaluator-optimizer | 评价节点决定再改一次，或结束 |
| Agents | 模型自己发出工具调用，直到不再调用 |

Quickstart 的计算器就是最后一种。那里的工具节点是手写的。这一页的 Agents 用 `ToolNode`。目录是 `src/workflows-agents`。

## 13. Functional API

[Functional API](https://docs.langchain.com/oss/javascript/langgraph/functional-api) 用 `entrypoint` 包住整个流程，用 `task` 标出一步工作。在 `entrypoint` 里 `await` 这个 `task`。持久化、暂停和流由这层运行时提供。

它适合把已经写好的函数，或别的框架里的 agent，接上 LangGraph 的运行时，再放到 Agent Server 上。新的图用前面的 Graph API。目录是 `src/functional-api`。

## 14. 教程

这两页把前面的图用在具体问题上。

[Agentic RAG](https://docs.langchain.com/oss/javascript/langgraph/agentic-rag) 由模型决定去检索，还是直接回答。目录是 `src/agentic-rag`。

[SQL agent](https://docs.langchain.com/oss/javascript/langgraph/sql-agent) 把问题和数据库连起来。目录是 `src/sql-agent`。

仓库自己的综合案例还没写。`langchain-docs` 里对应的是 `src/case/trip-desk.ts`。

## 图的形状之外

下面这些页观察、展示或交付已经编译好的图。它们不增加 `StateGraph` 的组成。

[Thinking in the Graph API](https://docs.langchain.com/oss/javascript/langgraph/thinking-in-graph-api) 是官网的走查。[Build checklist](https://docs.langchain.com/oss/javascript/langgraph/use-graph-api) 是建图时的清单。本文件按依赖重排了同一批概念。目录是 `src/thinking-in-graph-api` 和 `src/use-graph-api`。

[Visualize](https://docs.langchain.com/oss/javascript/langgraph/graph-api-visualize) 把图画成 Mermaid 或 PNG。目录是 `src/graph-api-visualize`。

[Pregel](https://docs.langchain.com/oss/javascript/langgraph/pregel) 是超步执行的运行时。同一个超步里的节点并行。下一个超步才看到这一步的更新。Graph API 页的 Super-steps 讲的是同一件事。目录是 `src/pregel`。

交付用这些目录：`src/local-server`、`src/application-structure`、`src/test`、`src/backward-compatibility`、`src/studio`、`src/ui`、`src/deploy`、`src/observability`。

前端三页把同一次运行画到界面上：`src/frontend/overview`、`src/frontend/graph-execution`、`src/frontend/custom-stream-channels`。

[Case studies](https://docs.langchain.com/oss/javascript/langgraph/case-studies) 在 `src/case-studies`。
