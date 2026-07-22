import { createClient } from '@supabase/supabase-js';

// Public, RLS-protected values. Env vars override the built-in defaults so the
// same build can be pointed at a white-label tenant's Supabase project.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://ofntwhbbhujwyttmvlew.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_1iemDH5geXvW6IQREp5UYw_mJomLPhL';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
