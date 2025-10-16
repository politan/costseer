import type { Enums } from "../db/database.types";
import { Constants } from "../db/database.types";

// Shared enum aliases derived from database enums to ensure consistency
export type Currency = Enums<"currency">;
export type TransactionType = Enums<"transaction_type">;
export type RecurringFrequency = Enums<"recurring_frequency">;

// Useful readonly lists of enum values (sourced from generated constants)
export const CurrencyValues = Constants.public.Enums.currency;

// Pagination primitives shared across list endpoints
export interface Pagination {
	page: number;
	pageSize: number;
	total: number;
}

export interface Paginated<TItem> {
	data: TItem[];
	pagination: Pagination;
}

export interface PaginationQuery {
	page?: number;
	pageSize?: number;
}

export type SortOrder = "asc" | "desc";


