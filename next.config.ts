import type { NextConfig } from "next";

// A Vercel pode bloquear variáveis com prefixo público. Estes valores são públicos por
// definição (a chave publishable é protegida por RLS) e podem vir de nomes sem o prefixo.
const publicValues = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL,
};
const env = Object.fromEntries(
  Object.entries(publicValues).filter((entry): entry is [string, string] => Boolean(entry[1])),
);

const nextConfig: NextConfig = {
  /* config options here */
  env,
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
