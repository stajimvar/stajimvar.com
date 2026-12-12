import { StyleSheet, Text, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';

export type RozetTuru = 'vurgu' | 'basari' | 'uyari' | 'notr';

const TUR = {
  vurgu: { zemin: renk.vurguZemin, metin: renk.vurguKoyu },
  basari: { zemin: renk.basariZemin, metin: renk.basari },
  uyari: { zemin: renk.uyariZemin, metin: renk.uyari },
  notr: { zemin: renk.zemin, metin: renk.ikincil },
} as const;

/* Kartta kısa gerçek bilgi etiketi (tür, ücret, son başvuru). */
export function Rozet({ metin, tur = 'notr' }: { metin: string; tur?: RozetTuru }) {
  const t = TUR[tur];
  return (
    <View style={[s.kutu, { backgroundColor: t.zemin }]}>
      <Text style={[s.metin, { color: t.metin }]} numberOfLines={1}>{metin}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { paddingHorizontal: bosluk.s, paddingVertical: 3, borderRadius: kose.tam },
  metin: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});
