import type { Tables } from "../db/database.types";
import type { Currency, SortOrder, Paginated, PaginationQuery, TransactionType } from "./common";
import type { CategorySummaryDTO } from "./categories";

export type DbTransaction = Tables<"transactions">;

export interface TransactionDTO extends DbTransaction {
	categories: CategorySummaryDTO[];
}

// Queries
export type TransactionSortBy = "date" | "amount";

export interface TransactionsListQuery extends PaginationQuery {
	sortBy?: TransactionSortBy;
	order?: SortOrder;
	type?: TransactionType;
}

// Responses
export type TransactionsListResponse = Paginated<TransactionDTO>;

// Commands
export interface CreateTransactionCommand {
	title: string;
	amount: number;
	currency: Currency;
	date: string; // YYYY-MM-DD
	type: TransactionType;
	category_ids?: string[];
}

export interface UpdateTransactionCommand {
	title?: string;
	amount?: number;
	currency?: Currency;
	date?: string; // YYYY-MM-DD
	type?: TransactionType;
	category_ids?: string[];
}


