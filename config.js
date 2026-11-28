// Public fallback for local development. Vercel generates dist/config.js from
// SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY during the build.
// The publishable key is safe in the browser. supabase/schema.sql grants
// insert-only access to form fields; submissions cannot be read by visitors.
window.LESGOU_SUPABASE = {
  url: 'https://dsvlwmwkqnidupilylew.supabase.co',
  anonKey: 'sb_publishable_TrfYIxu5UTG2igU3VK6B8A_N4UbHkiL'
};
