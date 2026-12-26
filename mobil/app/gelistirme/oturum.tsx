/**
 * YALNIZ GELİŞTİRME: Supabase oturum sınaması (mobil B2b).
 *
 * Yayın sürümünde (__DEV__ = false) ana sayfaya yönlendirir, hiçbir şey
 * yapmaz. Yalnız YEREL Docker Supabase ile kullanılır (ayar kapısı canlı
 * dışı adresi yalnız geliştirmede kabul ediyor). Test hesabı her koşuda
 * yerelde üretilir; e-posta/şifre adresten gelir, depoya ya da pakete
 * yazılmaz. Ekrana token yazılmaz: yalnız var/yok, bayt ve parça sayısı.
 *
 * stajimvar://gelistirme/oturum?adim=giris&e=<eposta>&s=<sifre>
 * stajimvar://gelistirme/oturum?adim=durum|yenile|cikis
 */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { ayarOku, supabaseAl } from '../../src/veri/istemci';
import { oturumAnahtari, yerelAdresMi } from '../../src/veri/ayar';
import { maskele } from '../../src/veri/maskele';
import { parcala, parcaliDepoOlustur, utf8Bayt } from '../../src/veri/oturum-deposu';

async function depoOzeti(): Promise<string> {
  const ham = await parcaliDepoOlustur().getItem(oturumAnahtari(ayarOku().adres));
  return ham == null ? 'depo: YOK' : `depo: bayt=${utf8Bayt(ham)} parca=${parcala(ham).length}`;
}

async function adimCalistir(adim: string, e?: string, s?: string): Promise<string[]> {
  const satir = [`adim=${adim}`];
  /* Yalnız yerel Docker: canlı hesap bilgisi adrese/günlüğe düşmesin, başka
     bir uygulama bu bağlantıyla canlı oturumu değiştiremesin. */
  if (!yerelAdresMi(ayarOku().adres)) {
    satir.push('REDDEDILDI: bu ekran yalnız yerel Supabase ile çalışır');
    return satir;
  }
  const sb = supabaseAl();
  try {
    if (adim === 'giris') {
      const { error } = await sb.auth.signInWithPassword({ email: String(e ?? ''), password: String(s ?? '') });
      satir.push(error ? `giris: HATA ${maskele(error)}` : 'giris: TAMAM');
    } else if (adim === 'yenile') {
      const once = (await sb.auth.getSession()).data.session?.expires_at ?? 0;
      const { data, error } = await sb.auth.refreshSession();
      satir.push(error ? `yenile: HATA ${maskele(error)}` : `yenile: TAMAM yeni=${(data.session?.expires_at ?? 0) >= once}`);
    } else if (adim === 'cikis') {
      const { error } = await sb.auth.signOut({ scope: 'local' });
      satir.push(error ? `cikis: HATA ${maskele(error)}` : 'cikis: TAMAM');
    }
    const { data } = await sb.auth.getSession();
    satir.push(`oturum: ${data.session ? 'VAR' : 'YOK'}`);
    satir.push(await depoOzeti());
  } catch (hata) {
    satir.push(`HATA ${maskele(hata)}`);
  }
  return satir;
}

export default function OturumSinamasi() {
  const { adim, e, s } = useLocalSearchParams<{ adim?: string; e?: string; s?: string }>();
  const [sonuc, setSonuc] = useState<string[]>(['calisiyor']);

  useEffect(() => {
    if (!__DEV__) return;
    adimCalistir(String(adim ?? 'durum'), e, s).then(setSonuc);
  }, [adim, e, s]);

  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64 }}>
      {sonuc.map((satir) => (
        <Text key={satir} style={{ fontSize: 15, marginBottom: 6 }}>{satir}</Text>
      ))}
    </ScrollView>
  );
}
