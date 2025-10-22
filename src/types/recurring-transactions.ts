import type { Tables } from "../db/database.types";
import type { Currency, RecurringFrequency, TransactionType } from "./common";

export type DbRecurringTransaction = Tables<"recurring_transactions">;

export type RecurringTransactionDTO = DbRecurringTransaction;

export interface CreateRecurringTransactionCommand {
	title: string;
	amount: number;
	currency: Currency;
	frequency: RecurringFrequency;
	start_date: string; // YYYY-MM-DD
	end_date?: string | null; // YYYY-MM-DD | null for open-ended
	type: TransactionType;
}

export interface UpdateRecurringTransactionCommand {
	title?: string;
	amount?: number;
	currency?: Currency;
	frequency?: RecurringFrequency;
	start_date?: string; // YYYY-MM-DD
	end_date?: string | null; // YYYY-MM-DD | null for open-ended
	type?: TransactionType;
}


