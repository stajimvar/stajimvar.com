import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { basvuruYolu, mobilFirsatKategorisi } from '../src/ortak/ortak';
import { renk } from '../src/tema/renkler';

/*
  ORTAK KURAL KANITI (yalnız geliştirme sürümünde)
  Metro'nun ../src/lib dosyalarını telefona paketlediğini gösteriyor.
  Yayın sürümünde (__DEV__ = false) bu satır hiç çizilmiyor.
*/
function ortakKuralKaniti(): string {
  const yol = basvuruYolu({ applicationMethod: 'internal' }).anaEylem;
  const kategori = mobilFirsatKategorisi('student_support');
  return `Ortak kurallar: basvuruYolu → ${yol} · mobilFirsatKategorisi → ${kategori}`;
}

export default function Hosgeldin() {
  return (
    <SafeAreaView style={s.sayfa}>
      <View style={s.ust}>
        {/* Yazı logosu (uygulama simgesiyle aynı kaynak); adı ekran okuyucuya da söylüyor. */}
        <Image
          source={require('../assets/logo-yazi.png')}
          style={s.logo}
          resizeMode="contain"
          accessibilityRole="image"
          accessibilityLabel="StajımVar"
          accessibilityIgnoresInvertColors
        />
      </View>

      <View style={s.dugmeler}>
        {/* Giriş ve kayıt B2/D aşamalarında bağlanacak; şimdilik kapalı. */}
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: true }} disabled style={[s.dugme, s.anaDugme, s.kapali]}>
          <Text style={s.anaDugmeMetni}>Giriş Yap</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: true }} disabled style={[s.dugme, s.ikinciDugme, s.kapali]}>
          <Text style={s.ikinciDugmeMetni}>Kayıt Ol</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/(sekmeler)')} style={[s.dugme, s.metinDugme]}>
          <Text style={s.metinDugmeMetni}>Misafir Olarak Devam Et</Text>
        </Pressable>
        <Text style={s.not}>Giriş ve kayıt bir sonraki sürümde açılacak.</Text>
        {__DEV__ ? <Text style={s.gelistirme}>{ortakKuralKaniti()}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin, paddingHorizontal: 24, justifyContent: 'space-between' },
  ust: { alignItems: 'center', marginTop: 96 },
  logo: { width: 280, height: 96 },
  dugmeler: { marginBottom: 32, gap: 12 },
  dugme: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  anaDugme: { backgroundColor: renk.vurgu },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
  metinDugme: { backgroundColor: 'transparent' },
  metinDugmeMetni: { color: renk.vurgu, fontSize: 16, fontWeight: '700' },
  kapali: { opacity: 0.5 },
  not: { textAlign: 'center', fontSize: 13, color: renk.soluk },
  gelistirme: { textAlign: 'center', fontSize: 11, color: renk.soluk },
});
