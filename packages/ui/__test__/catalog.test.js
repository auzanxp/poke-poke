import { expect, test } from "vitest";
import { getPage } from "../src/lib/catalog";

const entries = Array.from({ length: 7 }, (_, i) => ({ name: "Berry " + (i + 1) }));

test("pencarian mencakup semua halaman dan mengabaikan kapitalisasi serta spasi luar", () => {
  expect(getPage(entries, "  bERRY 7 ", 1)).toEqual({ items: [entries[6]], pageCount: 1, total: 1 });
});

test("halaman terakhir bisa kurang dari enam entri dan hasil kosong tidak punya halaman", () => {
  expect(getPage(entries, "", 2)).toEqual({ items: [entries[6]], pageCount: 2, total: 7 });
  expect(getPage(entries, "missing", 1)).toEqual({ items: [], pageCount: 0, total: 0 });
});
