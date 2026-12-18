import { createClient } from '@supabase/supabase-js';

// A single shared client for the whole page. Supabase explicitly warns against
// creating multiple GoTrueClient instances in one browser context — they race
// to consume the magic-link redirect and can end up with inconsistent session
// state between components (e.g. the header shows signed-in but a widget
// elsewhere on the page doesn't).
export const supabase = createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY);
