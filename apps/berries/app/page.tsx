import { loadCatalog } from "@poke/api";
import { listEntries } from "@poke/db";
import { CatalogStatus } from "@poke/ui/status";
import { connection } from "next/server";
import { getBerry } from "./_catalog/data";
import { BerriesLibrary } from "./_catalog/library";
import { berryEntry, berryForm } from "./_catalog/schema";

export default async function Page() {

  await connection();

  const catalog = await loadCatalog("berry", getBerry)
    .catch((error) => {
      console.error(error);
      return null;
    });

  const custom = listEntries("berry", (value) =>
    berryEntry(berryForm.parse(value))
  );

  if (!catalog && custom === null) return <CatalogStatus library="Berries" failed />;

  return (
    <BerriesLibrary
      entries={catalog?.entries ?? []}
      initialDetails={catalog?.initialDetails ?? null}
      customEntries={custom ?? []}
      storageUnavailable={custom === null}
    />
  );
}
