import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { KarsiGorseli } from '../../src/bilesenler/KarsiGorseli';
import { ayniGunMu, gorulduMu, gunAyraci, istekHakki, kalanKarakter, saatMetni } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import {
  anDamgasi,
  gorusmeDavetineYanit,
  ISTEK_MESAJ_SINIRI,
  istegiKabulEt,
  istegiSil,
  karsiAdi,
  MESAJ_EN_UZUN,
  MESAJ_SAYFASI,
  MesajHatasi,
  mesajGonder,
  mesajlariGetir,
  okunduIsaretle,
  sohbetiDinle,
  sohbetOzetiGetir,
  useOnPlanda,
  type Mesaj,
  type SohbetOzeti,
} from '../../src/veri/mesaj';

/*
  SOHBET (mobil B6-4): web'in SohbetEkrani + MesajYazmaKutusu davranışı.

  · Özet (karşı taraf, istek durumu, okuma anı) iki kutunun listesinden
    sohbet kimliğiyle; bulunamazsa "Sohbet bulunamadı" — tahmin yok.
  · İYİMSER KOPYA YOK: gönderilen mesaj `mesaj_gonder`in döndürdüğü SUNUCU
    satırıyla ekleniyor; aynı satır Realtime'dan da gelince kimlikle
    tekilleşiyor. Metin, sunucu kabul edene kadar kutuda kalıyor.
  · Kurallar sunucuda: istek sınırı, engel, hız sınırı, davet yetkisi.
    Ekran yalnız yansıtıyor (3 mesaj dolunca kutu kapalı ve sebebi yazılı);
    atlanırsa sunucu 'istek-bekliyor' döner ve cümlesi yazılır.
  · "Görüldü" yalnız AÇIK sohbette, en son kendi mesajımın altında.
  · Okundu işareti yalnız ekran odaktayken ve uygulama ön plandayken.
  · Realtime kanalı odak gidince / arka planda kapanır; dönüşte son sayfa
    ve özet sunucudan yeniden okunur (arada kaçan olay kapanır).
  · Şikâyet ve engelleme bu aşamada yok.
*/

type Asama = { tur: 'yukleniyor' } | { tur: 'hazir' } | { tur: 'yok' } | { tur: 'hata'; hata: KatalogHataTuru };

/** Kimlikle tekilleştirip zamana göre sıralı birleştirme (web'in birlestir'i). */
function birlestir(eski: Mesaj[], yeni: Mesaj[]): Mesaj[] {
  const harita = new Map<string, Mesaj>();
  for (const m of eski) harita.set(m.id, m);
  for (const m of yeni) harita.set(m.id, m);
  return [...harita.values()].sort((a, b) => Date.parse(anDamgasi(a.olusturmaAni)) - Date.parse(anDamgasi(b.olusturmaAni)));
}

const cumle = (e: unknown, yedek: string) => (e instanceof MesajHatasi ? e.message : yedek);

export default function SohbetEkrani() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sohbetId = typeof id === 'string' ? id : '';
  const oturum = useOturum();
  const benId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const onPlanda = useOnPlanda();
  const altBosluk = useSafeAreaInsets().bottom;

  const [asama, setAsama] = useState<Asama>({ tur: 'yukleniyor' });
  const [ozet, setOzet] = useState<SohbetOzeti | null>(null);
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([]);
  const [dahaVar, setDahaVar] = useState(false);
  const [eskiYukleniyor, setEskiYukleniyor] = useState(false);
  const [bantIslemde, setBantIslemde] = useState(false);
  const [bantHatasi, setBantHatasi] = useState<string | null>(null);
  const [davetIslemde, setDavetIslemde] = useState<string | null>(null);
  const [davetHatasi, setDavetHatasi] = useState<{ id: string; metin: string } | null>(null);
  const [metin, setMetin] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [gonderHatasi, setGonderHatasi] = useState<string | null>(null);
  /* Klavye kaçınması: ekran içeriğinin penceredeki üst kenarı (başlık yüksekliği). */
  const [ustKenar, setUstKenar] = useState(0);
  const kok = useRef<ComponentRef<typeof View>>(null);

  /* Olay işleyicileri güncel değerleri ref'ten okuyor (kanal odak başına bir kez kuruluyor). */
  const guncel = useRef({ ozet, benId });
  guncel.current = { ozet, benId };

  /* ------------------------------------------------ yükleme */
  const yukle = useCallback(() => {
    if (!sohbetId) {
      setAsama({ tur: 'yok' });
      return;
    }
    setAsama({ tur: 'yukleniyor' });
    Promise.all([sohbetOzetiGetir(sohbetId), mesajlariGetir(sohbetId)]).then(
      ([o, ilk]) => {
        if (!o) {
          setAsama({ tur: 'yok' });
          return;
        }
        setOzet(o);
        setMesajlar(ilk);
        setDahaVar(ilk.length === MESAJ_SAYFASI);
        setAsama({ tur: 'hazir' });
      },
      (e) => setAsama({ tur: 'hata', hata: e instanceof MesajHatasi && e.kod === 'baglanti' ? 'baglanti' : hataTuru(e) }),
    );
  }, [sohbetId]);

  /* Oturum gelince bir kez; yeniden deneme düğmesi yukle()'yi doğrudan çağırır. */
  useEffect(() => {
    if (benId) yukle();
  }, [benId, yukle]);

  /** Dönüşte son sayfa ve özet yerinde tazelenir; hata sessiz (ekrandaki kalır). */
  const tazele = useCallback(() => {
    Promise.all([mesajlariGetir(sohbetId), sohbetOzetiGetir(sohbetId)]).then(
      ([yeni, o]) => {
        setMesajlar((l) => birlestir(l, yeni));
        if (o) setOzet(o);
      },
      () => undefined,
    );
  }, [sohbetId]);

  const ozetiTazele = useCallback(() => {
    sohbetOzetiGetir(sohbetId).then(
      (o) => o && setOzet(o),
      () => undefined,
    );
  }, [sohbetId]);

  /* ------------------------------------------------ odak: okundu + anlık gelme */
  const hazir = asama.tur === 'hazir';
  const ilkOdak = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (!hazir || !onPlanda) return;
      if (ilkOdak.current) ilkOdak.current = false;
      else tazele();
      void okunduIsaretle(sohbetId);
      const kapat = sohbetiDinle(sohbetId, {
        mesaj: (m) => {
          setMesajlar((l) => birlestir(l, [m]));
          if (m.gonderen !== guncel.current.benId) {
            void okunduIsaretle(sohbetId);
            /* Başlattığım istekte karşı taraf yanıt verdiyse istek kabul edildi. */
            if (guncel.current.ozet?.durum === 'istek') ozetiTazele();
          }
        },
        /* Satır değişti (görüşme daveti yanıtlandı): yalnız ekrandaysa yerinde güncelle. */
        guncelleme: (m) => setMesajlar((l) => (l.some((x) => x.id === m.id) ? birlestir(l, [m]) : l)),
        /* Okuma: yalnız karşı tarafın ve yalnız AÇIK sohbette. */
        okuma: (profilId, an) => {
          if (profilId !== guncel.current.ozet?.karsiId) return;
          setOzet((o) => (o && o.durum === 'acik' ? { ...o, karsiOkunduAni: an } : o));
        },
      });
      return () => kapat();
    }, [hazir, onPlanda, sohbetId, tazele, ozetiTazele]),
  );

  /* ------------------------------------------------ eski sayfa */
  const eskileriYukle = async () => {
    if (!dahaVar || eskiYukleniyor || mesajlar.length === 0) return;
    setEskiYukleniyor(true);
    try {
      /* Ham damga: kırpılmış damga aynı milisaniyedeki eski mesajı atlardı. */
      const eskiler = await mesajlariGetir(sohbetId, mesajlar[0].olusturmaAni);
      setMesajlar((l) => birlestir(eskiler, l));
      setDahaVar(eskiler.length === MESAJ_SAYFASI);
    } catch {
      /* Görünen mesajlar yerinde; bir sonraki kaydırmada yeniden denenir. */
    } finally {
      setEskiYukleniyor(false);
    }
  };

  /* ------------------------------------------------ gönderim */
  const gonder = async () => {
    if (!ozet || gonderiliyor || metin.trim().length === 0) return;
    setGonderiliyor(true);
    setGonderHatasi(null);
    try {
      const m = await mesajGonder(ozet.karsiId, metin);
      setMesajlar((l) => birlestir(l, [m]));
      setMetin('');
      /* Durum değişmiş olabilir: yanıt isteği kabul etti. */
      ozetiTazele();
    } catch (e) {
      setGonderHatasi(cumle(e, 'Mesaj gönderilemedi. Yeniden deneyebilirsin.'));
    } finally {
      setGonderiliyor(false);
    }
  };

  /* ------------------------------------------------ istek bandı */
  const kabulEt = async () => {
    if (bantIslemde) return;
    setBantIslemde(true);
    setBantHatasi(null);
    try {
      await istegiKabulEt(sohbetId);
      ozetiTazele();
    } catch (e) {
      setBantHatasi(cumle(e, 'İstek kabul edilemedi. Yeniden deneyebilirsin.'));
    } finally {
      setBantIslemde(false);
    }
  };

  const sil = async () => {
    if (bantIslemde) return;
    setBantIslemde(true);
    setBantHatasi(null);
    try {
      await istegiSil(sohbetId);
      if (router.canGoBack()) router.back();
      else router.navigate({ pathname: '/mesajlar', params: { kutu: 'istekler' } });
    } catch (e) {
      setBantHatasi(cumle(e, 'İstek silinemedi. Yeniden deneyebilirsin.'));
      setBantIslemde(false);
    }
  };

  /*
    Silme onayı: ada ek eklenmiyor (web'deki gerekçe: Türkçe ek adın son
    hecesine göre değişiyor, yanlış ek üretiyordu). Cümle adsız.
  */
  const silOnayi = () =>
    Alert.alert('İsteği sil', 'İstek ve mesajları silinsin mi? Karşı tarafa bildirim gitmez.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => void sil() },
    ]);

  /* ------------------------------------------------ görüşme daveti */
  const davetiYanitla = async (mesajId: string, kabul: boolean) => {
    if (davetIslemde) return;
    setDavetIslemde(mesajId);
    setDavetHatasi(null);
    try {
      const m = await gorusmeDavetineYanit(mesajId, kabul);
      setMesajlar((l) => birlestir(l, [m]));
      /* Kabul istek sohbetini açıyor; bant kalksın. */
      ozetiTazele();
    } catch (e) {
      setDavetHatasi({ id: mesajId, metin: cumle(e, 'Yanıt kaydedilemedi. Yeniden deneyebilirsin.') });
    } finally {
      setDavetIslemde(null);
    }
  };

  /* ------------------------------------------------ çizim */
  const ad = ozet ? (karsiAdi(ozet) ?? 'Bu profil şu anda görüntülenemiyor') : 'Sohbet';

  if (oturum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Sohbet')} />
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }

  if (oturum.durum === 'misafir') {
    return (
      <ScrollView contentContainerStyle={s.bilgiSayfa}>
        <Stack.Screen options={BASLIK('Sohbet')} />
        <Text style={yazi.govde}>Mesajlarını görmek için giriş yap.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </ScrollView>
    );
  }

  if (asama.tur === 'yukleniyor') {
    return (
      <View style={s.sayfa} accessible accessibilityLabel="Yükleniyor">
        <Stack.Screen options={BASLIK('Sohbet')} />
        <View style={s.iskelet}>
          <View style={[s.iskeletBalon, { width: '66%' }]} />
          <View style={[s.iskeletBalon, { width: '50%', alignSelf: 'flex-end' }]} />
        </View>
      </View>
    );
  }

  if (asama.tur === 'hata') {
    return (
      <View style={s.sayfa}>
        <Stack.Screen options={BASLIK('Sohbet')} />
        <BaglantiHatasi tur={asama.hata} onTekrar={yukle} sunucuMetni="Sohbet açılamadı." />
      </View>
    );
  }

  if (asama.tur === 'yok' || !ozet) {
    return (
      <ScrollView contentContainerStyle={s.bilgiSayfa}>
        <Stack.Screen options={BASLIK('Sohbet')} />
        <Text style={yazi.bolumBasligi}>Sohbet bulunamadı</Text>
        <Text style={yazi.ikincil}>Bu sohbet artık yok ya da sana açık değil.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.dismissTo('/mesajlar')} style={s.ikinciDugme}>
          <Text style={s.ikinciDugmeMetni}>Mesajlara dön</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const aliciyimIstekte = ozet.durum === 'istek' && !ozet.benBaslattim;
  const baslatanimIstekte = ozet.durum === 'istek' && ozet.benBaslattim;
  const gonderdigim = mesajlar.filter((m) => m.gonderen === benId).length;
  const kalanHak = istekHakki(gonderdigim, ISTEK_MESAJ_SINIRI);
  const kutuKapali =
    baslatanimIstekte && kalanHak === 0
      ? `İsteğin kabul edilene kadar başka mesaj gönderemezsin (en çok ${ISTEK_MESAJ_SINIRI} mesaj).`
      : null;
  const sonKendi = [...mesajlar].reverse().find((m) => m.gonderen === benId) ?? null;
  const goruldu =
    ozet.durum === 'acik' && sonKendi ? gorulduMu(anDamgasi(sonKendi.olusturmaAni), ozet.karsiOkunduAni ? anDamgasi(ozet.karsiOkunduAni) : null) : false;
  /* Ters liste: en yeni altta; FlatList inverted ile klavye ve yeni mesajda alt sabit kalır. */
  const ters = [...mesajlar].reverse();
  const kalan = kalanKarakter(metin, MESAJ_EN_UZUN);
  const bos = metin.trim().length === 0;

  return (
    <View
      ref={kok}
      style={s.sayfa}
      onLayout={() => kok.current?.measureInWindow((_x: number, y: number) => setUstKenar(y))}
    >
      <Stack.Screen
        options={{
          ...BASLIK(ad),
          headerTitle: () => (
            <View style={s.baslik} accessible accessibilityRole="header" accessibilityLabel={ozet.karsiResmiMi ? `${ad}, resmî hesap` : ad}>
              <KarsiGorseli ad={karsiAdi(ozet) ?? '?'} logo={ozet.karsiLogoAdresi} yol={ozet.karsiAvatarYolu} boyut={36} />
              <View style={s.baslikMetinleri}>
                <View style={s.baslikAdi}>
                  <Text style={s.baslikMetni} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    {ad}
                  </Text>
                  {ozet.karsiResmiMi ? <Ionicons name="checkmark-circle" size={14} color={renk.vurgu} /> : null}
                </View>
                {/* Görünen ad yoksa ad zaten @kullanıcı adı; iki kez yazılmaz. */}
                {ozet.karsiGorunenAd && ozet.karsiKullaniciAdi ? (
                  <Text style={s.baslikAlt} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    @{ozet.karsiKullaniciAdi}
                  </Text>
                ) : null}
              </View>
            </View>
          ),
        }}
      />
      <KeyboardAvoidingView style={s.sayfa} behavior="padding" keyboardVerticalOffset={ustKenar}>
        {aliciyimIstekte ? (
          <View style={s.bant} accessibilityLabel="Mesaj isteği">
            <Text style={yazi.govde}>
              <Text style={s.kalin}>{ad}</Text> sana mesaj göndermek istiyor. Kabul edersen sohbet açılır; o da mesajını
              gördüğünü bilir. Yanıt yazarsan da istek kabul edilmiş olur.
            </Text>
            <View style={s.dugmeSatiri}>
              <Pressable
                accessibilityRole="button"
                disabled={bantIslemde}
                onPress={() => void kabulEt()}
                style={({ pressed }) => [s.kucukAna, (pressed || bantIslemde) && s.basili]}
              >
                <Text style={s.kucukAnaMetni}>Kabul et</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={bantIslemde}
                onPress={silOnayi}
                style={({ pressed }) => [s.kucukIkinci, (pressed || bantIslemde) && s.basili]}
              >
                <Text style={s.kucukIkinciMetni}>Sil</Text>
              </Pressable>
            </View>
            {bantHatasi ? (
              <Text style={s.hata} accessibilityLiveRegion="polite">
                {bantHatasi}
              </Text>
            ) : null}
          </View>
        ) : null}
        {baslatanimIstekte ? (
          <Text style={[yazi.ikincil, s.bilgiBandi]} accessibilityLiveRegion="polite">
            Mesaj isteğin iletildi. Kabul edilene kadar en çok {ISTEK_MESAJ_SINIRI} mesaj gönderebilirsin
            {kalanHak > 0 ? ` (${kalanHak} hakkın kaldı).` : '.'}
          </Text>
        ) : null}

        {mesajlar.length === 0 ? (
          <View style={s.bosAlan}>
            <Text style={[yazi.ikincil, s.ortali]}>Bu sohbette henüz mesaj yok.</Text>
          </View>
        ) : (
          <FlatList
            inverted
            data={ters}
            keyExtractor={(m) => m.id}
            contentContainerStyle={s.liste}
            accessibilityLabel={`${ad} ile mesajlar`}
            onEndReached={() => void eskileriYukle()}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              eskiYukleniyor ? <Text style={[yazi.kucuk, s.ortali, s.eskiNotu]}>Eski mesajlar yükleniyor…</Text> : undefined
            }
            keyboardShouldPersistTaps="handled"
            renderItem={({ item: m, index }) => {
              const daha = ters[index + 1];
              const ayrac = !daha || !ayniGunMu(anDamgasi(daha.olusturmaAni), anDamgasi(m.olusturmaAni));
              return (
                <View>
                  {ayrac ? <Text style={s.gunAyraci}>{gunAyraci(anDamgasi(m.olusturmaAni))}</Text> : null}
                  <Balon
                    mesaj={m}
                    benim={m.gonderen === benId}
                    islemde={davetIslemde === m.id}
                    hata={davetHatasi?.id === m.id ? davetHatasi.metin : null}
                    onYanit={(kabul) => void davetiYanitla(m.id, kabul)}
                  />
                  {goruldu && sonKendi?.id === m.id ? <Text style={s.goruldu}>Görüldü</Text> : null}
                </View>
              );
            }}
          />
        )}

        {/* ------------------------------------------ yazma kutusu */}
        <View style={[s.yazma, { paddingBottom: bosluk.s + altBosluk }]}>
          {kutuKapali ? (
            <Text style={yazi.ikincil} accessibilityLiveRegion="polite">
              {kutuKapali}
            </Text>
          ) : (
            <>
              {gonderHatasi ? (
                <Text style={s.hata} accessibilityLiveRegion="polite">
                  {gonderHatasi}
                </Text>
              ) : null}
              <View style={s.yazmaSatiri}>
                <TextInput
                  value={metin}
                  onChangeText={setMetin}
                  multiline
                  maxLength={MESAJ_EN_UZUN}
                  editable={!gonderiliyor}
                  placeholder="Mesaj yaz…"
                  placeholderTextColor={renk.soluk}
                  accessibilityLabel="Mesaj"
                  style={s.girdi}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={gonderiliyor ? 'Gönderiliyor' : 'Gönder'}
                  accessibilityState={{ disabled: gonderiliyor || bos, busy: gonderiliyor }}
                  disabled={gonderiliyor || bos}
                  onPress={() => void gonder()}
                  style={({ pressed }) => [s.gonder, (gonderiliyor || bos) && s.gonderKapali, pressed && s.basili]}
                >
                  {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Ionicons name="send" size={20} color={renk.vurguMetin} />}
                </Pressable>
              </View>
              {kalan !== null ? (
                <Text style={[s.kalan, kalan < 50 && s.kalanAz]} accessibilityLiveRegion="polite">
                  {kalan} karakter kaldı
                </Text>
              ) : null}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

/*
  Balon: benimkiler sağda mavi, karşınınkiler solda gri. Görüşme
  davetinde başlık, ilana bağlantı ve durum; alıcıya bekleyen davette
  Kabul et / Reddet (yanıt sunucuda, gorusme_davetine_yanit).
*/
function Balon({
  mesaj: m,
  benim,
  islemde,
  hata,
  onYanit,
}: {
  mesaj: Mesaj;
  benim: boolean;
  islemde: boolean;
  hata: string | null;
  onYanit: (kabul: boolean) => void;
}) {
  const davet = Boolean(m.davetDurumu);
  const durumMetni =
    m.davetDurumu && (m.davetDurumu !== 'bekliyor' || benim)
      ? m.davetDurumu === 'kabul'
        ? 'Davet kabul edildi'
        : m.davetDurumu === 'red'
          ? 'Davet reddedildi'
          : 'Yanıt bekleniyor'
      : null;
  const ikincilRenk = benim ? s.benimIkincil : s.karsiIkincil;
  return (
    <View style={[s.balonSatiri, benim ? s.sag : s.sol]}>
      <View style={[s.balon, benim ? s.balonBenim : s.balonKarsi]}>
        {davet ? <Text style={[s.davetBasligi, benim ? s.benimMetin : s.davetBasligiKarsi]}>Görüşme daveti</Text> : null}
        <Text style={[s.balonMetni, benim ? s.benimMetin : null]} selectable>
          {m.metin}
        </Text>
        {davet && m.davetIlanId ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: m.davetIlanId as string } })}
            style={({ pressed }) => [s.ilanBaglantisi, pressed && s.basili]}
          >
            <Text style={[s.ilanBaglantisiMetni, benim ? s.benimMetin : null]}>İlanı gör</Text>
            <Ionicons name="chevron-forward" size={16} color={benim ? renk.vurguMetin : renk.vurgu} accessibilityElementsHidden importantForAccessibility="no" />
          </Pressable>
        ) : null}
        {m.davetDurumu === 'bekliyor' && !benim ? (
          <View style={s.dugmeSatiri}>
            <Pressable
              accessibilityRole="button"
              disabled={islemde}
              onPress={() => onYanit(true)}
              style={({ pressed }) => [s.kucukAna, (pressed || islemde) && s.basili]}
            >
              <Text style={s.kucukAnaMetni}>Kabul et</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={islemde}
              onPress={() => onYanit(false)}
              style={({ pressed }) => [s.kucukIkinci, (pressed || islemde) && s.basili]}
            >
              <Text style={s.kucukIkinciMetni}>Reddet</Text>
            </Pressable>
          </View>
        ) : null}
        {durumMetni ? <Text style={[s.davetDurumu, ikincilRenk]}>{durumMetni}</Text> : null}
        {hata ? (
          <Text style={s.hata} accessibilityLiveRegion="polite">
            {hata}
          </Text>
        ) : null}
        <Text style={[s.saat, ikincilRenk]}>{saatMetni(anDamgasi(m.olusturmaAni))}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.yuzey },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  bilgiSayfa: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
  iskelet: { padding: bosluk.l, gap: bosluk.m },
  iskeletBalon: { height: 40, borderRadius: kose.l, backgroundColor: renk.iskelet },
  baslik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s, maxWidth: 260 },
  baslikMetinleri: { flexShrink: 1, minWidth: 0 },
  baslikAdi: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  baslikMetni: { flexShrink: 1, fontSize: 14, lineHeight: 18, fontWeight: '800', color: renk.metin },
  baslikAlt: { fontSize: 12, lineHeight: 16, color: renk.ikincil },
  bant: { backgroundColor: renk.vurguZemin, padding: bosluk.l, gap: bosluk.m, borderBottomWidth: 1, borderBottomColor: renk.kenar },
  kalin: { fontWeight: '700' },
  bilgiBandi: { backgroundColor: renk.zemin, paddingHorizontal: bosluk.l, paddingVertical: bosluk.m, borderBottomWidth: 1, borderBottomColor: renk.kenar },
  dugmeSatiri: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s, marginTop: bosluk.xs },
  kucukAna: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.tam, backgroundColor: renk.vurgu, justifyContent: 'center' },
  kucukAnaMetni: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  kucukIkinci: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.tam, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, justifyContent: 'center' },
  kucukIkinciMetni: { color: renk.metin, fontSize: 15, fontWeight: '700' },
  basili: { opacity: 0.6 },
  hata: { color: '#B91C1C', fontSize: 14, marginTop: bosluk.xs },
  bosAlan: { flex: 1, justifyContent: 'center', padding: bosluk.xl },
  ortali: { textAlign: 'center' },
  liste: { paddingHorizontal: bosluk.m, paddingVertical: bosluk.l, gap: bosluk.xs },
  eskiNotu: { paddingVertical: bosluk.m },
  gunAyraci: { fontSize: 12, lineHeight: 16, color: renk.soluk, fontWeight: '600', textAlign: 'center', paddingVertical: bosluk.m },
  goruldu: { fontSize: 11, lineHeight: 14, color: renk.ikincil, fontWeight: '600', textAlign: 'right', paddingRight: bosluk.xs },
  balonSatiri: { flexDirection: 'row', marginVertical: 2 },
  sag: { justifyContent: 'flex-end' },
  sol: { justifyContent: 'flex-start' },
  balon: { maxWidth: '78%', borderRadius: kose.l, paddingHorizontal: bosluk.m + 2, paddingVertical: bosluk.s },
  balonBenim: { backgroundColor: renk.vurgu, borderBottomRightRadius: 6 },
  balonKarsi: { backgroundColor: renk.gri, borderBottomLeftRadius: 6 },
  balonMetni: { fontSize: 15, lineHeight: 21, color: renk.metin },
  benimMetin: { color: renk.vurguMetin },
  benimIkincil: { color: renk.vurguMetin },
  karsiIkincil: { color: renk.ikincil },
  davetBasligi: { fontSize: 11, lineHeight: 14, fontWeight: '800', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: bosluk.xs },
  davetBasligiKarsi: { color: renk.vurguKoyu },
  ilanBaglantisi: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start' },
  ilanBaglantisiMetni: { fontSize: 15, fontWeight: '700', color: renk.vurgu, textDecorationLine: 'underline' },
  davetDurumu: { fontSize: 13, fontWeight: '600', marginTop: bosluk.xs },
  saat: { fontSize: 11, lineHeight: 14, textAlign: 'right', marginTop: 2 },
  yazma: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, paddingHorizontal: bosluk.m, paddingTop: 10 },
  yazmaSatiri: { flexDirection: 'row', alignItems: 'flex-end', gap: bosluk.s },
  girdi: {
    flex: 1, minHeight: 44, maxHeight: 140, borderRadius: 24, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.zemin,
    paddingHorizontal: bosluk.l, paddingTop: 11, paddingBottom: 11, fontSize: 15, lineHeight: 21, color: renk.metin,
  },
  gonder: { width: 44, height: 44, borderRadius: 22, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  gonderKapali: { opacity: 0.4 },
  kalan: { ...yazi.kucuk, color: renk.ikincil, textAlign: 'right', marginTop: bosluk.xs },
  kalanAz: { color: '#B91C1C', fontWeight: '700' },
});
