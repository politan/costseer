--
-- migration: 20251016140843_disable_rls_policies
--
-- description: this migration disables row-level security (rls) on all tables where it was
-- previously enabled. this is often done for specific administrative tasks, testing, or
-- transitioning to a different security model. re-enabling rls will require a separate migration.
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

-- section: disable rls
-- description: disables row-level security on all tables with existing policies.

-- disabling rls on the 'plans' table.
alter table plans disable row level security;

-- disabling rls on the 'profiles' table.
alter table profiles disable row level security;

-- disabling rls on the 'projects' table.
alter table projects disable row level security;

-- disabling rls on the 'transactions' table.
alter table transactions disable row level security;

-- disabling rls on the 'recurring_transactions' table.
alter table recurring_transactions disable row level security;

-- disabling rls on the 'categories' table.
alter table categories disable row level security;

-- disabling rls on the 'transaction_categories' table.
alter table transaction_categories disable row level security;

-- disabling rls on the 'exchange_rates' table.
alter table exchange_rates disable row level security;
