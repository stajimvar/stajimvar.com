import { Pressable, StyleSheet } from 'react-native';
import { renk } from '../tema/renkler';
import type { KayitGorunumu } from './ilan-durumu';
import { Simge } from './Simge';

/*
  Kartın sağ üst köşesindeki yer imi, 44 dp hedef. Kart düğmesinin İÇİNDE
  değil yanında duruyor: iç içe iki düğmeyi ekran okuyucu tek öğe sayıyor.
*/
export function KaydetDugmesi({ baslik, durum, onPress, nesne = 'ilanı' }: { baslik: string; nesne?: 'ilanı' | 'fırsatı' | 'rehberi'; durum: KayitGorunumu; onPress: () => void }) {
  if (durum === 'bilinmiyor') return null;
  const kayitli = durum === 'kayitli';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: kayitli }}
      accessibilityLabel={kayitli ? `${baslik}: kaydedildi, kayıttan çıkar` : `${baslik}: ${nesne} kaydet`}
      accessibilityHint={durum === 'misafir' ? 'Giriş ekranını açar' : undefined}
      onPress={onPress}
      style={({ pressed }) => [s.dugme, pressed && s.basili]}
    >
      <Simge ad={kayitli ? 'kayitliDolu' : 'bookmark'} boyut={20} renk={kayitli ? renk.vurgu : renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  dugme: { position: 'absolute', top: 2, right: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  basili: { opacity: 0.6 },
});
