import { displayName, request } from "@poke/api";
import { cacheLife } from "next/cache";
import { z } from "zod";

const named = z.object({ name: z.string().min(1) });
const berryResponse = z.object({
  id: z.int().positive(),
  size: z.int().nonnegative(),
  firmness: named,
  flavors: z.array(z.object({ potency: z.number(), flavor: named })),
  item: z.object({ name: z.string().regex(/^[a-z0-9-]+$/) }),
});

const itemResponse = z.object({
  effect_entries: z.array(z.object({ language: named, short_effect: z.string() })),
});

export async function getBerry(id: number) {
  "use cache";
  cacheLife("days");

  const berry = berryResponse.parse(await request(`berry/${id}/`));
  if (berry.id !== id) throw new Error("Unexpected berry ID");
  const item = itemResponse.parse(await request(`item/${berry.item.name}/`));
  const effect = item.effect_entries.find(({ language }) => language.name === "en");
  return {
    size: berry.size,
    firmness: displayName(berry.firmness.name),
    flavors: berry.flavors
      .filter(({ potency }) => potency > 0)
      .map(({ flavor }) => displayName(flavor.name)),
    effect: effect?.short_effect || "No effect listed.",
  };
}
