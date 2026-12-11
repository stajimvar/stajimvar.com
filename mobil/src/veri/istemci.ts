/**
 * SUPABASE İSTEMCİSİ — UYGULAMA BOYUNCA TEK (mobil B2b)
 *
 * · Ayar açılış kapısından geçer (ayar.ts): yalnız onaylı adres ve
 *   publishable anahtar; servis anahtarı asla.
 * · Oturum B2a'daki parçalı, şifreli SecureStore deposunda.
 * · detectSessionInUrl kapalı (tarayıcı adresi yok).
 * · Token yenileme yalnız uygulama ön plandayken (Supabase'in Expo
 *   rehberindeki AppState düzeni).
 * EXPO_PUBLIC_* değerleri derlemede pakete gömülür; yalnız herkese açık
 * değerler buraya gelir.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { ayariDogrula, oturumAnahtari } from './ayar';
import { parcaliDepoOlustur } from './oturum-deposu';

let tekIstemci: SupabaseClient | null = null;

export function ayarOku() {
  /* process.env.EXPO_PUBLIC_* tam bu yazımla kalmalı: Expo derlemede değeri buraya yerleştiriyor. */
  return ayariDogrula(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, __DEV__);
}

export function supabaseAl(): SupabaseClient {
  if (tekIstemci) return tekIstemci;
  const ayar = ayarOku();
  const istemci = createClient(ayar.adres, ayar.anahtar, {
    auth: {
      storage: parcaliDepoOlustur(),
      storageKey: oturumAnahtari(ayar.adres),
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      debug: false,
    },
  });
  AppState.addEventListener('change', (durum) => {
    if (durum === 'active') istemci.auth.startAutoRefresh();
    else istemci.auth.stopAutoRefresh();
  });
  tekIstemci = istemci;
  return istemci;
}
