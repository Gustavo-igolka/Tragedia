import { describe, expect, it } from "vitest";
import { createPersonalMemoryRecord } from "./memory";

describe("personal memory records", () => {
  it("creates a character-owned entry without transferring authorship to the owner", () => {
    const entry = createPersonalMemoryRecord({
      characterId: "ai-1",
      content: "  I prefer concise conversations. ",
      entryType: "opinion",
      creationMethod: "character-authored"
    });
    expect(entry.scope).toBe("personal");
    expect(entry.ownerCharacterId).toBe("ai-1");
    expect(entry.authorCharacterId).toBe("ai-1");
    expect(entry.content).toBe("I prefer concise conversations.");
    expect(entry.status).toBe("active");
  });

  it("rejects empty memory content", () => {
    expect(() => createPersonalMemoryRecord({
      characterId: "ai-1",
      content: "  ",
      entryType: "fact",
      creationMethod: "character-authored"
    })).toThrow("memory-content-required");
  });
});
