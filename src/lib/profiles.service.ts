import type { SupabaseClient } from "../db/supabase.client";
import type { ProfileDTO } from "../types/profiles";
import { HttpError } from "./http";

/**
 * Fetches the profile of a user along with their associated plan information.
 *
 * @param supabase - Authenticated Supabase client instance
 * @param userId - The ID of the user whose profile to fetch
 * @returns Promise resolving to ProfileDTO or null if profile doesn't exist
 * @throws Error if database query fails
 */
export async function fetchProfileWithPlan(
    supabase: SupabaseClient,
    userId: string
): Promise<ProfileDTO | null> {
    // Fetch profile with related plan data in a single query
    const { data, error } = await supabase
        .from("profiles")
        .select(
            `
			id,
			plan_id,
			created_at,
			plan:plans (
				id,
				name,
				project_limit,
				transaction_limit
			)
		`
        )
        .eq("id", userId)
        .single();

    // Handle query errors
    if (error) {
        // If no rows found, return null (not an error case)
        if (error.code === "PGRST116") {
            return null;
        }
        // For other errors, throw HttpError for consistent error handling
        throw new HttpError(500, "database_error", `Failed to fetch profile: ${error.message}`);
    }

    // Validate that plan data exists (should always exist due to FK constraint)
    if (!data.plan) {
        throw new HttpError(500, "data_integrity_error", "Profile exists but associated plan not found");
    }

    // Transform the response to match ProfileDTO structure
    return {
        id: data.id,
        plan_id: data.plan_id,
        created_at: data.created_at,
        plan: {
            id: data.plan.id,
            name: data.plan.name,
            project_limit: data.plan.project_limit,
            transaction_limit: data.plan.transaction_limit,
        },
    };
}
