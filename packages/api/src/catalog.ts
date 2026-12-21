import { cacheLife } from "next/cache";
import { z } from "zod";
import { baseUrl, displayName, request } from "./pokeapi";

export type Resource = "pokemon" | "berry";

const listSchema = z.object({
  count: z.int().positive(),
  results: z.array(
    z.object({ 
      name: z.string().regex(/^[a-z0-9-]+$/), 
      url: z.string() 
    })
  ).min(1),
});

export async function getIndex(resource: Resource) {
  "use cache";
  cacheLife("hours");

  const entries: { id: number; name: string }[] = [];
  let count: number;
  do {
    const page = listSchema.parse(await request(`${resource}?limit=2000&offset=${entries.length}`));
    count = page.count;
    
    for (const item of page.results) {
      // Alternate Pokémon forms have gaps in their IDs, so use the resource URL.
      const id = Number(item.url.match(/\/(\d+)\/$/)?.[1]);

      if (!Number.isSafeInteger(id) || id < 1 || item.url !== `${baseUrl}${resource}/${id}/`) {
        throw new Error("Invalid PokéAPI resource URL");
      }

      const name = displayName(item.name) + (resource === "berry" ? " Berry" : "");
      entries.push({ id, name });
    }

  } while (entries.length < count);
  return entries;
}

export async function loadCatalog<T>(resource: Resource, getDetails: (id: number) => Promise<T>) {
  const entries = await getIndex(resource);
  const initialDetails = await getDetails(entries[0].id).catch(() => null);
  return { entries, initialDetails };
}
