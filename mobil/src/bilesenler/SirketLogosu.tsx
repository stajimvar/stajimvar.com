import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { basHarfler, paletSirasi } from '../ortak/ortak';
import { logoPaleti, renk } from '../tema/renkler';

/*
  Şirket logosu, güvenli yedekle (web CompanyLogo ile aynı kural):
  logo yoksa, çizilemiyorsa (SVG) ya da yüklenemezse şirket adının baş
  harfleri, addan türeyen sabit renkle. Uydurma logo yok.
  Kutu her yerde aynı biçim: kare, yuvarlatılmış, ince kenarlık.
*/
export function SirketLogosu({ ad, adres, boyut = 48 }: { ad: string; adres: string | null; boyut?: number }) {
  const [bozuk, setBozuk] = useState(false);
  const kutu = { width: boyut, height: boyut, borderRadius: Math.round(boyut / 4) };
  if (adres && !bozuk) {
    return (
      <View style={[s.kutu, kutu]}>
        <Image
          source={{ uri: adres }}
          accessibilityLabel={`${ad} logosu`}
          resizeMode="contain"
          onError={() => setBozuk(true)}
          style={{ width: boyut - 10, height: boyut - 10 }}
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
