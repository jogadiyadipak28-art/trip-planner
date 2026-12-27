import type { CurrencyCode } from '@/types/trip';

/**
 * Mock FX rates with USD as the pivot.
 * Values are units of currency per 1 USD (estimated, not live).
 */
export const RATES_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  INR: 83.5,
  JPY: 149.0,
  AUD: 1.53,
};

/** Convert `amount` from `from` into `to` using mock rates. */
export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
): number {
  if (from === to) return amount;
  const usd = amount / RATES_TO_USD[from];
  return usd * RATES_TO_USD[to];
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options?: { maximumFractionDigits?: number },
): string {
  const digits = options?.maximumFractionDigits ?? (currency === 'JPY' ? 0 : 2);
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: digits,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(digits)}`;
  }
}
