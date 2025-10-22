import { z } from "zod";

// Query parameters validation
export const ProjectsListQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// Command validation
export const CreateProjectSchema = z.object({
    name: z
        .string()
        .min(1, "Project name is required")
        .max(100, "Project name must be at most 100 characters")
        .transform((val) => val.trim()),
    is_demo: z.boolean().optional().default(false),
});

export const UpdateProjectSchema = z.object({
    name: z
        .string()
        .min(1, "Project name cannot be empty")
        .max(100, "Project name must be at most 100 characters")
        .transform((val) => val.trim())
        .optional(),
});

// Path parameters validation
export const ProjectIdParamSchema = z.object({
    projectId: z.string().uuid("Invalid project ID format"),
});

// Dashboard query validation
export const ProjectDashboardQuerySchema = z
    .object({
        startDate: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be in YYYY-MM-DD format")
            .optional(),
        endDate: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be in YYYY-MM-DD format")
            .optional(),
    })
    .refine(
        (data) => {
            if (data.startDate && data.endDate) {
                return new Date(data.startDate) <= new Date(data.endDate);
            }
            return true;
        },
        {
            message: "Start date must be before or equal to end date",
            path: ["startDate"],
        }
    );

// Export query validation
export const ProjectExportQuerySchema = z.object({
    format: z.literal("csv"),
});

export type ProjectsListQueryInput = z.input<typeof ProjectsListQuerySchema>;
export type ProjectsListQueryOutput = z.output<typeof ProjectsListQuerySchema>;
export type CreateProjectInput = z.input<typeof CreateProjectSchema>;
export type CreateProjectOutput = z.output<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.input<typeof UpdateProjectSchema>;
export type UpdateProjectOutput = z.output<typeof UpdateProjectSchema>;
export type ProjectIdParamInput = z.input<typeof ProjectIdParamSchema>;
export type ProjectIdParamOutput = z.output<typeof ProjectIdParamSchema>;
export type ProjectDashboardQueryInput = z.input<typeof ProjectDashboardQuerySchema>;
export type ProjectDashboardQueryOutput = z.output<typeof ProjectDashboardQuerySchema>;
export type ProjectExportQueryInput = z.input<typeof ProjectExportQuerySchema>;
export type ProjectExportQueryOutput = z.output<typeof ProjectExportQuerySchema>;
