import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // On this branch admin is the front page; the visitor site lives at /user.
  async redirects() {
    return [
      { source: "/", destination: "/admin", permanent: false },
      // Deployed at admin-NAME.vercel.app, the visitor site is its own deployment at NAME.vercel.app.
      {
        source: "/user",
        has: [{ type: "host", value: "admin-(?<site>.+)" }],
        destination: "https://:site/",
        permanent: false,
      },
    ];
  },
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
