import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { kalanKarakter } from '../ortak/ortak';
import { bosluk, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { MESAJ_EN_UZUN } from '../veri/mesaj';

/* Mesaj yazma kutusu: süren sohbet ve yeni sohbet ekranı ortak (web MesajYazmaKutusu). */
export function MesajYazmaKutusu({
  metin,
  setMetin,
  gonderiliyor,
  hata,
  kapali = null,
  onGonder,
  altBosluk,
}: {
  metin: string;
  setMetin: (m: string) => void;
  gonderiliyor: boolean;
  hata: string | null;
  /** Doluysa kutu yerine sebebi yazılır. */
  kapali?: string | null;
  onGonder: () => void;
  altBosluk: number;
}) {
  const kalan = kalanKarakter(metin, MESAJ_EN_UZUN);
  const bos = metin.trim().length === 0;
  return (
    <View style={[s.yazma, { paddingBottom: bosluk.s + altBosluk }]}>
      {kapali ? (
        <Text style={yazi.ikincil} accessibilityLiveRegion="polite">
          {kapali}
        </Text>
      ) : (
        <>
          {hata ? (
            <Text style={s.hata} accessibilityLiveRegion="polite">
              {hata}
            </Text>
          ) : null}
          <View style={s.yazmaSatiri}>
            <TextInput
              value={metin}
              onChangeText={setMetin}
              multiline
              maxLength={MESAJ_EN_UZUN}
              editable={!gonderiliyor}
              placeholder="Mesaj yaz…"
              placeholderTextColor={renk.soluk}
              accessibilityLabel="Mesaj"
              style={s.girdi}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={gonderiliyor ? 'Gönderiliyor' : 'Gönder'}
              accessibilityState={{ disabled: gonderiliyor || bos, busy: gonderiliyor }}
              disabled={gonderiliyor || bos}
              onPress={() => onGonder()}
              style={({ pressed }) => [s.gonder, (gonderiliyor || bos) && s.gonderKapali, pressed && s.basili]}
            >
              {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Ionicons name="send" size={20} color={renk.vurguMetin} />}
            </Pressable>
          </View>
          {kalan !== null ? (
            <Text style={[s.kalan, kalan < 50 && s.kalanAz]} accessibilityLiveRegion="polite">
              {kalan} karakter kaldı
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  yazma: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, paddingHorizontal: bosluk.m, paddingTop: 10 },
  yazmaSatiri: { flexDirection: 'row', alignItems: 'flex-end', gap: bosluk.s },
  girdi: {
    flex: 1, minHeight: 44, maxHeight: 140, borderRadius: 24, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.zemin,
    paddingHorizontal: bosluk.l, paddingTop: 11, paddingBottom: 11, fontSize: 15, lineHeight: 21, color: renk.metin,
  },
  gonder: { width: 44, height: 44, borderRadius: 22, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  gonderKapali: { opacity: 0.4 },
  kalan: { ...yazi.kucuk, color: renk.ikincil, textAlign: 'right', marginTop: bosluk.xs },
  kalanAz: { color: '#B91C1C', fontWeight: '700' },
  basili: { opacity: 0.6 },
  hata: { color: '#B91C1C', fontSize: 14, marginTop: bosluk.xs },
});
