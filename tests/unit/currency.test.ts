import { describe, expect, it } from 'vitest';
import { convertCurrency } from '@/data/rates';

describe('convertCurrency', () => {
  it('returns the same amount when currencies match', () => {
    expect(convertCurrency(100, 'EUR', 'EUR')).toBe(100);
  });

  it('converts via the USD pivot', () => {
    // 100 EUR → USD → GBP using mock rates
    const usd = 100 / 0.92;
    const gbp = usd * 0.79;
    expect(convertCurrency(100, 'EUR', 'GBP')).toBeCloseTo(gbp, 6);
  });

  it('round-trips through USD', () => {
    const original = 250;
    const usd = convertCurrency(original, 'INR', 'USD');
    const back = convertCurrency(usd, 'USD', 'INR');
    expect(back).toBeCloseTo(original, 6);
  });
});
