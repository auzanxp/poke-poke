import { getIndex, type Resource } from "./catalog";

export async function detailResponse(
  resource: Resource,
  id: string,
  getDetails: (id: number) => Promise<unknown>,
) {
  const entryId = Number(id);
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(entryId)) {
    return Response.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    const entries = await getIndex(resource);
    if (!entries.some((item) => item.id === entryId)) {
      return Response.json({ error: "Entry not found" }, { status: 404 });
    }
    return Response.json(await getDetails(entryId));
  } catch (error) {
    console.error("PokéAPI", resource, id, error);
    return Response.json({ error: "Details unavailable" }, { status: 502 });
  }
}
