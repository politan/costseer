# Projects API Documentation

REST API endpoints for managing projects in Costseer.

## Base URL

```
/api/projects
```

## Endpoints

### List Projects

Get a paginated list of all projects for the authenticated user.

**Endpoint:** `GET /api/projects`

**Query Parameters:**
- `page` (number, optional, default: 1, min: 1) - Page number
- `pageSize` (number, optional, default: 20, min: 1, max: 100) - Items per page

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "user_id": "4464afa5-e4cc-4d3e-a05e-3a2e26890916",
      "name": "SaaS Platform",
      "is_demo": false,
      "created_at": "2025-01-15T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 1
  }
}
```

**Example:**
```bash
curl -X GET "http://localhost:4321/api/projects?page=1&pageSize=20"
```

---

### Create Project

Create a new project for the authenticated user.

**Endpoint:** `POST /api/projects`

**Request Body:**
```json
{
  "name": "New Project",
  "is_demo": false
}
```

**Fields:**
- `name` (string, required, 1-100 chars) - Project name (will be trimmed)
- `is_demo` (boolean, optional, default: false) - Whether this is a demo project

**Response:** `201 Created`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440004",
  "user_id": "4464afa5-e4cc-4d3e-a05e-3a2e26890916",
  "name": "New Project",
  "is_demo": false,
  "created_at": "2025-01-16T10:00:00Z"
}
```

**Errors:**
- `400 Bad Request` - Validation error or duplicate name
- `403 Forbidden` - Project limit reached for current plan

**Example:**
```bash
curl -X POST "http://localhost:4321/api/projects" \
  -H "Content-Type: application/json" \
  -d '{"name": "New Project", "is_demo": false}'
```

---

### Get Project

Retrieve a single project by ID.

**Endpoint:** `GET /api/projects/{projectId}`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "user_id": "4464afa5-e4cc-4d3e-a05e-3a2e26890916",
  "name": "SaaS Platform",
  "is_demo": false,
  "created_at": "2025-01-15T10:00:00Z"
}
```

**Errors:**
- `404 Not Found` - Project not found or not owned by user

**Example:**
```bash
curl -X GET "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001"
```

---

### Update Project

Update a project's name.

**Endpoint:** `PUT /api/projects/{projectId}`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Request Body:**
```json
{
  "name": "Updated Project Name"
}
```

**Fields:**
- `name` (string, optional, 1-100 chars) - New project name (will be trimmed)

**Response:** `200 OK`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "user_id": "4464afa5-e4cc-4d3e-a05e-3a2e26890916",
  "name": "Updated Project Name",
  "is_demo": false,
  "created_at": "2025-01-15T10:00:00Z"
}
```

**Errors:**
- `400 Bad Request` - Validation error or duplicate name
- `404 Not Found` - Project not found or not owned by user

**Example:**
```bash
curl -X PUT "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001" \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Project Name"}'
```

---

### Delete Project

Delete a project and all associated data (cascades via database constraints).

**Endpoint:** `DELETE /api/projects/{projectId}`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Response:** `204 No Content`

**Errors:**
- `404 Not Found` - Project not found or not owned by user

**Example:**
```bash
curl -X DELETE "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001"
```

---

### Get Project Dashboard

Retrieve aggregated financial summary and trends for a project.

**Endpoint:** `GET /api/projects/{projectId}/dashboard`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Query Parameters:**
- `startDate` (string, optional, format: YYYY-MM-DD) - Filter transactions from this date
- `endDate` (string, optional, format: YYYY-MM-DD) - Filter transactions until this date

**Response:** `200 OK`
```json
{
  "summary": {
    "total_income": 8000.0,
    "total_expenses": 2500.0,
    "balance": 5500.0,
    "base_currency": "PLN"
  },
  "trends": {
    "income": [
      { "month": "2025-09", "total": 5000.0 },
      { "month": "2025-10", "total": 3000.0 }
    ],
    "expenses": [
      { "month": "2025-09", "total": 1500.0 },
      { "month": "2025-10", "total": 1000.0 }
    ]
  }
}
```

**Errors:**
- `400 Bad Request` - Invalid date format or startDate > endDate
- `404 Not Found` - Project not found or not owned by user

**Example:**
```bash
curl -X GET "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001/dashboard?startDate=2025-09-01&endDate=2025-10-31"
```

---

### Export Project Transactions

Export project transactions as a CSV file.

**Endpoint:** `GET /api/projects/{projectId}/export`

**Path Parameters:**
- `projectId` (UUID, required) - Project identifier

**Query Parameters:**
- `format` (string, required, value: "csv") - Export format

**Response:** `200 OK`
- Content-Type: `text/csv`
- Content-Disposition: `attachment; filename="project-{projectId}-transactions.csv"`

**CSV Format:**
```csv
Date,Type,Amount,Currency
2025-09-15,income,5000,PLN
2025-09-20,expense,1500,PLN
2025-10-05,income,3000,PLN
2025-10-12,expense,1000,PLN
```

**Errors:**
- `400 Bad Request` - Invalid format parameter
- `404 Not Found` - Project not found or not owned by user

**Example:**
```bash
curl -X GET "http://localhost:4321/api/projects/550e8400-e29b-41d4-a716-446655440001/export?format=csv" \
  -o transactions.csv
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

- `validation_error` (400) - Input validation failed
- `bad_request` (400) - Malformed request
- `unauthorized` (401) - Missing or invalid authentication
- `forbidden` (403) - Action not allowed (e.g., plan limit reached)
- `not_found` (404) - Resource not found
- `plan_limit_reached` (403) - Project limit exceeded
- `database_error` (500) - Database operation failed
- `internal_error` (500) - Unexpected server error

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

### Project Creation
- Project names must be unique per user (case-insensitive comparison)
- Users are limited by their plan's `project_limit`
- Demo projects can be created but are not pre-seeded with data in this version

### Project Updates
- Only the project name can be updated
- Name uniqueness constraint applies to updates

### Project Deletion
- Deletes cascade to all dependent records via database foreign key constraints
- Cannot be undone

### Dashboard
- All amounts are in the base currency (PLN)
- Trends are grouped by month (YYYY-MM format)
- Date filtering is inclusive on both ends

### Export
- Plan-based export windows will be enforced in future iterations
- CSV files are streamed to avoid memory issues with large datasets
- Fields that could cause CSV injection are sanitized

---

## Implementation Notes

### Current Version (Mocked Data)
- Uses in-memory mock data store
- `DEFAULT_USER_ID` is used instead of extracting from JWT
- Mock project limit set to 10
- Sample transaction data for dashboard and export

### Future Enhancements
- Real Supabase database integration
- JWT-based user authentication
- Row Level Security (RLS) enforcement
- Plan limit enforcement from database
- Export window limits based on user plan
- CSV formula injection protection
- Rate limiting
- Pagination cursor support for large datasets