export interface Room {
  id: string;
  name: string;
  description: string;
  createdBy: "owner";
  createdAt: string;
  updatedAt: string;
}

export interface RoomMembership {
  id: string;
  roomId: string;
  characterId: string;
  role: "member";
  joinedAt: string;
}

export function createRoomRecord(nameInput: string, descriptionInput = ""): Room {
  const name = nameInput.trim();
  if (!name) throw new Error("room-name-required");
  if (name.length > 80) throw new Error("room-name-too-long");
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    description: descriptionInput.trim(),
    createdBy: "owner",
    createdAt: now,
    updatedAt: now
  };
}

export function createRoomMembership(roomId: string, characterId: string): RoomMembership {
  if (!roomId) throw new Error("room-required");
  if (!characterId) throw new Error("character-required");
  return {
    id: crypto.randomUUID(),
    roomId,
    characterId,
    role: "member",
    joinedAt: new Date().toISOString()
  };
}
