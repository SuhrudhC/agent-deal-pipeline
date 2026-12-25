import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  // The laptop database has no business in the deployed bundle.
  outputFileTracingExcludes: { "/*": ["node_modules/@electric-sql/**"] },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Share links carry a secret, so other sites never see where a click came from.
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
};

export default config;
