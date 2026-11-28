import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // End-to-end runs build into their own folder so they never clobber the dev output
  distDir: process.env.NEXT_DIST_DIR || ".next",
  /* config options here */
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
