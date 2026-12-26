import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BASLIK, s } from '../../src/bilesenler/HesapFormu';
import { OneriliAlan } from '../../src/bilesenler/OneriliAlan';
import { DUNYA_UNIVERSITELERI, OKUL_BOLUMLERI, OKUL_ILETISIM, okulaGoreBolumler, okulBolumUyarisi, okulOnerileri, TR_CITIES, TR_DEPARTMENTS, TR_UNIVERSITIES } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import { profilOku, temelBilgileriKaydet, type TemelBilgiler } from '../../src/veri/profil';

/*
  TEMEL BİLGİLER (mobil B4-2): okul, bölüm, şehir — başvurudan önce zorunlu
  alanlar (web'in OgrenciTemelBilgileri penceresiyle aynı kural ve aynı RPC).

  Üçü de öneriyor (26 Aralık 2026): "Hukukk" yazan öğrencinin bölümü alana
  bağlanmıyor ve paylaşım yapamıyordu. Okul yalnız listeden (Türkiye + dünya);
  bölüm serbest, okulun programları arasında olmayan bölümde web'in yumuşak
  uyarısı çıkıyor.
*/
const okulBul = (aranan: string, enFazla: number) => okulOnerileri(aranan, DUNYA_UNIVERSITELERI, enFazla);

export default function TemelBilgilerEkrani() {
  const oturum = useOturum();
  const [bilgi, setBilgi] = useState<TemelBilgiler | null>(null);
  const [hatalar, setHatalar] = useState<Partial<Record<keyof TemelBilgiler, string>>>({});
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const kok = useRef<ComponentRef<typeof View>>(null);
  const [ustKenar, setUstKenar] = useState(0);
  const kaydirma = useRef<ComponentRef<typeof ScrollView>>(null);
  const konum = useRef({ kart: 0, university: 0, department: 0, city: 0 });
  const kayitliOkul = useRef('');
  const okul = bilgi?.university ?? '';
  const okulYok = okul.trim().length >= 3 && okulBul(okul, 1).length === 0;
  const bolumler = useMemo(() => okulaGoreBolumler(OKUL_BOLUMLERI, okul, TR_DEPARTMENTS), [okul]);

  useEffect(() => {
    if (oturum.durum !== 'giris') return;
    profilOku(oturum.kullaniciId).then(
      (p) => {
        kayitliOkul.current = p.okul;
        setBilgi({ university: p.okul, department: p.bolum, city: p.sehir });
      },
      (e) => setHata(e instanceof Error ? e.message : 'Profil yüklenemedi.'),
    );
  }, [oturum]);

  const kaydet = async () => {
    if (!bilgi || gonderiliyor) return;
    setHata(null);
    setGonderiliyor(true);
    try {
      const sonuc = await temelBilgileriKaydet(bilgi, kayitliOkul.current);
      setHatalar(sonuc);
      if (Object.keys(sonuc).length === 0) router.back();
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  /* Alan ekranın üstüne gelsin: öneriler altında açılıyor, klavyenin arkasında kalmasın. */
  const one = (ad: keyof TemelBilgiler) =>
    setTimeout(() => kaydirma.current?.scrollTo({ y: konum.current.kart + konum.current[ad], animated: true }), 300);

  const alan = (ad: keyof TemelBilgiler, etiket: string, secenekler: string[], uyari: string | null = null) => (
    <View onLayout={(e) => (konum.current[ad] = e.nativeEvent.layout.y)}>
      <OneriliAlan
        etiket={etiket}
        deger={bilgi?.[ad] ?? ''}
        degis={(d) => {
          setBilgi((b) => (b ? { ...b, [ad]: d } : b));
          setHatalar((h) => ({ ...h, [ad]: undefined }));
        }}
        secenekler={secenekler}
        hata={hatalar[ad]}
        uyari={uyari}
        eslestir={ad === 'university' ? okulBul : undefined}
        onOdak={() => one(ad)}
      />
    </View>
  );

  return (
    <View ref={kok} style={s.sayfa} onLayout={() => kok.current?.measureInWindow((_x: number, y: number) => setUstKenar(y))}>
      <Stack.Screen options={BASLIK('Okul, bölüm ve şehir')} />
      <KeyboardAvoidingView style={s.sayfa} behavior="padding" keyboardVerticalOffset={ustKenar}>
        <ScrollView ref={kaydirma} contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
          {bilgi ? (
            <View style={k.kart} onLayout={(e) => (konum.current.kart = e.nativeEvent.layout.y)}>
              <Text style={yazi.ikincil}>Başvuru yapabilmek için üçü de gerekli.</Text>
              {alan('university', 'Okul', TR_UNIVERSITIES, okulYok ? `Okulun listede yoksa bize yaz: ${OKUL_ILETISIM}` : null)}
              {alan('department', 'Bölüm', bolumler, okulBolumUyarisi(OKUL_BOLUMLERI, okul, bilgi.department))}
              {alan('city', 'Yaşadığın şehir', TR_CITIES)}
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
    </View>
  );
}

const k = StyleSheet.create({
  kart: { gap: bosluk.l, backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: bosluk.l },
});
