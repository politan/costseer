import type { Tables } from "../db/database.types";
import type { Paginated, PaginationQuery, Currency } from "./common";

export type DbProject = Tables<"projects">;

export type ProjectDTO = DbProject;

// Queries
export type ProjectsListQuery = PaginationQuery;

// Responses
export type ProjectsListResponse = Paginated<ProjectDTO>;

// Commands
export interface CreateProjectCommand {
	name: string;
	is_demo?: boolean;
}

export interface UpdateProjectCommand {
	name?: string;
}

// Dashboard
export interface ProjectDashboardQuery {
	startDate?: string; // YYYY-MM-DD
	endDate?: string; // YYYY-MM-DD
}

export interface ProjectDashboardDTO {
	summary: {
		total_income: number;
		total_expenses: number;
		balance: number;
		base_currency: Currency; // base currency for dashboard summaries
	};
	trends: {
		income: { month: string; total: number }[];
		expenses: { month: string; total: number }[];
	};
}

// Export
export interface ProjectExportQuery {
	format: "csv";
}


