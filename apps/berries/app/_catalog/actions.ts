"use server";

import { insertEntry } from "@poke/db";
import { berryEntry, berryForm } from "./schema";

export async function createBerry(input: unknown) {
  const result = berryForm.safeParse(input);
  if (!result.success) return null;

  const id = insertEntry("berry", result.data);
  return { id, ...berryEntry(result.data) };
}
