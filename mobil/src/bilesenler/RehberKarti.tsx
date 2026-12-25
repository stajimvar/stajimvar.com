import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { okumaDakika, rehberKapakAdresi, type Rehber } from '../veri/rehber';
import { Simge } from './Simge';

/*
  REHBER KARTI — web RehberYolKarti: solda kapak fotoğrafı (kartın %38'i),
  sağda başlık, özet, okuma süresi ve ok. Kapak gelmezse gri zemin kalır.
  Kaydet simgesi yok: uygulamada rehber kaydı okuyan ekran yok.
*/
export const RehberKarti = memo(function RehberKarti({ rehber: r }: { rehber: Rehber }) {
  const [bozuk, setBozuk] = useState(false);
  const sure = `${okumaDakika(r)} dk okuma`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[r.baslik, r.ozet, sure].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/rehber/[slug]', params: { slug: r.slug } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
    >
      <View style={s.kapak}>
        {bozuk ? null : <Image source={{ uri: rehberKapakAdresi(r.slug) }} resizeMode="cover" onError={() => setBozuk(true)} style={StyleSheet.absoluteFill} />}
      </View>
      <View style={s.govde}>
        <View style={s.ust}>
          <View style={s.metinler}>
            <Text style={s.baslik}>{r.baslik}</Text>
            {r.ozet ? <Text style={s.ozet} numberOfLines={2}>{r.ozet}</Text> : null}
          </View>
          <Simge ad="chevron-right" boyut={20} renk={renk.vurgu} />
        </View>
        <View style={s.sure}>
          <Simge ad="clock" boyut={13} renk={renk.soluk} />
          <Text style={s.sureMetni}>{sure}</Text>
        </View>
      </View>
    </Pressable>
  );
});

const s = StyleSheet.create({
  kart: { flexDirection: 'row', minHeight: 124, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, overflow: 'hidden' },
  kapak: { width: '38%', maxWidth: 200, backgroundColor: renk.gri },
  govde: { flex: 1, minWidth: 0, padding: 14, gap: 10, justifyContent: 'space-between' },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metinler: { flex: 1, minWidth: 0, gap: 4 },
  baslik: { fontSize: 15, lineHeight: 20, fontWeight: '800', color: renk.metin },
  ozet: { fontSize: 14, lineHeight: 19, color: renk.ikincil },
  sure: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sureMetni: { fontSize: 12, lineHeight: 16, color: renk.soluk },
  basili: { opacity: 0.85 },
});
