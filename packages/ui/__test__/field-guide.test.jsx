// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { act, cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { PokemonLibrary } from "../../../apps/pokemon/app/_catalog/library";
import { BerriesLibrary } from "../../../apps/berries/app/_catalog/library";
import { statNames } from "../../../apps/pokemon/app/_catalog/schema";
import { CatalogStatus } from "../src/components/status";
import PokemonLoading from "../../../apps/pokemon/app/loading";
import BerryLoading from "../../../apps/berries/app/loading";
import { insertEntry } from "../../db/src";

// Test form behavior in jsdom and exercise SQLite separately in Node.js.
vi.mock("../../db/src", () => ({ insertEntry: vi.fn(() => -1) }));

const entries = [
  { id: 1, name: "Bulbasaur" },
  { id: 4, name: "Charmander" },
  { id: 5, name: "Charmeleon" },
  { id: 6, name: "Charizard" },
  { id: 7, name: "Squirtle" },
  { id: 8, name: "Wartortle" },
  { id: 25, name: "Pikachu" },
];
const pokemon = { types: ["Grass"], abilities: ["Overgrow"], stats: [45, 49, 49, 65, 65, 45] };
const berry = { size: 20, firmness: "Soft", flavors: ["Spicy"], effect: "Cures paralysis." };

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  mockScreen(false);
  // jsdom does not implement the browser's modal dialog behavior.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(cleanup);

function mockScreen(narrow) {
  const media = new EventTarget();
  media.matches = narrow;
  vi.stubGlobal("matchMedia", () => media);
  return (matches) => {
    media.matches = matches;
    act(() => media.dispatchEvent(new Event("change")));
  };
}

function click(name) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function fill(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function article() {
  return within(screen.getByRole("article"));
}

test("server menyediakan detail awal dan pencarian aktif setelah hidrasi", () => {
  const library = <PokemonLibrary entries={entries} initialDetails={pokemon} />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(library);
  expect(container.textContent).toContain("Overgrow");
  expect(container.querySelector("input[type=search]").disabled).toBe(true);
  document.body.append(container);
  render(library, { container, hydrate: true });
  expect(screen.getByRole("searchbox").disabled).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});

test("detail awal berasal dari server, pencarian dan pagination memilih detail sesuai ID", async () => {
  render(<PokemonLibrary entries={entries} initialDetails={pokemon} />);
  expect(screen.getByText("Overgrow")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
  fetch.mockResolvedValueOnce(Response.json({ ...pokemon, types: ["Electric"] }));
  click("Next page");
  expect(await article().findByText("Electric")).toBeTruthy();
  expect(fetch.mock.calls[0][0]).toBe("/api/details/25");
  click("Previous page");
  fill("Search Pokémon", "xyz");
  expect(screen.queryByRole("article")).toBeNull();
  click("Clear search");
  expect(document.activeElement).toBe(screen.getByRole("searchbox"));
  expect(screen.getByText("Overgrow")).toBeTruthy();
  fill("Search Pokémon", "char");
  expect(screen.getByText("3 results")).toBeTruthy();
  expect(screen.queryByRole("navigation", { name: "Pagination" })).toBeNull();
  fetch.mockResolvedValueOnce(Response.json({ ...pokemon, types: ["Fire"] }));
  click(/Charizard/);
  expect(await article().findByText("Fire")).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("ponsel hanya memuat detail saat dipilih dan mempertahankan pencarian, halaman serta fokus", async () => {
  mockScreen(true);
  const variants = entries.map((entry) => ({ ...entry, name: "Neo " + entry.name }));
  render(<PokemonLibrary entries={variants} initialDetails={pokemon} />);
  expect(screen.queryByRole("article")).toBeNull();
  fill("Search Pokémon", "neo");
  expect(screen.getByRole("status").textContent).toContain("7 results");
  click("Next page");
  expect(screen.getByRole("status").textContent).toContain("7 results");
  expect(screen.queryByRole("article")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();

  fetch.mockResolvedValueOnce(Response.json({ ...pokemon, types: ["Electric"] }));
  click(/Pikachu/);
  expect(await article().findByText("Electric")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Back to list" }));
  click("Back to list");
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Pikachu/ })),
  );
  expect(screen.getByRole("searchbox").value).toBe("neo");
  expect(screen.getByRole("button", { name: "Next page" }).disabled).toBe(true);
  expect(screen.queryByRole("article")).toBeNull();
  click(/Pikachu/);
  expect(article().getByText("Electric")).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(document.activeElement, { key: "Escape" });
  expect(screen.queryByRole("article")).toBeNull();
});

test("perubahan lebar layar membuka pratinjau berry di desktop dan membatalkannya di ponsel", async () => {
  const resize = mockScreen(true);
  render(
    <BerriesLibrary
      entries={[{ id: 1, name: "Cheri Berry" }, { id: 17, name: "Bluk Berry" }]}
      initialDetails={berry}
    />,
  );
  fill("Search berries", "bluk");
  expect(screen.getByRole("status").textContent).toBe("1 result");
  expect(screen.queryByRole("article")).toBeNull();
  fetch.mockImplementationOnce(() => new Promise(() => {}));
  resize(false);
  expect(screen.getByRole("article", { name: "Bluk Berry" })).toBeTruthy();
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  resize(true);
  expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
  expect(screen.queryByRole("article")).toBeNull();
});

test("membuka ulang detail setelah pindah halaman langsung memakai hasil sebelumnya", async () => {
  render(<PokemonLibrary entries={entries} initialDetails={pokemon} />);
  fetch.mockResolvedValueOnce(Response.json({ ...pokemon, types: ["Electric"] }));
  click("Next page");
  expect(await article().findByText("Electric")).toBeTruthy();
  click("Previous page");
  expect(screen.getByText("Overgrow")).toBeTruthy();
  click("Next page");
  expect(article().getByText("Electric")).toBeTruthy();
  expect(screen.queryByText("Loading details…")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("permintaan lama dibatalkan dan gagal memuat detail dapat dicoba lagi", async () => {
  render(
    <BerriesLibrary
      entries={[
        { id: 1, name: "Cheri Berry" },
        { id: 17, name: "Bluk Berry" },
      ]}
      initialDetails={berry}
    />,
  );
  fetch.mockImplementationOnce(() => new Promise(() => {}));
  click(/Bluk Berry/);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  const [url, { signal }] = fetch.mock.calls[0];
  expect(url).toBe("/berries/api/details/17");
  click(/Cheri Berry/);
  expect(signal.aborted).toBe(true);
  fetch.mockResolvedValueOnce(new Response(null, { status: 502 }));
  click(/Bluk Berry/);
  expect(await screen.findByRole("alert")).toBeTruthy();
  fetch.mockResolvedValueOnce(Response.json({ ...berry, effect: "Creates Pokéblocks." }));
  click("Try again");
  expect(await screen.findByText("Creates Pokéblocks.")).toBeTruthy();
  click(/Cheri Berry/);
  click(/Bluk Berry/);
  expect(screen.getByText("Creates Pokéblocks.")).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(3);
});

test.each(["berhasil", "gagal"])("respons lama yang %s setelah dibatalkan diabaikan", async (hasil) => {
  render(<PokemonLibrary entries={entries} initialDetails={pokemon} />);
  const slow = Promise.withResolvers();
  fetch.mockReturnValueOnce(slow.promise);
  click(/Charmander/);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  click(/Bulbasaur/);
  await act(async () => {
    if (hasil === "berhasil") slow.resolve(Response.json({ ...pokemon, abilities: ["Old"] }));
    else slow.reject(new Error("timeout"));
  });
  expect(screen.getByText("Overgrow")).toBeTruthy();
  fetch.mockResolvedValueOnce(Response.json({ ...pokemon, abilities: ["Blaze"] }));
  click(/Charmander/);
  expect(await screen.findByText("Blaze")).toBeTruthy();
  expect(fetch).toHaveBeenCalledTimes(2);
});

test.each([
  ["Pokémon", PokemonLibrary, "/"],
  ["berry", BerriesLibrary, "/berries"],
])("katalog %s kosong saat PokéAPI gagal tetap menyediakan formulir", (label, Library, path) => {
  render(<Library entries={[]} initialDetails={null} />);
  expect(screen.queryByRole("searchbox")).toBeNull();
  expect(screen.queryByText(/No results/)).toBeNull();
  expect(screen.getByRole("link", { name: "Try again" }).getAttribute("href")).toBe(path);
  click("Add " + label);
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});

test("jika SQLite gagal dibaca, detail resmi tetap tersedia tanpa tombol tambah", () => {
  render(<PokemonLibrary entries={entries} initialDetails={pokemon} storageUnavailable />);
  expect(screen.getByRole("alert").textContent).toContain("Custom entries are unavailable");
  expect(screen.queryByRole("button", { name: "Add Pokémon" })).toBeNull();
  expect(screen.getByText("Overgrow")).toBeTruthy();
});

test.each([
  ["Add Pokémon", PokemonLibrary, "HP", "Required.", "Whole numbers only."],
  ["Add berry", BerriesLibrary, "Size (mm)", "Enter a size.", "Use a whole number."],
])("%s membedakan angka kosong dan pecahan", async (action, Library, field, missing, decimal) => {
  render(<Library entries={[]} initialDetails={null} />);
  click(action);
  const dialog = within(screen.getByRole("dialog"));
  const input = dialog.getByLabelText(field);
  fireEvent.click(dialog.getByRole("button", { name: action }));
  expect(await dialog.findByRole("spinbutton", { name: field + " " + missing })).toBe(input);
  fireEvent.change(input, { target: { value: "1.5" } });
  expect(await dialog.findByText(decimal)).toBeTruthy();
});

test("formulir Pokémon memvalidasi statistik dan mewajibkan minimal satu centang tipe", async () => {
  render(<PokemonLibrary entries={[]} initialDetails={null} />);
  click("Add Pokémon");
  const dialog = within(screen.getByRole("dialog"));
  fill("Name", " Nova ");
  expect(dialog.queryByRole("textbox", { name: /types/i })).toBeNull();
  fill(/Abilities \(/, "Blaze, Torrent");
  for (const stat of statNames) fill(stat, "45");
  fill("HP", "256");
  fireEvent.click(dialog.getByRole("button", { name: "Add Pokémon" }));
  expect(await dialog.findByText("Select at least one type.")).toBeTruthy();
  expect(dialog.getByText("Max. 255")).toBeTruthy();
  fireEvent.click(dialog.getByLabelText("Fire"));
  fireEvent.click(dialog.getByLabelText("Water"));
  fireEvent.click(dialog.getByLabelText("Ice"));
  fireEvent.click(dialog.getByLabelText("Ice"));
  fill(/HP/, "255");
  fireEvent.click(dialog.getByRole("button", { name: "Add Pokémon" }));
  expect(await screen.findByRole("heading", { name: "Nova" })).toBeTruthy();
  const details = article();
  expect(details.getAllByText("Fire")).toHaveLength(1);
  expect(details.queryByText("Ice")).toBeNull();
  expect(details.getByText("Water")).toBeTruthy();
  expect(details.getByText("Blaze, Torrent")).toBeTruthy();
  expect(screen.getByText("255")).toBeTruthy();
  expect(screen.getByRole("searchbox")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Showing saved entries only");
  expect(fetch).not.toHaveBeenCalled();
});

test("membatalkan formulir menghapus pilihan tipe dan rasa", () => {
  const { rerender } = render(<PokemonLibrary entries={[]} initialDetails={null} />);
  click("Add Pokémon");
  fireEvent.click(screen.getByLabelText("Fire"));
  fireEvent.click(screen.getByLabelText("Water"));
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(2);
  click("Cancel");
  click("Add Pokémon");
  expect(screen.queryByRole("checkbox", { checked: true })).toBeNull();
  click("Cancel");
  rerender(<BerriesLibrary entries={[]} initialDetails={null} />);
  click("Add berry");
  fireEvent.click(screen.getByLabelText("Dry"));
  click("Cancel");
  click("Add berry");
  expect(screen.queryByRole("checkbox", { checked: true })).toBeNull();
});

test("formulir berry menolak spasi, bisa dibatalkan dan menerima data yang valid", async () => {
  render(<BerriesLibrary entries={[{ id: 1, name: "Cheri Berry" }]} initialDetails={berry} />);
  click("Add berry");
  screen.getByRole("dialog").scrollTop = 120;
  click("Cancel");
  expect(screen.queryByRole("dialog")).toBeNull();
  click("Add berry");
  expect(screen.getByRole("dialog").scrollTop).toBe(0);
  const dialog = within(screen.getByRole("dialog"));
  fill("Name", "   ");
  fill("Size (mm)", "12");
  fill("Effect", "Restores HP.");
  fireEvent.click(dialog.getByRole("button", { name: "Add berry" }));
  expect(await screen.findByText("Enter a name.")).toBeTruthy();
  expect(dialog.getByText("Select at least one flavor.")).toBeTruthy();
  fireEvent.click(dialog.getByLabelText("Dry"));
  fireEvent.click(dialog.getByLabelText("Sweet"));
  fireEvent.click(dialog.getByLabelText("Bitter"));
  fireEvent.click(dialog.getByLabelText("Bitter"));
  fill(/Name/, "Nova Berry");
  fireEvent.click(dialog.getByRole("button", { name: "Add berry" }));
  expect(await screen.findByRole("heading", { name: "Nova Berry" })).toBeTruthy();
  const details = article();
  expect(details.getByText("Dry")).toBeTruthy();
  expect(details.getByText("Sweet")).toBeTruthy();
  expect(details.queryByText("Bitter")).toBeNull();
  expect(screen.getByText("Restores HP.")).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});

test("jika penyimpanan gagal formulir tetap terbuka dan bisa dicoba lagi", async () => {
  insertEntry.mockImplementationOnce(() => {
    throw new Error("read-only");
  });
  render(<BerriesLibrary entries={[{ id: 1, name: "Cheri Berry" }]} initialDetails={berry} />);
  click("Add berry");
  const dialog = within(screen.getByRole("dialog"));
  fill("Name", "Lumi");
  fill("Size (mm)", "15");
  fireEvent.click(dialog.getByLabelText("Dry"));
  fill("Effect", "Restores HP.");
  fireEvent.click(dialog.getByRole("button", { name: "Add berry" }));
  expect((await dialog.findByRole("alert")).textContent).toContain("Could not save");
  expect(dialog.getByLabelText("Name").value).toBe("Lumi");
  expect(dialog.getByLabelText("Dry").checked).toBe(true);
  fireEvent.click(await dialog.findByRole("button", { name: "Add berry" }));
  expect(await screen.findByRole("heading", { name: "Lumi" })).toBeTruthy();
});

test("kegagalan indeks menampilkan tautan muat ulang ke zona yang sama", () => {
  const { rerender } = render(<PokemonLoading />);
  expect(screen.getByRole("status").textContent).toContain("Pokémon");
  rerender(<BerryLoading />);
  expect(screen.getByRole("status").textContent).toContain("Berries");
  for (const [library, path] of [
    ["Berries", "/berries"],
    ["Pokémon", "/"],
  ]) {
    rerender(<CatalogStatus library={library} failed />);
    expect(screen.getByRole("link", { name: "Try again" }).getAttribute("href")).toBe(path);
  }
});

test("gambar yang gagal dimuat diganti inisial tanpa menyembunyikan detail", () => {
  render(
    <PokemonLibrary
      entries={entries}
      initialDetails={{ ...pokemon, abilities: [], types: ["Unknown"] }}
    />,
  );
  const article = screen.getByRole("article");
  fireEvent.error(article.querySelector("img"));
  expect(within(article).getByText("B")).toBeTruthy();
  expect(within(article).getByText("None listed")).toBeTruthy();
});
