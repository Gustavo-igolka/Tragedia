import { database } from "../infrastructure/database";
import {
  createCharacterRecord,
  type AiWorkStatus,
  type Character
} from "../domain/character";

export async function listCharacters(): Promise<Character[]> {
  return database.characters.orderBy("createdAt").reverse().toArray();
}

export async function createAiCharacter(name: string): Promise<Character> {
  const character = createCharacterRecord(name);
  try {
    await database.characters.add(character);
  } catch (error) {
    if (error instanceof Error && error.name === "ConstraintError") {
      throw new Error("name-taken");
    }
    throw error;
  }
  return character;
}

export async function setAiWorkStatus(
  id: string,
  workStatus: AiWorkStatus,
  expectedReturnAt?: string
): Promise<void> {
  const character = await database.characters.get(id);
  if (!character || character.kind !== "AI") throw new Error("character-not-found");
  await database.characters.update(id, {
    workStatus,
    expectedReturnAt: workStatus === "returning" ? expectedReturnAt : undefined
  });
}

export async function setCharacterArchived(id: string, archived: boolean): Promise<void> {
  await database.characters.update(id, { lifecycle: archived ? "archived" : "active" });
}

export async function deleteCharacter(id: string): Promise<void> {
  await database.transaction("rw", database.characters, database.memoryEntries, database.messages, async () => {
    await database.memoryEntries.where("ownerCharacterId").equals(id).delete();
    await database.messages.where("authorCharacterId").equals(id).modify({ authorDeleted: true });
    await database.characters.delete(id);
  });
}