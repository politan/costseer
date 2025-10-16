import type { Tables } from "../db/database.types";

export type DbPlan = Tables<"plans">;

// Minimal plan representation required by API responses (e.g., in ProfileDTO)
export interface PlanSummaryDTO extends Pick<DbPlan, "id" | "name" | "project_limit" | "transaction_limit"> {}


