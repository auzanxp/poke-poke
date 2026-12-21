import { JSDOM } from "jsdom";
import { expect, test } from "vitest";

const origin = "http://127.0.0.1:3000";
const paths = ["/", "/berries"];

test.each(paths)("halaman %s memuat navigasi dan aset dari zona yang sesuai", async (path) => {
  const response = await fetch(origin + path, { redirect: "error" });
  expect(response.status).toBe(200);

  const { document } = new JSDOM(await response.text()).window;
  const active = document.querySelector('nav a[aria-current="page"]');
  expect(active?.getAttribute("href")).toBe(path);

  const prefix = path === "/" ? "/_next/" : "/berries/_next/";
  const assets = {
    css: document.querySelectorAll('link[rel="stylesheet"][href], link[as="style"][href]'),
    javascript: document.querySelectorAll('script[src], link[as="script"][href]'),
  };
  for (const [type, elements] of Object.entries(assets)) {
    const urls = new Set(Array.from(elements, (element) => element.src || element.href));
    expect(urls.size, type).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith(prefix), url).toBe(true);
      const asset = await fetch(origin + url, { method: "HEAD", redirect: "error" });
      expect(asset.status, url).toBe(200);
      expect(asset.headers.get("content-type"), url).toContain(type);
    }
  }
});

test.each(["/api/details/0", "/berries/api/details/0"])("%s menolak ID nol", async (path) => {
  const response = await fetch(origin + path, { redirect: "error" });
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Invalid ID" });
});
