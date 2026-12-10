// The shared cache (Supabase Edge Function, supabase/functions/api). When
// VITE_SUPABASE_URL is set in .env, menus and labels come from it and UMD
// sees one request per menu or label for everyone. When it's empty, or the
// cache can't be reached, the app fetches nutrition.umd.edu through /umd/.
const base = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '')
export const API = base ? `${base}/functions/v1/api` : null
