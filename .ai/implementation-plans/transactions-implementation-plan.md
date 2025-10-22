## API Endpoint Implementation Plan: Transactions

### 1. Endpoint overview

- Purpose: CRUD for project transactions with pagination, sorting, filtering, plan-limit enforcement, and category linkage.
- Scope: Implements per spec the following endpoints:
  - GET `/api/projects/{projectId}/transactions`
  - POST `/api/projects/{projectId}/transactions`
  - PUT `/api/transactions/{transactionId}`
  - DELETE `/api/transactions/{transactionId}`

### 2. Request details

- Authentication: Supabase JWT via `Authorization: Bearer <token>` header on every request.
- URL structure:
  - Project-scoped list/create: `/api/projects/[projectId]/transactions`
  - Item-scoped update/delete: `/api/transactions/[transactionId]`

- Parameters
  - Required path params:
    - `projectId` (GET/POST list/create)
    - `transactionId` (PUT/DELETE item)
  - Optional query params for GET list:
    - `page`: number, default 1
    - `pageSize`: number, default 50, cap at 100
    - `sortBy`: enum `date | amount`, default `date`
    - `order`: enum `asc | desc`, default `desc`
    - `type`: enum `income | expense` (filter)

- Request bodies
  - POST body (CreateTransactionCommand):
    ```json
    {
    	"title": "Client Payment",
    	"amount": 2500.0,
    	"currency": "PLN",
    	"date": "2025-10-16",
    	"type": "income",
    	"category_ids": ["uuid-cat2"]
    }
    ```
  - PUT body (UpdateTransactionCommand): partial; same fields as POST, all optional

### 3. Used types (DTOs and Commands)

- From `src/types/transactions.ts`:
  - `TransactionDTO = DbTransaction & { categories: CategorySummaryDTO[] }`
  - `TransactionsListQuery`: `{ page, pageSize, sortBy?, order?, type? }`
  - `TransactionsListResponse`: `Paginated<TransactionDTO>`
  - `CreateTransactionCommand`: `{ title, amount, currency, date: YYYY-MM-DD, type, category_ids? }`
  - `UpdateTransactionCommand`: partial of create

### 4. Response details

- GET list 200 OK:
  ```json
  {
    "data": [TransactionDTO, ...],
    "pagination": { "page": 1, "pageSize": 50, "total": 123 }
  }
  ```
- POST create 201 Created: returns the newly created `TransactionDTO` (including `categories`)
- PUT update 200 OK: returns updated `TransactionDTO`
- DELETE 204 No Content: empty body

Status codes:

- 200: successful read/update
- 201: successful creation
- 204: successful deletion
- 400: invalid input (validation/business rule)
- 401: unauthorized (missing/invalid JWT)
- 403: plan limit reached (POST only, as per spec)
- 404: resource not found (project or transaction)
- 500: server/database errors

### 5. Data flow

#### Common (all endpoints)

1. Extract Supabase JWT from `Authorization` header, validate presence; otherwise 401.
2. Use `context.locals.supabase` (server client) so RLS policies apply automatically.
3. Validate path/query/body with Zod (see section 6 for schemas). Normalize defaults and clamp `pageSize`.

#### GET /api/projects/{projectId}/transactions

1. Validate `projectId` (UUID). Optionally verify project accessibility by selecting it once; if not found under RLS → 404.
2. Build list query:
   - Filter: `project_id = projectId`, optional `type`.
   - Sorting: `sortBy` in {`date`,`amount`} with `order` in {`asc`,`desc`}.
   - Pagination: `offset = (page-1)*pageSize`, `limit = pageSize`.
   - Count: exact total for pagination metadata.
3. Fetch categories for all returned transactions in one batched query using the join table (`transaction_categories`) to avoid N+1. Map to `CategorySummaryDTO[]` per transaction.
4. Return 200 with `TransactionsListResponse`.

#### POST /api/projects/{projectId}/transactions

1. Validate `projectId` and body (CreateTransactionCommand).
2. Confirm project exists and is accessible (RLS select); else 404.
3. Enforce plan limits:
   - Load caller's `profiles.plan_id` and the corresponding `plans.transaction_limit`.
   - Count the caller's transactions for the current calendar month (UTC) across all projects (per plan definition). If `count >= limit` → 403.
4. Currency conversion:
   - If `currency !== 'PLN'`, fetch exchange rate from `exchange_rates` for `date`, `from_currency = currency`, `to_currency = 'PLN'`.
   - Compute `amount_in_base_currency = amount * rate` (round per DB precision NUMERIC(10,2)).
   - If `currency === 'PLN'`, set `amount_in_base_currency = amount`.
   - If rate missing for non-PLN, respond 400 with message `Exchange rate unavailable for date`.
5. Insert into `transactions` (project_id, title, amount, currency, amount_in_base_currency, date as TIMESTAMPTZ `T00:00:00Z`, type).
6. If `category_ids` present:
   - Validate category IDs are accessible to the user (either owned or public per RLS).
   - Insert rows into `transaction_categories` for each ID.
7. Return 201 with the full `TransactionDTO` (eager-load categories as in GET flow).

#### PUT /api/transactions/{transactionId}

1. Validate `transactionId` and body (UpdateTransactionCommand). If body empty → 400.
2. Load existing transaction under RLS to ensure ownership; if not found → 404.
3. Determine whether `amount`, `currency`, or `date` changed; if so, recompute `amount_in_base_currency` using the exchange rate logic above.
4. Update base record with only changed fields.
5. If `category_ids` provided:
   - Replace associations: delete existing `transaction_categories` for the transaction, then insert new ones (or diff for minimal changes).
6. Return 200 with updated `TransactionDTO` (re-load including categories).

#### DELETE /api/transactions/{transactionId}

1. Validate `transactionId`.
2. Within a DB transaction: first delete from `transaction_categories` where `transaction_id = transactionId`.
3. Then delete from `transactions` under RLS; if no row affected → 404.
4. Return 204.

#### DB relationships & constraints (impact)

- `transactions.project_id → projects.id (ON DELETE CASCADE)`: when a project is deleted, its transactions are removed automatically.
- `transactions ↔ categories` via `transaction_categories` (composite PK `(transaction_id, category_id)`): explicit cleanup of join rows is required on transaction update/delete unless DB-level `ON DELETE CASCADE` is configured on FKs.
- `categories.user_id → profiles.id (ON DELETE SET NULL)`: public categories have `user_id = NULL`; assignment is allowed if accessible under RLS.

### 6. Security considerations

- Authentication: Require and validate Supabase JWT on every request; reject missing/invalid tokens (401).
- Authorization: Leverage PostgreSQL RLS (already defined) through the server Supabase client, so users only access their data.
- ID validation: Validate UUID format to fail fast and avoid unnecessary DB work.
- Data validation: Strict Zod schemas for query/body, including enums and numeric constraints.
- Plan limits: Enforce monthly transaction cap during POST.
- Category ownership: Only allow categories the user owns or public categories; RLS should enforce.
- Rate limiting: Apply edge-level rate limits (e.g., Cloudflare) to mitigate abuse. If unavailable, defer to platform-level controls.
- Pagination caps: Clamp `pageSize` to avoid large scans (DoS protection).
- No sensitive data leakage: Standardize error messages; do not disclose internal details.

### 7. Error handling

- Validation errors → 400 with structured error payload `{ code: 'VALIDATION_ERROR', details: [...] }`.
- Missing JWT or invalid session → 401 `{ code: 'UNAUTHORIZED' }`.
- Plan limit exceeded (create) → 403 `{ code: 'PLAN_LIMIT_EXCEEDED' }`.
- Not found (project/transaction inaccessible or non-existent) → 404 `{ code: 'NOT_FOUND' }`.
- Exchange rate missing (non-PLN) → 400 `{ code: 'EXCHANGE_RATE_UNAVAILABLE' }`.
- Supabase/Postgres errors → 500 `{ code: 'INTERNAL_SERVER_ERROR' }` with internal logging.

Optional error logging:

- If the project defines an error logging table/service, centralize via a helper (e.g., `logError(context, error, meta)`), capturing route, user id, request id, and error details. Otherwise, rely on platform logs.

### 8. Performance considerations

- Indexes: Utilize provided indexes (project_id, project_id+date, join table) to ensure efficient filters and sorts.
- Count optimization: Use exact counts for pagination; if cost grows, consider approximations or caching.
- N+1 avoidance: Fetch categories in bulk for the page using a single join query or a single batched IN query.
- Narrow selects: Select only required columns in base and join queries.
- Pagination: Prefer offset/limit with stable sort; if pages get large, consider keyset pagination by `date` + `id`.
- Numeric handling: Perform currency multiplication server-side; round to 2 decimals to match NUMERIC(10,2).

### 9. Implementation steps (Astro 5 + TS 5 + Supabase)

#### 9.1. File structure

- API routes
  - `src/pages/api/projects/[projectId]/transactions/index.ts` (GET, POST)
  - `src/pages/api/transactions/[transactionId].ts` (PUT, DELETE)
- Services (new)
  - `src/lib/transactions.service.ts` — list/create/update/delete, category aggregation
  - `src/lib/exchange-rates.service.ts` — fetch rate for date/currency
  - `src/lib/plan-limits.service.ts` — enforce monthly transaction limits
  - `src/lib/categories.service.ts` — validate category ownership and batch fetch
- Validation (new)
  - `src/lib/validation/transactions.ts` — Zod schemas for params/query/body

#### 9.2. Validation schemas (Zod)

```ts
import { z } from "zod";

export const zUuid = z.string().uuid();

export const zTransactionsListQuery = z.object({
	page: z.coerce.number().int().min(1).default(1),
	pageSize: z.coerce.number().int().min(1).max(100).default(50),
	sortBy: z.enum(["date", "amount"]).default("date"),
	order: z.enum(["asc", "desc"]).default("desc"),
	type: z.enum(["income", "expense"]).optional(),
});

export const zCreateTransactionCommand = z.object({
	title: z.string().min(1),
	amount: z.number().positive(),
	currency: z.enum(["PLN", "USD", "EUR"]),
	date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	type: z.enum(["income", "expense"]),
	category_ids: z.array(zUuid).nonempty().optional(),
});

export const zUpdateTransactionCommand = zCreateTransactionCommand.partial();
```

#### 9.3. Services (behavioural contracts)

- `transactions.service.ts`
  - `listTransactions(supabase, projectId, query): Promise<TransactionsListResponse>` — returns page with categories joined
  - `createTransaction(supabase, projectId, cmd): Promise<TransactionDTO>` — enforces plan limit, computes base currency, inserts, links categories
  - `updateTransaction(supabase, transactionId, cmd): Promise<TransactionDTO>` — recompute base currency if needed, update, relink categories
  - `deleteTransaction(supabase, transactionId): Promise<void>`

- `exchange-rates.service.ts`
  - `getRateForDate(supabase, fromCurrency, toCurrency, date): Promise<number | null>`

- `plan-limits.service.ts`
  - `assertMonthlyTransactionCapacity(supabase): Promise<void>` — throws on limit reached

- `categories.service.ts`
  - `validateAccessibleCategories(supabase, categoryIds): Promise<string[]>` (returns the subset allowed under RLS)
  - `fetchCategoriesForTransactions(supabase, transactionIds): Promise<Record<string, CategorySummaryDTO[]>>`

#### 9.4. API route handlers (Astro)

- Use `context.locals.supabase` (as provided by `src/middleware/index.ts`).
- Export `GET`/`POST` in `index.ts`, and `PUT`/`DELETE` in `[transactionId].ts`.
- Parse and validate inputs via Zod; map errors to 400.
- Call services; map domain errors to specified HTTP codes.

#### 9.5. Error mapping & logging

- Normalize error responses with `{ code, message, details? }`.
- Optionally call centralized `logError` helper when status >= 500.

#### 9.6. Tests (high level)

- Unit tests for Zod schemas (valid/invalid cases).
- Service tests for amount conversion, plan limits, and category joins.
- Route tests for all success/error scenarios and status codes.

### 10. Edge cases & notes

- Dates: Convert `YYYY-MM-DD` to `TIMESTAMPTZ` at `T00:00:00Z` to align with month counting and exchange rates.
- Exchange rates: If currency is not PLN and no rate exists for that date, fail fast with 400.
- Empty updates: Reject PUT requests with no updatable fields set (400).
- Pagination extremes: Cap `pageSize` at 100 and coerce types to numbers.
- Category IDs: If provided but any are inaccessible, either drop them or 400. Prefer 400 with details so the client can correct input.
