import { describe, expect, it } from "vitest";
import { addToRecentList } from "./games";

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
