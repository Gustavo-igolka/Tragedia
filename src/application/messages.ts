import {database} from "../infrastructure/database";
import {createImportedCharacterMessage,createOwnerMessage,type RoomMessage} from "../domain/message";
export async function listRoomMessages(roomId:string):Promise<RoomMessage[]> {
 return database.messages.where("roomId").equals(roomId).sortBy("createdAt");
}
export async function sendOwnerMessage(roomId:string,content:string):Promise<RoomMessage> {
 if(!(await database.rooms.get(roomId))) throw new Error("message-room-not-found");
 const message=createOwnerMessage(roomId,content); await database.messages.add(message); return message;
}
export async function importCharacterMessage(roomId:string,characterId:string,content:string):Promise<RoomMessage> {
 const [room,character,membership]=await Promise.all([
  database.rooms.get(roomId),database.characters.get(characterId),
  database.roomMemberships.where("[roomId+characterId]").equals([roomId,characterId]).first()
 ]);
 if(!room) throw new Error("message-room-not-found");
 if(!character||character.kind!=="AI") throw new Error("message-character-not-found");
 if(!membership) throw new Error("message-author-not-in-room");
 const message=createImportedCharacterMessage(roomId,characterId,character.name,content);
 await database.messages.add(message); return message;
}
