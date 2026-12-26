export type CharacterKind = "AI" | "HUMAN";
export type CharacterLifecycle = "active" | "archived";
export type AiWorkStatus = "working" | "not-working" | "returning";

export interface Character {
  id: string;
  name: string;
  nameKey: string;
  kind: CharacterKind;
  lifecycle: CharacterLifecycle;
  workStatus?: AiWorkStatus;
  expectedReturnAt?: string;
  createdAt: string;
}

export type CharacterNameError =
  | "empty"
  | "invalid-characters"
  | "letters-required";

export function normalizeCharacterName(input: string): string {
  return input.trim();
}

export function getCharacterNameKey(input: string): string {
  return normalizeCharacterName(input).toLocaleLowerCase();
}

export function validateCharacterName(input: string): CharacterNameError | null {
  const name = normalizeCharacterName(input);
  if (!name) return "empty";
  if (!/^[\\p{L}\\p{N} ]+$/u.test(name)) return "invalid-characters";
  if (!/\\p{L}/u.test(name)) return "letters-required";
  return null;
}

export function createCharacterRecord(nameInput: string): Character {
  const name = normalizeCharacterName(nameInput);
  const error = validateCharacterName(name);
  if (error) throw new Error(error);

  return {
    id: crypto.randomUUID(),
    name,
    nameKey: getCharacterNameKey(name),
    kind: "AI",
    lifecycle: "active",
    workStatus: "working",
    createdAt: new Date().toISOString()
  };
}