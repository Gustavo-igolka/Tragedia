import { database } from "../infrastructure/database";
import {
  createPersonalMemoryRecord,
  createRelationNoteRecord,
  type CreatePersonalMemoryInput,
  type CreateRelationNoteInput,
  type MemoryEntry
} from "../domain/memory";

export async function addPersonalMemory(input: CreatePersonalMemoryInput): Promise<MemoryEntry> {
  const character = await database.characters.get(input.characterId);
  if (!character || character.kind !== "AI") throw new Error("memory-owner-not-found");
  const entry = createPersonalMemoryRecord(input);
  await database.memoryEntries.add(entry);
  return entry;
}

/**
 * Adds an AI-authored subjective note to the observer's personal memory.
 * The subject ID/name are historical references and are not deleted with the subject.
 * This application API is intended to be called by the future validated command pipeline,
 * not by a free-form owner-facing editor.
 */
export async function addRelationNote(input: CreateRelationNoteInput): Promise<MemoryEntry> {
  const [observer, subject] = await Promise.all([
    database.characters.get(input.observerCharacterId),
    database.characters.get(input.subjectCharacterId)
  ]);
  if (!observer || observer.kind !== "AI") throw new Error("relation-observer-not-found");
  if (!subject) throw new Error("relation-subject-not-found");
  const entry = createRelationNoteRecord({
    ...input,
    subjectName: subject.name
  });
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
