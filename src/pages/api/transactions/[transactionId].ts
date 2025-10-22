import type { APIRoute } from "astro";
import { DEFAULT_USER_ID } from "../../../db/supabase.client";
import {
    handleApiError,
    successResponse,
    unauthorizedResponse,
    notFoundResponse,
    noContentResponse,
} from "../../../lib/http";
import * as transactionsService from "../../../lib/transactions.service";
import {
    TransactionIdParamSchema,
    UpdateTransactionCommandSchema,
} from "../../../lib/validation/transactions";

export const prerender = false;

/**
 * GET /api/transactions/{transactionId}
 * Retrieves a single transaction by ID
 */
export const GET: APIRoute = async ({ params, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { transactionId } = TransactionIdParamSchema.parse(params);

        // Fetch transaction
        const transaction = await transactionsService.getTransactionById(
            supabase,
            transactionId
        );

        if (!transaction) {
            return notFoundResponse("Transaction not found");
        }

        return successResponse(transaction, 200);
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * PUT /api/transactions/{transactionId}
 * Updates an existing transaction
 * Recomputes base currency amount if amount, currency, or date changes
 */
export const PUT: APIRoute = async ({ params, request, locals }) => {
    try {
        const supabase = locals.supabase;

        // TODO: In future iterations, extract userId from JWT
        // For now, use DEFAULT_USER_ID for mocking
        const userId = DEFAULT_USER_ID;

        if (!userId) {
            return unauthorizedResponse("User not authenticated");
        }

        // Validate path parameter
        const { transactionId } = TransactionIdParamSchema.parse(params);

        // Parse and validate request body
        const body = await request.json();
        const command = UpdateTransactionCommandSchema.parse(body);

        // Update transaction
        const transaction = await transactionsService.updateTransaction(
            supabase,
            transactionId,
            command,
            userId
        );

        if (!transaction) {
            return notFoundResponse("Transaction not found");
        }

        return successResponse(transaction, 200);
    } catch (error) {
        return handleApiError(error);
    }
};

/**
 * DELETE /api/transactions/{transactionId}
 * Deletes a transaction and its category associations
 */
export const DELETE: APIRoute = async ({ params, locals }) => {
    try {
        const supabase = locals.supabase;

        // Validate path parameter
        const { transactionId } = TransactionIdParamSchema.parse(params);

        // Delete transaction
        const deleted = await transactionsService.deleteTransaction(
            supabase,
            transactionId
        );

        if (!deleted) {
            return notFoundResponse("Transaction not found");
        }

        return noContentResponse();
    } catch (error) {
        return handleApiError(error);
    }
};
