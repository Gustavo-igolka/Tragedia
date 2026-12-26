import { describe, expect, it } from "vitest";
import { createPersonalMemoryRecord, createRelationNoteRecord } from "./memory";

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

describe("relation notes", () => {
  it("stores an opinion in the observer's personal memory with a historical subject reference", () => {
    const note = createRelationNoteRecord({
      observerCharacterId: "observer-1",
      subjectCharacterId: "subject-2",
      subjectName: "  Gemini  ",
      content: "  I trust this character. ",
      sourceMessageId: "message-7"
    });

    expect(note.scope).toBe("personal");
    expect(note.ownerCharacterId).toBe("observer-1");
    expect(note.authorCharacterId).toBe("observer-1");
    expect(note.entryType).toBe("opinion");
    expect(note.creationMethod).toBe("character-authored");
    expect(note.targetCharacterId).toBe("subject-2");
    expect(note.targetNameSnapshot).toBe("Gemini");
    expect(note.content).toBe("I trust this character.");
    expect(note.sourceMessageId).toBe("message-7");
  });

  it("rejects self-referential notes", () => {
    expect(() => createRelationNoteRecord({
      observerCharacterId: "same",
      subjectCharacterId: "same",
      subjectName: "Self",
      content: "A note"
    })).toThrow("relation-self-reference");
  });
});
