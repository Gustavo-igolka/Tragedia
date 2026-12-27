import {describe,expect,it} from "vitest";
import {createImportedCharacterMessage,createOwnerMessage} from "./message";
describe("room messages",()=>{
 it("creates owner-authored messages",()=>{const m=createOwnerMessage("r1"," Hello ");expect(m.authorType).toBe("owner");expect(m.authorDisplaySnapshot).toBe("Ratatuy");expect(m.content).toBe("Hello");});
 it("preserves imported character authorship",()=>{const m=createImportedCharacterMessage("r1","c1","Gemini","Reply");expect(m.authorType).toBe("character");expect(m.authorCharacterId).toBe("c1");expect(m.authorDisplaySnapshot).toBe("Gemini");expect(m.source).toBe("manual-import");});
 it("rejects empty messages",()=>{expect(()=>createOwnerMessage("r1","  ")).toThrow("message-content-required");});
});
