/**
 * responseFormat。title 会变成 toolStrategy 生成的工具名 TripPlan。
 * 循环结束时，这份对象出现在 structuredResponse。
 */
export const tripPlanSchema = {
  title: "TripPlan",
  description: "Final trip result for this turn.",
  type: "object" as const,
  properties: {
    city: { type: "string" },
    transport: { type: "string" },
    weather: { type: "string" },
    note: { type: "string" },
    emailSent: { type: "boolean" },
  },
  required: ["city", "transport", "weather", "note", "emailSent"],
  additionalProperties: false,
};

export type TripPlan = {
  city: string;
  transport: string;
  weather: string;
  note: string;
  emailSent: boolean;
};

export function readPlan(value: unknown): TripPlan {
  if (!value || typeof value !== "object") throw new Error(`TripPlan missing: ${JSON.stringify(value)}`);
  const plan = value as Record<string, unknown>;
  if (
    typeof plan.city !== "string" ||
    typeof plan.transport !== "string" ||
    typeof plan.weather !== "string" ||
    typeof plan.note !== "string" ||
    typeof plan.emailSent !== "boolean"
  ) {
    throw new Error(`unexpected TripPlan ${JSON.stringify(plan)}`);
  }
  return {
    city: plan.city,
    transport: plan.transport,
    weather: plan.weather,
    note: plan.note,
    emailSent: plan.emailSent,
  };
}
