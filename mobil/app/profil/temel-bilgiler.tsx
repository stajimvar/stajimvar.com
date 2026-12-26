import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alan, BASLIK, s } from '../../src/bilesenler/HesapFormu';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import { profilOku, temelBilgileriKaydet, type TemelBilgiler } from '../../src/veri/profil';

/*
  TEMEL BİLGİLER (mobil B4-2): okul, bölüm, şehir — başvurudan önce zorunlu
  alanlar (web'in OgrenciTemelBilgileri penceresiyle aynı kural ve aynı RPC).
*/
export default function TemelBilgilerEkrani() {
  const oturum = useOturum();
  const [bilgi, setBilgi] = useState<TemelBilgiler | null>(null);
  const [hatalar, setHatalar] = useState<Partial<Record<keyof TemelBilgiler, string>>>({});
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  useEffect(() => {
    if (oturum.durum !== 'giris') return;
    profilOku(oturum.kullaniciId).then(
      (p) => setBilgi({ university: p.okul, department: p.bolum, city: p.sehir }),
      (e) => setHata(e instanceof Error ? e.message : 'Profil yüklenemedi.'),
    );
  }, [oturum]);

  const kaydet = async () => {
    if (!bilgi || gonderiliyor) return;
    setHata(null);
    setGonderiliyor(true);
    try {
      const sonuc = await temelBilgileriKaydet(bilgi);
      setHatalar(sonuc);
      if (Object.keys(sonuc).length === 0) router.back();
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  const alan = (ad: keyof TemelBilgiler, etiket: string) => (
    <>
      <Alan etiket={etiket} deger={bilgi?.[ad] ?? ''} degis={(d) => setBilgi((b) => (b ? { ...b, [ad]: d } : b))} otomatik="name" />
      {hatalar[ad] ? <Text style={s.hata}>{hatalar[ad]}</Text> : null}
    </>
  );

  return (
    <KeyboardAvoidingView style={s.sayfa} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={BASLIK('Okul, bölüm ve şehir')} />
      <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
        {bilgi ? (
          <View style={k.kart}>
            <Text style={yazi.ikincil}>Başvuru yapabilmek için üçü de gerekli.</Text>
            {alan('university', 'Okul')}
            {alan('department', 'Bölüm')}
            {alan('city', 'Yaşadığın şehir')}
            {hata ? <Text style={s.hata}>{hata}</Text> : null}
            <Pressable accessibilityRole="button" onPress={kaydet} disabled={gonderiliyor} style={({ pressed }) => [s.dugme, (pressed || gonderiliyor) && s.basili]}>
              {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.dugmeMetni}>Kaydet</Text>}
            </Pressable>
          </View>
        ) : hata ? (
          <Text style={s.hata}>{hata}</Text>
        ) : (
          <ActivityIndicator color={renk.vurgu} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const k = StyleSheet.create({
  kart: { gap: bosluk.l, backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: bosluk.l },
});
