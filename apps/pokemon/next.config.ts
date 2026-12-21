import type { NextConfig } from "next";
import { z } from "zod";

const nextConfig: NextConfig = {
  async rewrites() {
    const berriesOrigin = z
      .url({ protocol: /^https?$/ })
      .refine((url) => new URL(url).origin === url, "BERRIES_ORIGIN must be an origin without a path")
      .parse(process.env.BERRIES_ORIGIN ?? "http://127.0.0.1:3001");
    return [
      {
        source: "/berries/:path*",
        destination: `${berriesOrigin}/berries/:path*`,
      },
      {
        source: "/pokemon/favorite",
        destination: "/pokemon/favorite",
      },
    ];
  },
  images: {
    remotePatterns: [
      new URL(
        "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/*",
      ),
    ],
  },
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
