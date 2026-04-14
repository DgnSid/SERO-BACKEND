"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUserScopedSupabaseClient = exports.hasServiceRole = exports.supabaseAdmin = exports.supabaseAuthClient = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const env_1 = require("./env");
const sharedOptions = {
    auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
        flowType: "implicit",
    },
};
const serverKey = env_1.env.SUPABASE_SERVICE_ROLE_KEY || env_1.env.SUPABASE_ANON_KEY;
exports.supabaseAuthClient = (0, supabase_js_1.createClient)(env_1.env.SUPABASE_URL, env_1.env.SUPABASE_ANON_KEY, sharedOptions);
exports.supabaseAdmin = (0, supabase_js_1.createClient)(env_1.env.SUPABASE_URL, serverKey, sharedOptions);
exports.hasServiceRole = Boolean(env_1.env.SUPABASE_SERVICE_ROLE_KEY);
const createUserScopedSupabaseClient = () => (0, supabase_js_1.createClient)(env_1.env.SUPABASE_URL, env_1.env.SUPABASE_ANON_KEY, sharedOptions);
exports.createUserScopedSupabaseClient = createUserScopedSupabaseClient;
