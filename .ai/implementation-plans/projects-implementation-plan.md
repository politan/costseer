## API Endpoint Implementation Plan: Projects Resource (/api/projects)

### 1. Endpoint overview

- **Purpose**: CRUD for user-owned projects used to organize transactions.
- **Endpoints**:
  - GET `/api/projects` — list projects with pagination.
  - POST `/api/projects` — create project; enforce plan limits and uniqueness.
  - GET `/api/projects/{projectId}` — fetch a single project.
  - PUT `/api/projects/{projectId}` — update project name.
  - DELETE `/api/projects/{projectId}` — delete project (cascades to children via DB FKs).
  - GET `/api/projects/{projectId}/dashboard` — aggregated financial summary and trends.
  - GET `/api/projects/{projectId}/export` — export transactions as CSV with plan-based window.

### 2. Request details

#### GET /api/projects

- **HTTP Method**: GET
- **URL**: `/api/projects`
- **Query Parameters**:
  - `page` (number, optional, default: 1, min: 1)
  - `pageSize` (number, optional, default: 20, min: 1, max: 100)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required
- **Notes**:
  - Sort by `created_at` desc by default.
  - Select only required columns: `id`, `user_id`, `name`, `is_demo`, `created_at`.

#### POST /api/projects

- **HTTP Method**: POST
- **URL**: `/api/projects`
- **Request Body** (JSON):
  - `name` (string, required, non-empty, trimmed, recommended max length 100)
  - `is_demo` (boolean, optional, default false)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required
- **Business Rules**:
  - Enforce plan limit (max number of projects from `profiles.plan_id -> plans.project_limit`).
  - Respect uniqueness per user: `(user_id, name)` must be unique.
  - When `is_demo=true`, create empty project first; optional later job can seed demo data (out-of-scope here).

#### GET /api/projects/{projectId}

- **HTTP Method**: GET
- **URL**: `/api/projects/{projectId}`
- **Path Params**:
  - `projectId` (UUID, required)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required

#### PUT /api/projects/{projectId}

- **HTTP Method**: PUT
- **URL**: `/api/projects/{projectId}`
- **Path Params**:
  - `projectId` (UUID, required)
- **Request Body** (JSON):
  - `name` (string, optional, non-empty when provided)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required
- **Business Rules**:
  - Respect uniqueness per user: `(user_id, name)` unique.

#### DELETE /api/projects/{projectId}

- **HTTP Method**: DELETE
- **URL**: `/api/projects/{projectId}`
- **Path Params**:
  - `projectId` (UUID, required)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required
- **Notes**:
  - DB has `ON DELETE CASCADE` to clean dependent rows.

#### GET /api/projects/{projectId}/dashboard

- **HTTP Method**: GET
- **URL**: `/api/projects/{projectId}/dashboard`
- **Path Params**:
  - `projectId` (UUID, required)
- **Query Parameters**:
  - `startDate` (string, optional, format: YYYY-MM-DD)
  - `endDate` (string, optional, format: YYYY-MM-DD)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required

#### GET /api/projects/{projectId}/export

- **HTTP Method**: GET
- **URL**: `/api/projects/{projectId}/export`
- **Path Params**:
  - `projectId` (UUID, required)
- **Query Parameters**:
  - `format` (string, required, enum: `csv`)
- **Auth**: `Authorization: Bearer <supabase-jwt>` required

### 3. Types used

- **DTOs and commands** (from `src/types/projects.ts`):
  - `ProjectDTO` — alias of `Tables<"projects">`.
  - `ProjectsListQuery` — `page?`, `pageSize?`.
  - `ProjectsListResponse` — `{ data: ProjectDTO[]; pagination: { page; pageSize; total } }`.
  - `CreateProjectCommand` — `{ name: string; is_demo?: boolean }`.
  - `UpdateProjectCommand` — `{ name?: string }`.
- **DB enums and helpers** (from `src/db/database.types.ts`, `src/types/common.ts`): `Pagination`, `Paginated<T>`.
- **Project-specific** (from `src/types/projects.ts`):
- `ProjectDashboardQuery` — `{ startDate?: string; endDate?: string }`.
- `ProjectDashboardDTO` — summary and trends DTO.
- `ProjectExportQuery` — `{ format: "csv" }`.

### 4. Response details

- **GET /api/projects** — `200 OK`
  ```json
  {
  	"data": [
  		{
  			"id": "uuid",
  			"user_id": "uuid",
  			"name": "SaaS Platform",
  			"is_demo": false,
  			"created_at": "2025-10-16T10:00:00Z"
  		}
  	],
  	"pagination": { "page": 1, "pageSize": 20, "total": 1 }
  }
  ```
- **POST /api/projects** — `201 Created`
  ```json
  {
  	"id": "uuid",
  	"user_id": "uuid",
  	"name": "New Website",
  	"is_demo": false,
  	"created_at": "2025-10-16T10:05:00Z"
  }
  ```
- **GET /api/projects/{projectId}** — `200 OK`
  ```json
  {
  	"id": "uuid",
  	"user_id": "uuid",
  	"name": "SaaS Platform",
  	"is_demo": false,
  	"created_at": "2025-10-16T10:00:00Z"
  }
  ```
- **PUT /api/projects/{projectId}** — `200 OK`
  - Body: updated `ProjectDTO`.
- **DELETE /api/projects/{projectId}** — `204 No Content`

- **GET /api/projects/{projectId}/dashboard** — `200 OK`

  ```json
  {
  	"summary": {
  		"total_income": 5000.0,
  		"total_expenses": 1500.0,
  		"balance": 3500.0,
  		"base_currency": "PLN"
  	},
  	"trends": {
  		"income": [
  			{ "month": "2025-09", "total": 2000.0 },
  			{ "month": "2025-10", "total": 3000.0 }
  		],
  		"expenses": [
  			{ "month": "2025-09", "total": 500.0 },
  			{ "month": "2025-10", "total": 1000.0 }
  		]
  	}
  }
  ```

- **GET /api/projects/{projectId}/export** — `200 OK`
  - Response: file stream `text/csv` with `Content-Disposition: attachment; filename="project-<id>-transactions.csv"`.

### 5. Data flow

- **Authentication**
  - Expect `Authorization: Bearer <jwt>` from client (Supabase Auth).
  - In Astro API routes, use `context.locals.supabase` (set by `src/middleware/index.ts`).
  - Middleware should construct a per-request Supabase client that forwards the incoming `Authorization` header to PostgREST, so RLS evaluates with the user context.

- **GET /api/projects**
  1. Validate query via Zod (`page`, `pageSize` with bounds and defaults).
  2. Query `projects` with RLS on, select columns, order by `created_at` desc, apply `range(offset, offset+pageSize-1)`, and request `count: 'exact'` for pagination total.
  3. Return `200` with `ProjectsListResponse`.

- **POST /api/projects**
  1. Parse and validate body via Zod (`name` required, `is_demo` optional boolean).
  2. Resolve authenticated user (no `user_id` accepted from client).
  3. Load `profiles` with join to `plans` (or fetch plan by `plan_id`), then count current user projects; if `>= project_limit` return `403`.
  4. Insert into `projects` with `{ user_id: user.id, name: trimmedName, is_demo: !!is_demo }`.
  5. On unique violation `(user_id, name)`, return `400` with validation-style error.
  6. Return `201` with created project row.

- **GET /api/projects/{projectId}**
  1. Validate `projectId` UUID via Zod.
  2. Select project by id; with RLS, only owner row is visible.
  3. If not found, return `404`; else `200` with row.

- **PUT /api/projects/{projectId}**
  1. Validate `projectId` UUID and body via Zod (`name` optional non-empty when provided).
  2. Update row where `id=projectId`; RLS ensures ownership.
  3. If zero rows updated, return `404`.
  4. On uniqueness conflict, return `400` with field error.
  5. Return `200` with updated row.

- **DELETE /api/projects/{projectId}**
  1. Validate `projectId` UUID.
  2. Delete where `id=projectId`; RLS ensures ownership.
  3. If zero rows deleted, return `404`; else `204`.

- **GET /api/projects/{projectId}/dashboard**
  1. Validate `projectId` UUID and query via Zod (`startDate`, `endDate` as YYYY-MM-DD; ensure `startDate <= endDate` when both provided).
  2. Query `transactions` for `project_id = projectId`, optionally filter by `date` range.
  3. Compute in application layer using `amount_in_base_currency`:
     - `summary.total_income` = sum of income; `summary.total_expenses` = sum of expenses; `balance = income - expenses`; `base_currency = "PLN"`.
     - `trends.income`/`trends.expenses`: group by month (`YYYY-MM`) from `date` and sum per type.
  4. Return `200` with `ProjectDashboardDTO`.

- **GET /api/projects/{projectId}/export**
  1. Validate `projectId` UUID and query via Zod (`format` must be `csv`).
  2. Resolve user and fetch profile with plan; read `plans.export_months_limit`.
  3. Determine cutoff window: if `export_months_limit` is not null, restrict results to `date >= now() - N months`.
  4. Stream transactions for the project (filtered to cutoff when applicable) ordered by `date` asc in pages (e.g., 5k rows) and write rows to CSV to avoid high memory usage.
  5. Set headers `Content-Type: text/csv` and `Content-Disposition` with a safe filename; return `200` streaming response.

### 6. Security considerations

- **Auth & RLS**: All access is gated by Supabase RLS policies (`projects.user_id = auth.uid()`).
- **No mass-assignment**: Never accept `user_id` from client; derive from JWT.
- **Input validation**: Use Zod schemas for query, params, body; reject unknown fields.
- **UUID validation**: Strictly validate `projectId` to avoid injection and 500s.
- **Error shaping**: Do not leak internal DB errors; map to safe messages and specified status codes.
- **Rate limiting**: Consider adding per-IP/per-user rate limits at edge (future hardening).
- **CORS**: Ensure only allowed origins; align with Astro config (if exposed cross-origin).
- **CSV injection protection**: Sanitize fields that start with `=`, `+`, `-`, or `@` (prefix with `'` or space) to mitigate CSV formula injection.

### 7. Error handling

- **401 Unauthorized**: Missing/invalid JWT; map Supabase auth errors to `401`.
- **403 Forbidden**: Plan limit reached during POST.
- **404 Not Found**: Missing project for current user (GET/PUT/DELETE by id).
- **400 Bad Request**: Zod validation failures; uniqueness violation on name; invalid UUID.
- **500 Internal Server Error**: Unexpected failures (network to Supabase, unknown DB errors).
- For export: if a future version accepts explicit date ranges beyond allowed window, respond `403` when requested range exceeds `export_months_limit`.

Error responses should be JSON with a consistent shape, for example:

```json
{
	"error": {
		"code": "validation_error",
		"message": "name is required",
		"details": { "name": "Required" }
	}
}
```

### 8. Performance considerations

- **Indexes**: `idx_projects_user_id` exists (per DB plan) — leverage order by `created_at` and limit/offset.
- **Pagination**: Cap `pageSize` to 100. Use `count: 'exact'` only on lists.
- **Column selection**: Select only columns required by the client to reduce payload size.
- **Round-trips**: Combine plan lookup with profile fetch efficiently (single select + join on plans by id or two small selects).
- **Dashboard aggregation**: Prefer application-layer aggregation over fetching entire dataset; restrict by date range when provided. For large datasets, consider adding Postgres RPC for server-side aggregation (future enhancement).
- **Export streaming**: Use streaming response and page through results to avoid OOM; avoid `count: 'exact'` here.

### 9. Implementation steps

1. **Middleware per-request auth propagation** (`src/middleware/index.ts`):
   - Construct a per-request Supabase client that forwards the inbound `Authorization` header to PostgREST so all DB calls are evaluated with the user context, and assign it to `context.locals.supabase`.
   - Keep using types from `src/db/database.types.ts`.
2. **Validation schemas** (`src/lib/validation/projects.ts`):
   - `ProjectsListQuerySchema`: `{ page?: number>=1, pageSize?: number in [1,100] }` with defaults.
   - `CreateProjectSchema`: `{ name: string (trimmed, min 1, max ~100), is_demo?: boolean }`.
   - `UpdateProjectSchema`: `{ name?: string (trimmed, min 1, max ~100) }`.
   - `ProjectIdParamSchema`: `{ projectId: uuid }`.
   - `ProjectDashboardQuerySchema`: `{ startDate?: YYYY-MM-DD, endDate?: YYYY-MM-DD }` with cross-field validation.
   - `ProjectExportQuerySchema`: `{ format: literal('csv') }`.
3. **Service layer** (`src/lib/projects.service.ts`):
   - `list(supabase, query): Promise<ProjectsListResponse>` — select with pagination and count.
   - `create(supabase, userId, cmd: CreateProjectCommand): Promise<ProjectDTO>` — enforce plan limit, insert, handle unique error.
   - `getById(supabase, projectId): Promise<ProjectDTO | null>` — select by id.
   - `update(supabase, projectId, cmd: UpdateProjectCommand): Promise<ProjectDTO | null>` — update name, handle unique error.
   - `remove(supabase, projectId): Promise<boolean>` — delete and return boolean.
   - Helper: `assertWithinProjectLimit(supabase, userId): Promise<void>`.
   - `getDashboard(supabase, projectId, query: ProjectDashboardQuery): Promise<ProjectDashboardDTO>` — compute aggregates and trends.
   - `exportTransactionsCsv(supabase, projectId): Promise<ReadableStream>` — enforce export window and stream CSV.
4. **API routes** (Astro 5)
   - `src/pages/api/projects/index.ts`: export `GET` and `POST` handlers.
     - Parse/validate with Zod; use `context.locals.supabase`; resolve user via `supabase.auth.getUser(token)` when needed; call service; map errors to status codes; return typed JSON.
   - `src/pages/api/projects/[projectId].ts`: export `GET`, `PUT`, `DELETE` handlers.
     - Validate `projectId`; for `PUT`, validate body; call service; map 404/400 as specified.
   - `src/pages/api/projects/[projectId]/dashboard.ts`: export `GET` handler; validate params/query; call `getDashboard` and return `200` JSON.
   - `src/pages/api/projects/[projectId]/export.ts`: export `GET` handler; validate params/query; call `exportTransactionsCsv`; set headers and stream response.
5. **Error response helper** (`src/lib/http.ts`): small utilities to return JSON with `{ error: { code, message, details? } }` and proper headers.
6. **Tests & manual checks**
   - Unit test service functions with mocked Supabase.
   - Manual curl/postman checks for all endpoints and error paths.

### 10. Status codes summary

- **200**: Successful reads (GET list, GET by id, PUT returns updated object)
- **201**: Successful creation (POST)
- **204**: Successful deletion with no body (DELETE)
- **400**: Invalid input (validation, uniqueness)
- **401**: Unauthenticated
- **403**: Plan limit reached
- **404**: Resource not found
- **500**: Server errors
