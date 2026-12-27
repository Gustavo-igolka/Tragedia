export type MessageAuthorType = "owner" | "character";
export type MessageSource = "owner" | "manual-import";
export interface RoomMessage {
  id: string; roomId: string; authorType: MessageAuthorType; authorCharacterId?: string;
  authorDisplaySnapshot: string; authorDeleted: boolean; content: string; source: MessageSource; createdAt: string;
}
export function createOwnerMessage(roomId: string, input: string): RoomMessage {
  const content=input.trim();
  if(!roomId) throw new Error("message-room-required");
  if(!content) throw new Error("message-content-required");
  return {id:crypto.randomUUID(),roomId,authorType:"owner",authorDisplaySnapshot:"Ratatuy",authorDeleted:false,content,source:"owner",createdAt:new Date().toISOString()};
}
export function createImportedCharacterMessage(roomId:string,characterId:string,characterName:string,input:string):RoomMessage {
  const content=input.trim();
  if(!roomId) throw new Error("message-room-required");
  if(!characterId) throw new Error("message-author-required");
  if(!characterName.trim()) throw new Error("message-author-name-required");
  if(!content) throw new Error("message-content-required");
  return {id:crypto.randomUUID(),roomId,authorType:"character",authorCharacterId:characterId,authorDisplaySnapshot:characterName.trim(),authorDeleted:false,content,source:"manual-import",createdAt:new Date().toISOString()};
}
