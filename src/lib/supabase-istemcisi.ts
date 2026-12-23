import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

/* Gerçek istemci. Doğrudan içe aktarılmıyor: herkes `lib/supabase`i kullanıyor (gerekçe orada). */
export const istemciKur = (url: string, anonKey: string) =>
  createClient<Database>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
