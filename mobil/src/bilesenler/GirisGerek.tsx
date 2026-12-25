import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { SayfaBasligi } from './SayfaBasligi';

/* Kişisel listelerin misafir hali: sonsuz yükleniyor yerine neden ve yol. */
export function GirisGerek({ baslik, metin }: { baslik: string; metin: string }) {
  return (
    <View style={s.kutu}>
      <SayfaBasligi baslik={baslik} alt={metin} />
      <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.dugme}>
        <Text style={s.metin}>Giriş yap</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { padding: bosluk.l },
  dugme: { minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  metin: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
});
