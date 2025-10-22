import { z } from "zod";

// Command validation
export const CreateCategoryCommandSchema = z.object({
    name: z
        .string()
        .min(1, "Category name is required")
        .max(64, "Category name must be at most 64 characters")
        .transform((val) => val.trim()),
});

export type CreateCategoryCommandInput = z.input<typeof CreateCategoryCommandSchema>;
export type CreateCategoryCommandOutput = z.output<typeof CreateCategoryCommandSchema>;
