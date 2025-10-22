import type { APIRoute } from "astro";
import {
    handleApiError,
    successResponse,
} from "../../../../lib/http";
import * as projectsService from "../../../../lib/projects.service";
import {
    ProjectIdParamSchema,
    ProjectDashboardQuerySchema,
} from "../../../../lib/validation/projects";

export const prerender = false;

/**
 * GET /api/projects/{projectId}/dashboard
 * Retrieves aggregated financial summary and trends for a project
 * Supports optional date range filtering via query parameters
 */
export const GET: APIRoute = async ({ params, request, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Parse and validate query parameters
        const url = new URL(request.url);
        const rawQuery = {
            startDate: url.searchParams.get("startDate"),
            endDate: url.searchParams.get("endDate"),
        };

        const query = ProjectDashboardQuerySchema.parse(rawQuery);

        // Fetch dashboard data
        const dashboard = await projectsService.getDashboard(supabase, projectId, query);

        return successResponse(dashboard, 200);
    } catch (error) {
        return handleApiError(error);
    }
};
