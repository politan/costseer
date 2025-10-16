--
-- migration: 20251016140456_initial_schema
--
-- description: this migration sets up the initial database schema for the costseer application,
-- including tables for plans, profiles, projects, transactions, categories, and exchange rates.
-- it also establishes custom types, indexes for performance, and granular row-level security
-- policies to ensure data privacy and integrity.
--
-- affected tables:
-- - plans
-- - profiles
-- - projects
-- - transactions
-- - recurring_transactions
-- - categories
-- - transaction_categories
-- - exchange_rates
--

-- section: custom types
-- description: defines custom enum types for currency, transaction types, and recurring frequencies.

create type currency as enum ('PLN', 'USD', 'EUR');
create type transaction_type as enum ('income', 'expense');
create type recurring_frequency as enum ('monthly', 'quarterly', 'yearly');

-- section: plans table
-- description: stores subscription plans available to users.

create table plans (
    id serial primary key,
    name text not null unique,
    project_limit int not null,
    transaction_limit int not null,
    export_months_limit int,
    created_at timestamptz not null default now()
);

comment on table plans is 'stores the subscription plans available to users.';

-- enable row level security for plans
alter table plans enable row level security;

-- rls policies for plans
-- anon users cannot access plans.
create policy "anon_plans_policy" on plans for all to anon using (false);

-- authenticated users can view all plans.
create policy "select_plans_for_authenticated" on plans for select to authenticated using (true);

-- section: profiles table
-- description: extends `auth.users` with application-specific user data.

create table profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    plan_id int not null references plans(id),
    created_at timestamptz not null default now()
);

comment on table profiles is 'extends the `auth.users` table from supabase with application-specific user data.';
comment on column profiles.id is 'corresponds to the `auth.users.id`.';

-- enable row level security for profiles
alter table profiles enable row level security;

-- rls policies for profiles
-- anon users cannot access profiles.
create policy "anon_profiles_policy" on profiles for all to anon using (false);

-- authenticated users can view their own profile.
create policy "select_own_profile" on profiles for select to authenticated using (auth.uid() = id);

-- authenticated users can update their own profile.
create policy "update_own_profile" on profiles for update to authenticated with check (auth.uid() = id);

-- section: projects table
-- description: stores information about user-created projects.

create table projects (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles(id) on delete cascade,
    name text not null,
    is_demo boolean not null default false,
    created_at timestamptz not null default now(),
    unique (user_id, name)
);

comment on table projects is 'stores information about user-created projects.';
comment on column projects.user_id is 'the user who owns the project.';

-- enable row level security for projects
alter table projects enable row level security;

-- rls policies for projects
-- anon users cannot access projects.
create policy "anon_projects_policy" on projects for all to anon using (false);

-- authenticated users can view their own projects.
create policy "select_own_projects" on projects for select to authenticated using (auth.uid() = user_id);

-- authenticated users can insert projects for themselves.
create policy "insert_own_projects" on projects for insert to authenticated with check (auth.uid() = user_id);

-- authenticated users can update their own projects.
create policy "update_own_projects" on projects for update to authenticated with check (auth.uid() = user_id);

-- authenticated users can delete their own projects.
create policy "delete_own_projects" on projects for delete to authenticated using (auth.uid() = user_id);

-- section: transactions table
-- description: stores all financial transactions for projects.

create table transactions (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references projects(id) on delete cascade,
    title text not null,
    amount numeric(10, 2) not null check (amount > 0),
    currency currency not null,
    amount_in_base_currency numeric(10, 2) not null,
    date timestamptz not null,
    type transaction_type not null,
    attachment_url text,
    created_at timestamptz not null default now()
);

comment on table transactions is 'stores all financial transactions for projects.';
comment on column transactions.amount_in_base_currency is 'amount converted to the base currency (pln).';

-- enable row level security for transactions
alter table transactions enable row level security;

-- rls policies for transactions
-- anon users cannot access transactions.
create policy "anon_transactions_policy" on transactions for all to anon using (false);

-- authenticated users can manage transactions belonging to their own projects.
create policy "manage_own_transactions" on transactions for all to authenticated using (
    project_id in (
        select id from projects where user_id = auth.uid()
    )
) with check (
    project_id in (
        select id from projects where user_id = auth.uid()
    )
);

-- section: recurring_transactions table
-- description: defines templates for transactions that occur at regular intervals.

create table recurring_transactions (
    id uuid primary key default gen_random_uuid(),
    project_id uuid not null references projects(id) on delete cascade,
    title text not null,
    amount numeric(10, 2) not null check (amount > 0),
    currency currency not null,
    type transaction_type not null,
    frequency recurring_frequency not null,
    start_date timestamptz not null,
    end_date timestamptz,
    created_at timestamptz not null default now()
);

comment on table recurring_transactions is 'defines templates for transactions that occur at regular intervals.';

-- enable row level security for recurring_transactions
alter table recurring_transactions enable row level security;

-- rls policies for recurring_transactions
-- anon users cannot access recurring transactions.
create policy "anon_recurring_transactions_policy" on recurring_transactions for all to anon using (false);

-- authenticated users can manage recurring transactions for their own projects.
create policy "manage_own_recurring_transactions" on recurring_transactions for all to authenticated using (
    project_id in (
        select id from projects where user_id = auth.uid()
    )
) with check (
    project_id in (
        select id from projects where user_id = auth.uid()
    )
);

-- section: categories table
-- description: stores user-defined and predefined categories for transactions.

create table categories (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references profiles(id) on delete set null,
    name text not null,
    archived_at timestamptz,
    created_at timestamptz not null default now(),
    unique (user_id, name)
);

comment on table categories is 'stores user-defined and predefined categories for transactions.';
comment on column categories.user_id is 'owner of the category. null for predefined.';

-- enable row level security for categories
alter table categories enable row level security;

-- rls policies for categories
-- anon users cannot access categories.
create policy "anon_categories_policy" on categories for all to anon using (false);

-- authenticated users can view their own categories and public (predefined) ones.
create policy "select_own_and_public_categories" on categories for select to authenticated using (auth.uid() = user_id or user_id is null);

-- authenticated users can insert categories for themselves.
create policy "insert_own_categories" on categories for insert to authenticated with check (auth.uid() = user_id);

-- authenticated users can update their own categories.
create policy "update_own_categories" on categories for update to authenticated with check (auth.uid() = user_id);

-- authenticated users can delete their own categories.
create policy "delete_own_categories" on categories for delete to authenticated using (auth.uid() = user_id);

-- section: transaction_categories (join table)
-- description: links transactions to categories in a many-to-many relationship.

create table transaction_categories (
    transaction_id uuid not null references transactions(id) on delete cascade,
    category_id uuid not null references categories(id) on delete cascade,
    primary key (transaction_id, category_id)
);

comment on table transaction_categories is 'links transactions to categories in a many-to-many relationship.';

-- enable row level security for transaction_categories
alter table transaction_categories enable row level security;

-- rls policies for transaction_categories
-- anon users cannot access transaction_categories.
create policy "anon_transaction_categories_policy" on transaction_categories for all to anon using (false);

-- authenticated users can view links for their own transactions.
create policy "select_own_transaction_categories" on transaction_categories for select to authenticated using (
    transaction_id in (
        select id from transactions where project_id in (
            select id from projects where user_id = auth.uid()
        )
    )
);

-- authenticated users can insert links for their own transactions and categories.
create policy "insert_own_transaction_categories" on transaction_categories for insert to authenticated with check (
    (
        transaction_id in (
            select id from transactions where project_id in (
                select id from projects where user_id = auth.uid()
            )
        )
    ) and (
        category_id in (
            select id from categories where user_id = auth.uid() or user_id is null
        )
    )
);

-- authenticated users can delete links for their own transactions.
create policy "delete_own_transaction_categories" on transaction_categories for delete to authenticated using (
    transaction_id in (
        select id from transactions where project_id in (
            select id from projects where user_id = auth.uid()
        )
    )
);

-- section: exchange_rates table
-- description: stores historical exchange rates for currency conversion.

create table exchange_rates (
    id serial primary key,
    date date not null,
    from_currency currency not null,
    to_currency currency not null,
    rate numeric(15, 6) not null,
    created_at timestamptz not null default now(),
    unique (date, from_currency, to_currency)
);

comment on table exchange_rates is 'stores historical exchange rates for currency conversion.';

-- enable row level security for exchange_rates
alter table exchange_rates enable row level security;

-- rls policies for exchange_rates
-- anon users cannot access exchange rates.
create policy "anon_exchange_rates_policy" on exchange_rates for all to anon using (false);

-- authenticated users can view all exchange rates.
create policy "select_exchange_rates_for_authenticated" on exchange_rates for select to authenticated using (true);

-- section: indexes
-- description: creates indexes to optimize query performance.

-- for speeding up fetching projects for a user
create index idx_projects_user_id on projects(user_id);

-- for speeding up filtering transactions by project
create index idx_transactions_project_id on transactions(project_id);

-- composite index for filtering transactions by project and date range
create index idx_transactions_project_id_date on transactions(project_id, date);

-- for speeding up fetching recurring transactions by project
create index idx_recurring_transactions_project_id on recurring_transactions(project_id);

-- for speeding up fetching categories for a user
create index idx_categories_user_id on categories(user_id);

-- for speeding up lookups in the join table
create index idx_transaction_categories_transaction_id on transaction_categories(transaction_id);
create index idx_transaction_categories_category_id on transaction_categories(category_id);

-- for speeding up exchange rate lookups
create index idx_exchange_rates_date on exchange_rates(date);
