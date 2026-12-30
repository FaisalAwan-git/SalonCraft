import { calculateCommission, calculateSalonRevenue, roundMoney } from '../../src/utils/decimal';
import Decimal from 'decimal.js';

/**
 * Unit tests for the Commission Calculation Engine.
 * Tests verify accuracy, Decimal.js usage, and edge cases.
 */
describe('Commission Calculation Engine', () => {
  describe('calculateCommission()', () => {
    it('calculates 40% commission on PKR 2,000 service', () => {
      const result = calculateCommission(2000, 40);
      expect(result.equals(new Decimal(800))).toBe(true);
    });

    it('calculates 35% commission on PKR 800 beard trim', () => {
      const result = calculateCommission(800, 35);
      expect(result.equals(new Decimal(280))).toBe(true);
    });

    it('calculates commission with decimal price', () => {
      const result = calculateCommission(1500.5, 30);
      expect(result.equals(new Decimal('450.15'))).toBe(true);
    });

    it('calculates 0% commission (no commission)', () => {
      const result = calculateCommission(5000, 0);
      expect(result.equals(new Decimal(0))).toBe(true);
    });

    it('calculates 100% commission (all to staff)', () => {
      const result = calculateCommission(1000, 100);
      expect(result.equals(new Decimal(1000))).toBe(true);
    });

    it('handles Decimal inputs', () => {
      const result = calculateCommission(new Decimal('2500'), new Decimal('40'));
      expect(result.equals(new Decimal(1000))).toBe(true);
    });

    it('throws error for negative price', () => {
      expect(() => calculateCommission(-100, 40)).toThrow('Service price must be a non-negative number');
    });

    it('throws error for commission rate above 100', () => {
      expect(() => calculateCommission(1000, 101)).toThrow('Commission rate must be between 0 and 100');
    });

    it('throws error for negative commission rate', () => {
      expect(() => calculateCommission(1000, -5)).toThrow('Commission rate must be between 0 and 100');
    });

    it('avoids floating-point precision errors', () => {
      // 0.1 + 0.2 in JS = 0.30000000000000004; Decimal.js gives exact 0.3
      const result = calculateCommission(new Decimal('0.3'), 50);
      expect(result.equals(new Decimal('0.15'))).toBe(true);
    });
  });

  describe('calculateSalonRevenue()', () => {
    it('salon gets PKR 1,200 after 40% commission on PKR 2,000', () => {
      const commission = calculateCommission(2000, 40);
      const revenue = calculateSalonRevenue(2000, commission);
      expect(revenue.equals(new Decimal(1200))).toBe(true);
    });

    it('commission + salon revenue equals service price', () => {
      const price = new Decimal(3500);
      const commission = calculateCommission(price, 35);
      const revenue = calculateSalonRevenue(price, commission);
      expect(commission.plus(revenue).equals(price)).toBe(true);
    });
  });

  describe('roundMoney()', () => {
    it('rounds 10.555 up to 10.56', () => {
      expect(roundMoney(10.555).equals(new Decimal('10.56'))).toBe(true);
    });
    it('rounds 10.554 down to 10.55', () => {
      expect(roundMoney(10.554).equals(new Decimal('10.55'))).toBe(true);
    });
    it('handles whole numbers', () => {
      expect(roundMoney(1000).equals(new Decimal('1000.00'))).toBe(true);
    });
  });

  describe('Real-world scenarios', () => {
    it('PKR 15,000 bridal makeup at 40% commission', () => {
      const commission = calculateCommission(15000, 40);
      const revenue = calculateSalonRevenue(15000, commission);
      expect(commission.toNumber()).toBe(6000);
      expect(revenue.toNumber()).toBe(9000);
    });

    it('Multiple services — combined 40% commission', () => {
      const total = new Decimal(2500).plus(800); // haircut + beard = PKR 3300
      const commission = calculateCommission(total, 40);
      const revenue = calculateSalonRevenue(total, commission);
      expect(total.toNumber()).toBe(3300);
      expect(commission.toNumber()).toBe(1320);
      expect(revenue.toNumber()).toBe(1980);
    });

    it('Fixed commission (not percentage)', () => {
      const fixedCommission = new Decimal(500);
      const price = new Decimal(2000);
      const revenue = calculateSalonRevenue(price, fixedCommission);
      expect(fixedCommission.toNumber()).toBe(500);
      expect(revenue.toNumber()).toBe(1500);
    });
  });
});
