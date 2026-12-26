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
import { oturumAgi } from './oturum-agi';
import { parcaliDepoOlustur } from './oturum-deposu';
import { kayitliOturumCoz, type KayitliOturum } from './oturum-izleyici';

let tekIstemci: SupabaseClient | null = null;
/* İstemciyle aynı depo: okuma da onun sıralı kuyruğundan geçsin. */
const depo = parcaliDepoOlustur();

export function ayarOku() {
  /* process.env.EXPO_PUBLIC_* tam bu yazımla kalmalı: Expo derlemede değeri buraya yerleştiriyor. */
  return ayariDogrula(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY, __DEV__);
}

export function supabaseAl(): SupabaseClient {
  if (tekIstemci) return tekIstemci;
  const ayar = ayarOku();
  const istemci = createClient(ayar.adres, ayar.anahtar, {
    auth: {
      storage: depo,
      storageKey: oturumAnahtari(ayar.adres),
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      debug: false,
    },
    global: { fetch: oturumAgi(ayar.anahtar) },
  });
  AppState.addEventListener('change', (durum) => {
    if (durum === 'active') istemci.auth.startAutoRefresh();
    else istemci.auth.stopAutoRefresh();
  });
  tekIstemci = istemci;
  return istemci;
}

/** Depoda oturum kaydı var mı (belirteçsiz: yalnız kimlik ve e-posta). */
export async function kayitliOturumOku(): Promise<KayitliOturum> {
  return kayitliOturumCoz(await depo.oku(oturumAnahtari(ayarOku().adres)));
}
