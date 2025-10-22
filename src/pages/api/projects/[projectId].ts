import type { APIRoute } from "astro";

import {
    handleApiError,
    successResponse,
    notFoundResponse,
    noContentResponse,
} from "../../../lib/http";
import * as projectsService from "../../../lib/projects.service";
import {
    ProjectIdParamSchema,
    UpdateProjectSchema,
} from "../../../lib/validation/projects";

export const prerender = false;

/**
 * GET /api/projects/{projectId}
 * Retrieves a single project by ID
 */
export const GET: APIRoute = async ({ params, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Fetch project
        const project = await projectsService.getById(supabase, projectId);

        if (!project) {
            return notFoundResponse("Project not found");
        }

        return successResponse(project, 200);
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * PUT /api/projects/{projectId}
 * Updates a project's name
 * Enforces uniqueness constraint
 */
export const PUT: APIRoute = async ({ params, request, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Parse and validate request body
        const body = await request.json();
        const command = UpdateProjectSchema.parse(body);

        // Update project
        const project = await projectsService.update(supabase, projectId, command);

        if (!project) {
            return notFoundResponse("Project not found");
        }

        return successResponse(project, 200);
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * DELETE /api/projects/{projectId}
 * Deletes a project
 * Database cascades to dependent records via FK constraints
 */
export const DELETE: APIRoute = async ({ params, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Delete project
        const deleted = await projectsService.remove(supabase, projectId);

        if (!deleted) {
            return notFoundResponse("Project not found");
        }

        return noContentResponse();
    } catch (error) {
        return handleApiError(error);
    }
};
