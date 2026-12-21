import { LibraryNavigation, type Library } from "./navigation";

export function CatalogStatus({ library, failed = false }: { library: Library; failed?: boolean }) {
  return (
    <>
      <LibraryNavigation current={library} />
      <main className="py-12">
        {failed ? (
          <>
            <p role="alert">Could not load the catalog.</p>
            <a className="primary-button mt-4" href={library === "Berries" ? "/berries" : "/"}>
              Try again
            </a>
          </>
        ) : (
          <p role="status">Loading {library}…</p>
        )}
      </main>
    </>
  );
}
