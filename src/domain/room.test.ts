import { describe, expect, it } from "vitest";
import { createRoomMembership, createRoomRecord } from "./room";

describe("rooms", () => {
  it("trims room names and descriptions", () => {
    const room = createRoomRecord("  Общая комната  ", "  Для общения  ");
    expect(room.name).toBe("Общая комната");
    expect(room.description).toBe("Для общения");
    expect(room.createdBy).toBe("owner");
  });

  it("rejects an empty room name", () => {
    expect(() => createRoomRecord("   ")).toThrow("room-name-required");
  });

  it("creates a member link between a room and a character", () => {
    const membership = createRoomMembership("room-1", "character-1");
    expect(membership.roomId).toBe("room-1");
    expect(membership.characterId).toBe("character-1");
    expect(membership.role).toBe("member");
  });
});
