import type { APIRoute } from "astro";
import {
    handleApiError,
} from "../../../../lib/http";
import * as projectsService from "../../../../lib/projects.service";
import {
    ProjectIdParamSchema,
    ProjectExportQuerySchema,
} from "../../../../lib/validation/projects";

export const prerender = false;

/**
 * GET /api/projects/{projectId}/export
 * Exports project transactions as CSV file
 * Enforces plan-based export window limits
 */
export const GET: APIRoute = async ({ params, request, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Parse and validate query parameters
        const url = new URL(request.url);
        const rawQuery = {
            format: url.searchParams.get("format"),
        };

        // Validate format parameter (only CSV is supported)
        ProjectExportQuerySchema.parse(rawQuery);

        // Get CSV stream
        const csvStream = await projectsService.exportTransactionsCsv(supabase, projectId);

        // Return streaming response with appropriate headers
        return new Response(csvStream, {
            status: 200,
            headers: {
                "Content-Type": "text/csv",
                "Content-Disposition": `attachment; filename="project-${projectId}-transactions.csv"`,
                "Cache-Control": "no-cache",
            },
        });
    } catch (error) {
        return handleApiError(error);
    }
};
