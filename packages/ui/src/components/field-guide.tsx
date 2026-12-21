import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Heart, Search } from "lucide-react";
import { getPage } from "../lib/catalog";
import { LibraryNavigation, type Library } from "./navigation";
import { useDetails } from "../hooks/use-details";
import { useCatalogLayout } from "../hooks/use-catalog-layout";
import { Pagination } from "./pagination";

type Entry = { id: number; name: string };
type Item<T> = Entry & { details?: T };
type CustomEntry<T> = Entry & { details: T };

export type Catalog<T> = {
  entries: Entry[];
  initialDetails: T | null;
  customEntries?: CustomEntry<T>[];
  storageUnavailable?: boolean;
};

type Props<T> = Catalog<T> & {
  library: Library;
  artwork: (entry: Entry) => string;
  renderDetails: (details: T) => ReactNode;
  renderAdd: (add: (entry: CustomEntry<T>) => void) => ReactNode;
};

function Artwork({ entry, src, large = false }: { entry: Entry; src: string; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (entry.id < 0 || failed) {
    return (
      <span
        aria-hidden="true"
        className={`grid place-items-center rounded-full bg-accent/10 font-serif text-accent ${large ? "size-40 text-8xl" : "size-12 justify-self-center text-3xl"}`}
      >
        {entry.name[0]}
      </span>
    );
  }

  return (
    <Image
      src={src}
      onError={() => setFailed(true)}
      alt=""
      width={large ? 475 : 80}
      height={large ? 475 : 80}
      className={large ? "absolute inset-0 m-auto" : "shrink-0"}
      loading={large ? "eager" : "lazy"}
      unoptimized={large}
    />
  );
}

export function FieldGuide<T>({
  library,
  entries,
  renderDetails,
  renderAdd,
  artwork,
  initialDetails,
  customEntries = [],
  storageUnavailable,
}: Props<T>) {
  const [custom, setCustom] = useState(customEntries);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Item<T> | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [selectedFavorites, setSelectedFavorites] = useState<boolean>(false);

  const layout = useCatalogLayout();
  const singleColumn = layout === "single";

  const searchInput = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);

  const catalog = custom.length > 0 ? [...custom, ...entries] : entries;
  const { items, total, pageCount } = getPage<Item<T>>(catalog, query, page);
  const active = selected ?? (singleColumn ? null : items[0]);

  const basePath = library === "Berries" ? "/berries" : "";

  const detailUrl = active && active.id > 0 ? `${basePath}/api/details/${active.id}` : "";
  const initial = active?.details ?? (active?.id === entries[0]?.id ? initialDetails : null);
  const previewingSearch = !selected && Boolean(query.trim());

  const { data, failed, retry } = useDetails(detailUrl, initial, previewingSearch);

  const search = library === "Pokémon" ? "Search Pokémon" : "Search berries";
  const formatId = (id: number) =>
    id < 0
      ? "C" + Math.abs(id)
      : String(id).padStart(library === "Pokémon" ? 3 : 2, "0");

  function changePage(next: number) {
    setPage(next);
    setSelected(null);
  }

  function toggleFavorite(id: number) {
    console.log("toggleFavorite", id, favorites);
    setFavorites((prev) => {
      if (prev.includes(id)) {
        return prev.filter((fav) => fav !== id);
      }
      return [...prev, id];
    })
  }

  useEffect(() => {
    if (singleColumn && selected) {
      back.current?.focus();
    }
  }, [singleColumn, selected]);

  function backToList() {
    const previousRow = row.current;
    setSelected(null);
    requestAnimationFrame(() => previousRow?.focus());
  }

  function addEntry(entry: CustomEntry<T>) {
    setCustom((previous) => [entry, ...previous]);
    setQuery("");
    setPage(1);
    setSelected(entry);
  }

  const navigation = (
    <LibraryNavigation current={library}>
      {!storageUnavailable && renderAdd(addEntry)}
    </LibraryNavigation>
  );

  const reload = (
    <a href={basePath || "/"} className="inline-flex min-h-11 items-center text-accent underline">
      Try again
    </a>
  );

  if (!catalog.length) {
    return (
      <>
        {navigation}
        <main className="py-12">
          <h1 className="font-serif text-4xl font-semibold">
            No saved {library === "Berries" ? "berries" : "Pokémon"} yet
          </h1>
          <p className="mt-3" role="status">
            PokéAPI is unavailable. You can still add your own entries.
          </p>
          {reload}
        </main>
      </>
    );
  }

  return (
    <>
      {navigation}
      {storageUnavailable && <p role="alert">Custom entries are unavailable. {reload}</p>}
      {!entries.length && (
        <p role="status">PokéAPI is unavailable. Showing saved entries only. {reload}</p>
      )}
      <main className="md:grid md:grid-cols-[39%_1fr]">
        <section
          aria-label={library + " index"}
          className={`py-5 md:border-r md:border-line md:py-8 md:pr-6 lg:pr-9 ${selected ? "max-md:hidden" : ""}`}
        >
          <button
            onClick={() => setSelectedFavorites(!selectedFavorites)}
          >
            Favorites
          </button>
          <label className="relative block">
            <Search aria-hidden="true" className="absolute top-3.5 left-4 text-muted" size={20} />
            <input
              ref={searchInput}
              disabled={layout === null}
              className="field h-12 pl-12"
              type="search"
              aria-label={search}
              placeholder={search}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                changePage(1);
              }}
            />
          </label>
          <ul className="guide-list mt-5 divide-y divide-line border-y border-line md:mt-7">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  className="guide-row"
                  ref={active === item ? row : undefined}
                  aria-current={active === item}
                  onClick={() => setSelected(item)}
                >
                  <span className="min-w-[4ch] font-mono text-sm text-muted">#{formatId(item.id)}</span>
                  <Artwork entry={item} src={artwork(item)} />
                  <span className="text-lg font-semibold tracking-tight wrap-anywhere lg:text-xl">
                    {item.name}
                  </span>
                  <button
                    type="button"
                    className={`ml-auto rounded-full p-1.5 ${favorites.includes(item.id) ? "bg-accent/10 text-accent" : "text-muted hover:bg-muted/10"}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(item.id);
                    }}>
                    <Heart size={18} aria-label={favorites.includes(item.id) ? "Remove from favorites" : "Add to favorites"} />
                  </button>
                </button>
              </li>
            ))}
          </ul>
          {pageCount > 1 && (
            <Pagination
              page={page}
              count={pageCount}
              results={query.trim() ? total : undefined}
              onChange={changePage}
            />
          )}
          {pageCount === 1 && query.trim() && (
            <p role="status" className="mt-5 text-center text-sm text-muted">
              {total} {total === 1 ? "result" : "results"}
            </p>
          )}
          {pageCount === 0 && (
            <div className="py-8 text-center" role="status">
              <p>
                No results for “<span className="wrap-anywhere">{query}</span>”.
              </p>
              <button
                className="min-h-11 text-accent underline"
                onClick={() => {
                  setQuery("");
                  searchInput.current?.focus();
                }}
              >
                Clear search
              </button>
            </div>
          )}
        </section>
        {selectedFavorites && (
          <div>
            <h2 className="font-serif text-2xl font-semibold">Favorites</h2>
            {favorites}

          </div>
        )}

        {active && (
          <article
            aria-label={active.name}
            className={`min-w-0 pb-6 md:pt-8 md:pl-9 lg:pl-14 ${selected ? "" : "max-md:hidden"}`}
            onKeyDown={(event) => {
              if (singleColumn && event.key === "Escape") backToList();
            }}
          >
            <button
              ref={back}
              className="my-3 flex min-h-11 items-center gap-2 md:hidden"
              onClick={backToList}
            >
              <ArrowLeft size={21} aria-hidden="true" /> Back to list
            </button>
            <div aria-live="polite">
              <p className="font-mono text-sm font-medium text-accent">No. {formatId(active.id)}</p>
              <h1 className="mt-2 font-serif text-4xl leading-none font-semibold tracking-tight wrap-anywhere sm:text-5xl lg:text-7xl">
                {active.name}
              </h1>
            </div>
            <div className="plate" aria-hidden="true">
              <Artwork key={active.id} entry={active} src={artwork(active)} large />
            </div>
            {failed ? (
              <div role="alert">
                Could not load details.{" "}
                <button className="min-h-11 text-accent underline" onClick={retry}>
                  Try again
                </button>
              </div>
            ) : data ? (
              renderDetails(data)
            ) : (
              <p role="status">Loading details…</p>
            )}
          </article>
        )}
      </main>
    </>
  );
}
