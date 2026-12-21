import { expect, test } from "vitest";
import { createPokemon } from "../../../apps/pokemon/app/_catalog/actions";
import { createBerry } from "../../../apps/berries/app/_catalog/actions";
import { pokemonEntry } from "../../../apps/pokemon/app/_catalog/schema";
import { berryEntry } from "../../../apps/berries/app/_catalog/schema";
import { listEntries } from "../src";

const pokemon = {
  name: " Nova ",
  types: "Water, Fire, Fire",
  abilities: "Rain",
  stats: [45, 50, 55, 60, 65, 70],
};
const berry = { name: "Lumi", size: 15, firmness: "Soft", flavor: "Dry", effect: "Restores HP." };

test("Server Actions memvalidasi input sebelum menulis ke SQLite", async () => {
  expect(await createPokemon({ ...pokemon, types: " , " })).toBeNull();
  expect(await createPokemon({ ...pokemon, stats: [0] })).toBeNull();
  expect(await createBerry({ ...berry, size: -1 })).toBeNull();
  expect(await createBerry({ ...berry, flavor: "Invalid" })).toBeNull();
  expect(await createBerry({ ...berry, flavor: [] })).toBeNull();
  expect(await createBerry({ ...berry, flavor: ["Dry", "Invalid"] })).toBeNull();
  expect(listEntries("pokemon", Object)).toEqual([]);
  expect(listEntries("berry", Object)).toEqual([]);
});

test("SQLite memisahkan katalog dan mempertahankan ID setelah koneksi ditutup", async () => {
  const first = await createPokemon(pokemon);
  const fruit = await createBerry(berry);
  const mixed = await createBerry({ ...berry, name: "Aura", flavor: ["Dry", "Sweet", "Dry"] });
  const second = await createPokemon({ ...pokemon, name: "Farfetch'd" });
  expect(first.id).toBeLessThan(0);
  expect(first.name).toBe("Nova");
  expect(first.details.types).toEqual(["Water", "Fire"]);
  expect(second.id).not.toBe(first.id);
  expect(listEntries("pokemon", pokemonEntry)).toEqual([second, first]);
  expect(listEntries("berry", berryEntry)).toEqual([mixed, fruit]);
  expect(mixed.details.flavors).toEqual(["Dry", "Sweet"]);
  expect(fruit.details.flavors).toEqual(["Dry"]);
});
