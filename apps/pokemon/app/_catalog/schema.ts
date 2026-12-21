import { z } from "zod";

const stats = {
  hp: "HP",
  attack: "Attack",
  defense: "Defense",
  "special-attack": "Sp. Atk",
  "special-defense": "Sp. Def",
  speed: "Speed",
};
export const statKeys = Object.keys(stats);
export const statNames = Object.values(stats);

function parseNames(text: string) {
  return [...new Set(text.split(",").map((part) => part.trim()).filter(Boolean))];
}

const names = z.string().trim().regex(/[^,\s]/, "Enter at least one value.");

export const pokemonForm = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(40),
  types: names.max(160, "Use at most 160 characters for types."),
  abilities: names.max(80),
  stats: z
    .array(z.number("Required.").int("Whole numbers only.").min(1, "Min. 1").max(255, "Max. 255"))
    .length(statKeys.length),
});

export function pokemonEntry({ name, types, abilities, stats }: z.output<typeof pokemonForm>) {
  return { name, details: { types: parseNames(types), abilities: parseNames(abilities), stats } };
}

export type Pokemon = ReturnType<typeof pokemonEntry>["details"];
