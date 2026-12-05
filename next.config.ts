import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The live platform runs server code (sign-in, the database, emails), so it is no longer a
  // static export. Netlify runs it with its Next.js runtime.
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
