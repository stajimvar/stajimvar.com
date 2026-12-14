import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { duyuruZamani, tarihKutusu, type Duyuru } from '../veri/gundem';

/*
  GÜNDEM KARTI (ana sayfa v3, kullanıcı kararı): yatay şeritte kompakt,
  fotoğrafsız duyuru kartı. Yukarıdan aşağı kaynak hapı (üniversite adı),
  başlık (2 satır), altta takvim simgeli tarih.
  Kısa açıklama satırı YOK: kampusum RPC'si duyuru için yalnız başlık,
  tarih ve adres veriyor (gundem.ts · Duyuru); başlıktan türetilmiş bir
  özet uydurma olurdu. Tarih gün ve kısa ay ("27 Eyl", tarihKutusu);
  okunamazsa göreli zaman, o da yoksa satır çizilmez.
  Genişlik ve yükseklik çağırandan: şerit ekran genişliğine göre veriyor.
  Dokununca resmî duyuru dış tarayıcıda (DuyuruKarti ile aynı yol; adres
  gundem.ts'te http/https süzgecinden geçti).
*/
export const GUNDEM_KARTI_YUKSEKLIGI = 132;

export function GundemKarti({ duyuru, kaynak, genislik }: { duyuru: Duyuru; kaynak: string; genislik: number }) {
  const kutu = tarihKutusu(duyuru.tarih);
  const tarih = kutu ? `${kutu.gun} ${kutu.ay}` : duyuruZamani(duyuru.tarih);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[kaynak, duyuru.baslik, tarih].filter(Boolean).join(', ')}
      accessibilityHint="Resmî duyuruyu tarayıcıda açar"
      onPress={() => Linking.openURL(duyuru.adres).catch(() => undefined)}
      style={({ pressed }) => [s.kart, { width: genislik }, pressed && s.basili]}
    >
      <View style={s.hap}>
        <Text style={s.hapMetni} numberOfLines={1}>
          {kaynak}
        </Text>
      </View>
      <Text style={s.baslik} numberOfLines={2}>
        {duyuru.baslik}
      </Text>
      {tarih ? (
        <View style={s.tarih}>
          <Ionicons name="calendar-outline" size={14} color={renk.soluk} />
          <Text style={yazi.kucuk}>{tarih}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  kart: {
    height: GUNDEM_KARTI_YUKSEKLIGI,
    padding: bosluk.m,
    gap: bosluk.s,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  hap: { alignSelf: 'flex-start', maxWidth: '100%', paddingHorizontal: bosluk.s, paddingVertical: 3, borderRadius: kose.tam, backgroundColor: renk.vurguZemin },
  hapMetni: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.vurguKoyu },
  baslik: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  tarih: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs, marginTop: 'auto' },
  basili: { opacity: 0.85 },
});
