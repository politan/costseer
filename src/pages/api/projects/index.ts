import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "../../../db/supabase.client";
import {
    handleApiError,
    successResponse,
    unauthorizedResponse,
} from "../../../lib/http";
import * as projectsService from "../../../lib/projects.service";
import {
    ProjectsListQuerySchema,
    CreateProjectSchema,
} from "../../../lib/validation/projects";

/**
 * GET /api/projects
 * Lists all projects for the authenticated user with pagination
 */
export const GET: APIRoute = async ({ request, locals }) => {
    try {
        const supabase = locals.supabase;

        // Parse and validate query parameters
        const url = new URL(request.url);
        const rawQuery = {
            page: url.searchParams.get("page"),
            pageSize: url.searchParams.get("pageSize"),
        };

        const query = ProjectsListQuerySchema.parse(rawQuery);

        // Fetch projects list
        const result = await projectsService.list(supabase, query);

        return successResponse(result, 200);
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * POST /api/projects
 * Creates a new project for the authenticated user
 * Enforces plan limits and name uniqueness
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
        const command = CreateProjectSchema.parse(body);

        // Create project
        const project = await projectsService.create(supabase, userId, command);

        return successResponse(project, 201);
    } catch (error) {
        return handleApiError(error);
    }
};
