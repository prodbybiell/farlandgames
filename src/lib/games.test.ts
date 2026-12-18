import { describe, expect, it } from "vitest";
import { addToRecentList, randomGame, CATEGORIES } from "./games";

describe("recently played", () => {
  it("keeps at most 10 games, newest first, without duplicates", () => {
    let list: string[] = [];
    for (let i = 1; i <= 12; i++) list = addToRecentList(list, `g${i}`);
    expect(list.length).toBe(10);
    expect(list[0]).toBe("g12");
    list = addToRecentList(list, "g5");
    expect(list[0]).toBe("g5");
    expect(list.filter((x) => x === "g5").length).toBe(1);
  });
});

it("adds ten categories without removing existing ones", () => { expect(CATEGORIES).toHaveLength(18); expect(CATEGORIES).toContain("io"); expect(CATEGORIES).toContain("action"); });
it("chooses only a game from the supplied catalog", () => { expect(randomGame(["a", "b"], () => 0.75)).toBe("b"); expect(randomGame([], () => 0)).toBeNull(); });
