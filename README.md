# Pokémon Explorer

Browse Pokémon and berries, search by name, and open an entry to inspect its stats or effects. Both catalogs use [PokéAPI](https://pokeapi.co/) for official data. You can also add custom entries that survive page reloads and server restarts.

Built with **Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide React, React Hook Form, Zod, and SQLite**. Bun manages the workspaces. Vitest and React Testing Library cover the application and its two Next.js zones.

## Getting started

Use **Node.js 22.18.0** and **Bun 1.4.2** to match the tested environment. Run these commands from the repository root.

```bash
bun install --frozen-lockfile
bun run dev
```

Open [Pokémon](http://localhost:3000/) and follow **Berries** to [localhost:3000/berries](http://localhost:3000/berries). Both servers start together. Use port 3000 for both catalogs so requests pass through the same routing rules as the browser.

The defaults work without an API key or a separate database service. The server needs internet access to fetch uncached PokéAPI data. Node.js may print an experimental warning for its built-in SQLite module.

For a production run, stop the development servers first.

```bash
bun run build
bun run start
```

## Features

| Route | What you can do |
| --- | --- |
| `/` | Browse Pokémon, inspect types, abilities and six base stats, or add a Pokémon. |
| `/berries` | Browse berries, inspect size, firmness, flavors and item effects, or add a berry. |

Search is case-insensitive and covers official and saved entries. Each page shows up to six matches. Changing the search returns you to the first page.

On desktop, the list stays visible beside the selected entry. Below 48rem, select a row to open its details. **Back to list** or **Escape** restores focus to that row and keeps the search and page intact.

- **Add Pokémon** requires a name, one or more types selected with checkboxes, comma-separated abilities and six whole-number stats from 1 to 255.
- **Add berry** requires a name, a whole-number size from 1 to 9,999 mm, a firmness level, one or more flavors and an effect.

Saving selects the new entry immediately. If saving fails, the dialog keeps your input for another attempt.

## Architecture

The repository uses **Bun workspaces** to share code and **Next.js Multi-Zones** to serve two independently built applications through one public address.

```text
apps/pokemon/       Pokémon catalog and public entry point on port 3000
apps/berries/       Berry catalog on port 3001, mounted at /berries
packages/api/       PokéAPI requests, index loading and detail responses
packages/db/        SQLite reads and writes for custom entries
packages/ui/        Shared components, hooks, catalog logic and styles
__test__/           HTTP integration tests across both applications
```

```mermaid
flowchart LR
    Browser -->|Port 3000| Pokemon["Pokémon app"]
    Pokemon -->|"/berries and subpaths"| Berries["Berries app · port 3001"]
    Pokemon --> API[PokéAPI]
    Berries --> API
    Pokemon --> DB[(SQLite)]
    Berries --> DB
```

The [Pokémon rewrite](apps/pokemon/next.config.ts) forwards `/berries` and its subpaths to the second server. The [Berries base path](apps/berries/next.config.ts) keeps its routes and assets under that prefix, including `/berries/_next/`. Moving between catalogs loads a new document, so each catalog starts with fresh UI state.

Each app owns its form, Server Action, validation schema and detail view in `app/_catalog/`. Both supply their views to [FieldGuide](packages/ui/src/components/field-guide.tsx), which handles search, pagination, selection and focus. The UI uses native HTML controls, Tailwind and Lucide icons. Changes to shared UI code require rebuilding both apps.

## Implementation choices

### Server rendering and caching

The [Pokémon page](apps/pokemon/app/page.tsx) and [Berries page](apps/berries/app/page.tsx) call `connection()` to defer data access until a request arrives. The build can finish without contacting PokéAPI. Each page loads a name-and-ID index, the first official entry’s details when available, and saved entries from SQLite.

| Layer | Behavior |
| --- | --- |
| [Catalog index](packages/api/src/catalog.ts) | Next.js caches the index with the `hours` profile. The browser filters the full index before paginating, so typing never requires a new list request. |
| [Pokémon details](apps/pokemon/app/_catalog/data.ts) and [berry details](apps/berries/app/_catalog/data.ts) | The server validates responses with Zod and caches details by ID with the `days` profile. Berry effects come from the associated item. |
| [useDetails](packages/ui/src/hooks/use-details.ts) | Reuses successful responses by URL while the catalog is open. Desktop search previews wait 250 ms. Selecting a row bypasses the delay and changing selection cancels the previous request. |
| [useCatalogLayout](packages/ui/src/hooks/use-catalog-layout.ts) | Tracks the viewport with `matchMedia` and `useSyncExternalStore`. On small screens, paging through results does not trigger more detail requests. |

The full index makes local search fast at the cost of a larger initial response. A much larger catalog would benefit from server-side search and pagination.

### Detail API

| Method | Route | Response |
| --- | --- | --- |
| GET | `/api/details/25` | Pokémon types, abilities and base stats |
| GET | `/berries/api/details/1` | Berry size, firmness, flavors and effect |

The [shared handler](packages/api/src/detail-response.ts) returns HTTP 400 for an invalid ID, 404 for an ID missing from the index and 502 if upstream data cannot be fetched or validated. A failed detail request leaves the list available and offers a retry.

### Custom entries and persistence

PokéAPI provides read-only catalog data. React Hook Form and Zod validate input in the browser. The [Pokémon](apps/pokemon/app/_catalog/actions.ts) and [berry](apps/berries/app/_catalog/actions.ts) Server Actions validate each submission again before writing it to [SQLite](packages/db/src/index.ts).

On first use, the server creates `data/explorer.sqlite` and the `custom_entries` table. Each row contains an ID, a library name and a JSON payload. The app uses negative IDs for local entries to avoid collisions with PokéAPI IDs. Saved entries appear first, newest first, and their details are available locally.

If PokéAPI is unavailable, users can still browse and add local entries. If SQLite cannot be read, the official catalog remains available and the app hides the add button.

## Configuration

For overrides, copy the [Pokémon example](apps/pokemon/.env.example) or [Berries example](apps/berries/.env.example) to `.env.local` in the corresponding app and restart the server.

| Variable | Default | Used by |
| --- | --- | --- |
| `POKEAPI_BASE_URL` | `https://pokeapi.co/api/v2/` | Both apps |
| `SQLITE_PATH` | `../../data/explorer.sqlite` | Both apps, relative to each app directory |
| `BERRIES_ORIGIN` | `http://127.0.0.1:3001` | Pokémon rewrite destination |

Set `BERRIES_ORIGIN` before building the Pokémon app. Use the origin without a trailing slash or `/berries`. An alternative PokéAPI host must return resource URLs that match the configured base URL.

## Assumptions and limitations

- Everyone using the same server shares saved entries. There are no accounts or per-user permissions. SQLite requires a writable, persistent disk. Separate deployments with independent disks do not share a database.
- Other open tabs pick up new entries on reload. Search, pagination and the in-memory detail cache reset on reload or when switching catalogs.
- The first 12 entries of each catalog use local artwork from [PokéAPI Sprites](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/other/official-artwork) and [Serebii ItemDex](https://www.serebii.net/itemdex/cheriberry.shtml). Later entries use remote PokéAPI sprites. Custom entries and missing images display an initial.

## Testing strategy

Run `bun run check` for linting, TypeScript checks, package tests with coverage and both production builds. The [Vitest configuration](vitest.config.mts) separates package tests from checks that need running servers.

| Command | Scope |
| --- | --- |
| `bun run test` | [API tests](packages/api/__test__), [SQLite tests](packages/db/__test__) and [UI tests](packages/ui/__test__) without running Next.js servers |
| `bun run test:coverage` | V8 report in `coverage/index.html` with a 90% threshold for lines, statements, functions and branches |
| `bun run lint` | ESLint across the repository |
| `bun run typecheck` | Route type generation and TypeScript checks for both apps |
| `bun run check:zones` | [HTTP integration tests](__test__/zones.test.js) for both pages, active navigation, CSS and JavaScript assets, and invalid detail IDs |

Use `bun run test` to invoke Vitest. The shorter `bun test` invokes Bun’s built-in runner. Package tests mock PokéAPI responses and use isolated temporary SQLite files. To check the zones, keep both servers running with `bun run dev` or `bun run start` and run `bun run check:zones` in a second terminal.

### Manual review

1. Open Pokémon on desktop, select Ivysaur, then Venusaur, then Ivysaur again. In the Network panel, confirm the second visit reuses the first detail response.
2. At a mobile width, open an entry on page two and press **Escape**. Check that the same row regains focus.
3. Switch to Berries through port 3000. Add a berry with two flavors, reload and search for its name to verify persistence.
4. Add a Pokémon with two types. Try an HP value of 256, correct it to 255 and verify that the saved details show both types.

