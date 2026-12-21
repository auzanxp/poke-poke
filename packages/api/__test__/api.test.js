import { beforeEach, expect, test, vi } from "vitest";
import { cacheLife } from "next/cache";
import { getIndex, loadCatalog } from "../src/index";
import { getPokemon } from "../../../apps/pokemon/app/_catalog/data";
import { getBerry } from "../../../apps/berries/app/_catalog/data";
import { GET as pokemonRoute } from "../../../apps/pokemon/app/api/details/[id]/route";
import { GET as berryRoute } from "../../../apps/berries/app/api/details/[id]/route";
import PokemonPage from "../../../apps/pokemon/app/page";
import BerryPage from "../../../apps/berries/app/page";
import { insertEntry } from "../../db/src";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("next/server", () => ({ connection: vi.fn() }));

const baseUrl = "https://pokeapi.co/api/v2/";
const pokemon = {
  id: 25,
  types: [{ type: { name: "electric" } }],
  abilities: [{ ability: { name: "lightning-rod" } }],
  stats: ["hp", "attack", "defense", "special-attack", "special-defense", "speed"]
    .map((name, i) => ({ stat: { name }, base_stat: 30 + i }))
    .reverse(),
};
const berry = {
  id: 1,
  size: 20,
  firmness: { name: "soft" },
  item: { name: "cheri-berry" },
  flavors: [
    { flavor: { name: "spicy" }, potency: 10 },
    { flavor: { name: "dry" }, potency: 0 },
  ],
};

function list(path, name, count = 1) {
  return { count, results: [{ name, url: baseUrl + path }] };
}

function respond(data, status = 200) {
  fetch.mockResolvedValueOnce(Response.json(data, { status }));
}

const context = (id) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  vi.clearAllMocks();
});

test("indeks membaca seluruh halaman dan mempertahankan ID yang tidak berurutan", async () => {
  respond(list("pokemon/25/", "pikachu", 2));
  respond(list("pokemon/10001/", "deoxys-attack", 2));
  expect(await getIndex("pokemon")).toEqual([
    { id: 25, name: "Pikachu" },
    { id: 10001, name: "Deoxys Attack" },
  ]);
  expect(fetch.mock.calls[1][0]).toContain("offset=1");
  expect(cacheLife).toHaveBeenCalledWith("hours");
});

test("menolak URL yang berasal dari sumber lain", async () => {
  respond({ count: 1, results: [{ name: "pika", url: "https://example.org/25/" }] });
  await expect(getIndex("pokemon")).rejects.toThrow("URL");
});

test("detail Pokémon diurutkan berdasarkan nama statistik", async () => {
  respond(list("pokemon/25/", "pikachu"));
  respond(pokemon);
  const response = await pokemonRoute(null, context("25"));
  expect(await response.json()).toEqual({
    types: ["Electric"],
    abilities: ["Lightning Rod"],
    stats: [30, 31, 32, 33, 34, 35],
  });
  expect(cacheLife).toHaveBeenCalledWith("days");
});

test("statistik yang hilang dan ID keliru tidak dikirim ke pengguna", async () => {
  respond({ ...pokemon, stats: [] });
  await expect(getPokemon(25)).rejects.toThrow("Missing stat");
  respond(pokemon);
  await expect(getPokemon(1)).rejects.toThrow("ID");
  respond(berry);
  await expect(getBerry(2)).rejects.toThrow("ID");
});

test("berry mengambil efek dari item yang sesuai dan mengabaikan rasa bernilai nol", async () => {
  respond(list("berry/1/", "cheri"));
  respond(berry);
  respond({
    effect_entries: [
      { language: { name: "fr" }, short_effect: "Autre" },
      { language: { name: "en" }, short_effect: "Cures paralysis." },
    ],
  });
  const response = await berryRoute(null, context("1"));
  expect(await response.json()).toEqual({
    size: 20,
    firmness: "Soft",
    flavors: ["Spicy"],
    effect: "Cures paralysis.",
  });
  expect(fetch.mock.calls[2][0]).toBe(baseUrl + "item/cheri-berry/");
});

test("efek yang tidak tersedia punya keterangan pengganti", async () => {
  respond(berry);
  respond({ effect_entries: [] });
  expect((await getBerry(1)).effect).toBe("No effect listed.");
});

test("kegagalan detail pertama tidak menghilangkan daftar", async () => {
  respond(list("berry/1/", "cheri"));
  respond({}, 503);
  expect(await loadCatalog("berry", getBerry)).toEqual({
    entries: [{ id: 1, name: "Cheri Berry" }],
    initialDetails: null,
  });
});

test("halaman server menyiapkan indeks dan hanya detail pertama", async () => {
  respond({
    count: 2,
    results: [...list("pokemon/25/", "pikachu").results, ...list("pokemon/26/", "raichu").results],
  });
  respond(pokemon);
  const page = await PokemonPage();
  expect(page.props.entries).toHaveLength(2);
  expect(page.props.initialDetails.types).toEqual(["Electric"]);
  expect(fetch).toHaveBeenCalledTimes(2);

  respond(list("berry/1/", "cheri"));
  respond(berry);
  respond({ effect_entries: [] });
  const berries = await BerryPage();
  expect(berries.props.entries[0].name).toBe("Cheri Berry");
  expect(berries.props.initialDetails.size).toBe(20);
});

test.each([
  ["Pokémon", PokemonPage],
  ["Berries", BerryPage],
])("halaman %s tetap bisa menerima entri pertama jika indeks gagal", async (_, page) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetch.mockRejectedValueOnce(new Error("timeout"));
  expect((await page()).props).toMatchObject({
    entries: [],
    customEntries: [],
    storageUnavailable: false,
  });
});

test.each([
  ["Pokémon", PokemonPage],
  ["Berries", BerryPage],
])("halaman %s menawarkan muat ulang jika kedua sumber gagal", async (library, page) => {
  vi.stubEnv("SQLITE_PATH", ".");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetch.mockRejectedValueOnce(new Error("timeout"));
  expect((await page()).props).toMatchObject({ library, failed: true });
});

test("entri kustom dapat dibuka saat PokéAPI gagal", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fetch.mockRejectedValue(new Error("offline"));
  insertEntry("pokemon", {
    name: "Nova",
    types: "Water, Cosmic",
    abilities: "Rain",
    stats: [10, 20, 30, 40, 50, 60],
  });
  insertEntry("berry", { name: "Lumi", size: 10, firmness: "Soft", flavor: "Dry", effect: "Cure" });
  expect((await PokemonPage()).props.customEntries[0]).toMatchObject({
    name: "Nova",
    details: { types: ["Water", "Cosmic"] },
  });
  expect((await BerryPage()).props.customEntries[0]).toMatchObject({
    name: "Lumi",
    details: { flavors: ["Dry"] },
  });
});

test.each([
  ["pokemon", PokemonPage, pokemon],
  ["berry", BerryPage, berry],
])("katalog %s tetap terbuka jika penyimpanan tidak bisa dibaca", async (resource, page, entry) => {
  vi.stubEnv("SQLITE_PATH", ".");
  vi.spyOn(console, "error").mockImplementation(() => {});
  respond(list(`${resource}/${entry.id}/`, "sample"));
  respond(entry);
  expect((await page()).props.storageUnavailable).toBe(true);
});

test("ID tidak valid ditolak sebelum meminta detail", async () => {
  expect((await pokemonRoute(null, context("0"))).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
  respond(list("pokemon/25/", "pikachu"));
  expect((await pokemonRoute(null, context("99"))).status).toBe(404);
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("format respons tidak valid menghasilkan 502 tanpa membocorkan data mentah", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  respond(list("pokemon/25/", "pikachu"));
  respond({ unexpected: "secret" });
  const response = await pokemonRoute(null, context("25"));
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("secret");
});
