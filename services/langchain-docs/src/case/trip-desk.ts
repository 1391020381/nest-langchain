/**
 * 综合案例：出差助手。入口只负责启动，阅读顺序：
 *
 * messages.ts    系统提示和两轮用户输入
 * plan.ts        结束时交出的 TripPlan
 * memory.ts      model、checkpointer、store
 * tools.ts       五个工具和 researcher 子代理
 * middleware.ts  脱敏观察、裁剪、工具顺序
 * agent.ts       createAgent 把上面装进同一次循环
 * stream.ts      同一次运行的 updates / custom / values
 * run.ts         规划、批准、换线程读取
 * trace.ts       这几步之间共用的完成记录
 *
 * bun services/langchain-docs/src/case/trip-desk.ts
 */
import { main } from "./trip-desk/run";

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
