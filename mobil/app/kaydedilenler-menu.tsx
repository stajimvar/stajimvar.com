import { Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { AyarGrubu, AyarSatiri } from '../src/bilesenler/AyarSatiri';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { SayfaBasligi } from '../src/bilesenler/SayfaBasligi';
import { bosluk } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';

/*
  KAYDEDİLENLER (Profil v3) — Hesap ve Ayarlar'daki tek "Kaydedilenler"
  satırının ara ekranı. İki kayıt ayrı tablolarda ve ayrı ekranlarda
  (ilanlar: kaydedilenler.tsx, gönderiler: kaydedilen-paylasimlar.tsx);
  tek listeye karıştırılmadı. Sayı yazılmıyor: gerçek sayı ek sorgu
  ister, ekranlar kendi listesini zaten çiziyor. Ekrana yalnız giriş
  yapmış kullanıcının Hesap ve Ayarlar'ından geliniyor; okuma hedef
  ekranlarda oturum kimliğiyle ve RLS'ten.
*/
export default function KaydedilenlerMenusu() {
  return (
    <ScrollView style={s.sayfa} contentContainerStyle={s.icerik}>
      <Stack.Screen options={LOGO_BASLIK('Kaydedilenler')} />
      <SayfaBasligi baslik="Kaydedilenler" />
      <AyarGrubu>
        <AyarSatiri metin="Kaydedilen İlanlar" hedef="/kaydedilenler" simge="bookmark-outline" aciklama="Kaydettiğin staj ve iş ilanları" />
        <AyarSatiri metin="Kaydedilen Gönderiler" hedef="/kaydedilen-paylasimlar" simge="albums-outline" aciklama="Toplulukta kaydettiğin paylaşımlar" />
      </AyarGrubu>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l },
});
