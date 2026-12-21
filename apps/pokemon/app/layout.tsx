import type { Metadata } from "next";
import "@poke/ui/fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pokémon Library | Pokémon Explorer",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">{children}</body>
    </html>
  );
}
