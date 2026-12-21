"use server";

import { insertEntry } from "@poke/db";
import { pokemonEntry, pokemonForm } from "./schema";

export async function createPokemon(input: unknown) {
  const result = pokemonForm.safeParse(input);
  if (!result.success) return null;

  const id = insertEntry("pokemon", result.data);
  return { id, ...pokemonEntry(result.data) };
}
