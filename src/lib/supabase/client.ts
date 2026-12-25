'use client';

import { createBrowserClient } from '@supabase/ssr';

/** Browser Supabase client for auth, realtime and Storage uploads. */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createBrowserClient(url, anonKey);
}
