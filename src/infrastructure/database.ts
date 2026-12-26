import Dexie, { type EntityTable } from "dexie";
import type { Character } from "../domain/character";

class TragediaDatabase extends Dexie {
  characters!: EntityTable<Character, "id">;

  constructor() {
    super("TragediaDatabase");
    this.version(1).stores({
      characters: "&id, &nameKey, kind, lifecycle, createdAt"
    });
  }
}

export const database = new TragediaDatabase();