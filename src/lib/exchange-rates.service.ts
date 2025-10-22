import type { SupabaseClient } from "../db/supabase.client";
import type { Currency } from "../types/common";

/**
 * Mock exchange rates data
 * In production, this would be fetched from the exchange_rates table
 * Format: { date: { from_currency: { to_currency: rate } } }
 */
const mockExchangeRates: Record<string, Record<Currency, Record<Currency, number>>> = {
    "2025-01-15": {
        PLN: { PLN: 1.0, USD: 0.25, EUR: 0.23 },
        USD: { PLN: 4.0, USD: 1.0, EUR: 0.92 },
        EUR: { PLN: 4.35, USD: 1.09, EUR: 1.0 },
    },
    "2025-01-16": {
        PLN: { PLN: 1.0, USD: 0.25, EUR: 0.23 },
        USD: { PLN: 4.0, USD: 1.0, EUR: 0.92 },
        EUR: { PLN: 4.35, USD: 1.09, EUR: 1.0 },
    },
    "2025-01-17": {
        PLN: { PLN: 1.0, USD: 0.25, EUR: 0.23 },
        USD: { PLN: 4.02, USD: 1.0, EUR: 0.93 },
        EUR: { PLN: 4.32, USD: 1.07, EUR: 1.0 },
    },
    "2025-09-15": {
        PLN: { PLN: 1.0, USD: 0.25, EUR: 0.23 },
        USD: { PLN: 3.95, USD: 1.0, EUR: 0.91 },
        EUR: { PLN: 4.34, USD: 1.10, EUR: 1.0 },
    },
    "2025-10-16": {
        PLN: { PLN: 1.0, USD: 0.25, EUR: 0.23 },
        USD: { PLN: 4.05, USD: 1.0, EUR: 0.92 },
        EUR: { PLN: 4.40, USD: 1.09, EUR: 1.0 },
    },
};

/**
 * Retrieves the exchange rate for a given date and currency pair
 *
 * @param supabase - Supabase client instance
 * @param fromCurrency - Source currency code
 * @param toCurrency - Target currency code
 * @param date - Date in YYYY-MM-DD format
 * @returns Exchange rate or null if not available
 *
 * @example
 * ```ts
 * const rate = await getRateForDate(supabase, 'USD', 'PLN', '2025-01-15');
 * // Returns: 4.0
 * ```
 */
export async function getRateForDate(
    supabase: SupabaseClient,
    fromCurrency: Currency,
    toCurrency: Currency,
    date: string
): Promise<number | null> {
    // If converting to the same currency, rate is always 1.0
    if (fromCurrency === toCurrency) {
        return 1.0;
    }

    // Mock implementation: look up in mock data
    const ratesForDate = mockExchangeRates[date];
    if (!ratesForDate) {
        return null;
    }

    const fromRates = ratesForDate[fromCurrency];
    if (!fromRates) {
        return null;
    }

    const rate = fromRates[toCurrency];
    return rate ?? null;

    /* Real implementation would be:
    const { data, error } = await supabase
        .from('exchange_rates')
        .select('rate')
        .eq('from_currency', fromCurrency)
        .eq('to_currency', toCurrency)
        .eq('date', date)
        .single();

    if (error || !data) {
        return null;
    }

    return data.rate;
    */
}

/**
 * Converts an amount from one currency to another using the exchange rate for a specific date
 *
 * @param supabase - Supabase client instance
 * @param amount - Amount to convert
 * @param fromCurrency - Source currency code
 * @param toCurrency - Target currency code (typically 'PLN' for base currency)
 * @param date - Date in YYYY-MM-DD format
 * @returns Converted amount rounded to 2 decimal places, or null if rate unavailable
 *
 * @example
 * ```ts
 * const converted = await convertAmount(supabase, 100, 'USD', 'PLN', '2025-01-15');
 * // Returns: 400.00
 * ```
 */
export async function convertAmount(
    supabase: SupabaseClient,
    amount: number,
    fromCurrency: Currency,
    toCurrency: Currency,
    date: string
): Promise<number | null> {
    const rate = await getRateForDate(supabase, fromCurrency, toCurrency, date);

    if (rate === null) {
        return null;
    }

    // Multiply and round to 2 decimal places to match NUMERIC(10,2)
    const converted = amount * rate;
    return Math.round(converted * 100) / 100;
}

/**
 * Validates that an exchange rate exists for a given date and currency pair
 * Useful for pre-flight checks before creating/updating transactions
 *
 * @param supabase - Supabase client instance
 * @param currency - Currency to check (if not PLN)
 * @param date - Date in YYYY-MM-DD format
 * @returns true if rate exists or currency is PLN, false otherwise
 */
export async function hasRateForDate(
    supabase: SupabaseClient,
    currency: Currency,
    date: string
): Promise<boolean> {
    // PLN is the base currency, always available
    if (currency === "PLN") {
        return true;
    }

    const rate = await getRateForDate(supabase, currency, "PLN", date);
    return rate !== null;
}
