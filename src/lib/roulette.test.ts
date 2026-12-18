import { expect, it } from 'vitest';
import { spinCost, prizeChance, membershipPrice, monthlyReward, farpassLevel } from './roulette';
it('gives one free spin then charges 25 Farcoins', () => { expect(spinCost(0)).toBe(0); expect(spinCost(1)).toBe(25); expect(spinCost(4)).toBe(25); });
it('uses weights 50/40/10 as initial chances', () => { expect(prizeChance(50, 100)).toBe(50); expect(prizeChance(40, 100)).toBe(40); expect(prizeChance(10, 100)).toBe(10); });
it('VIP costs 6000 once and gives 5000 monthly', () => { expect(membershipPrice('vip')).toBe(6000); expect(monthlyReward('vip')).toBe(5000); });
it('Premium costs 3000 once and gives 2500 monthly', () => { expect(membershipPrice('premium')).toBe(3000); expect(monthlyReward('premium')).toBe(2500); });
it('each completed daily task advances a Farpass level', () => { expect(farpassLevel(0)).toBe(0); expect(farpassLevel(3)).toBe(3); });

it('keeps the 300000 jackpot at one percent when weights total 100', () => { expect(prizeChance(1, 100)).toBe(1); expect(prizeChance(49, 100)).toBe(49); });
