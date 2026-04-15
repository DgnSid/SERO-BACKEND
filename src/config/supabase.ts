import { createClient } from "@supabase/supabase-js";

import { env } from "./env";

/**
 * Custom fetch that retries once on connection-timeout errors (UND_ERR_CONNECT_TIMEOUT).
 * Supabase free-tier databases can briefly stall on the first PostgREST hit after idle.
 */
const fetchWithRetry: typeof fetch = async (input, init) => {
  const MAX_RETRIES = 2;
  let lastErr: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30_000); // 30 s
      try {
        return await fetch(input, { ...init, signal: controller.signal });
      } finally {
        clearTimeout(timeout);
      }
    } catch (err: unknown) {
      lastErr = err;
      const code = (err as { cause?: { code?: string } })?.cause?.code ?? "";
      // Retry only on TCP-level connection errors
      if (!code.startsWith("UND_ERR_CONNECT") && code !== "ECONNRESET") throw err;
      if (attempt < MAX_RETRIES - 1) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); // 1s, 2s back-off
      }
    }
  }
  throw lastErr;
};

const sharedOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
    flowType: "implicit" as const,
  },
  global: { fetch: fetchWithRetry },
};

const serverKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_ANON_KEY;

export const supabaseAuthClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY,
  sharedOptions,
);

export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  serverKey,
  sharedOptions,
);

export const hasServiceRole = Boolean(env.SUPABASE_SERVICE_ROLE_KEY);

export const createUserScopedSupabaseClient = () =>
  createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, sharedOptions);
