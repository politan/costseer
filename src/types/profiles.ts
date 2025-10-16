import type { Tables } from "../db/database.types";
import type { PlanSummaryDTO } from "./plans";

export type DbProfile = Tables<"profiles">;

// Profile shape returned by GET /api/profiles/me
export interface ProfileDTO extends DbProfile {
	plan: PlanSummaryDTO;
}


