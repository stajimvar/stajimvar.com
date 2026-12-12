import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { UYELIK_NOTLARI } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';

/*
  BAŞVURU İÇİN ÜYELİK GEREKİYOR (mobil B3c)

  Misafir, ilan ayrıntısındaki başvuru düğmesine basınca buraya gelir:
  dışarı gönderilmez, başvuru kaydı oluşturulmaz (web'in 9 Kasım kararı:
  misafir dış başvuruya basınca kayda yönlendirilir). Metin web'in
  UYELIK_NOTLARI'ndan. Giriş/kayıt sonrası (`don=1`) buraya geri dönülür.
  Giriş yapmış kullanıcıda gerçek başvuru sonraki aşamada (B4-4); ekran
  bunu söyler, dışarı göndermez, kayıt oluşturmaz.
*/
export default function UyelikGerekli() {
  const { yol } = useLocalSearchParams<{ ilan?: string; yol?: string }>();
  const oturum = useOturum();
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
        {oturum.durum === 'giris' ? (
          <>
            <Text style={yazi.ekranBasligi} accessibilityRole="header">Başvuru yakında uygulamada</Text>
            <View style={s.kart}>
              <Text style={yazi.govde}>Uygulamadan başvuru bir sonraki sürümde açılacak. Şimdilik bu ilana stajimvar.com'dan, aynı hesapla başvurabilirsin.</Text>
            </View>
          </>
        ) : (
          <>
            <Text style={yazi.ekranBasligi} accessibilityRole="header">Başvuru için üyelik gerekiyor</Text>
            <View style={s.kart}>
              <Text style={yazi.govde}>{aciklama}</Text>
              {not.maddeler.map((m) => (
                <Text key={m} style={[yazi.govde, s.madde]}>•  {m}</Text>
              ))}
            </View>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/kayit', params: { don: '1' } })} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
              <Text style={s.dugmeMetni}>Ücretsiz üye ol</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/giris', params: { don: '1' } })} style={({ pressed }) => [s.ikinci, pressed && s.basili]}>
              <Text style={s.ikinciMetni}>Giriş yap</Text>
            </Pressable>
          </>
        )}
        <Pressable accessibilityRole="link" onPress={() => router.back()} hitSlop={8} style={s.don}>
          <Text style={s.donMetni}>İlana dön</Text>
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
  ikinci: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
  don: { alignItems: 'center', paddingVertical: bosluk.s },
  donMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
});
