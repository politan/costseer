# REST API Plan for Costseer

This document outlines the REST API for the Costseer application. The API is designed to be consumed by the Astro/React frontend and is built upon the Supabase backend.

## 1. Resources

The API is structured around the following primary resources:

-   **Profiles**: Represents user-specific data extending the authentication record. Corresponds to the `profiles` table.
-   **Projects**: Represents user-created projects for financial tracking. Corresponds to the `projects` table.
-   **Transactions**: Represents individual financial entries (income or expense). Corresponds to the `transactions` table.
-   **Recurring Transactions**: Represents templates for automatic, periodic transactions. Corresponds to the `recurring_transactions` table.
-   **Categories**: Represents categories for organizing transactions. Corresponds to the `categories` table.

## 2. Endpoints

All endpoints are protected and require authentication unless otherwise specified.

---

### 2.1. Profiles Resource

#### GET /api/profiles/me

-   **Description**: Retrieves the profile for the currently authenticated user.
-   **Request Body**: None.
-   **Response Body**:
    ```json
    {
      "id": "c3a4b1d2-..."
      "plan_id": 1,
      "created_at": "2025-10-16T10:00:00Z",
      "plan": {
        "id": 1,
        "name": "Free",
        "project_limit": 2,
        "transaction_limit": 50
      }
    }
    ```
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`, `404 Not Found`

---

### 2.2. Projects Resource

#### GET /api/projects

-   **Description**: Retrieves a list of projects for the authenticated user.
-   **Query Parameters**:
    -   `page` (number, optional, default: 1): The page number for pagination.
    -   `pageSize` (number, optional, default: 20): The number of items per page.
-   **Response Body**:
    ```json
    {
      "data": [
        {
          "id": "a1b2c3d4-...",
          "user_id": "c3a4b1d2-...",
          "name": "SaaS Platform",
          "is_demo": false,
          "created_at": "2025-10-16T10:00:00Z"
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 20,
        "total": 1
      }
    }
    ```
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`

#### POST /api/projects

-   **Description**: Creates a new project. Enforces business logic for plan limits.
-   **Request Body**:
    ```json
    {
      "name": "New Website",
      "is_demo": false
    }
    ```
-   **Response Body**:
    ```json
    {
      "id": "e5f6g7h8-...",
      "user_id": "c3a4b1d2-...",
      "name": "New Website",
      "is_demo": false,
      "created_at": "2025-10-16T10:05:00Z"
    }
    ```
-   **Success Response**: `201 Created`
-   **Error Response**:
    -   `400 Bad Request`: Validation failed (e.g., name is missing).
    -   `401 Unauthorized`: User is not authenticated.
    -   `403 Forbidden`: User has reached their project limit.

#### GET /api/projects/{projectId}

-   **Description**: Retrieves a single project by its ID.
-   **Response Body**: (Same as a single object in the GET list response)
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`, `404 Not Found`

#### PUT /api/projects/{projectId}

-   **Description**: Updates a project's details.
-   **Request Body**:
    ```json
    {
      "name": "Renamed Project"
    }
    ```
-   **Response Body**: (The updated project object)
-   **Success Response**: `200 OK`
-   **Error Response**: `400 Bad Request`, `401 Unauthorized`, `404 Not Found`

#### DELETE /api/projects/{projectId}

-   **Description**: Deletes a project and all its associated data (transactions, etc.).
-   **Response Body**: None.
-   **Success Response**: `204 No Content`
-   **Error Response**: `401 Unauthorized`, `404 Not Found`

---

### 2.3. Project-Specific Endpoints

#### GET /api/projects/{projectId}/dashboard

-   **Description**: Retrieves aggregated financial summary and data for the project dashboard.
-   **Query Parameters**:
    -   `startDate` (string, optional, format: YYYY-MM-DD)
    -   `endDate` (string, optional, format: YYYY-MM-DD)
-   **Response Body**:
    ```json
    {
      "summary": {
        "total_income": 5000.00,
        "total_expenses": 1500.00,
        "balance": 3500.00,
        "base_currency": "PLN"
      },
      "trends": {
        "income": [
          {"month": "2025-09", "total": 2000.00},
          {"month": "2025-10", "total": 3000.00}
        ],
        "expenses": [
          {"month": "2025-09", "total": 500.00},
          {"month": "2025-10", "total": 1000.00}
        ]
      }
    }
    ```
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`, `404 Not Found`

#### GET /api/projects/{projectId}/export

-   **Description**: Exports project transactions to a CSV file. Enforces business logic for plan limits (e.g., 3-month history for free plan).
-   **Query Parameters**:
    -   `format` (string, required, enum: `csv`)
-   **Response**: The response will be a file stream with `Content-Type: text/csv`.
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`, `403 Forbidden`, `404 Not Found`

---

### 2.4. Transactions Resource

#### GET /api/projects/{projectId}/transactions

-   **Description**: Retrieves a list of transactions for a specific project.
-   **Query Parameters**:
    -   `page` (number, optional, default: 1)
    -   `pageSize` (number, optional, default: 50)
    -   `sortBy` (string, optional, enum: `date`, `amount`, default: `date`)
    -   `order` (string, optional, enum: `asc`, `desc`, default: `desc`)
    -   `type` (string, optional, enum: `income`, `expense`)
-   **Response Body**:
    ```json
    {
      "data": [
        {
          "id": "f1g2h3i4-...",
          "project_id": "a1b2c3d4-...",
          "title": "Software License",
          "amount": 99.99,
          "currency": "USD",
          "amount_in_base_currency": 400.00,
          "date": "2025-10-15T12:00:00Z",
          "type": "expense",
          "attachment_url": null,
          "categories": [{"id": "uuid-cat1", "name": "Software"}]
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 50,
        "total": 1
      }
    }
    ```
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`, `404 Not Found` (for the project)

#### POST /api/projects/{projectId}/transactions

-   **Description**: Adds a new transaction to a project. Enforces business logic for monthly transaction limits.
-   **Request Body**:
    ```json
    {
      "title": "Client Payment",
      "amount": 2500.00,
      "currency": "PLN",
      "date": "2025-10-16",
      "type": "income",
      "category_ids": ["uuid-cat2"]
    }
    ```
-   **Response Body**: (The newly created transaction object)
-   **Success Response**: `201 Created`
-   **Error Response**:
    -   `400 Bad Request`: Validation failed.
    -   `401 Unauthorized`: Not authenticated.
    -   `403 Forbidden`: Transaction limit reached.
    -   `404 Not Found`: Project not found.

#### PUT /api/transactions/{transactionId}

-   **Description**: Updates an existing transaction.
-   **Request Body**: (Same structure as POST, with fields to update)
-   **Response Body**: (The updated transaction object)
-   **Success Response**: `200 OK`
-   **Error Response**: `400 Bad Request`, `401 Unauthorized`, `404 Not Found`

#### DELETE /api/transactions/{transactionId}

-   **Description**: Deletes a transaction.
-   **Response Body**: None.
-   **Success Response**: `204 No Content`
-   **Error Response**: `401 Unauthorized`, `404 Not Found`

---

### 2.5. Recurring Transactions Resource

Endpoints for recurring transactions will follow a similar CRUD pattern as standard transactions, nested under projects.

-   `GET /api/projects/{projectId}/recurring-transactions`
-   `POST /api/projects/{projectId}/recurring-transactions`
-   `PUT /api/recurring-transactions/{recurringTransactionId}`
-   `DELETE /api/recurring-transactions/{recurringTransactionId}`

---

### 2.6. Categories Resource

#### GET /api/categories

-   **Description**: Retrieves all categories available to the user (their own plus predefined public categories).
-   **Response Body**:
    ```json
    [
      {"id": "uuid-pub1", "name": "Infrastructure", "user_id": null},
      {"id": "uuid-user1", "name": "Consulting", "user_id": "c3a4b1d2-..."}
    ]
    ```
-   **Success Response**: `200 OK`
-   **Error Response**: `401 Unauthorized`

#### POST /api/categories

-   **Description**: Creates a new custom category for the user.
-   **Request Body**:
    ```json
    {
      "name": "My Custom Category"
    }
    ```
-   **Response Body**: (The newly created category object)
-   **Success Response**: `201 Created`
-   **Error Response**: `400 Bad Request`, `401 Unauthorized`

## 3. Authentication and Authorization

-   **Mechanism**: Authentication will be handled via JSON Web Tokens (JWT) provided by Supabase Auth.
-   **Implementation**:
    1.  The client application authenticates with Supabase (e.g., via email/password).
    2.  Supabase returns a JWT.
    3.  The client must include this JWT in the `Authorization` header for all subsequent API requests: `Authorization: Bearer <your-supabase-jwt>`.
-   **Authorization**: Data access control is enforced at the database level using PostgreSQL's Row-Level Security (RLS), as defined in the database plan. The API server passes the user's JWT to the database, which then filters all queries based on the user's ID (`auth.uid()`). This ensures users can only access their own data.

## 4. Validation and Business Logic

### 4.1. Input Validation

The API will validate all incoming request payloads. Rules are derived from the database schema:

-   **Projects**:
    -   `name`: Required, string, non-empty.
-   **Transactions**:
    -   `title`: Required, string, non-empty.
    -   `amount`: Required, number, must be greater than 0.
    -   `currency`: Required, string, must be one of `PLN`, `USD`, `EUR`.
    -   `date`: Required, valid date string.
    -   `type`: Required, string, must be one of `income`, `expense`.
-   **Recurring Transactions**:
    -   Includes all `Transaction` validations.
    -   `frequency`: Required, must be one of `monthly`, `quarterly`, `yearly`.
    -   `start_date`: Required, valid date string.

### 4.2. Business Logic Implementation

-   **Plan Limits**: Before creating a new project or transaction, the API will:
    1.  Fetch the user's current plan from the `profiles` table.
    2.  Count the user's current number of projects or transactions for the month.
    3.  If the count meets or exceeds the plan's limit, the API will return a `403 Forbidden` error.
-   **Currency Conversion**: When a transaction is created or updated with a currency other than the base currency (`PLN`), the API will fetch the appropriate exchange rate for the transaction's `date` and calculate the `amount_in_base_currency` before saving it to the database.
-   **Demo Project**: When `POST /api/projects` is called with `is_demo: true`, the API will create the project and then run a script to populate it with a predefined set of sample transactions and categories.
