import { describe, expect, it } from "vitest";
import {
  getCharacterNameKey,
  validateCharacterName
} from "./character";

describe("character names", () => {
  it("trims leading and trailing spaces", () => {
    expect(getCharacterNameKey("  Gemini  ")).toBe("gemini");
  });

  it("compares names without case sensitivity", () => {
    expect(getCharacterNameKey("GEMINI")).toBe(getCharacterNameKey("gemini"));
  });

  it("allows spaces and digits when letters are present", () => {
    expect(validateCharacterName("Toy Freddy 2")).toBeNull();
  });

  it("rejects names containing only digits", () => {
    expect(validateCharacterName("123")).toBe("letters-required");
  });

  it("rejects special characters", () => {
    expect(validateCharacterName("Toy_Freddy")).toBe("invalid-characters");
  });

  it("rejects an empty name", () => {
    expect(validateCharacterName("   ")).toBe("empty");
  });
});