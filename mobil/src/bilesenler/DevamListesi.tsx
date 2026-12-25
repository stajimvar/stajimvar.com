import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { webAdresineGit } from './yonlendirme';

/* Web "Buradan devam et" (rehber-eylemleri.mjs): konuya bağlı en çok üç adım; eşleme yoksa bölüm yok. */
export function DevamListesi({ eylemler }: { eylemler: { baslik: string; aciklama: string; yol: string }[] }) {
  if (eylemler.length === 0) return null;
  return (
    <View style={s.kutu}>
      <Text style={s.ust} accessibilityRole="header">Buradan devam et</Text>
      {eylemler.map((e) => (
        <Pressable key={e.yol} accessibilityRole="link" onPress={() => webAdresineGit(e.yol)} style={({ pressed }) => [s.satir, pressed && s.basili]}>
          <Text style={s.baslik}>{e.baslik}</Text>
          <Text style={s.aciklama}>{e.aciklama}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { gap: 8, padding: bosluk.l, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.zemin },
  ust: { fontSize: 14, lineHeight: 20, fontWeight: '800', color: renk.metin },
  satir: { minHeight: 44, gap: 2, padding: 14, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  baslik: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  aciklama: { fontSize: 12, lineHeight: 19, color: renk.soluk },
  basili: { opacity: 0.85 },
});
