/**
 * 同一次 createAgent。middleware 数组的顺序就是 beforeModel 的执行顺序：
 * 先脱敏，再查看脱敏后的文本，再裁剪，再规定下一个工具，最后在 send_email 前暂停。
 */
import { createAgent, humanInTheLoopMiddleware, piiMiddleware, toolStrategy } from "langchain";
import { checkpointer, model, store } from "./memory";
import { SYSTEM_PROMPT } from "./messages";
import { forceToolOrder, showRedactedInput, trimHistory } from "./middleware";
import { tripPlanSchema } from "./plan";
import { askResearcher, getPreference, getWeather, savePreference, sendEmail } from "./tools";

export const agent = createAgent({
  model,
  tools: [savePreference, getPreference, getWeather, askResearcher, sendEmail],
  systemPrompt: SYSTEM_PROMPT,
  responseFormat: toolStrategy(tripPlanSchema),
  middleware: [
    piiMiddleware("email", { strategy: "redact", applyToInput: true }),
    showRedactedInput,
    trimHistory,
    forceToolOrder,
    humanInTheLoopMiddleware({
      interruptOn: {
        send_email: { allowedDecisions: ["approve", "reject"] },
      },
    }),
  ],
  checkpointer,
  store,
  name: "desk",
});
