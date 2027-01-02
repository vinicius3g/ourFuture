import type { NextConfig } from "next";

const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

const nextConfig: NextConfig = {
  /* config options here */
  // A Vercel bloqueia chaves com prefixo público; a chave publishable do Supabase é pública
  // por definição (protegida por RLS) e pode vir de SUPABASE_PUBLISHABLE_KEY.
  ...(publishableKey ? { env: { NEXT_PUBLIC_SUPABASE_ANON_KEY: publishableKey } } : {}),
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
