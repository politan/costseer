# Database Schema for Costseer

This document outlines the PostgreSQL database schema for the Costseer application, designed to be used with Supabase.

## 1. Custom Types (ENUMs)

```sql
CREATE TYPE currency AS ENUM ('PLN', 'USD', 'EUR');
CREATE TYPE transaction_type AS ENUM ('income', 'expense');
CREATE TYPE recurring_frequency AS ENUM ('monthly', 'quarterly', 'yearly');
```

## 2. Table Schema

### `plans`
Stores the subscription plans available to users.

| Column                | Data Type     | Constraints                               | Description                               |
| --------------------- | ------------- | ----------------------------------------- | ----------------------------------------- |
| `id`                  | `SERIAL`      | `PRIMARY KEY`                             | Unique identifier for the plan.           |
| `name`                | `TEXT`        | `NOT NULL`, `UNIQUE`                      | Name of the plan (e.g., 'Free', 'Pro').   |
| `project_limit`       | `INT`         | `NOT NULL`                                | Maximum number of projects allowed.       |
| `transaction_limit`   | `INT`         | `NOT NULL`                                | Maximum transactions per month.           |
| `export_months_limit` | `INT`         |                                           | Months of history for data export.        |
| `created_at`          | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()`               | Timestamp of plan creation.               |

### `profiles`
Extends the `auth.users` table from Supabase with application-specific user data.

| Column       | Data Type     | Constraints                                       | Description                               |
| ------------ | ------------- | ------------------------------------------------- | ----------------------------------------- |
| `id`         | `UUID`        | `PRIMARY KEY`, `REFERENCES auth.users(id)`        | Corresponds to the `auth.users.id`.       |
| `plan_id`    | `INT`         | `NOT NULL`, `REFERENCES plans(id)`                | The user's current subscription plan.     |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()`                       | Timestamp of profile creation.            |

### `projects`
Stores information about user-created projects.

| Column      | Data Type     | Constraints                                       | Description                               |
| ----------- | ------------- | ------------------------------------------------- | ----------------------------------------- |
| `id`        | `UUID`        | `PRIMARY KEY`, `DEFAULT gen_random_uuid()`        | Unique identifier for the project.        |
| `user_id`   | `UUID`        | `NOT NULL`, `REFERENCES profiles(id)`             | The user who owns the project.            |
| `name`      | `TEXT`        | `NOT NULL`                                        | Name of the project.                      |
| `is_demo`   | `BOOLEAN`     | `NOT NULL`, `DEFAULT false`                       | Flag for demo projects.                   |
| `created_at`| `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()`                       | Timestamp of project creation.            |
|             |               | `UNIQUE (user_id, name)`                          | Project name must be unique per user.     |

### `transactions`
Stores all financial transactions for projects.

| Column                    | Data Type          | Constraints                                       | Description                                  |
| ------------------------- | ------------------ | ------------------------------------------------- | -------------------------------------------- |
| `id`                      | `UUID`             | `PRIMARY KEY`, `DEFAULT gen_random_uuid()`        | Unique identifier for the transaction.       |
| `project_id`              | `UUID`             | `NOT NULL`, `REFERENCES projects(id)`             | The project this transaction belongs to.     |
| `title`                   | `TEXT`             | `NOT NULL`                                        | Title of the transaction.                    |
| `amount`                  | `NUMERIC(10, 2)`   | `NOT NULL`, `CHECK (amount > 0)`                  | The transaction amount.                      |
| `currency`                | `currency`         | `NOT NULL`                                        | The currency of the transaction.             |
| `amount_in_base_currency` | `NUMERIC(10, 2)`   | `NOT NULL`                                        | Amount converted to the base currency (PLN). |
| `date`                    | `TIMESTAMPTZ`      | `NOT NULL`                                        | Date of the transaction.                     |
| `type`                    | `transaction_type` | `NOT NULL`                                        | Type of transaction (income/expense).        |
| `attachment_url`          | `TEXT`             |                                                   | URL to an attachment in Supabase Storage.    |
| `created_at`              | `TIMESTAMPTZ`      | `NOT NULL`, `DEFAULT now()`                       | Timestamp of transaction creation.           |

### `recurring_transactions`
Defines templates for transactions that occur at regular intervals.

| Column          | Data Type           | Constraints                                       | Description                               |
| --------------- | ------------------- | ------------------------------------------------- | ----------------------------------------- |
| `id`            | `UUID`              | `PRIMARY KEY`, `DEFAULT gen_random_uuid()`        | Unique identifier for the recurring rule. |
| `project_id`    | `UUID`              | `NOT NULL`, `REFERENCES projects(id)`             | The project this rule belongs to.         |
| `title`         | `TEXT`              | `NOT NULL`                                        | Title for generated transactions.         |
| `amount`        | `NUMERIC(10, 2)`    | `NOT NULL`, `CHECK (amount > 0)`                  | The transaction amount.                   |
| `currency`      | `currency`          | `NOT NULL`                                        | The currency of the transaction.          |
| `type`          | `transaction_type`  | `NOT NULL`                                        | Type of transaction (income/expense).     |
| `frequency`     | `recurring_frequency` | `NOT NULL`                                        | How often the transaction occurs.         |
| `start_date`    | `TIMESTAMPTZ`       | `NOT NULL`                                        | Date when the recurrence begins.          |
| `end_date`      | `TIMESTAMPTZ`       |                                                   | Date when the recurrence ends.            |
| `created_at`    | `TIMESTAMPTZ`       | `NOT NULL`, `DEFAULT now()`                       | Timestamp of rule creation.               |

### `categories`
Stores user-defined and predefined categories for transactions.

| Column      | Data Type     | Constraints                                       | Description                                     |
| ----------- | ------------- | ------------------------------------------------- | ----------------------------------------------- |
| `id`        | `UUID`        | `PRIMARY KEY`, `DEFAULT gen_random_uuid()`        | Unique identifier for the category.             |
| `user_id`   | `UUID`        | `REFERENCES profiles(id)`                         | Owner of the category. `NULL` for predefined.   |
| `name`      | `TEXT`        | `NOT NULL`                                        | Name of the category.                           |
| `archived_at`| `TIMESTAMPTZ` |                                                   | Timestamp for soft-deleting the category.       |
| `created_at`| `TIMESTAMPTZ` | `NOT NULL`, `DEFAULT now()`                       | Timestamp of category creation.                 |
|             |               | `UNIQUE (user_id, name)`                          | Category name must be unique per user.          |

### `transaction_categories` (Join Table)
Links transactions to categories in a many-to-many relationship.

| Column           | Data Type | Constraints                           | Description                          |
| ---------------- | --------- | ------------------------------------- | ------------------------------------ |
| `transaction_id` | `UUID`    | `REFERENCES transactions(id)`         | The transaction being categorized.   |
| `category_id`    | `UUID`    | `REFERENCES categories(id)`           | The category being applied.          |
|                  |           | `PRIMARY KEY (transaction_id, category_id)` | Ensures unique pairings.             |

### `exchange_rates`
Stores historical exchange rates for currency conversion.

| Column         | Data Type      | Constraints                         | Description                                |
| -------------- | -------------- | ----------------------------------- | ------------------------------------------ |
| `id`           | `SERIAL`       | `PRIMARY KEY`                       | Unique identifier for the rate entry.      |
| `date`         | `DATE`         | `NOT NULL`                          | The date for which the rate is valid.      |
| `from_currency`| `currency`     | `NOT NULL`                          | The source currency.                       |
| `to_currency`  | `currency`     | `NOT NULL`                          | The target currency.                       |
| `rate`         | `NUMERIC(15, 6)` | `NOT NULL`                          | The conversion rate.                       |
| `created_at`   | `TIMESTAMPTZ`  | `NOT NULL`, `DEFAULT now()`         | Timestamp of rate entry creation.          |
|                |                | `UNIQUE (date, from_currency, to_currency)` | Ensures one rate per day per currency pair. |

## 3. Relationships & Foreign Keys

-   **`profiles` to `auth.users`**: One-to-One.
-   **`profiles` to `plans`**: Many-to-One.
-   **`projects` to `profiles`**: Many-to-One (`ON DELETE CASCADE`). A user can have many projects.
-   **`transactions` to `projects`**: Many-to-One (`ON DELETE CASCADE`). A project can have many transactions.
-   **`recurring_transactions` to `projects`**: Many-to-One (`ON DELETE CASCADE`). A project can have many recurring transaction rules.
-   **`categories` to `profiles`**: Many-to-One (`ON DELETE SET NULL`). A user can create many categories. Predefined categories have a `NULL` `user_id`.
-   **`transactions` to `categories`**: Many-to-Many, via `transaction_categories` join table.

## 4. Indexes

To optimize query performance, especially for dashboards and reports.

```sql
-- For speeding up fetching projects for a user
CREATE INDEX idx_projects_user_id ON projects(user_id);

-- For speeding up filtering transactions by project
CREATE INDEX idx_transactions_project_id ON transactions(project_id);

-- Composite index for filtering transactions by project and date range
CREATE INDEX idx_transactions_project_id_date ON transactions(project_id, date);

-- For speeding up fetching recurring transactions by project
CREATE INDEX idx_recurring_transactions_project_id ON recurring_transactions(project_id);

-- For speeding up fetching categories for a user
CREATE INDEX idx_categories_user_id ON categories(user_id);

-- For speeding up lookups in the join table
CREATE INDEX idx_transaction_categories_transaction_id ON transaction_categories(transaction_id);
CREATE INDEX idx_transaction_categories_category_id ON transaction_categories(category_id);

-- For speeding up exchange rate lookups
CREATE INDEX idx_exchange_rates_date ON exchange_rates(date);
```

## 5. Row-Level Security (RLS) Policies

RLS will be enabled on all tables containing user-specific data to ensure data isolation between tenants.

```sql
-- Enable RLS on all relevant tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Policy for Profiles: Users can only see and manage their own profile.
CREATE POLICY "Users can manage their own profile"
ON profiles FOR ALL
USING (auth.uid() = id);

-- Policy for Projects: Users can only manage projects they own.
CREATE POLICY "Users can manage their own projects"
ON projects FOR ALL
USING (auth.uid() = user_id);

-- Policy for Transactions: Users can manage transactions belonging to their own projects.
CREATE POLICY "Users can manage transactions for their own projects"
ON transactions FOR ALL
USING (
  project_id IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
);

-- Policy for Recurring Transactions: Users can manage recurring transactions for their own projects.
CREATE POLICY "Users can manage recurring transactions for their own projects"
ON recurring_transactions FOR ALL
USING (
  project_id IN (
    SELECT id FROM projects WHERE user_id = auth.uid()
  )
);

-- Policy for Categories: Users can manage their own categories and view public (predefined) ones.
CREATE POLICY "Users can manage own categories and view public ones"
ON categories FOR ALL
USING (auth.uid() = user_id OR user_id IS NULL);
```

## 6. Design Notes & Considerations

-   **Timestamps**: All temporal data is stored using `TIMESTAMPTZ` to handle time zones correctly.
-   **Soft Deletes**: The `categories` table uses a `archived_at` column for soft deletes, allowing categories to be hidden without losing historical transaction data.
-   **Financial Data**: `NUMERIC` is used for all monetary values to prevent floating-point inaccuracies.
-   **Base Currency**: The `amount_in_base_currency` column in `transactions` denormalizes data for performance. It simplifies and speeds up aggregations for analytics and dashboard views by avoiding repeated currency conversion calculations.
-   **Limits**: Plan-based limits (e.g., number of projects, monthly transactions) will be enforced in the application logic before `INSERT` operations, using data from the `plans` and `profiles` tables.
