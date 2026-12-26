import Dexie, { type EntityTable } from "dexie";
import type { Character } from "../domain/character";
import type { MemoryEntry } from "../domain/memory";

class TragediaDatabase extends Dexie {
  characters!: EntityTable<Character, "id">;
  memoryEntries!: EntityTable<MemoryEntry, "id">;

  constructor() {
    super("TragediaDatabase");
    this.version(1).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt"
    });
    this.version(2).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt",
      memoryEntries: "&id, [scope+ownerCharacterId], ownerCharacterId, authorCharacterId, status, entryType, createdAt"
    });
  }
}

export const database = new TragediaDatabase();