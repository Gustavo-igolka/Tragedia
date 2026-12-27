import { database } from "../infrastructure/database";
import { createRoomMembership, createRoomRecord, type Room, type RoomMembership } from "../domain/room";

export async function listRooms(): Promise<Room[]> {
  return database.rooms.orderBy("createdAt").reverse().toArray();
}

export async function createRoom(name: string, description = ""): Promise<Room> {
  const room = createRoomRecord(name, description);
  await database.rooms.add(room);
  return room;
}

export async function deleteRoom(roomId: string): Promise<void> {
  await database.transaction("rw", database.rooms, database.roomMemberships, database.messages, async () => {
    await database.roomMemberships.where("roomId").equals(roomId).delete();
    await database.messages.where("roomId").equals(roomId).delete();
    await database.rooms.delete(roomId);
  });
}

export async function listRoomMembers(roomId: string): Promise<RoomMembership[]> {
  return database.roomMemberships.where("roomId").equals(roomId).toArray();
}

export async function addRoomMember(roomId: string, characterId: string): Promise<void> {
  const [room, character, existing] = await Promise.all([
    database.rooms.get(roomId),
    database.characters.get(characterId),
    database.roomMemberships.where("[roomId+characterId]").equals([roomId, characterId]).first()
  ]);
  if (!room) throw new Error("room-not-found");
  if (!character || character.lifecycle !== "active") throw new Error("room-member-not-found");
  if (existing) throw new Error("room-member-already-added");
  await database.roomMemberships.add(createRoomMembership(roomId, characterId));
}

export async function removeRoomMember(roomId: string, characterId: string): Promise<void> {
  const membership = await database.roomMemberships
    .where("[roomId+characterId]")
    .equals([roomId, characterId])
    .first();
  if (membership) await database.roomMemberships.delete(membership.id);
}
