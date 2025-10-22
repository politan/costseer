import type { SupabaseClient } from "../db/supabase.client";
import { DEFAULT_USER_ID } from "../db/supabase.client";
import type { CategoryDTO, CategorySummaryDTO, CreateCategoryCommand } from "../types/categories";
import { HttpError } from "./http";

// Mock data store (temporary - will be replaced with real DB calls)
const mockCategories: CategoryDTO[] = [
    {
        id: "550e8400-e29b-41d4-a716-446655440010",
        name: "Food & Dining",
        user_id: null, // Public category
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440011",
        name: "Transportation",
        user_id: null, // Public category
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440012",
        name: "Entertainment",
        user_id: null, // Public category
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440013",
        name: "Utilities",
        user_id: null, // Public category
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440014",
        name: "Healthcare",
        user_id: null, // Public category
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440020",
        name: "My Custom Category",
        user_id: DEFAULT_USER_ID, // User's own category
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440021",
        name: "Business Expenses",
        user_id: DEFAULT_USER_ID, // User's own category
    },
];

/**
 * Lists all categories available to the user
 * Returns both public categories (user_id IS NULL) and user's own categories
 * Excludes archived categories
 * Sorted alphabetically by name
 */
export async function listCategories(
    supabase: SupabaseClient,
    userId: string
): Promise<CategoryDTO[]> {
    // Mock implementation - filter by user_id IS NULL (public) OR user_id = userId
    // In real implementation, RLS will handle this automatically
    const categories = mockCategories
        .filter((c) => c.user_id === null || c.user_id === userId)
        .sort((a, b) => a.name.localeCompare(b.name));

    return categories;
}

/**
 * Creates a new category for the authenticated user
 * Enforces uniqueness constraint: (user_id, name) must be unique
 * Name is trimmed before saving
 */
export async function createCategory(
    supabase: SupabaseClient,
    userId: string,
    command: CreateCategoryCommand
): Promise<CategoryDTO> {
    const trimmedName = command.name.trim();

    // Check uniqueness: (user_id, name) must be unique for this user
    const existingCategory = mockCategories.find(
        (c) => c.user_id === userId && c.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (existingCategory) {
        throw new HttpError(
            400,
            "duplicate_category",
            "Category with this name already exists",
            { name: "A category with this name already exists for your account" }
        );
    }

    // Create new category
    const newCategory: CategoryDTO = {
        id: crypto.randomUUID(),
        name: trimmedName,
        user_id: userId,
    };

    mockCategories.push(newCategory);

    return newCategory;
}

/**
 * Validates that all provided category IDs are accessible to the user
 * Returns only the IDs that exist and are accessible (public or owned by user)
 * Per RLS rules: categories are accessible if user_id IS NULL (public) OR user_id = userId
 *
 * @param supabase - Supabase client instance
 * @param categoryIds - Array of category IDs to validate
 * @param userId - User ID to check access for
 * @returns Array of valid category IDs that are accessible
 */
export async function validateAccessibleCategories(
    supabase: SupabaseClient,
    categoryIds: string[],
    userId: string
): Promise<string[]> {
    if (categoryIds.length === 0) {
        return [];
    }

    // Mock implementation: filter categories that are accessible
    const accessibleIds = categoryIds.filter((id) => {
        const category = mockCategories.find((c) => c.id === id);
        if (!category) {
            return false;
        }
        // Accessible if public (user_id is null) or owned by user
        return category.user_id === null || category.user_id === userId;
    });

    return accessibleIds;

    /* Real implementation would be:
    const { data, error } = await supabase
        .from('categories')
        .select('id')
        .in('id', categoryIds)
        .or(`user_id.is.null,user_id.eq.${userId}`);

    if (error) {
        throw new HttpError(500, 'internal_server_error', 'Failed to validate categories');
    }

    return data.map(c => c.id);
    */
}

/**
 * Fetches categories for multiple transactions in a single batched query
 * Returns a map of transaction_id -> CategorySummaryDTO[]
 * Avoids N+1 query problem by fetching all categories at once
 *
 * @param supabase - Supabase client instance
 * @param transactionIds - Array of transaction IDs to fetch categories for
 * @returns Map of transaction ID to array of category summaries
 */
export async function fetchCategoriesForTransactions(
    supabase: SupabaseClient,
    transactionIds: string[]
): Promise<Record<string, CategorySummaryDTO[]>> {
    if (transactionIds.length === 0) {
        return {};
    }

    // Mock implementation: simulate join table
    // In reality, we'd have a transaction_categories join table
    const mockTransactionCategories: Record<string, string[]> = {
        "trans-001": ["550e8400-e29b-41d4-a716-446655440010", "550e8400-e29b-41d4-a716-446655440020"],
        "trans-002": ["550e8400-e29b-41d4-a716-446655440011"],
        "trans-003": ["550e8400-e29b-41d4-a716-446655440012", "550e8400-e29b-41d4-a716-446655440013"],
    };

    const result: Record<string, CategorySummaryDTO[]> = {};

    for (const transactionId of transactionIds) {
        const categoryIds = mockTransactionCategories[transactionId] || [];
        const categories: CategorySummaryDTO[] = categoryIds
            .map((catId) => {
                const cat = mockCategories.find((c) => c.id === catId);
                if (!cat) return null;
                return { id: cat.id, name: cat.name };
            })
            .filter((c): c is CategorySummaryDTO => c !== null);

        result[transactionId] = categories;
    }

    return result;

    /* Real implementation would be:
    const { data, error } = await supabase
        .from('transaction_categories')
        .select('transaction_id, category:categories(id, name)')
        .in('transaction_id', transactionIds);

    if (error) {
        throw new HttpError(500, 'internal_server_error', 'Failed to fetch categories');
    }

    const result: Record<string, CategorySummaryDTO[]> = {};

    for (const transactionId of transactionIds) {
        result[transactionId] = [];
    }

    for (const row of data) {
        if (row.category) {
            result[row.transaction_id].push({
                id: row.category.id,
                name: row.category.name,
            });
        }
    }

    return result;
    */
}

/**
 * Gets a single category by ID if accessible to the user
 *
 * @param supabase - Supabase client instance
 * @param categoryId - Category ID to fetch
 * @param userId - User ID to check access for
 * @returns Category DTO or null if not found/not accessible
 */
export async function getCategoryById(
    supabase: SupabaseClient,
    categoryId: string,
    userId: string
): Promise<CategoryDTO | null> {
    const category = mockCategories.find((c) => c.id === categoryId);

    if (!category) {
        return null;
    }

    // Check if accessible (public or owned by user)
    if (category.user_id !== null && category.user_id !== userId) {
        return null;
    }

    return category;
}
