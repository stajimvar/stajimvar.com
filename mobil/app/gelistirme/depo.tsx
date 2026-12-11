/**
 * YALNIZ GELİŞTİRME: SecureStore ve parçalı oturum deposu sınaması (mobil B2a).
 *
 * Yayın sürümünde (__DEV__ = false) ana sayfaya yönlendirir, hiçbir şey
 * yapmaz. Adım adresten gelir: stajimvar://gelistirme/depo?adim=olc|yaz|oku|sil
 * Sınama değeri sahte ve sabittir; gerçek oturum ya da anahtar kullanılmaz.
 */
import { Redirect, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { parcala, parcaliDepoOlustur, utf8Bayt } from '../../src/veri/oturum-deposu';

const SINAMA_ANAHTARI = 'sb-sinama-auth-token';

function sinamaDegeri(): string {
  let deger = '{"sinama":"Şükrü Çağlayan ığüşöç 🎓","pad":"';
  while (utf8Bayt(deger) < 4200) deger += 'ıx🎓';
  return `${deger}"}`;
}

async function adimCalistir(adim: string): Promise<string[]> {
  const depo = parcaliDepoOlustur();
  const satir: string[] = [`adim=${adim}`];
  if (adim === 'olc') {
    satir.push(`kullanilabilir=${await SecureStore.isAvailableAsync()}`);
    for (const boy of [1024, 2048, 4096, 8192, 16384, 32768]) {
      const anahtar = `sinama-tek-${boy}`;
      try {
        const deger = 'a'.repeat(boy);
        await SecureStore.setItemAsync(anahtar, deger);
        const geri = await SecureStore.getItemAsync(anahtar);
        satir.push(`tek-deger ${boy}B: ${geri === deger ? 'TAMAM' : 'UYUSMADI'}`);
      } catch {
        satir.push(`tek-deger ${boy}B: HATA`);
      } finally {
        await SecureStore.deleteItemAsync(anahtar).catch(() => undefined);
      }
    }
  } else if (adim === 'yaz') {
    const deger = sinamaDegeri();
    await depo.setItem(SINAMA_ANAHTARI, deger);
    satir.push(`yazildi bayt=${utf8Bayt(deger)} parca=${parcala(deger).length}`);
  } else if (adim === 'oku') {
    const geri = await depo.getItem(SINAMA_ANAHTARI);
    satir.push(geri == null ? 'oku: YOK' : geri === sinamaDegeri() ? 'oku: ESLESIYOR' : 'oku: UYUSMADI');
  } else if (adim === 'sil') {
    await depo.removeItem(SINAMA_ANAHTARI);
    const geri = await depo.getItem(SINAMA_ANAHTARI);
    satir.push(`sil: ${geri == null ? 'TEMIZ' : 'KALDI'}`);
  }
  return satir;
}

export default function DepoSinamasi() {
  const { adim } = useLocalSearchParams<{ adim?: string }>();
  const [sonuc, setSonuc] = useState<string[]>(['calisiyor']);

  useEffect(() => {
    if (!__DEV__) return;
    adimCalistir(String(adim ?? 'olc'))
      .then(setSonuc)
      .catch(() => setSonuc(['HATA']));
  }, [adim]);

  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 64 }}>
      {sonuc.map((s) => (
        <Text key={s} style={{ fontSize: 15, marginBottom: 6 }}>{s}</Text>
      ))}
    </ScrollView>
  );
}
