import Dexie, { type EntityTable } from "dexie";
import type { Character } from "../domain/character";
import type { MemoryEntry } from "../domain/memory";
import type { Room, RoomMembership } from "../domain/room";

class TragediaDatabase extends Dexie {
  characters!: EntityTable<Character, "id">;
  memoryEntries!: EntityTable<MemoryEntry, "id">;
  rooms!: EntityTable<Room, "id">;
  roomMemberships!: EntityTable<RoomMembership, "id">;

  constructor() {
    super("TragediaDatabase");
    this.version(1).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt"
    });
    this.version(2).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt",
      memoryEntries: "&id, [scope+ownerCharacterId], ownerCharacterId, authorCharacterId, status, entryType, createdAt"
    });
    this.version(3).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt",
      memoryEntries: "&id, [scope+ownerCharacterId], ownerCharacterId, authorCharacterId, status, entryType, createdAt",
      rooms: "&id, name, createdAt",
      roomMemberships: "&id, roomId, characterId, &[roomId+characterId], joinedAt"
    });
  }
}

export const database = new TragediaDatabase();
