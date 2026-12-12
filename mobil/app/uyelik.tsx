import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { UYELIK_NOTLARI } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';

/*
  BAŞVURU İÇİN ÜYELİK GEREKİYOR (mobil B3c)

  Misafir, ilan ayrıntısındaki başvuru düğmesine basınca buraya gelir:
  dışarı gönderilmez, başvuru kaydı oluşturulmaz (web'in 9 Kasım kararı:
  misafir dış başvuruya basınca kayda yönlendirilir). Metin web'in
  UYELIK_NOTLARI'ndan. `ilan` parametresi, giriş/kayıt geldiğinde başvuruya
  dönmek için taşınıyor; şu an yalnız okunuyor.
*/
export default function UyelikGerekli() {
  const { yol } = useLocalSearchParams<{ ilan?: string; yol?: string }>();
  const not = UYELIK_NOTLARI.ilan;
  /* Web notu "şirketin kendi sitesinde" diyor; StajımVar içinden alınan ilanda bu cümle doğru değil. */
  const aciklama = yol === 'platform-ici'
    ? 'Bu ilan StajımVar üzerinden alınıyor. Başvurmak için üye olman gerekiyor; ayrıca:'
    : not.aciklama;
  return (
    <View style={s.sayfa}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'Başvuru',
          presentation: 'modal',
          headerStyle: { backgroundColor: renk.yuzey },
          headerTintColor: renk.vurgu,
          headerTitleStyle: { color: renk.metin, fontWeight: '700' },
        }}
      />
      <ScrollView contentContainerStyle={s.icerik}>
        <Text style={yazi.ekranBasligi} accessibilityRole="header">Başvuru için üyelik gerekiyor</Text>
        <View style={s.kart}>
          <Text style={yazi.govde}>{aciklama}</Text>
          {not.maddeler.map((m) => (
            <Text key={m} style={[yazi.govde, s.madde]}>•  {m}</Text>
          ))}
        </View>
        <Text style={yazi.ikincil}>Giriş ve kayıt bir sonraki sürümde açılacak.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
          <Text style={s.dugmeMetni}>İlana dön</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.xl, gap: bosluk.l },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.s },
  madde: { paddingLeft: bosluk.xs },
  dugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.85 },
});
