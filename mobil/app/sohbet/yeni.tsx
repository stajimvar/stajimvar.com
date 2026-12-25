import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { MesajYazmaKutusu } from '../../src/bilesenler/MesajYazmaKutusu';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { GORUNTULENEMIYOR, kisiProfiliOku, type KisiProfili } from '../../src/veri/kisi';
import { MesajHatasi, mesajGonder, sohbetKimligiGetir } from '../../src/veri/mesaj';
import { kilitliCalistir } from '../../src/veri/tek-islem';
import { ekranHataTuru } from '../../src/veri/topluluk';

/*
  KİŞİYE GÖRE SOHBET (25 Aralık 2026) — web'in /mesajlar/<ad> adresi.
  Sohbet varsa oraya geçilir; yoksa boş ekran ve yazma kutusu. Sohbeti
  ilk `mesaj_gonder` açıyor: bağlıysa doğrudan, değilse istek olarak;
  engel, görünürlük ve istek sınırı sunucuda, reddin cümlesi kutuda.
  Mesaj gitmeden satır açılmıyor: ekrana girip çıkmak iz bırakmaz.
*/
type Durum = { tur: 'yukleniyor' } | { tur: 'yok' } | { tur: 'hata'; hata: KatalogHataTuru } | { tur: 'hazir'; kisi: KisiProfili };

const sohbeteGec = (id: string) => router.replace({ pathname: '/sohbet/[id]', params: { id } });

export default function YeniSohbet() {
  const { kisi } = useLocalSearchParams<{ kisi: string }>();
  const oturum = useOturum();
  const benId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const altBosluk = useSafeAreaInsets().bottom;
  const [durum, setDurum] = useState<Durum>({ tur: 'yukleniyor' });
  const [metin, setMetin] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [ustKenar, setUstKenar] = useState(0);
  const kok = useRef<ComponentRef<typeof View>>(null);
  const kilit = useRef(false);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const yukle = useCallback(async () => {
    setDurum({ tur: 'yukleniyor' });
    try {
      const p = await kisiProfiliOku(typeof kisi === 'string' ? kisi : '');
      const uygun = p && p.profilId !== benId && !p.sirketId ? p : null;
      const sohbetId = uygun ? await sohbetKimligiGetir(uygun.profilId) : null;
      if (!canli.current) return;
      if (sohbetId) sohbeteGec(sohbetId);
      else setDurum(uygun ? { tur: 'hazir', kisi: uygun } : { tur: 'yok' });
    } catch (e) {
      if (canli.current) setDurum({ tur: 'hata', hata: e instanceof MesajHatasi && e.kod === 'baglanti' ? 'baglanti' : ekranHataTuru(e) });
    }
  }, [kisi, benId]);
  useEffect(() => {
    if (benId) void yukle();
  }, [benId, yukle]);

  const gonder = (karsiId: string) => {
    if (!metin.trim()) return;
    void kilitliCalistir(kilit, async () => {
      setGonderiliyor(true);
      setHata(null);
      try {
        const m = await mesajGonder(karsiId, metin);
        if (canli.current) sohbeteGec(m.sohbetId);
      } catch (e) {
        if (!canli.current) return;
        setHata(e instanceof MesajHatasi ? e.message : 'Mesaj gönderilemedi. Yeniden deneyebilirsin.');
        setGonderiliyor(false);
      }
    });
  };

  const ad = durum.tur === 'hazir' ? (durum.kisi.gorunenAd ?? `@${durum.kisi.kullaniciAdi}`) : 'Sohbet';
  let icerik: ReactNode;
  if (oturum.durum === 'misafir') {
    icerik = (
      <ScrollView contentContainerStyle={s.bilgi}>
        <Text style={yazi.govde}>Mesaj göndermek için giriş yap.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={({ pressed }) => [s.anaDugme, pressed && s.basili]}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </ScrollView>
    );
  } else if (oturum.durum === 'yukleniyor' || durum.tur === 'yukleniyor') {
    icerik = (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  } else if (durum.tur === 'hata') {
    icerik = <BaglantiHatasi tur={durum.hata} onTekrar={() => void yukle()} sunucuMetni="Sohbet açılamadı." />;
  } else if (durum.tur === 'yok') {
    icerik = (
      <View style={s.bilgi}>
        <Text style={yazi.govde}>{GORUNTULENEMIYOR}</Text>
      </View>
    );
  } else {
    const karsiId = durum.kisi.profilId;
    icerik = (
      <KeyboardAvoidingView style={s.sayfa} behavior="padding" keyboardVerticalOffset={ustKenar}>
        <View style={s.orta}>
          <Text style={[yazi.ikincil, s.ortali]}>Henüz mesaj yok. Bağlantın değilse ilk mesajın, kabul edilene kadar karşı tarafın mesaj isteklerinde bekler.</Text>
        </View>
        <MesajYazmaKutusu metin={metin} setMetin={setMetin} gonderiliyor={gonderiliyor} hata={hata} onGonder={() => gonder(karsiId)} altBosluk={altBosluk} />
      </KeyboardAvoidingView>
    );
  }

  return (
    <View ref={kok} style={s.sayfa} onLayout={() => kok.current?.measureInWindow((_x: number, y: number) => setUstKenar(y))}>
      <Stack.Screen options={BASLIK(ad)} />
      {icerik}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.yuzey },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortali: { textAlign: 'center' },
  bilgi: { padding: bosluk.xl, gap: bosluk.l },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.6 },
});
