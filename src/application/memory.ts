import { database } from "../infrastructure/database";
import { createPersonalMemoryRecord, type CreatePersonalMemoryInput, type MemoryEntry } from "../domain/memory";

export async function addPersonalMemory(input: CreatePersonalMemoryInput): Promise<MemoryEntry> {
  const character = await database.characters.get(input.characterId);
  if (!character || character.kind !== "AI") throw new Error("memory-owner-not-found");
  const entry = createPersonalMemoryRecord(input);
  await database.memoryEntries.add(entry);
  return entry;
}

export async function listPersonalMemory(characterId: string): Promise<MemoryEntry[]> {
  return database.memoryEntries
    .where("[scope+ownerCharacterId]")
    .equals(["personal", characterId])
    .sortBy("createdAt");
}

export async function updateMemoryStatus(id: string, status: MemoryEntry["status"]): Promise<void> {
  const entry = await database.memoryEntries.get(id);
  if (!entry) throw new Error("memory-entry-not-found");
  await database.memoryEntries.update(id, { status, updatedAt: new Date().toISOString() });
}
