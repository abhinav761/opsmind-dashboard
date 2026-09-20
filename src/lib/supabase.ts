import { createClient } from "@supabase/supabase-js";

/**
 * Single Supabase client for the dashboard.
 *
 * Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the build env.
 * For backward compatibility setups that still define `VITE_SUPABASE_PUBLISHABLE_KEY`,
 * that key is accepted as a fallback. We throw at module load when neither is
 * set — a silent `localhost:54321` fallback previously masked broken configs.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env."
  );
}

// Production builds must never run against local/CI placeholder credentials.
// CI opts out explicitly via VITE_ALLOW_PLACEHOLDER_SUPABASE=1.
if (
  import.meta.env.PROD &&
  import.meta.env.VITE_ALLOW_PLACEHOLDER_SUPABASE !== "1" &&
  (/\/\/(127\.0\.0\.1|localhost)/.test(supabaseUrl) || supabaseAnonKey === "ci-anon-key")
) {
  throw new Error(
    "Production build is using placeholder Supabase configuration (localhost URL or CI anon key). " +
      "Set real VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as build-time environment variables."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
export { supabaseUrl, supabaseAnonKey };
