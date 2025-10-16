import type { Tables } from "../db/database.types";

export type DbCategory = Tables<"categories">;

// Full list item returned by GET /api/categories (subset of columns only)
export interface CategoryDTO extends Pick<DbCategory, "id" | "name" | "user_id"> {}

// Compact representation used inside other DTOs (e.g., TransactionDTO.categories)
export interface CategorySummaryDTO extends Pick<DbCategory, "id" | "name"> {}

// Commands
export interface CreateCategoryCommand {
	name: string;
}


