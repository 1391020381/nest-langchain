/**
 * systemPrompt 在构造 agent 时写入。
 * USER_PLAN / USER_RECALL 是两次调用传入的 messages，分别落在两条 thread 上。
 */
export const PLAN_THREAD = "trip-plan";
export const RECALL_THREAD = "trip-recall";
export const USER_ID = "ada";
export const EMAIL = "ada@example.com";

export const USER_PLAN = `My email is ${EMAIL}. I am user ${USER_ID}. Save transport rail, check the weather in Shanghai, ask the researcher for one sentence about Shanghai, then email boss that the trip is ready.`;
export const USER_RECALL = `Look up the stored transport for user ${USER_ID}.`;

export const SYSTEM_PROMPT = [
  "You are the trip desk.",
  "Call only the tool required for this step.",
  "save_preference and get_preference use user_id ada. The transport value is the word rail.",
  "get_weather's city argument is Shanghai.",
  "ask_researcher asks for one sentence about Shanghai.",
  "send_email's recipient is boss.",
  "On the planning turn, TripPlan uses city Shanghai, transport rail, the weather tool text, the researcher sentence, and emailSent true only after send_email returns.",
  "On a lookup turn, TripPlan uses the stored transport, emailSent false, city unknown, and empty weather and note.",
].join(" ");
