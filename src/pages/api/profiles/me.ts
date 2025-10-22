import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "../../../db/supabase.client";
import { createEndpointLogger } from "../../../lib/logger";
import { fetchProfileWithPlan } from "../../../lib/profiles.service";

// Create logger instance for this endpoint
const logger = createEndpointLogger("GET /api/profiles/me");

/**
 * GET /api/profiles/me
 *
 * Returns the profile of the currently authenticated user along with their plan information.
 * Currently uses DEFAULT_USER_ID mock - authentication will be implemented later.
 *
 * @returns {ProfileDTO} 200 - User profile with plan details
 * @returns {Error} 404 - Profile not found
 * @returns {Error} 500 - Internal server error
 */
export const GET: APIRoute = async ({ request, locals }) => {
    try {
        // Optional: Validate Accept header
        const acceptHeader = request.headers.get("Accept");
        if (acceptHeader && !acceptHeader.includes("application/json") && !acceptHeader.includes("*/*")) {
            return new Response(
                JSON.stringify({
                    error: {
                        code: "NOT_ACCEPTABLE",
                        message: "This endpoint only supports application/json",
                    },
                }),
                {
                    status: 406,
                    headers: {
                        "Content-Type": "application/json; charset=utf-8",
                    },
                }
            );
        }

        // Get Supabase client from context
        const supabase = locals.supabase;

        // Use mock user ID (auth to be implemented later)
        const userId = DEFAULT_USER_ID;

        // Fetch profile with plan information
        const profile = await fetchProfileWithPlan(supabase, userId);

        // Handle case where profile doesn't exist
        if (!profile) {
            return new Response(
                JSON.stringify({
                    error: {
                        code: "PROFILE_NOT_FOUND",
                        message: "Profile not found",
                    },
                }),
                {
                    status: 404,
                    headers: {
                        "Content-Type": "application/json; charset=utf-8",
                        "Cache-Control": "no-store",
                    },
                }
            );
        }

        // Return successful response with profile data
        return new Response(JSON.stringify(profile), {
            status: 200,
            headers: {
                "Content-Type": "application/json; charset=utf-8",
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        // Log error with full context
        logger.error(
            "Failed to fetch user profile",
            {
                userId: DEFAULT_USER_ID,
            },
            error instanceof Error ? error : new Error(String(error))
        );

        // Return generic error response
        return new Response(
            JSON.stringify({
                error: {
                    code: "INTERNAL_SERVER_ERROR",
                    message: "An unexpected error occurred",
                },
            }),
            {
                status: 500,
                headers: {
                    "Content-Type": "application/json; charset=utf-8",
                    "Cache-Control": "no-store",
                },
            }
        );
    }
};
