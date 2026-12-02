/**
 * model 是推理引擎。
 * checkpointer 按 thread_id 保存这一条对话，人工接入的暂停点也在这里。
 * store 跨 thread 保存出行偏好。
 */
import { InMemoryStore, MemorySaver } from "@langchain/langgraph";
import { docsModel } from "../../model";

export const model = docsModel();
export const store = new InMemoryStore();
export const checkpointer = new MemorySaver();
