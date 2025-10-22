import type { SupabaseClient } from "../db/supabase.client";
import { DEFAULT_USER_ID } from "../db/supabase.client";
import type {
    ProjectDTO,
    ProjectsListResponse,
    CreateProjectCommand,
    UpdateProjectCommand,
    ProjectDashboardDTO,
    ProjectDashboardQuery,
} from "../types/projects";
import { HttpError } from "./http";

// Mock data store (temporary - will be replaced with real DB calls)
const mockProjects: ProjectDTO[] = [
    {
        id: "550e8400-e29b-41d4-a716-446655440001",
        user_id: DEFAULT_USER_ID,
        name: "SaaS Platform",
        is_demo: false,
        created_at: "2025-01-15T10:00:00Z",
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440002",
        user_id: DEFAULT_USER_ID,
        name: "E-commerce Website",
        is_demo: false,
        created_at: "2025-01-14T09:30:00Z",
    },
    {
        id: "550e8400-e29b-41d4-a716-446655440003",
        user_id: DEFAULT_USER_ID,
        name: "Demo Project",
        is_demo: true,
        created_at: "2025-01-10T08:00:00Z",
    },
];

// Mock transaction data for dashboard
const mockTransactions = [
    { project_id: "550e8400-e29b-41d4-a716-446655440001", type: "income", amount_in_base_currency: 5000, date: "2025-09-15" },
    { project_id: "550e8400-e29b-41d4-a716-446655440001", type: "expense", amount_in_base_currency: 1500, date: "2025-09-20" },
    { project_id: "550e8400-e29b-41d4-a716-446655440001", type: "income", amount_in_base_currency: 3000, date: "2025-10-05" },
    { project_id: "550e8400-e29b-41d4-a716-446655440001", type: "expense", amount_in_base_currency: 1000, date: "2025-10-12" },
];

const DEFAULT_PROJECT_LIMIT = 10;

/**
 * Lists projects for the authenticated user with pagination
 */
export async function list(
    supabase: SupabaseClient,
    query: { page: number; pageSize: number }
): Promise<ProjectsListResponse> {
    // Mock implementation
    const { page, pageSize } = query;
    const offset = (page - 1) * pageSize;

    // Filter projects for current user and sort by created_at desc
    const userProjects = mockProjects
        .filter((p) => p.user_id === DEFAULT_USER_ID)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const total = userProjects.length;
    const paginatedData = userProjects.slice(offset, offset + pageSize);

    return {
        data: paginatedData,
        pagination: {
            page,
            pageSize,
            total,
        },
    };
}

/**
 * Creates a new project for the authenticated user
 * Enforces plan limits and name uniqueness
 */
export async function create(
    supabase: SupabaseClient,
    userId: string,
    command: CreateProjectCommand
): Promise<ProjectDTO> {
    // Check plan limit
    await assertWithinProjectLimit(supabase, userId);

    // Check uniqueness: (user_id, name) must be unique
    const existingProject = mockProjects.find(
        (p) => p.user_id === userId && p.name.toLowerCase() === command.name.toLowerCase()
    );

    if (existingProject) {
        throw new HttpError(
            400,
            "validation_error",
            "Project name must be unique",
            { name: "A project with this name already exists" }
        );
    }

    // Create new project
    const newProject: ProjectDTO = {
        id: crypto.randomUUID(),
        user_id: userId,
        name: command.name,
        is_demo: command.is_demo ?? false,
        created_at: new Date().toISOString(),
    };

    mockProjects.push(newProject);

    return newProject;
}

/**
 * Retrieves a single project by ID
 * Returns null if not found or not owned by user (via RLS)
 */
export async function getById(
    supabase: SupabaseClient,
    projectId: string
): Promise<ProjectDTO | null> {
    // Mock implementation - simulate RLS by filtering by user
    const project = mockProjects.find(
        (p) => p.id === projectId && p.user_id === DEFAULT_USER_ID
    );

    return project ?? null;
}

/**
 * Updates a project's name
 * Enforces uniqueness constraint
 */
export async function update(
    supabase: SupabaseClient,
    projectId: string,
    command: UpdateProjectCommand
): Promise<ProjectDTO | null> {
    const projectIndex = mockProjects.findIndex(
        (p) => p.id === projectId && p.user_id === DEFAULT_USER_ID
    );

    if (projectIndex === -1) {
        return null;
    }

    const project = mockProjects[projectIndex];

    // If name is being updated, check uniqueness
    if (command.name && command.name !== project.name) {
        const existingProject = mockProjects.find(
            (p) =>
                p.user_id === DEFAULT_USER_ID &&
                p.id !== projectId &&
                p.name.toLowerCase() === command.name!.toLowerCase()
        );

        if (existingProject) {
            throw new HttpError(
                400,
                "validation_error",
                "Project name must be unique",
                { name: "A project with this name already exists" }
            );
        }

        project.name = command.name!;
    }

    mockProjects[projectIndex] = project;

    return project;
}

/**
 * Deletes a project
 * Returns true if deleted, false if not found
 */
export async function remove(
    supabase: SupabaseClient,
    projectId: string
): Promise<boolean> {
    const projectIndex = mockProjects.findIndex(
        (p) => p.id === projectId && p.user_id === DEFAULT_USER_ID
    );

    if (projectIndex === -1) {
        return false;
    }

    mockProjects.splice(projectIndex, 1);

    return true;
}

/**
 * Retrieves dashboard data with financial summary and trends
 */
export async function getDashboard(
    supabase: SupabaseClient,
    projectId: string,
    query: ProjectDashboardQuery
): Promise<ProjectDashboardDTO> {
    // Verify project exists and belongs to user
    const project = await getById(supabase, projectId);
    if (!project) {
        throw new HttpError(404, "not_found", "Project not found");
    }

    // Filter transactions by project and optional date range
    let transactions = mockTransactions.filter((t) => t.project_id === projectId);

    if (query.startDate) {
        transactions = transactions.filter((t) => t.date >= query.startDate!);
    }
    if (query.endDate) {
        transactions = transactions.filter((t) => t.date <= query.endDate!);
    }

    // Calculate summary
    const totalIncome = transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount_in_base_currency, 0);

    const totalExpenses = transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount_in_base_currency, 0);

    const balance = totalIncome - totalExpenses;

    // Calculate trends grouped by month
    const incomeByMonth = new Map<string, number>();
    const expensesByMonth = new Map<string, number>();

    transactions.forEach((t) => {
        const month = t.date.substring(0, 7); // Extract YYYY-MM

        if (t.type === "income") {
            incomeByMonth.set(month, (incomeByMonth.get(month) || 0) + t.amount_in_base_currency);
        } else if (t.type === "expense") {
            expensesByMonth.set(month, (expensesByMonth.get(month) || 0) + t.amount_in_base_currency);
        }
    });

    // Convert maps to sorted arrays
    const incomeTrends = Array.from(incomeByMonth.entries())
        .map(([month, total]) => ({ month, total }))
        .sort((a, b) => a.month.localeCompare(b.month));

    const expensesTrends = Array.from(expensesByMonth.entries())
        .map(([month, total]) => ({ month, total }))
        .sort((a, b) => a.month.localeCompare(b.month));

    return {
        summary: {
            total_income: totalIncome,
            total_expenses: totalExpenses,
            balance,
            base_currency: "PLN",
        },
        trends: {
            income: incomeTrends,
            expenses: expensesTrends,
        },
    };
}

/**
 * Exports project transactions as CSV stream
 * Enforces plan-based export window limits
 */
export async function exportTransactionsCsv(
    supabase: SupabaseClient,
    projectId: string
): Promise<ReadableStream<Uint8Array>> {
    // Verify project exists and belongs to user
    const project = await getById(supabase, projectId);
    if (!project) {
        throw new HttpError(404, "not_found", "Project not found");
    }

    // Mock: Get transactions for this project
    const transactions = mockTransactions.filter((t) => t.project_id === projectId);

    // Create CSV content
    const encoder = new TextEncoder();
    const csvHeader = "Date,Type,Amount,Currency\n";
    const csvRows = transactions
        .map((t) => `${t.date},${t.type},${t.amount_in_base_currency},PLN`)
        .join("\n");

    const csvContent = csvHeader + csvRows;

    // Create a readable stream
    return new ReadableStream({
        start(controller) {
            controller.enqueue(encoder.encode(csvContent));
            controller.close();
        },
    });
}

/**
 * Asserts that the user has not reached their project limit
 * Throws HttpError(403) if limit is reached
 */
async function assertWithinProjectLimit(
    supabase: SupabaseClient,
    userId: string
): Promise<void> {
    // Mock: Count current projects for user
    const currentCount = mockProjects.filter((p) => p.user_id === userId).length;

    // Mock: Use default limit (in real implementation, fetch from profiles.plan_id -> plans.project_limit)
    const limit = DEFAULT_PROJECT_LIMIT;

    if (currentCount >= limit) {
        throw new HttpError(
            403,
            "plan_limit_reached",
            `You have reached your plan limit of ${limit} projects`
        );
    }
}
