import type { ReactNode } from "react";

const libraries = [
  { name: "Pokémon", href: "/" },
  { name: "Berries", href: "/berries" },
  { name: "favorites", href: "/pokemon/favorites" },
] as const;

export type Library = (typeof libraries)[number]["name"];

type Props = {
  current: Library;
  children?: ReactNode;
};

export function LibraryNavigation({ current, children }: Props) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-y-3 border-b border-ink/60 py-4 md:py-5 lg:grid lg:grid-cols-[1fr_auto_1fr]">
      <div className="flex w-full items-center gap-3 md:w-auto">
        <span className="flex -space-x-1" aria-hidden="true">
          <span className="relative size-5 rounded-full bg-pokedex" />
          <span className="size-5 rounded-full bg-ink" />
        </span>
        <span className="mt-1 font-serif text-[1.65rem] leading-none font-semibold tracking-tight lg:text-3xl">
          Pokémon Explorer
        </span>
      </div>

      <nav aria-label="Libraries" className="flex gap-6 md:gap-10">
        {libraries.map(({ name, href }) => (
          <a
            key={href}
            href={href}
            aria-current={current === name ? "page" : undefined}
            className="grid min-h-11 place-items-center border-b-3 border-transparent font-medium text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink"
          >
            {name}
          </a>
        ))}
      </nav>

      {children}
    </header>
  );
}
