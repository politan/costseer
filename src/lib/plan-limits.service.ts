import type { SupabaseClient } from "../db/supabase.client";
import { DEFAULT_USER_ID } from "../db/supabase.client";
import { HttpError } from "./http";

/**
 * Mock plan data
 * In production, this would be fetched from the plans and profiles tables
 */
const mockPlans = {
    "plan-free": {
        id: "plan-free",
        name: "Free",
        project_limit: 3,
        transaction_limit: 50,
    },
    "plan-pro": {
        id: "plan-pro",
        name: "Pro",
        project_limit: 10,
        transaction_limit: 500,
    },
    "plan-enterprise": {
        id: "plan-enterprise",
        name: "Enterprise",
        project_limit: -1, // unlimited
        transaction_limit: -1, // unlimited
    },
};

/**
 * Mock user plan assignments
 */
const mockUserPlans: Record<string, string> = {
    [DEFAULT_USER_ID]: "plan-free",
};

/**
 * Mock transaction counts for the current month
 * In production, this would be calculated from the transactions table
 */
const mockTransactionCounts: Record<string, number> = {
    [DEFAULT_USER_ID]: 15, // User has created 15 transactions this month
};

/**
 * Gets the current calendar month in YYYY-MM format (UTC)
 */
function getCurrentMonth(): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
}

/**
 * Retrieves the user's current plan limits
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID to check limits for
 * @returns Plan limits object with transaction_limit and project_limit
 */
export async function getUserPlanLimits(
    supabase: SupabaseClient,
    userId: string
): Promise<{ transaction_limit: number; project_limit: number }> {
    // Mock implementation: look up user's plan
    const planId = mockUserPlans[userId] || "plan-free";
    const plan = mockPlans[planId as keyof typeof mockPlans];

    return {
        transaction_limit: plan.transaction_limit,
        project_limit: plan.project_limit,
    };

    /* Real implementation would be:
    const { data, error } = await supabase
        .from('profiles')
        .select('plan:plans(transaction_limit, project_limit)')
        .eq('id', userId)
        .single();

    if (error || !data?.plan) {
        throw new HttpError(500, 'internal_server_error', 'Failed to retrieve plan limits');
    }

    return {
        transaction_limit: data.plan.transaction_limit,
        project_limit: data.plan.project_limit,
    };
    */
}

/**
 * Counts the number of transactions created by the user in the current calendar month (UTC)
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID to count transactions for
 * @returns Number of transactions created this month
 */
export async function getMonthlyTransactionCount(
    supabase: SupabaseClient,
    userId: string
): Promise<number> {
    // Mock implementation
    return mockTransactionCounts[userId] || 0;

    /* Real implementation would be:
    const currentMonth = getCurrentMonth();
    const startOfMonth = `${currentMonth}-01T00:00:00Z`;

    // Calculate end of month
    const [year, month] = currentMonth.split('-').map(Number);
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const endOfMonth = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01T00:00:00Z`;

    const { count, error } = await supabase
        .from('transactions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', startOfMonth)
        .lt('created_at', endOfMonth);

    if (error) {
        throw new HttpError(500, 'internal_server_error', 'Failed to count transactions');
    }

    return count || 0;
    */
}

/**
 * Asserts that the user has not reached their monthly transaction limit
 * Throws HttpError(403) if limit is reached
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID to check (defaults to DEFAULT_USER_ID)
 * @throws {HttpError} 403 if transaction limit is reached
 *
 * @example
 * ```ts
 * try {
 *   await assertMonthlyTransactionCapacity(supabase, userId);
 *   // Proceed with transaction creation
 * } catch (error) {
 *   // Handle plan limit exceeded error
 * }
 * ```
 */
export async function assertMonthlyTransactionCapacity(
    supabase: SupabaseClient,
    userId: string = DEFAULT_USER_ID
): Promise<void> {
    const limits = await getUserPlanLimits(supabase, userId);

    // -1 means unlimited
    if (limits.transaction_limit === -1) {
        return;
    }

    const currentCount = await getMonthlyTransactionCount(supabase, userId);

    if (currentCount >= limits.transaction_limit) {
        throw new HttpError(
            403,
            "PLAN_LIMIT_EXCEEDED",
            `You have reached your monthly transaction limit of ${limits.transaction_limit}. Please upgrade your plan to create more transactions.`,
            {
                current: currentCount,
                limit: limits.transaction_limit,
                period: getCurrentMonth(),
            }
        );
    }
}

/**
 * Checks if the user can create more transactions this month without throwing
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID to check
 * @returns Object with canCreate boolean and remaining count
 */
export async function checkTransactionCapacity(
    supabase: SupabaseClient,
    userId: string = DEFAULT_USER_ID
): Promise<{ canCreate: boolean; remaining: number; limit: number }> {
    const limits = await getUserPlanLimits(supabase, userId);

    // -1 means unlimited
    if (limits.transaction_limit === -1) {
        return {
            canCreate: true,
            remaining: -1,
            limit: -1,
        };
    }

    const currentCount = await getMonthlyTransactionCount(supabase, userId);
    const remaining = Math.max(0, limits.transaction_limit - currentCount);

    return {
        canCreate: currentCount < limits.transaction_limit,
        remaining,
        limit: limits.transaction_limit,
    };
}
