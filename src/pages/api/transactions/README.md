# Transactions API Documentation

REST API endpoints for managing transactions in Costseer projects.

## Base URL

```
/api/projects/{projectId}/transactions  # List and create
/api/transactions                        # Update and delete
```

## Endpoints

### List Transactions

Get a paginated list of transactions for a project with sorting and filtering.

**Endpoint:** `GET /api/projects/{projectId}/transactions`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Query Parameters:**
- `page` (number, optional, default: 1, min: 1) - Page number
- `pageSize` (number, optional, default: 50, min: 1, max: 100) - Items per page
- `sortBy` (enum, optional, default: "date") - Sort field: `date` | `amount`
- `order` (enum, optional, default: "desc") - Sort order: `asc` | `desc`
- `type` (enum, optional) - Filter by transaction type: `income` | `expense`

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "trans-001",
      "project_id": "550e8400-e29b-41d4-a716-446655440001",
      "title": "Client Payment - January",
      "amount": 5000.0,
      "currency": "PLN",
      "amount_in_base_currency": 5000.0,
      "date": "2025-01-15T00:00:00Z",
      "type": "income",
      "attachment_url": null,
      "created_at": "2025-01-15T10:30:00Z",
      "categories": [
        {
          "id": "550e8400-e29b-41d4-a716-446655440010",
          "name": "Food & Dining"
        },
        {
          "id": "550e8400-e29b-41d4-a716-446655440020",
          "name": "My Custom Category"
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 123
  }
}
```

**Errors:**
- `400 Bad Request` - Invalid query parameters
- `404 Not Found` - Project not found or not owned by user

**Examples:**
```bash
# Get first page of all transactions
curl -X GET "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001/transactions"

# Get expenses sorted by amount descending
curl -X GET "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001/transactions?type=expense&sortBy=amount&order=desc"

# Get second page with custom page size
curl -X GET "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001/transactions?page=2&pageSize=20"
```

---

### Create Transaction

Create a new transaction for a project.

**Endpoint:** `POST /api/projects/{projectId}/transactions`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Request Body:**
```json
{
  "title": "Client Payment",
  "amount": 2500.0,
  "currency": "PLN",
  "date": "2025-10-16",
  "type": "income",
  "category_ids": ["550e8400-e29b-41d4-a716-446655440010"]
}
```

**Fields:**
- `title` (string, required, 1-200 chars) - Transaction title (will be trimmed)
- `amount` (number, required, positive, max 2 decimals) - Transaction amount
- `currency` (enum, required) - Currency code: `PLN` | `USD` | `EUR`
- `date` (string, required, format: YYYY-MM-DD) - Transaction date
- `type` (enum, required) - Transaction type: `income` | `expense`
- `category_ids` (array of UUIDs, optional) - Categories to associate (must be accessible to user)

**Response:** `201 Created`
```json
{
  "id": "trans-new",
  "project_id": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Client Payment",
  "amount": 2500.0,
  "currency": "PLN",
  "amount_in_base_currency": 2500.0,
  "date": "2025-10-16T00:00:00Z",
  "type": "income",
  "attachment_url": null,
  "created_at": "2025-10-16T14:30:00Z",
  "categories": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "name": "Food & Dining"
    }
  ]
}
```

**Errors:**
- `400 Bad Request` - Validation error, exchange rate unavailable, or inaccessible categories
- `403 Forbidden` - Monthly transaction limit reached
- `404 Not Found` - Project not found or not owned by user

**Example:**
```bash
curl -X POST "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001/transactions" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Client Payment",
    "amount": 2500.0,
    "currency": "PLN",
    "date": "2025-10-16",
    "type": "income",
    "category_ids": ["550e8400-e29b-41d4-a716-446655440010"]
  }'
```

---

### Get Transaction

Retrieve a single transaction by ID.

**Endpoint:** `GET /api/transactions/{transactionId}`

**Path Parameters:**
- `transactionId` (UUID, required) - Transaction identifier

**Response:** `200 OK`
```json
{
  "id": "trans-001",
  "project_id": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Client Payment - January",
  "amount": 5000.0,
  "currency": "PLN",
  "amount_in_base_currency": 5000.0,
  "date": "2025-01-15T00:00:00Z",
  "type": "income",
  "attachment_url": null,
  "created_at": "2025-01-15T10:30:00Z",
  "categories": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "name": "Food & Dining"
    }
  ]
}
```

**Errors:**
- `404 Not Found` - Transaction not found or not owned by user

**Example:**
```bash
curl -X GET "http://localhost:4321/api/transactions/trans-001"
```

---

### Update Transaction

Update an existing transaction. All fields are optional.

**Endpoint:** `PUT /api/transactions/{transactionId}`

**Path Parameters:**
- `transactionId` (UUID, required) - Transaction identifier

**Request Body:**
```json
{
  "title": "Updated Title",
  "amount": 3000.0,
  "currency": "USD",
  "date": "2025-10-17",
  "type": "expense",
  "category_ids": ["550e8400-e29b-41d4-a716-446655440011"]
}
```

**Fields (all optional):**
- `title` (string, 1-200 chars) - New transaction title (will be trimmed)
- `amount` (number, positive, max 2 decimals) - New amount
- `currency` (enum) - New currency: `PLN` | `USD` | `EUR`
- `date` (string, format: YYYY-MM-DD) - New date
- `type` (enum) - New type: `income` | `expense`
- `category_ids` (array of UUIDs) - New category associations (replaces existing)

**Note:** At least one field must be provided. If `amount`, `currency`, or `date` changes, `amount_in_base_currency` is automatically recomputed.

**Response:** `200 OK`
```json
{
  "id": "trans-001",
  "project_id": "550e8400-e29b-41d4-a716-446655440001",
  "title": "Updated Title",
  "amount": 3000.0,
  "currency": "USD",
  "amount_in_base_currency": 12000.0,
  "date": "2025-10-17T00:00:00Z",
  "type": "expense",
  "attachment_url": null,
  "created_at": "2025-01-15T10:30:00Z",
  "categories": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440011",
      "name": "Transportation"
    }
  ]
}
```

**Errors:**
- `400 Bad Request` - Validation error, no fields provided, exchange rate unavailable, or inaccessible categories
- `404 Not Found` - Transaction not found or not owned by user

**Examples:**
```bash
# Update only the title
curl -X PUT "http://localhost:4321/api/transactions/trans-001" \
  -H "Content-Type: application/json" \
  -d '{"title": "Updated Title"}'

# Update amount and currency (triggers base currency recalculation)
curl -X PUT "http://localhost:4321/api/transactions/trans-001" \
  -H "Content-Type: application/json" \
  -d '{"amount": 3000.0, "currency": "USD"}'

# Replace categories
curl -X PUT "http://localhost:4321/api/transactions/trans-001" \
  -H "Content-Type: application/json" \
  -d '{"category_ids": ["550e8400-e29b-41d4-a716-446655440011", "550e8400-e29b-41d4-a716-446655440012"]}'

# Remove all categories
curl -X PUT "http://localhost:4321/api/transactions/trans-001" \
  -H "Content-Type: application/json" \
  -d '{"category_ids": []}'
```

---

### Delete Transaction

Delete a transaction and its category associations.

**Endpoint:** `DELETE /api/transactions/{transactionId}`

**Path Parameters:**
- `transactionId` (UUID, required) - Transaction identifier

**Response:** `204 No Content`

**Errors:**
- `404 Not Found` - Transaction not found or not owned by user

**Example:**
```bash
curl -X DELETE "http://localhost:4321/api/transactions/trans-001"
```

---

## Error Responses

All error responses follow this format:

```json
{
  "error": {
    "code": "error_code",
    "message": "Human-readable error message",
    "details": {
      "field": "Field-specific error message"
    }
  }
}
```

### Common Error Codes

- `VALIDATION_ERROR` (400) - Input validation failed or inaccessible categories
- `EXCHANGE_RATE_UNAVAILABLE` (400) - No exchange rate found for the specified currency and date
- `unauthorized` (401) - Missing or invalid authentication
- `PLAN_LIMIT_EXCEEDED` (403) - Monthly transaction limit reached
- `not_found` (404) - Resource not found or not owned by user
- `internal_server_error` (500) - Unexpected server error

### Validation Error Example

```json
{
  "error": {
    "code": "validation_error",
    "message": "Validation failed",
    "details": {
      "amount": "Amount must be a positive number",
      "date": "Date must be in YYYY-MM-DD format"
    }
  }
}
```

### Plan Limit Error Example

```json
{
  "error": {
    "code": "PLAN_LIMIT_EXCEEDED",
    "message": "You have reached your monthly transaction limit of 50. Please upgrade your plan to create more transactions.",
    "details": {
      "current": 50,
      "limit": 50,
      "period": "2025-01"
    }
  }
}
```

### Exchange Rate Error Example

```json
{
  "error": {
    "code": "EXCHANGE_RATE_UNAVAILABLE",
    "message": "Exchange rate unavailable for USD on 2025-10-16"
  }
}
```

### Category Access Error Example

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some categories are not accessible",
    "details": {
      "invalid_category_ids": ["550e8400-e29b-41d4-a716-446655440099"]
    }
  }
}
```

---

## Authentication

All endpoints require authentication via Supabase JWT token.

**Header:**
```
Authorization: Bearer <supabase-jwt-token>
```

Currently, the implementation uses a mocked user ID (`DEFAULT_USER_ID`) for development. Full JWT authentication will be implemented in future iterations.

---

## Business Rules

### Transaction Creation

- Users are limited by their plan's `transaction_limit` per calendar month (UTC)
- Exchange rates must be available for non-PLN currencies on the transaction date
- The `amount_in_base_currency` is automatically calculated using exchange rates
- PLN is the base currency (no conversion needed)
- Categories must be either public (user_id IS NULL) or owned by the user
- Invalid category IDs result in a 400 error with details

### Transaction Updates

- At least one field must be provided
- If `amount`, `currency`, or `date` changes, `amount_in_base_currency` is recalculated
- Exchange rate must be available for the new currency/date combination
- Category updates replace all existing associations (not a merge)
- Providing an empty `category_ids` array removes all categories

### Transaction Deletion

- Cascades to `transaction_categories` join table
- Cannot be undone
- RLS ensures only owned transactions can be deleted

### Currency Conversion

- All amounts are stored in the original currency and as PLN equivalent
- Conversion uses the `exchange_rates` table for the transaction date
- Amounts are rounded to 2 decimal places (NUMERIC(10,2))
- If no rate exists for a non-PLN currency, creation/update fails with 400

### Categories

- Users can assign both public categories and their own custom categories
- Category associations are stored in `transaction_categories` join table
- Transactions can have zero or more categories
- Categories are returned as `CategorySummaryDTO[]` with each transaction

### Pagination & Sorting

- Default page size is 50, maximum is 100
- Sorting by `date` uses the transaction date timestamp
- Sorting by `amount` uses the base currency amount
- Filtering by `type` is optional and case-sensitive

---

## Implementation Notes

### Current Version (Mocked Data)

- Uses in-memory mock data store for transactions
- Mock transaction-category join table
- `DEFAULT_USER_ID` is used instead of extracting from JWT
- Mock exchange rates for PLN, USD, EUR
- Mock plan limits:
  - Free plan: 50 transactions/month
  - Pro plan: 500 transactions/month
  - Enterprise plan: unlimited
- Sample transactions with categories

### Database Schema (Production)

**transactions table:**
- `id` (UUID, PK)
- `project_id` (UUID, FK -> projects.id, ON DELETE CASCADE)
- `title` (TEXT)
- `amount` (NUMERIC(10,2))
- `currency` (ENUM: PLN, USD, EUR)
- `amount_in_base_currency` (NUMERIC(10,2))
- `date` (TIMESTAMPTZ) - stored as T00:00:00Z
- `type` (ENUM: income, expense)
- `attachment_url` (TEXT, nullable)
- `created_at` (TIMESTAMPTZ)

**transaction_categories table:**
- `transaction_id` (UUID, PK, FK -> transactions.id)
- `category_id` (UUID, PK, FK -> categories.id)

**Indexes:**
- `idx_transactions_project_id` on `project_id`
- `idx_transactions_project_date` on `(project_id, date DESC)`
- `idx_transaction_categories_transaction` on `transaction_id`
- `idx_transaction_categories_category` on `category_id`

### Performance Optimizations

- **N+1 Prevention:** Categories are fetched in bulk for all transactions in a page
- **Pagination:** Uses offset/limit with stable sort order
- **Selective Queries:** Only required columns are selected
- **Index Usage:** Queries leverage indexes on project_id and date
- **Count Optimization:** Uses exact counts for pagination metadata

### Security

- **RLS (Row Level Security):** Enforced at database level
- **Plan Limits:** Monthly transaction cap checked on every POST
- **Category Access:** Only public or owned categories can be assigned
- **UUID Validation:** All IDs validated before database queries
- **Input Sanitization:** Zod schemas enforce data types and constraints
- **Error Messages:** Standardized without leaking internal details

### Future Enhancements

- Real Supabase database integration
- JWT-based user authentication and RLS
- File upload support for `attachment_url`
- Bulk transaction operations
- Transaction templates
- Recurring transaction generation
- Budget tracking and alerts
- Transaction search/full-text search
- Export transactions to various formats
- Audit log for transaction changes
- Soft delete with restore capability
- Transaction tags in addition to categories