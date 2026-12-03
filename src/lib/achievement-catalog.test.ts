import { describe, expect, it } from "vitest";
import { ACHIEVEMENT_SEED } from "./achievement-catalog";
import { ACHIEVEMENT_ACTIONS, RARITIES } from "./festival-rules";

describe("achievement catalog", () => {
  it("adds 156 achievements to the four existing ones, totaling 160", () => {
    expect(ACHIEVEMENT_SEED).toHaveLength(156);
    expect(ACHIEVEMENT_SEED.length + 4).toBeGreaterThan(150);
  });

  it("uses only real tracked actions, positive targets and the six rarities", () => {
    for (const achievement of ACHIEVEMENT_SEED) {
      expect(achievement.action in ACHIEVEMENT_ACTIONS).toBe(true);
      expect(achievement.target_count).toBeGreaterThanOrEqual(1);
      expect(achievement.rarity in RARITIES).toBe(true);
    }
    expect(new Set(ACHIEVEMENT_SEED.map((a) => a.rarity))).toEqual(new Set(Object.keys(RARITIES)));
  });

  it("has one unique milestone per action and unique titles", () => {
    const milestones = ACHIEVEMENT_SEED.map((a) => `${a.action}:${a.target_count}`);
    expect(new Set(milestones).size).toBe(ACHIEVEMENT_SEED.length);
    expect(new Set(ACHIEVEMENT_SEED.map((a) => a.title)).size).toBe(ACHIEVEMENT_SEED.length);
  });

  it("does not duplicate the four legacy milestones", () => {
    const legacy = new Set(["buy_farcoins:1", "first_task:1", "buy_game:1", "festival_challenge:1"]);
    expect(ACHIEVEMENT_SEED.some((a) => legacy.has(`${a.action}:${a.target_count}`))).toBe(false);
  });
});
