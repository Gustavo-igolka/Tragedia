import Dexie, { type EntityTable } from "dexie";
import type { Character } from "../domain/character";
import type { MemoryEntry } from "../domain/memory";
import type { Room, RoomMembership } from "../domain/room";
import type { RoomMessage } from "../domain/message";

class TragediaDatabase extends Dexie {
  characters!: EntityTable<Character, "id">;
  memoryEntries!: EntityTable<MemoryEntry, "id">;
  rooms!: EntityTable<Room, "id">;
  roomMemberships!: EntityTable<RoomMembership, "id">;
  messages!: EntityTable<RoomMessage, "id">;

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
    this.version(4).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt",
      memoryEntries: "&id, [scope+ownerCharacterId], ownerCharacterId, authorCharacterId, status, entryType, createdAt",
      rooms: "&id, name, createdAt",
      roomMemberships: "&id, roomId, characterId, &[roomId+characterId], joinedAt",
      messages: "&id, roomId, createdAt, [roomId+createdAt]"
    });
    this.version(5).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt",
      memoryEntries: "&id, [scope+ownerCharacterId], ownerCharacterId, authorCharacterId, status, entryType, createdAt",
      rooms: "&id, name, createdAt",
      roomMemberships: "&id, roomId, characterId, &[roomId+characterId], joinedAt",
      messages: "&id, roomId, authorCharacterId, createdAt, [roomId+createdAt]"
    });
  }
}

export const database = new TragediaDatabase();
