import { detailResponse } from "@poke/api";
import { getPokemon } from "../../../_catalog/data";

export async function GET(_request: Request, { params }: RouteContext<"/api/details/[id]">) {
  const { id } = await params;
  return detailResponse("pokemon", id, getPokemon);
}
