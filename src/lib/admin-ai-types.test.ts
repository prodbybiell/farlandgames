import { describe, expect, it } from "vitest";
import { classifyAdminUpload } from "./admin-ai-types";

describe("classifyAdminUpload", () => {
  it("routes site backgrounds to site-backgrounds and enforces 10MB limit", () => {
    const ok = classifyAdminUpload({ name: "neon.webp", type: "image/webp", size: 2_000_000 }, "background");
    expect(ok).toEqual({
      ok: true,
      bucket: "site-backgrounds",
      folder: "",
      kind: "background",
      contentType: "image/webp",
      safeName: "neon.webp",
    });
    const tooBig = classifyAdminUpload({ name: "huge.png", type: "image/png", size: 11 * 1024 * 1024 }, "background");
    expect(tooBig.ok).toBe(false);
  });

  it("auto-routes HTML games and MP4 trailers to game-assets folders", () => {
    const html = classifyAdminUpload({ name: "arcade game.html", type: "text/html", size: 50_000 }, "auto");
    expect(html.ok && html.bucket === "game-assets" && html.folder === "html" && html.kind === "html").toBe(true);
    const mp4 = classifyAdminUpload({ name: "trailer.mp4", type: "video/mp4", size: 4_000_000 }, "auto");
    expect(mp4.ok && mp4.bucket === "game-assets" && mp4.folder === "videos" && mp4.kind === "video").toBe(true);
  });

  it("rejects unsupported files and empty uploads", () => {
    expect(classifyAdminUpload({ name: "script.exe", type: "application/octet-stream", size: 100 }, "auto").ok).toBe(false);
    expect(classifyAdminUpload({ name: "empty.png", type: "image/png", size: 0 }, "thumb").ok).toBe(false);
  });
});