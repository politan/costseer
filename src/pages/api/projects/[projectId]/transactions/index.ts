import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "../../../../../db/supabase.client";
import {
    handleApiError,
    successResponse,
    unauthorizedResponse,
    notFoundResponse,
} from "../../../../../lib/http";
import * as transactionsService from "../../../../../lib/transactions.service";
import * as projectsService from "../../../../../lib/projects.service";
import {
    ProjectIdParamSchema,
    TransactionsListQuerySchema,
    CreateTransactionCommandSchema,
} from "../../../../../lib/validation/transactions";

export const prerender = false;

/**
 * GET /api/projects/{projectId}/transactions
 * Lists transactions for a project with pagination, sorting, and filtering
 */
export const GET: APIRoute = async ({ params, request, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Verify project exists and is accessible
        const project = await projectsService.getById(supabase, projectId);
        if (!project) {
            return notFoundResponse("Project not found");
        }

        // Parse and validate query parameters
        const url = new URL(request.url);
        const rawQuery = {
            page: url.searchParams.get("page"),
            pageSize: url.searchParams.get("pageSize"),
            sortBy: url.searchParams.get("sortBy"),
            order: url.searchParams.get("order"),
            type: url.searchParams.get("type"),
        };

        const query = TransactionsListQuerySchema.parse(rawQuery);

        // Fetch transactions list
        const result = await transactionsService.listTransactions(
            supabase,
            projectId,
            query
        );

        return successResponse(result, 200);
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * POST /api/projects/{projectId}/transactions
 * Creates a new transaction for a project
 * Enforces plan limits and validates exchange rates
 */
export const POST: APIRoute = async ({ params, request, locals }) => {
    try {
        const supabase = locals.supabase;

        // TODO: In future iterations, extract userId from JWT
        // For now, use DEFAULT_USER_ID for mocking
        const userId = DEFAULT_USER_ID;

        if (!userId) {
            return unauthorizedResponse("User not authenticated");
        }

        // Validate path parameter
        const { projectId } = ProjectIdParamSchema.parse(params);

        // Verify project exists and is accessible
        const project = await projectsService.getById(supabase, projectId);
        if (!project) {
            return notFoundResponse("Project not found");
        }

        // Parse and validate request body
        const body = await request.json();
        const command = CreateTransactionCommandSchema.parse(body);

        // Create transaction
        const transaction = await transactionsService.createTransaction(
            supabase,
            projectId,
            command,
            userId
        );

        return successResponse(transaction, 201);
    } catch (error) {
        return handleApiError(error);
    }
};
