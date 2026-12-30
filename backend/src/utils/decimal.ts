import Decimal from 'decimal.js';

/**
 * Configure Decimal.js for financial calculations.
 * Always use Decimal for monetary values – never use JavaScript
 * floating-point arithmetic for money.
 */
Decimal.set({
  precision: 20,
  rounding: Decimal.ROUND_HALF_UP,
});

/**
 * Calculate staff commission amount based on service price and commission rate.
 *
 * @param servicePrice  - The total service price (e.g., PKR 2000)
 * @param commissionRate - Commission percentage as a decimal (e.g., 40 for 40%)
 * @returns Commission amount as a Decimal
 *
 * @example
 * calculateCommission(2000, 40) // Returns Decimal(800)
 */
export function calculateCommission(
  servicePrice: number | string | Decimal,
  commissionRate: number | string | Decimal
): Decimal {
  const price = new Decimal(servicePrice);
  const rate = new Decimal(commissionRate);

  if (price.isNegative() || price.isNaN()) {
    throw new Error('Service price must be a non-negative number');
  }
  if (rate.isNegative() || rate.isNaN() || rate.greaterThan(100)) {
    throw new Error('Commission rate must be between 0 and 100');
  }

  return price.mul(rate).div(100);
}

/**
 * Calculate salon revenue after staff commission.
 *
 * @param servicePrice    - Total service price
 * @param commissionAmount - Staff commission amount
 * @returns Salon net revenue
 */
export function calculateSalonRevenue(
  servicePrice: number | string | Decimal,
  commissionAmount: number | string | Decimal
): Decimal {
  const price = new Decimal(servicePrice);
  const commission = new Decimal(commissionAmount);
  return price.sub(commission);
}

/**
 * Format a Decimal value as a currency string (PKR by default).
 */
export function formatCurrency(
  amount: number | string | Decimal,
  currency = 'PKR'
): string {
  const value = new Decimal(amount).toFixed(2);
  return `${currency} ${parseFloat(value).toLocaleString('en-PK')}`;
}

/**
 * Round a monetary value to 2 decimal places.
 */
export function roundMoney(amount: number | string | Decimal): Decimal {
  return new Decimal(amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export { Decimal };
