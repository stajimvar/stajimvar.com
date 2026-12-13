import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  Profil sekmesindeki bölüm satırı (Başvurularım, Kaydedilen İlanlar…).
  v2 tasarımı: solda açık mavi kare zeminde çizgi simge, kalın başlık ve
  gri kısa açıklama, sağda yön simgesi. Sayı/rozet yok: gerçek sayı ek
  sorgu ister, uydurma sayı yazılmaz.
  İki tür hedef: uygulama içi ekran (hedef, chevron) ya da web adresi
  (webAdresi, open-outline). Web satırı dışarı açıldığını simgeyle
  belli eder; tarayıcı açılamazsa sessiz kalır, uygulama çökmez.
  Simge dekoratif: bilgi başlıkta ve açıklamada, erişilebilirlik
  etiketi ikisinden kuruluyor. Metin bloğu flex:1, sağ simge sabit;
  uzun başlık 360 dp'de iki satıra kırılır, simgeyi itmez.
*/
type Ortak = { metin: string; aciklama: string; simge: SimgeAdi };
type Hedefler = { hedef: Href; webAdresi?: never } | { webAdresi: string; hedef?: never };

export function ProfilBaglantisi({ metin, aciklama, simge, hedef, webAdresi }: Ortak & Hedefler) {
  const git = () => {
    if (webAdresi) Linking.openURL(webAdresi).catch(() => undefined);
    else if (hedef) router.push(hedef);
  };
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${metin}. ${aciklama}`}
      onPress={git}
      style={({ pressed }) => [s.satir, pressed && s.basili]}
    >
      <View style={s.simgeKutusu}>
        <Ionicons name={simge} size={22} color={renk.vurgu} />
      </View>
      <View style={s.metinler}>
        <Text style={yazi.kartBasligi} numberOfLines={2}>
          {metin}
        </Text>
        <Text style={yazi.ikincil} numberOfLines={2}>
          {aciklama}
        </Text>
      </View>
      <Ionicons name={webAdresi ? 'open-outline' : 'chevron-forward'} size={20} color={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  satir: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.l,
    paddingVertical: bosluk.m,
  },
  simgeKutusu: { width: 44, height: 44, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  basili: { opacity: 0.8 },
});
