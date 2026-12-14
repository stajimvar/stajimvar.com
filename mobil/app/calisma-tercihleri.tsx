import { Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { AyarGrubu, AyarSatiri } from '../src/bilesenler/AyarSatiri';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { bosluk } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';

/*
  ÇALIŞMA TERCİHLERİ (mobil, 14 Aralık 2026) — Hesap ve Ayarlar'daki tek
  "Çalışma Tercihleri" satırının ara ekranı (kaydedilenler-menu ile aynı
  kalıp). Staj ve iş tercihleri ayrı sütun grupları ve ayrı ekranlar
  (tercihler/[tur].tsx); tek satırı doğrudan staja bağlamak iş tercihini
  Ayarlar'dan ulaşılamaz bırakırdı. Profil'deki "Ne arıyorsun?" kartı yalnız
  açık arayışın satırını gösteriyor; burada ikisi de her zaman var —
  düzenleme ekranı arayış kapalıysa bunu açıkça söylüyor.
  Okuma ve yazma hedef ekranda, oturum kimliğiyle ve RLS'ten.
*/
export default function CalismaTercihleri() {
  return (
    <ScrollView style={s.sayfa} contentContainerStyle={s.icerik}>
      <Stack.Screen options={BASLIK('Çalışma Tercihleri')} />
      <AyarGrubu>
        <AyarSatiri metin="Staj tercihleri" hedef="/tercihler/staj" simge="school-outline" aciklama="Staj türü, başlangıç, süre, çalışma şekli" />
        <AyarSatiri metin="İş tercihleri" hedef="/tercihler/is" simge="briefcase-outline" aciklama="İş türü, pozisyonlar, başlangıç, çalışma şekli" />
      </AyarGrubu>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l },
});
