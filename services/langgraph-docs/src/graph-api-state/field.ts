import type { StateSchemaField } from "@langchain/langgraph";
import type { ZodType } from "zod";

// Zod 3.25 validates through Standard Schema. StateSchema's type also asks
// for Standard JSON Schema, which this Zod build does not declare.
export function field<Output>(
  schema: ZodType<Output>,
): StateSchemaField<Output, Output> {
  return schema as unknown as StateSchemaField<Output, Output>;
}
