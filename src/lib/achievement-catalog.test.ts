import { describe, expect, it } from "vitest";
import { ACHIEVEMENT_SEED, ALL_SEEDED_ACHIEVEMENTS, EXTRA_ACHIEVEMENT_SEED } from "./achievement-catalog";
import { ACHIEVEMENT_ACTIONS, RARITIES } from "./festival-rules";

describe("achievement catalog", () => {
  it("adds 90 new achievements on top of the previous 160, totaling 250", () => {
    expect(ACHIEVEMENT_SEED).toHaveLength(156);
    expect(EXTRA_ACHIEVEMENT_SEED).toHaveLength(90);
    expect(ALL_SEEDED_ACHIEVEMENTS.length + 4).toBe(250);
  });

  it("uses only real tracked actions, positive targets and all eight rarities", () => {
    for (const achievement of ALL_SEEDED_ACHIEVEMENTS) {
      expect(achievement.action in ACHIEVEMENT_ACTIONS).toBe(true);
      expect(achievement.target_count).toBeGreaterThanOrEqual(1);
      expect(achievement.rarity in RARITIES).toBe(true);
    }
    expect(new Set(ALL_SEEDED_ACHIEVEMENTS.map((a) => a.rarity))).toEqual(new Set(Object.keys(RARITIES)));
  });

  it("has one unique milestone per action and unique titles", () => {
    const milestones = ALL_SEEDED_ACHIEVEMENTS.map((a) => `${a.action}:${a.target_count}`);
    expect(new Set(milestones).size).toBe(ALL_SEEDED_ACHIEVEMENTS.length);
    expect(new Set(ALL_SEEDED_ACHIEVEMENTS.map((a) => a.title)).size).toBe(ALL_SEEDED_ACHIEVEMENTS.length);
  });

  it("does not duplicate the four legacy milestones", () => {
    const legacy = new Set(["buy_farcoins:1", "first_task:1", "buy_game:1", "festival_challenge:1"]);
    expect(ALL_SEEDED_ACHIEVEMENTS.some((a) => legacy.has(`${a.action}:${a.target_count}`))).toBe(false);
  });
});
