import { createClient } from "@supabase/supabase-js";

import { env } from "./env";

const sharedOptions = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
    flowType: "implicit" as const,
  },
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
