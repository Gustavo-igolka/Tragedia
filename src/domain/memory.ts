export type MemoryScope = "personal" | "shared" | "room";
export type MemoryEntryType = "fact" | "opinion" | "event" | "decision" | "proposal" | "assumption";
export type MemoryEntryStatus = "proposed" | "confirmed" | "active" | "outdated" | "cancelled" | "rejected";
export type MemoryCreationMethod = "character-authored" | "owner-saved-on-request";

export interface MemoryEntry {
  id: string;
  scope: MemoryScope;
  ownerCharacterId?: string;
  roomId?: string;
  authorCharacterId: string;
  content: string;
  entryType: MemoryEntryType;
  status: MemoryEntryStatus;
  creationMethod: MemoryCreationMethod;
  sourceMessageId?: string;
  createdAt: string;
  updatedAt: string;
  validFrom?: string;
  validUntil?: string;
  supersedesId?: string;
}

export interface CreatePersonalMemoryInput {
  characterId: string;
  content: string;
  entryType: MemoryEntryType;
  sourceMessageId?: string;
  creationMethod: MemoryCreationMethod;
}

export function createPersonalMemoryRecord(input: CreatePersonalMemoryInput): MemoryEntry {
  const content = input.content.trim();
  if (!input.characterId) throw new Error("character-required");
  if (!content) throw new Error("memory-content-required");
  if (input.creationMethod !== "character-authored" && input.creationMethod !== "owner-saved-on-request") {
    throw new Error("invalid-memory-creation-method");
  }
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    scope: "personal",
    ownerCharacterId: input.characterId,
    authorCharacterId: input.characterId,
    content,
    entryType: input.entryType,
    status: "active",
    creationMethod: input.creationMethod,
    sourceMessageId: input.sourceMessageId,
    createdAt: now,
    updatedAt: now
  };
}
