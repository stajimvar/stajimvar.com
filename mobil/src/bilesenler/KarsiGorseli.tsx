import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { basHarfler, paletSirasi } from '../ortak/ortak';
import { logoPaleti, renk } from '../tema/renkler';
import { gorselIndir, gorselOnbellektenAl, SOSYAL_AVATAR_KOVASI } from '../veri/topluluk';

/*
  KİŞİNİN YUVARLAK GÖRSELİ (mobil B6-4; fotoğraf 25 Aralık 2026)

  `yol` verildiyse profil fotoğrafı, yoksa (ya da inmediyse) şirket
  sayfasının logosu, o da yoksa addan baş harf ve sabit renk (web sırası).

  FOTOĞRAF OTURUMLA İNİYOR (gorselIndir, özel sosyal-avatar kovası). İmzalı
  adres yok: web'in ölçümünde imza ömrü boyunca RLS yeniden sorulmadı;
  arşiv, bağlantı kaldırma ve engel sonrası eski imza 200 döndü. Aynı yol
  önbellekten geliyor, bir listede aynı kişi bir kez iniyor. `etkin` false
  iken (ekran dışındaki kart) indirme başlamıyor. İnmediyse baş harf kalır.

  Dekoratif: ad zaten satırın erişilebilirlik etiketinde.
*/
export function KarsiGorseli({
  ad,
  logo,
  yol = null,
  etkin = true,
  boyut,
}: {
  ad: string;
  logo: string | null;
  yol?: string | null;
  etkin?: boolean;
  boyut: number;
}) {
  const [bozuk, setBozuk] = useState(false);
  const [foto, setFoto] = useState<string | null>(() => (yol ? (gorselOnbellektenAl(yol, SOSYAL_AVATAR_KOVASI) ?? null) : null));
  useEffect(() => {
    setBozuk(false);
    const hazir = yol ? gorselOnbellektenAl(yol, SOSYAL_AVATAR_KOVASI) : undefined;
    setFoto(hazir ?? null);
    if (!yol || hazir !== undefined || !etkin) return;
    let canli = true;
    gorselIndir(yol, undefined, SOSYAL_AVATAR_KOVASI).then((a) => canli && setFoto(a));
    return () => {
      canli = false;
    };
  }, [yol, etkin]);

  const daire = { width: boyut, height: boyut, borderRadius: boyut / 2 };
  const kaynak = foto ?? logo;
  if (kaynak && !bozuk) {
    const ic = !foto ? { width: boyut - 8, height: boyut - 8 } : daire;
    return (
      <View style={[s.kutu, daire]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Image source={{ uri: kaynak }} resizeMode={foto ? 'cover' : 'contain'} onError={() => setBozuk(true)} style={ic} accessibilityIgnoresInvertColors />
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
