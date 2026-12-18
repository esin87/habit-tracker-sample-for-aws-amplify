import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The page reads the signed-in user's session on every request, so it renders on the server
  // each time. Cache Components, which create-next-app turns on, would prerender it instead.
  // Expose the backend URL and publishable key to browser code (both are safe to ship).
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? "",
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
  },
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
