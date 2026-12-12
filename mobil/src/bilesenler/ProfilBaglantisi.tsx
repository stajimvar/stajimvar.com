import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';

/* Profil sekmesindeki bölüm satırı (Kaydedilen ilanlar, Başvurularım). */
export function ProfilBaglantisi({ metin, hedef }: { metin: string; hedef: Href }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(hedef)} style={({ pressed }) => [s.satir, pressed && s.basili]}>
      <Text style={yazi.kartBasligi}>{metin}</Text>
      <Text style={s.ok}>›</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  satir: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.l,
  },
  ok: { fontSize: 24, color: renk.soluk },
  basili: { opacity: 0.8 },
});
