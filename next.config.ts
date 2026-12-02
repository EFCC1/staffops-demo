import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build the whole dashboard as plain static files in /out, so any static host (Netlify) can serve it.
  // The app has no server code, database or API routes, so nothing is lost.
  output: "export",
  // Save each page as /page/index.html so the page and its data files share one folder.
  // This works the same on every static host, with no redirects needed.
  trailingSlash: true,
  // Cache Components and Partial Prefetching are not supported with static export, so they stay off.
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
