import { z } from "zod";

// Reusable UUID validator
export const zUuid = z.string().uuid("Invalid UUID format");

// Path parameters validation
export const TransactionIdParamSchema = z.object({
    transactionId: zUuid,
});

export const ProjectIdParamSchema = z.object({
    projectId: zUuid,
});

// Query parameters validation for listing transactions
export const TransactionsListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(50),
    sortBy: z.enum(["date", "amount"]).default("date"),
    order: z.enum(["asc", "desc"]).default("desc"),
    type: z.enum(["income", "expense"]).optional(),
});

// Command validation for creating transactions
export const CreateTransactionCommandSchema = z.object({
    title: z
        .string()
        .min(1, "Transaction title is required")
        .max(200, "Transaction title must be at most 200 characters")
        .transform((val) => val.trim()),
    amount: z
        .number()
        .positive("Amount must be a positive number")
        .finite("Amount must be a finite number")
        .refine((val) => Number(val.toFixed(2)) === val || val.toFixed(2).length <= 12, {
            message: "Amount must have at most 2 decimal places and fit within numeric(10,2)",
        }),
    currency: z.enum(["PLN", "USD", "EUR"]),
    date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
        .refine(
            (dateStr) => {
                const date = new Date(dateStr);
                return !isNaN(date.getTime());
            },
            { message: "Date must be a valid date" }
        ),
    type: z.enum(["income", "expense"]),
    category_ids: z
        .array(zUuid)
        .min(1, "At least one category must be provided if category_ids is specified")
        .optional(),
});

// Command validation for updating transactions
export const UpdateTransactionCommandSchema = z
    .object({
        title: z
            .string()
            .min(1, "Transaction title cannot be empty")
            .max(200, "Transaction title must be at most 200 characters")
            .transform((val) => val.trim())
            .optional(),
        amount: z
            .number()
            .positive("Amount must be a positive number")
            .finite("Amount must be a finite number")
            .refine((val) => Number(val.toFixed(2)) === val || val.toFixed(2).length <= 12, {
                message: "Amount must have at most 2 decimal places and fit within numeric(10,2)",
            })
            .optional(),
        currency: z.enum(["PLN", "USD", "EUR"]).optional(),
        date: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
            .refine(
                (dateStr) => {
                    const date = new Date(dateStr);
                    return !isNaN(date.getTime());
                },
                { message: "Date must be a valid date" }
            )
            .optional(),
        type: z.enum(["income", "expense"]).optional(),
        category_ids: z
            .array(zUuid)
            .min(1, "At least one category must be provided if category_ids is specified")
            .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided for update",
    });

// Type exports for convenience
export type TransactionIdParamInput = z.input<typeof TransactionIdParamSchema>;
export type TransactionIdParamOutput = z.output<typeof TransactionIdParamSchema>;
export type ProjectIdParamInput = z.input<typeof ProjectIdParamSchema>;
export type ProjectIdParamOutput = z.output<typeof ProjectIdParamSchema>;
export type TransactionsListQueryInput = z.input<typeof TransactionsListQuerySchema>;
export type TransactionsListQueryOutput = z.output<typeof TransactionsListQuerySchema>;
export type CreateTransactionCommandInput = z.input<typeof CreateTransactionCommandSchema>;
export type CreateTransactionCommandOutput = z.output<typeof CreateTransactionCommandSchema>;
export type UpdateTransactionCommandInput = z.input<typeof UpdateTransactionCommandSchema>;
export type UpdateTransactionCommandOutput = z.output<typeof UpdateTransactionCommandSchema>;
