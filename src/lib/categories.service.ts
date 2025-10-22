import type { SupabaseClient } from "../db/supabase.client";
import { DEFAULT_USER_ID } from "../db/supabase.client";
import type { CategoryDTO, CreateCategoryCommand } from "../types/categories";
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
