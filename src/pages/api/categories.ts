import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "../../db/supabase.client";
import {
    handleApiError,
    successResponse,
    unauthorizedResponse,
} from "../../lib/http";
import * as categoriesService from "../../lib/categories.service";
import { CreateCategoryCommandSchema } from "../../lib/validation/categories";

export const prerender = false;

/**
 * GET /api/categories
 * Lists all categories available to the authenticated user
 * Returns both public categories and user's own categories
 * Sorted alphabetically by name
 */
export const GET: APIRoute = async ({ locals }) => {
    try {
        const supabase = locals.supabase;

        // TODO: In future iterations, extract userId from JWT
        // For now, use DEFAULT_USER_ID for mocking
        const userId = DEFAULT_USER_ID;

        if (!userId) {
            return unauthorizedResponse("User not authenticated");
        }

        // Fetch categories list
        const categories = await categoriesService.listCategories(supabase, userId);

        return successResponse(categories, 200, {
            "Cache-Control": "private, max-age=60",
        });
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * POST /api/categories
 * Creates a new category for the authenticated user
 * Enforces uniqueness constraint: (user_id, name) must be unique
 */
export const POST: APIRoute = async ({ request, locals }) => {
    try {
        const supabase = locals.supabase;

        // TODO: In future iterations, extract userId from JWT
        // For now, use DEFAULT_USER_ID for mocking
        const userId = DEFAULT_USER_ID;

        if (!userId) {
            return unauthorizedResponse("User not authenticated");
        }

        // Parse and validate request body
        const body = await request.json();
        const command = CreateCategoryCommandSchema.parse(body);

        // Create category
        const category = await categoriesService.createCategory(supabase, userId, command);

        return successResponse(category, 201, {
            Location: `/api/categories/${category.id}`,
        });
    } catch (error) {
        return handleApiError(error);
    }
};
