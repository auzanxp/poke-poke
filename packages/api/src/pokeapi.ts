import { z } from "zod";

export const baseUrl = z
  .url({ protocol: /^https?$/ })
  .refine((url) => !/[?#]/.test(url), "POKEAPI_BASE_URL cannot contain a query or fragment")
  .parse(process.env.POKEAPI_BASE_URL ?? "https://pokeapi.co/api/v2/")
  .replace(/\/*$/, "/");

export async function request(path: string): Promise<unknown> {
  const response = await fetch(baseUrl + path, { 
    signal: AbortSignal.timeout(10000) 
  });

if (!response.ok) {
  throw new Error(
    `PokéAPI ${path} (HTTP ${response.status})`
  );
}

  return response.json();
}

export function displayName(slug: string) {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
