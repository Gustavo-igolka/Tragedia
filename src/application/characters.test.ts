import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { database } from "../infrastructure/database";
import {
  createAiCharacter,
  deleteCharacter,
  listCharacters,
  setAiWorkStatus,
  setCharacterArchived
} from "./characters";

describe("Character Bank persistence", () => {
  beforeEach(async () => {
    await database.delete();
    await database.open();
  });

  afterEach(async () => {
    await database.delete();
  });

  it("prevents duplicate names regardless of case and outer spaces", async () => {
    await createAiCharacter("Gemini");
    await expect(createAiCharacter("  gEmInI  ")).rejects.toThrow("name-taken");
  });

  it("keeps an archived character name reserved", async () => {
    const character = await createAiCharacter("Gemini");
    await setCharacterArchived(character.id, true);

    await expect(createAiCharacter("GEMINI")).rejects.toThrow("name-taken");
  });

  it("releases the name after deletion and creates a new identity", async () => {
    const previous = await createAiCharacter("Gemini");
    await deleteCharacter(previous.id);

    const replacement = await createAiCharacter("Gemini");
    expect(replacement.id).not.toBe(previous.id);
    expect(await listCharacters()).toHaveLength(1);
  });

  it("persists manual availability and an optional return estimate", async () => {
    const character = await createAiCharacter("Gemini");
    const expectedReturnAt = "2026-12-28T12:30:00.000Z";

    await setAiWorkStatus(character.id, "returning", expectedReturnAt);

    const saved = await database.characters.get(character.id);
    expect(saved?.workStatus).toBe("returning");
    expect(saved?.expectedReturnAt).toBe(expectedReturnAt);

    await setAiWorkStatus(character.id, "working");
    const restored = await database.characters.get(character.id);
    expect(restored?.workStatus).toBe("working");
    expect(restored?.expectedReturnAt).toBeUndefined();
  });

  it("lists active and archived characters without deleting either", async () => {
    const active = await createAiCharacter("Gemini");
    const archived = await createAiCharacter("DeepSeek");
    await setCharacterArchived(archived.id, true);

    const saved = await listCharacters();
    expect(saved.map((item) => item.id)).toContain(active.id);
    expect(saved.map((item) => item.id)).toContain(archived.id);
    expect(saved.find((item) => item.id === archived.id)?.lifecycle).toBe("archived");
  });
});
