import { loadCatalog } from "@poke/api";
import { listEntries } from "@poke/db";
import { CatalogStatus } from "@poke/ui/status";
import { connection } from "next/server";
import { getPokemon } from "./_catalog/data";
import { PokemonLibrary } from "./_catalog/library";
import { pokemonEntry, pokemonForm } from "./_catalog/schema";

export default async function Page() {
  // Defer fetching until a request arrives so builds can run without PokéAPI.
  await connection();

  const catalog = await loadCatalog("pokemon", getPokemon)
    .catch((error) => {
      console.error(error);
      return null;
    });

  const custom = listEntries("pokemon", (value) =>
    pokemonEntry(pokemonForm.parse(value))
  );

  if (!catalog && custom === null) return <CatalogStatus library="Pokémon" failed />;

  return (
    <PokemonLibrary
      entries={catalog?.entries ?? []}
      initialDetails={catalog?.initialDetails ?? null}
      customEntries={custom ?? []}
      storageUnavailable={custom === null}
    />
  );
}
