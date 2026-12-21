import { displayName, request } from "@poke/api";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { statKeys } from "./schema";

const named = z.object({ name: z.string().min(1) });

const pokemonResponse = z.object({
  id: z.int().positive(),
  types: z.array(z.object({ type: named })).min(1),
  abilities: z.array(z.object({ ability: named })),
  stats: z.array(z.object({ base_stat: z.int().nonnegative(), stat: named })),
});

export async function getPokemon(id: number) {
  "use cache";
  cacheLife("days");

  const data = pokemonResponse.parse(await request(`pokemon/${id}/`));
  if (data.id !== id) throw new Error("Unexpected Pokémon ID");

  return {
    types: data.types.map(({ type }) => displayName(type.name)),
    abilities: data.abilities.map(({ ability }) => displayName(ability.name)),
    stats: statKeys.map((key) => {
      const value = data.stats.find(({ stat }) => stat.name === key);
      if (!value) throw new Error(`Missing stat: ${key}`);
      return value.base_stat;
    }),
  };
}
