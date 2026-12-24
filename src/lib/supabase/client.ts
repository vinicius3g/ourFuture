import { createBrowserClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

function publicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Configure a URL e a chave pública do Supabase.");
  }

  return { url, key };
}

export function createClient() {
  const { url, key } = publicConfig();
  return createBrowserClient(url, key, { auth: { detectSessionInUrl: false } });
}

export function createEmailClient() {
  const { url, key } = publicConfig();
  return createSupabaseClient(url, key, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
