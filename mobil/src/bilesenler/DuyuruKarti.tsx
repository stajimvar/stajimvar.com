import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { duyuruZamani, tarihKutusu, type Duyuru } from '../veri/gundem';

/*
  DUYURU KARTI (Ana Sayfa "Gündemden Öne Çıkanlar" ve Gündem ekranı ortak).
  Veride görsel yok: solda web panelindeki gibi tarih kutusu (gün / kısa
  ay); tarih okunamazsa simge. Etiket üniversitenin adı (duyurunun
  kaynağı), başlık en çok 3 satır, altta göreli zaman. Dokununca resmî
  duyuru dış tarayıcıda; adres gundem.ts'te zaten http/https süzgecinden
  geçti. Tarayıcı açılamazsa sessiz kalır (ProfilIlerlemesi ile aynı).
*/
export function DuyuruKarti({ duyuru, kaynak }: { duyuru: Duyuru; kaynak: string }) {
  const kutu = tarihKutusu(duyuru.tarih);
  const zaman = duyuruZamani(duyuru.tarih);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[kaynak, duyuru.baslik, zaman].filter(Boolean).join(', ')}
      accessibilityHint="Resmî duyuruyu tarayıcıda açar"
      onPress={() => Linking.openURL(duyuru.adres).catch(() => undefined)}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
    >
      {kutu ? (
        <View style={s.tarih}>
          <Text style={s.tarihGun}>{kutu.gun}</Text>
          <Text style={s.tarihAy}>{kutu.ay}</Text>
        </View>
      ) : (
        <View style={s.tarih}>
          <Ionicons name="newspaper-outline" size={22} color={renk.vurgu} />
        </View>
      )}
      <View style={s.metinler}>
        <Text style={s.etiket} numberOfLines={1}>
          {kaynak}
        </Text>
        <Text style={s.baslik} numberOfLines={3}>
          {duyuru.baslik}
        </Text>
        {zaman ? <Text style={yazi.kucuk}>{zaman}</Text> : null}
      </View>
      <Ionicons name="open-outline" size={18} color={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 76,
    padding: bosluk.m,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  tarih: {
    width: 52,
    height: 52,
    borderRadius: kose.m,
    backgroundColor: renk.vurguZemin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tarihGun: { fontSize: 18, lineHeight: 21, fontWeight: '800', color: renk.vurguKoyu },
  tarihAy: { fontSize: 12, lineHeight: 15, fontWeight: '600', color: renk.vurguKoyu },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  etiket: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.vurgu },
  baslik: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.metin },
  basili: { opacity: 0.85 },
});
