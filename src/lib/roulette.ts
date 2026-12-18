export const EXTRA_SPIN_COST = 25;
export function spinCost(spinsToday: number) { return spinsToday > 0 ? EXTRA_SPIN_COST : 0; }
export function prizeChance(weight: number, total: number) { return total > 0 ? weight / total * 100 : 0; }
export function monthlyReward(plan: string) { return plan === 'vip' ? 5000 : plan === 'premium' ? 2500 : 0; }
export function membershipPrice(plan: string) { return plan === 'vip' ? 6000 : plan === 'premium' ? 3000 : 0; }
export function farpassLevel(completedTasks: number) { return Math.max(0, Math.floor(completedTasks)); }
