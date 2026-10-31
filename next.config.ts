import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (the Next 16 default) makes every runtime read need an
  // explicit `'use cache'` / <Suspense> story. Great for production sites,
  // extra concepts to debug at 2am during a hackathon. Turn it on once the
  // app works and you want the speed: set `true` and read
  // node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md
  cacheComponents: false,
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
