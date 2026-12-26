import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import { hesabimiSil, onayYazildiMi, silinecekler, silmeHataMetni } from '../src/veri/hesap-silme';

/*
  HESABIMI SİL (mobil Y1) — web HesapSilmePenceresi.
  Geri dönüşü olmayan işlem; web'deki iki onay (okudum kutusu + "SİL"
  yazmak) aynen, üstüne dokunmatik ekranda yanlışlıkla basmaya karşı bir
  Alert daha. Rol notu yalnız bilgi: yönetici ve şirketin tek sahibi için
  kararı sunucu veriyor (409), düğme bu yüzden rolle kilitlenmiyor.
*/
const KIRMIZI = '#B91C1C';
const KIRMIZI_ZEMIN = '#FEF2F2';

export default function HesapSil() {
  const oturum = useOturum();
  const [okudum, setOkudum] = useState(false);
  const [onayYazisi, setOnayYazisi] = useState('');
  const [siliniyor, setSiliniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  if (oturum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Hesabını sil')} />
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }
  if (oturum.durum === 'misafir') {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Hesabını sil')} />
        <Text style={[yazi.govde, s.ortaMetin]}>Hesabını silmek için önce giriş yap.</Text>
      </View>
    );
  }

  /*
    Rol okunamadı (bağlantı yok): şirket hesabına öğrencinin silinecekler
    listesi gösterilmesin. Silme de sunucuda; bağlantı gelince ekran açılıyor.
  */
  if (oturum.rol === null) {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Hesabını sil')} />
        <Text style={[yazi.govde, s.ortaMetin]}>Hesap bilgilerin şu an okunamadı. İnternet bağlantını kontrol et.</Text>
      </View>
    );
  }

  const hazir = okudum && onayYazildiMi(onayYazisi) && !siliniyor;

  const sil = async () => {
    setSiliniyor(true);
    setHata(null);
    const sonuc = await hesabimiSil();
    if (sonuc.ok) {
      router.replace('/hosgeldin');
      Alert.alert(
        'Hesabın silindi',
        sonuc.eposta
          ? 'Hesabın ve bağlı kayıtların kalıcı olarak silindi. E-posta adresine bir bilgi e-postası gönderildi.'
          : 'Hesabın ve bağlı kayıtların kalıcı olarak silindi.',
      );
      return;
    }
    setHata(silmeHataMetni(sonuc));
    setSiliniyor(false);
  };

  const onayIste = () => {
    if (!hazir) return;
    Alert.alert('Hesabın kalıcı olarak silinsin mi?', 'Bu işlem geri alınamaz.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Hesabımı sil', style: 'destructive', onPress: () => void sil() },
    ]);
  };

  const tur = oturum.rol === 'company' ? 'sirket' : 'ogrenci';

  return (
    <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={BASLIK('Hesabını sil')} />
      <Text style={yazi.govde}>
        Bu işlem <Text style={s.kalin}>geri alınamaz</Text>. Şunlar kalıcı olarak silinir:
      </Text>
      <View style={s.liste}>
        {silinecekler(tur).map((m) => (
          <View key={m} style={s.madde}>
            <View style={s.nokta} />
            <Text style={[yazi.govde, s.maddeMetni]}>{m}</Text>
          </View>
        ))}
      </View>
      <Text style={yazi.ikincil}>
        Silindikten sonra e-posta adresine bir bilgi e-postası gönderilir. Aynı adresle istediğin zaman yeni bir hesap açabilirsin.
      </Text>

      {oturum.rol === 'admin' ? (
        <View style={s.bilgi}>
          <Text style={yazi.govde}>Yönetici hesabı buradan silinemez.</Text>
        </View>
      ) : oturum.rol === 'company' ? (
        <View style={s.bilgi}>
          <Text style={yazi.govde}>
            Bir şirketin tek sahibiysen hesabın silinmez; önce şirket yönetimini ekipten birine devret ya da iletisim@stajimvar.com adresine yaz.
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: okudum, disabled: siliniyor }}
        disabled={siliniyor}
        onPress={() => setOkudum((o) => !o)}
        style={s.kutuSatiri}
      >
        <View style={[s.kutu, okudum && s.kutuSecili]}>{okudum ? <Text style={s.tik}>✓</Text> : null}</View>
        <Text style={[yazi.govde, s.maddeMetni]}>Neyin silineceğini okudum; hesabımın kalıcı olarak silinmesini istiyorum.</Text>
      </Pressable>

      <View style={s.alan}>
        <Text style={s.etiket}>
          Onaylamak için <Text style={s.kalin}>SİL</Text> yaz
        </Text>
        <TextInput
          value={onayYazisi}
          onChangeText={setOnayYazisi}
          editable={!siliniyor}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          accessibilityLabel="Onaylamak için SİL yaz"
          style={s.girdi}
        />
      </View>

      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !hazir, busy: siliniyor }}
        disabled={!hazir}
        onPress={onayIste}
        style={[s.silDugmesi, !hazir && s.kapali]}
      >
        {siliniyor ? <ActivityIndicator color="#FFFFFF" /> : null}
        <Text style={s.silMetni}>{siliniyor ? 'Hesabın siliniyor…' : 'Hesabımı kalıcı olarak sil'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={siliniyor} onPress={() => router.back()} style={[s.vazgec, siliniyor && s.kapali]}>
        <Text style={s.vazgecMetni}>Vazgeç</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl, backgroundColor: renk.zemin },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  icerik: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  kalin: { fontWeight: '800' },
  liste: { gap: bosluk.s },
  madde: { flexDirection: 'row', gap: bosluk.s },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444', marginTop: 8 },
  maddeMetni: { flex: 1 },
  bilgi: { backgroundColor: KIRMIZI_ZEMIN, borderRadius: kose.m, padding: bosluk.l },
  kutuSatiri: {
    minHeight: 44, flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.m, padding: bosluk.m,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey,
  },
  kutu: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: renk.soluk, alignItems: 'center', justifyContent: 'center' },
  kutuSecili: { backgroundColor: KIRMIZI, borderColor: KIRMIZI },
  tik: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  alan: { gap: bosluk.s },
  etiket: { fontSize: 14, fontWeight: '600', color: renk.metin },
  girdi: {
    minHeight: 48, borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey,
    paddingHorizontal: bosluk.m, fontSize: 16, color: renk.metin,
  },
  hata: { color: KIRMIZI, fontSize: 14, fontWeight: '600', backgroundColor: KIRMIZI_ZEMIN, borderRadius: kose.m, padding: bosluk.m },
  silDugmesi: {
    minHeight: 50, borderRadius: kose.m, backgroundColor: '#DC2626', flexDirection: 'row', gap: bosluk.s,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: bosluk.l,
  },
  silMetni: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  kapali: { opacity: 0.4 },
  vazgec: {
    minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar,
    alignItems: 'center', justifyContent: 'center',
  },
  vazgecMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
});
