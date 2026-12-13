import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { basHarfler, paletSirasi } from '../ortak/ortak';
import { logoPaleti, renk } from '../tema/renkler';

/*
  SOHBETTE KARŞI TARAFIN GÖRSELİ (mobil B6-4)

  Şirket sayfasıysa logosu (herkese açık adres), değilse addan baş harf ve
  addan türeyen sabit renk (SirketLogosu'nun yedeğiyle aynı kural).

  PROFİL FOTOĞRAFI ÇİZİLMİYOR: web avatarı özel kovadan (sosyal-avatar)
  kullanıcının oturumuyla İNDİRİYOR; imzalı adresi bilerek bıraktı, çünkü
  imza ömrü boyunca RLS'i yeniden sormadığı ölçüldü (arşiv, bağlantı
  kaldırma, engel sonrası eski imza 200 döndü — src/lib/queries/sosyal.ts,
  gorselIndir). Mobilde oturumla indirip gösterecek yol henüz yok;
  createSignedUrl ile o kararı delmek yerine baş harf.

  Dekoratif: ad zaten satırın erişilebilirlik etiketinde.
*/
export function KarsiGorseli({ ad, logo, boyut }: { ad: string; logo: string | null; boyut: number }) {
  const [bozuk, setBozuk] = useState(false);
  const daire = { width: boyut, height: boyut, borderRadius: boyut / 2 };
  if (logo && !bozuk) {
    return (
      <View style={[s.kutu, daire]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Image source={{ uri: logo }} resizeMode="contain" onError={() => setBozuk(true)} style={{ width: boyut - 8, height: boyut - 8 }} />
      </View>
    );
  }
  const palet = logoPaleti[paletSirasi(ad)] ?? logoPaleti[0];
  return (
    <View style={[s.kutu, daire, { backgroundColor: palet.zemin }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Text style={[s.harf, { color: palet.metin, fontSize: Math.round(boyut * 0.36) }]}>{basHarfler(ad)}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { alignItems: 'center', justifyContent: 'center', backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, overflow: 'hidden' },
  harf: { fontWeight: '800' },
});
