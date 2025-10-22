import type { SupabaseClient } from "../db/supabase.client";
import { DEFAULT_USER_ID } from "../db/supabase.client";
import type {
    TransactionDTO,
    TransactionsListQuery,
    TransactionsListResponse,
    CreateTransactionCommand,
    UpdateTransactionCommand,
} from "../types/transactions";
import type { DbTransaction } from "../types/transactions";

import { HttpError } from "./http";
import { convertAmount, hasRateForDate } from "./exchange-rates.service";
import { assertMonthlyTransactionCapacity } from "./plan-limits.service";
import {
    validateAccessibleCategories,
    fetchCategoriesForTransactions,
} from "./categories.service";

/**
 * Mock transaction data store
 */
const mockTransactions: DbTransaction[] = [
    {
        id: "trans-001",
        project_id: "550e8400-e29b-41d4-a716-446655440001",
        title: "Client Payment - January",
        amount: 5000.0,
        currency: "PLN",
        amount_in_base_currency: 5000.0,
        date: "2025-01-15T00:00:00Z",
        type: "income",
        attachment_url: null,
        created_at: "2025-01-15T10:30:00Z",
    },
    {
        id: "trans-002",
        project_id: "550e8400-e29b-41d4-a716-446655440001",
        title: "Office Supplies",
        amount: 400.0,
        currency: "USD",
        amount_in_base_currency: 1600.0,
        date: "2025-01-16T00:00:00Z",
        type: "expense",
        attachment_url: null,
        created_at: "2025-01-16T14:20:00Z",
    },
    {
        id: "trans-003",
        project_id: "550e8400-e29b-41d4-a716-446655440001",
        title: "Software Subscription",
        amount: 100.0,
        currency: "EUR",
        amount_in_base_currency: 435.0,
        date: "2025-01-17T00:00:00Z",
        type: "expense",
        attachment_url: null,
        created_at: "2025-01-17T09:15:00Z",
    },
];

/**
 * Mock transaction-category join table
 */
const mockTransactionCategories: Record<string, string[]> = {
    "trans-001": ["550e8400-e29b-41d4-a716-446655440010", "550e8400-e29b-41d4-a716-446655440020"],
    "trans-002": ["550e8400-e29b-41d4-a716-446655440011"],
    "trans-003": ["550e8400-e29b-41d4-a716-446655440012", "550e8400-e29b-41d4-a716-446655440013"],
};

/**
 * Lists transactions for a project with pagination, sorting, and filtering
 *
 * @param supabase - Supabase client instance
 * @param projectId - Project ID to list transactions for
 * @param query - Query parameters for pagination, sorting, and filtering
 * @returns Paginated list of transactions with categories
 */
export async function listTransactions(
    supabase: SupabaseClient,
    projectId: string,
    query: TransactionsListQuery
): Promise<TransactionsListResponse> {
    const { page = 1, pageSize = 50, sortBy = "date", order = "desc", type } = query;

    // Filter transactions by project
    let filtered = mockTransactions.filter((t) => t.project_id === projectId);

    // Apply type filter if provided
    if (type) {
        filtered = filtered.filter((t) => t.type === type);
    }

    // Apply sorting
    filtered.sort((a, b) => {
        let comparison = 0;

        if (sortBy === "date") {
            comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
        } else if (sortBy === "amount") {
            comparison = a.amount_in_base_currency - b.amount_in_base_currency;
        }

        return order === "asc" ? comparison : -comparison;
    });

    // Calculate pagination
    const total = filtered.length;
    const offset = (page - 1) * pageSize;
    const paginated = filtered.slice(offset, offset + pageSize);

    // Fetch categories for all transactions in this page
    const transactionIds = paginated.map((t) => t.id);
    const categoriesMap = await fetchCategoriesForTransactions(supabase, transactionIds);

    // Build DTOs with categories
    const data: TransactionDTO[] = paginated.map((transaction) => ({
        ...transaction,
        categories: categoriesMap[transaction.id] || [],
    }));

    return {
        data,
        pagination: {
            page,
            pageSize,
            total,
        },
    };

    /* Real implementation would be:
    const { page = 1, pageSize = 50, sortBy = 'date', order = 'desc', type } = query;
    const offset = (page - 1) * pageSize;

    let queryBuilder = supabase
        .from('transactions')
        .select('*, transaction_categories(category:categories(id, name))', { count: 'exact' })
        .eq('project_id', projectId);

    if (type) {
        queryBuilder = queryBuilder.eq('type', type);
    }

    // Apply sorting
    const sortColumn = sortBy === 'date' ? 'date' : 'amount_in_base_currency';
    queryBuilder = queryBuilder.order(sortColumn, { ascending: order === 'asc' });

    // Apply pagination
    queryBuilder = queryBuilder.range(offset, offset + pageSize - 1);

    const { data: transactions, error, count } = await queryBuilder;

    if (error) {
        throw new HttpError(500, 'internal_server_error', 'Failed to fetch transactions');
    }

    // Transform to DTOs
    const data: TransactionDTO[] = (transactions || []).map(transaction => ({
        ...transaction,
        categories: transaction.transaction_categories?.map(tc => ({
            id: tc.category.id,
            name: tc.category.name,
        })) || [],
    }));

    return {
        data,
        pagination: {
            page,
            pageSize,
            total: count || 0,
        },
    };
    */
}

/**
 * Creates a new transaction with plan limit enforcement and currency conversion
 *
 * @param supabase - Supabase client instance
 * @param projectId - Project ID to create transaction in
 * @param command - Transaction creation command
 * @param userId - User ID (defaults to DEFAULT_USER_ID)
 * @returns Created transaction with categories
 */
export async function createTransaction(
    supabase: SupabaseClient,
    projectId: string,
    command: CreateTransactionCommand,
    userId: string = DEFAULT_USER_ID
): Promise<TransactionDTO> {
    // 1. Enforce plan limits
    await assertMonthlyTransactionCapacity(supabase, userId);

    // 2. Validate that exchange rate exists for non-PLN currencies
    if (command.currency !== "PLN") {
        const hasRate = await hasRateForDate(supabase, command.currency, command.date);
        if (!hasRate) {
            throw new HttpError(
                400,
                "EXCHANGE_RATE_UNAVAILABLE",
                `Exchange rate unavailable for ${command.currency} on ${command.date}`
            );
        }
    }

    // 3. Convert amount to base currency (PLN)
    let amountInBaseCurrency: number;
    if (command.currency === "PLN") {
        amountInBaseCurrency = command.amount;
    } else {
        const converted = await convertAmount(
            supabase,
            command.amount,
            command.currency,
            "PLN",
            command.date
        );
        if (converted === null) {
            throw new HttpError(
                400,
                "EXCHANGE_RATE_UNAVAILABLE",
                `Exchange rate unavailable for ${command.currency} on ${command.date}`
            );
        }
        amountInBaseCurrency = converted;
    }

    // 4. Validate category IDs if provided
    let validCategoryIds: string[] = [];
    if (command.category_ids && command.category_ids.length > 0) {
        validCategoryIds = await validateAccessibleCategories(
            supabase,
            command.category_ids,
            userId
        );

        // If some categories are inaccessible, return error with details
        if (validCategoryIds.length !== command.category_ids.length) {
            const invalidIds = command.category_ids.filter((id) => !validCategoryIds.includes(id));
            throw new HttpError(
                400,
                "VALIDATION_ERROR",
                "Some categories are not accessible",
                {
                    invalid_category_ids: invalidIds,
                }
            );
        }
    }

    // 5. Create transaction record
    const dateAsTimestamp = `${command.date}T00:00:00Z`;
    const newTransaction: DbTransaction = {
        id: crypto.randomUUID(),
        project_id: projectId,
        title: command.title,
        amount: command.amount,
        currency: command.currency,
        amount_in_base_currency: amountInBaseCurrency,
        date: dateAsTimestamp,
        type: command.type,
        attachment_url: null,
        created_at: new Date().toISOString(),
    };

    mockTransactions.push(newTransaction);

    // 6. Link categories if provided
    if (validCategoryIds.length > 0) {
        mockTransactionCategories[newTransaction.id] = validCategoryIds;
    }

    // 7. Fetch categories and return full DTO
    const categoriesMap = await fetchCategoriesForTransactions(supabase, [newTransaction.id]);

    const transactionDTO: TransactionDTO = {
        ...newTransaction,
        categories: categoriesMap[newTransaction.id] || [],
    };

    return transactionDTO;

    /* Real implementation would be:
    // 1-4: Same validation steps

    // 5. Insert transaction
    const { data: transaction, error: insertError } = await supabase
        .from('transactions')
        .insert({
            project_id: projectId,
            title: command.title,
            amount: command.amount,
            currency: command.currency,
            amount_in_base_currency: amountInBaseCurrency,
            date: `${command.date}T00:00:00Z`,
            type: command.type,
        })
        .select()
        .single();

    if (insertError || !transaction) {
        throw new HttpError(500, 'internal_server_error', 'Failed to create transaction');
    }

    // 6. Link categories
    if (validCategoryIds.length > 0) {
        const categoryLinks = validCategoryIds.map(categoryId => ({
            transaction_id: transaction.id,
            category_id: categoryId,
        }));

        const { error: linkError } = await supabase
            .from('transaction_categories')
            .insert(categoryLinks);

        if (linkError) {
            throw new HttpError(500, 'internal_server_error', 'Failed to link categories');
        }
    }

    // 7. Fetch and return with categories
    const categoriesMap = await fetchCategoriesForTransactions(supabase, [transaction.id]);

    return {
        ...transaction,
        categories: categoriesMap[transaction.id] || [],
    };
    */
}

/**
 * Updates an existing transaction
 * Recomputes base currency amount if amount, currency, or date changes
 *
 * @param supabase - Supabase client instance
 * @param transactionId - Transaction ID to update
 * @param command - Update command with partial fields
 * @param userId - User ID (defaults to DEFAULT_USER_ID)
 * @returns Updated transaction with categories
 */
export async function updateTransaction(
    supabase: SupabaseClient,
    transactionId: string,
    command: UpdateTransactionCommand,
    userId: string = DEFAULT_USER_ID
): Promise<TransactionDTO | null> {
    // 1. Load existing transaction
    const transactionIndex = mockTransactions.findIndex((t) => t.id === transactionId);
    if (transactionIndex === -1) {
        return null;
    }

    const existingTransaction = { ...mockTransactions[transactionIndex] };

    // 2. Determine if we need to recompute base currency amount
    const amountChanged = command.amount !== undefined && command.amount !== existingTransaction.amount;
    const currencyChanged = command.currency !== undefined && command.currency !== existingTransaction.currency;
    const dateChanged = command.date !== undefined && command.date !== existingTransaction.date.substring(0, 10);

    let newAmountInBaseCurrency = existingTransaction.amount_in_base_currency;

    if (amountChanged || currencyChanged || dateChanged) {
        const finalAmount = command.amount ?? existingTransaction.amount;
        const finalCurrency = command.currency ?? existingTransaction.currency;
        const finalDate = command.date ?? existingTransaction.date.substring(0, 10);

        // Validate exchange rate exists for non-PLN
        if (finalCurrency !== "PLN") {
            const hasRate = await hasRateForDate(supabase, finalCurrency, finalDate);
            if (!hasRate) {
                throw new HttpError(
                    400,
                    "EXCHANGE_RATE_UNAVAILABLE",
                    `Exchange rate unavailable for ${finalCurrency} on ${finalDate}`
                );
            }
        }

        // Recompute base currency amount
        if (finalCurrency === "PLN") {
            newAmountInBaseCurrency = finalAmount;
        } else {
            const converted = await convertAmount(supabase, finalAmount, finalCurrency, "PLN", finalDate);
            if (converted === null) {
                throw new HttpError(
                    400,
                    "EXCHANGE_RATE_UNAVAILABLE",
                    `Exchange rate unavailable for ${finalCurrency} on ${finalDate}`
                );
            }
            newAmountInBaseCurrency = converted;
        }
    }

    // 3. Update base transaction fields
    const updatedTransaction: DbTransaction = {
        ...existingTransaction,
        ...(command.title !== undefined && { title: command.title }),
        ...(command.amount !== undefined && { amount: command.amount }),
        ...(command.currency !== undefined && { currency: command.currency }),
        ...(command.type !== undefined && { type: command.type }),
        ...(command.date !== undefined && { date: `${command.date}T00:00:00Z` }),
        amount_in_base_currency: newAmountInBaseCurrency,
    };

    mockTransactions[transactionIndex] = updatedTransaction;

    // 4. Handle category updates if provided
    if (command.category_ids !== undefined) {
        if (command.category_ids.length === 0) {
            // Remove all categories
            delete mockTransactionCategories[transactionId];
        } else {
            // Validate new category IDs
            const validCategoryIds = await validateAccessibleCategories(
                supabase,
                command.category_ids,
                userId
            );

            if (validCategoryIds.length !== command.category_ids.length) {
                const invalidIds = command.category_ids.filter((id) => !validCategoryIds.includes(id));
                throw new HttpError(
                    400,
                    "VALIDATION_ERROR",
                    "Some categories are not accessible",
                    {
                        invalid_category_ids: invalidIds,
                    }
                );
            }

            // Replace categories
            mockTransactionCategories[transactionId] = validCategoryIds;
        }
    }

    // 5. Fetch categories and return full DTO
    const categoriesMap = await fetchCategoriesForTransactions(supabase, [transactionId]);

    return {
        ...updatedTransaction,
        categories: categoriesMap[transactionId] || [],
    };

    /* Real implementation would be similar with actual DB queries */
}

/**
 * Deletes a transaction and its category associations
 *
 * @param supabase - Supabase client instance
 * @param transactionId - Transaction ID to delete
 * @returns true if deleted, false if not found
 */
export async function deleteTransaction(
    supabase: SupabaseClient,
    transactionId: string
): Promise<boolean> {
    const transactionIndex = mockTransactions.findIndex((t) => t.id === transactionId);

    if (transactionIndex === -1) {
        return false;
    }

    // Delete from mock data
    mockTransactions.splice(transactionIndex, 1);

    // Delete category associations
    delete mockTransactionCategories[transactionId];

    return true;

    /* Real implementation would be:
    // Delete category associations first
    const { error: deleteLinksError } = await supabase
        .from('transaction_categories')
        .delete()
        .eq('transaction_id', transactionId);

    if (deleteLinksError) {
        throw new HttpError(500, 'internal_server_error', 'Failed to delete category links');
    }

    // Delete transaction (RLS ensures user ownership)
    const { error: deleteError, count } = await supabase
        .from('transactions')
        .delete({ count: 'exact' })
        .eq('id', transactionId);

    if (deleteError) {
        throw new HttpError(500, 'internal_server_error', 'Failed to delete transaction');
    }

    return count > 0;
    */
}

/**
 * Gets a single transaction by ID if accessible to the user (via RLS)
 *
 * @param supabase - Supabase client instance
 * @param transactionId - Transaction ID to fetch
 * @returns Transaction DTO or null if not found
 */
export async function getTransactionById(
    supabase: SupabaseClient,
    transactionId: string
): Promise<TransactionDTO | null> {
    const transaction = mockTransactions.find((t) => t.id === transactionId);

    if (!transaction) {
        return null;
    }

    // Fetch categories
    const categoriesMap = await fetchCategoriesForTransactions(supabase, [transactionId]);

    return {
        ...transaction,
        categories: categoriesMap[transactionId] || [],
    };

    /* Real implementation would use RLS automatically:
    const { data, error } = await supabase
        .from('transactions')
        .select('*, transaction_categories(category:categories(id, name))')
        .eq('id', transactionId)
        .single();

    if (error || !data) {
        return null;
    }

    return {
        ...data,
        categories: data.transaction_categories?.map(tc => ({
            id: tc.category.id,
            name: tc.category.name,
        })) || [],
    };
    */
}
