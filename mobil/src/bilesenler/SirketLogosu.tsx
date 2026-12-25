import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { basHarfler, paletSirasi } from '../ortak/ortak';
import { logoPaleti, renk } from '../tema/renkler';

/*
  Şirket logosu, güvenli yedekle (web CompanyLogo ile aynı kural):
  logo yoksa, çizilemiyorsa (SVG) ya da yüklenemezse şirket adının baş
  harfleri, addan türeyen sabit renkle. Uydurma logo yok.
  Kutu kare, yuvarlatılmış, ince kenarlıklı; `yuvarlak` yalnız webde de
  daire olan yerlerde (ana sayfa kartı, şirket hapı).
*/
export function SirketLogosu({ ad, adres, boyut = 48, yuvarlak = false }: { ad: string; adres: string | null; boyut?: number; yuvarlak?: boolean }) {
  const [bozuk, setBozuk] = useState(false);
  const kutu = { width: boyut, height: boyut, borderRadius: yuvarlak ? boyut / 2 : Math.min(12, Math.round(boyut / 4)) };
  /* Küçük hapta 10 dp pay logoyu yarıya indiriyordu; pay boyutla orantılı. */
  const pay = boyut < 40 ? 4 : 10;
  if (adres && !bozuk) {
    return (
      <View style={[s.kutu, kutu]}>
        <Image
          source={{ uri: adres }}
          accessibilityLabel={`${ad} logosu`}
          resizeMode="contain"
          onError={() => setBozuk(true)}
          style={{ width: boyut - pay, height: boyut - pay, borderRadius: yuvarlak ? boyut / 2 : 0 }}
        />
      </View>
    );
  }
  const palet = logoPaleti[paletSirasi(ad)] ?? logoPaleti[0];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${ad} logosu yok`}
      style={[s.kutu, kutu, { backgroundColor: palet.zemin }]}
    >
      <Text style={[s.harf, { color: palet.metin, fontSize: Math.round(boyut * 0.36) }]}>{basHarfler(ad)}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    overflow: 'hidden',
  },
  harf: { fontWeight: '800' },
});
