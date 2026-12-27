import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// null until configured, so the public pages still load.
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;
