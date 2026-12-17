import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import type { StudentProfile } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import { tamProfilOku } from '../../src/veri/profil';
import {
  ayEtiketi,
  ayniAy,
  aySecenekleri,
  CALISMA_SEKLI_SECENEKLERI,
  cokluSecimCevir,
  etiketBul,
  isDegistiMi,
  isGovdesi,
  isTercihiOku,
  IS_TURU_SECENEKLERI,
  KAYIT_HATASI,
  POZISYON_EN_UZUN,
  POZISYON_SINIRI,
  pozisyonCikar,
  pozisyonEkle,
  stajDegistiMi,
  stajGovdesi,
  stajTercihiOku,
  STAJ_SURESI_SECENEKLERI,
  STAJ_TURU_SECENEKLERI,
  tercihleriKaydet,
  type IsTercihi,
  type PozisyonSorunu,
  type Secenek,
  type StajTercihi,
  type TercihTuru,
} from '../../src/veri/tercihler';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  STAJ / İŞ TERCİHLERİ (mobil, 14 Aralık 2026) — tek dinamik ekran,
  /tercihler/staj ve /tercihler/is. İki ayrı dosya yerine tek dosya:
  durumlar (yükleniyor, yok, hata), kaydet çubuğu, çıkış onayı ve seçim
  penceresi iki tarafta birebir aynı; yalnız alan kartları ayrışıyor.

  Web'in tercih formuyla aynı sütunlar ve aynı gövde (veri/tercihler.ts
  başlığı: RLS, sütun yetkisi, kısıtlar, tetikleyiciler). Şehir alanı ve
  staj tarafında pozisyon YOK: veride karşılıkları yok (referans
  görseldeki örnek alanlar çizilmedi).

  Yetki: yalnız oturum sahibinin kendi student_profiles satırı okunur ve
  yazılır. Satır yoksa (şirket hesabı) form çizilmez, nedeni yazılır.
  Arayış kapalıyken de düzenlenebilir; tercihler şirkete yalnız arayış
  açıkken gider (arayan_ogrenciler), bu yüzden ekran bunu açıkça söyler.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; mesaj: string } | { durum: 'veri'; profil: StudentProfile | null };

export default function TercihEkrani() {
  const { tur: ham } = useLocalSearchParams<{ tur?: string }>();
  const tur: TercihTuru | null = ham === 'staj' || ham === 'is' ? ham : null;
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [d, setD] = useState<Durum>({ durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    if (!kullaniciId) return;
    setD({ durum: 'yukleniyor' });
    tamProfilOku(kullaniciId).then(
      (profil) => setD({ durum: 'veri', profil }),
      (e) => setD({ durum: 'hata', mesaj: e instanceof Error ? e.message : 'Tercihlerin yüklenemedi.' }),
    );
  }, [kullaniciId]);
  useEffect(() => yukle(), [yukle]);

  const baslik = <Stack.Screen options={BASLIK(tur === 'is' ? 'İş Tercihleri' : tur === 'staj' ? 'Staj Tercihleri' : 'Tercihler')} />;
  const mesaj = (m: string, tekrar?: () => void) => (
    <View style={s.orta}>
      {baslik}
      <Text style={[yazi.govde, s.ortaMetin]}>{m}</Text>
      {tekrar ? (
        <Pressable accessibilityRole="button" onPress={tekrar} style={({ pressed }) => [s.tekrar, pressed && s.basili]}>
          <Text style={s.tekrarMetni}>Tekrar dene</Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (!tur) return mesaj('Bu sayfa bulunamadı.');
  if (oturum.durum === 'yukleniyor' || (kullaniciId && d.durum === 'yukleniyor')) {
    return (
      <View style={s.orta}>
        {baslik}
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }
  if (!kullaniciId) return mesaj('Tercihlerini düzenlemek için giriş yap.');
  if (d.durum === 'hata') return mesaj(d.mesaj, yukle);
  if (d.durum !== 'veri' || !d.profil) {
    return mesaj('Staj ve iş tercihleri öğrenci profilinde tutuluyor. Bu hesabın öğrenci profili yok.');
  }
  return tur === 'staj' ? (
    <Form
      key="staj"
      kullaniciId={kullaniciId}
      baslik={baslik}
      tur="staj"
      acik={d.profil.stajArayan === true}
      ilk={stajTercihiOku(d.profil)}
      degistiMi={stajDegistiMi}
      govde={stajGovdesi}
      alanlar={(t, set, ac) => <StajAlanlari t={t} set={set} ac={ac} />}
    />
  ) : (
    <Form
      key="is"
      kullaniciId={kullaniciId}
      baslik={baslik}
      tur="is"
      acik={d.profil.isArayan === true}
      ilk={isTercihiOku(d.profil)}
      degistiMi={isDegistiMi}
      govde={isGovdesi}
      alanlar={(t, set, ac) => <IsAlanlari t={t} set={set} ac={ac} />}
    />
  );
}

/* ------------------------------------------------------------------ */
/* ORTAK FORM: kaydet çubuğu, çıkış onayı, seçim penceresi              */
/* ------------------------------------------------------------------ */

type Pencere = { baslik: string; secenekler: Secenek[]; secili: (id: string) => boolean; sec: (id: string | null) => void };
type PencereAc = (p: Pencere) => void;
/* "Belirtilmedi" satırının kimliği: sözlükte böyle bir değer yok, sunucuya null gider. */
const BELIRTILMEDI = '';

function Form<T extends StajTercihi | IsTercihi>(p: {
  kullaniciId: string;
  baslik: ReactNode;
  tur: TercihTuru;
  acik: boolean;
  ilk: T;
  degistiMi: (ilk: T, simdi: T) => boolean;
  govde: (t: T) => Parameters<typeof tercihleriKaydet>[1];
  alanlar: (t: T, set: (y: Partial<T>) => void, ac: PencereAc) => ReactNode;
}) {
  const alt = useSafeAreaInsets().bottom;
  const [kayitli, setKayitli] = useState<T>(p.ilk);
  const [t, setT] = useState<T>(p.ilk);
  const [durum, setDurum] = useState<'bos' | 'kaydediliyor' | 'kaydedildi'>('bos');
  const [hata, setHata] = useState<string | null>(null);
  const [pencere, setPencere] = useState<Pencere | null>(null);
  const degisti = p.degistiMi(kayitli, t);
  const set = useCallback((y: Partial<T>) => {
    setT((x) => ({ ...x, ...y }));
    setHata(null);
  }, []);

  /*
    KAYDEDİLMEMİŞ DEĞİŞİKLİKLE ÇIKIŞ: geri oku, Android geri tuşu ve iOS
    kaydırması aynı yoldan (usePreventRemove) onaya düşer. "Çık" seçilince
    repeat engeli kaldırıp bekleyen geri dönüşü yeniden gönderiyor;
    `birak` aynı anda true olur ki hook'un girdisi engelle uyumlu kalsın
    (expo-router'ın geliştirme uyarısı tam bu ayrışmayı yakalıyor).
  */
  const [birak, setBirak] = useState(false);
  usePreventRemove(degisti && !birak && durum !== 'kaydedildi', ({ repeat }) => {
    Alert.alert('Değişiklikler kaydedilmedi', 'Çıkarsan yaptığın değişiklikler kaybolur.', [
      { text: 'Düzenlemeye devam et', style: 'cancel' },
      {
        text: 'Çık',
        style: 'destructive',
        onPress: () => {
          setBirak(true);
          repeat();
        },
      },
    ]);
  });

  /* Başarıda kısa onay, sonra geri: Profil odağa dönünce satırı yeniden okur. */
  useEffect(() => {
    if (durum !== 'kaydedildi') return;
    AccessibilityInfo.announceForAccessibility('Tercihlerin kaydedildi.');
    const z = setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/profil')), 700);
    return () => clearTimeout(z);
  }, [durum]);

  const kaydet = async () => {
    if (!degisti || durum !== 'bos') return;
    setDurum('kaydediliyor');
    setHata(null);
    try {
      await tercihleriKaydet(p.kullaniciId, p.govde(t));
      setKayitli(t);
      setDurum('kaydedildi');
    } catch {
      /* Değerler ekranda aynen kalır; öğrenci yeniden deneyebilir. */
      setHata(KAYIT_HATASI);
      setDurum('bos');
    }
  };

  /* Klavye kaçınması: sohbet ekranıyla aynı yol — içeriğin penceredeki üst kenarı (başlık yüksekliği). */
  const [ustKenar, setUstKenar] = useState(0);
  const kok = useRef<ComponentRef<typeof View>>(null);
  const kapali = !degisti || durum !== 'bos';

  return (
    <View ref={kok} style={s.sayfa} onLayout={() => kok.current?.measureInWindow((_x: number, y: number) => setUstKenar(y))}>
      {p.baslik}
      <KeyboardAvoidingView style={s.sayfa} behavior="padding" keyboardVerticalOffset={ustKenar}>
        <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
          <View style={s.giris}>
            <Ionicons name={p.tur === 'staj' ? 'school-outline' : 'briefcase-outline'} size={22} color={renk.vurgu} />
            <Text style={[yazi.ikincil, s.esnek]}>
              {p.tur === 'staj'
                ? 'Staj tercihlerin, staj arayan öğrencileri inceleyen doğrulanmış şirketlere gösterilir. Hepsi isteğe bağlı.'
                : 'İş tercihlerin, iş arayan öğrencileri inceleyen doğrulanmış şirketlere gösterilir. Hepsi isteğe bağlı.'}
            </Text>
          </View>
          {!p.acik ? (
            <Text style={[yazi.ikincil, s.not]}>
              {p.tur === 'staj' ? 'Staj' : 'İş'} arayışın şu an kapalı. Tercihlerin kaydedilir ama şirketler onları yalnız arayışın açıkken görür.
            </Text>
          ) : null}
          {p.alanlar(t, set, setPencere)}
        </ScrollView>
        <View style={[s.cubuk, { paddingBottom: bosluk.m + alt }]}>
          {hata ? (
            <Text style={s.hata} accessibilityLiveRegion="polite">
              {hata}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={durum === 'kaydedildi' ? 'Kaydedildi' : 'Tercihleri Kaydet'}
            accessibilityState={{ disabled: kapali, busy: durum === 'kaydediliyor' }}
            disabled={kapali}
            onPress={() => void kaydet()}
            style={({ pressed }) => [s.kaydet, !degisti && durum === 'bos' && s.kaydetKapali, pressed && s.basili]}
          >
            {durum === 'kaydediliyor' ? (
              <ActivityIndicator color={renk.vurguMetin} />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color={!degisti && durum === 'bos' ? renk.ikincil : renk.vurguMetin} />
                <Text style={[s.kaydetMetni, !degisti && durum === 'bos' && s.kaydetMetniKapali]}>
                  {durum === 'kaydedildi' ? 'Kaydedildi' : 'Tercihleri Kaydet'}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <SecimPenceresi pencere={pencere} kapat={() => setPencere(null)} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* ALANLAR                                                              */
/* ------------------------------------------------------------------ */

const FARK_ETMEZ = { id: BELIRTILMEDI, etiket: 'Fark etmez' };

function StajAlanlari({ t, set, ac }: { t: StajTercihi; set: (y: Partial<StajTercihi>) => void; ac: PencereAc }) {
  return (
    <>
      <AlanKarti simge="ribbon-outline" baslik="Staj türü">
        <Cipler
          tekli
          secenekler={[...STAJ_TURU_SECENEKLERI, FARK_ETMEZ]}
          secili={(id) => (id === BELIRTILMEDI ? t.stajTuru == null : t.stajTuru === id)}
          degistir={(id) => set({ stajTuru: id === BELIRTILMEDI ? null : id })}
        />
      </AlanKarti>
      <AlanKarti simge="calendar-outline" baslik="Başlangıç tarihi">
        <AySecici baslik="Staj başlangıcı" deger={t.stajBaslangic} sec={(v) => set({ stajBaslangic: v })} ac={ac} />
      </AlanKarti>
      <AlanKarti simge="time-outline" baslik="Süre">
        <SeciciSatiri
          etiket="Staj süresi"
          deger={etiketBul(STAJ_SURESI_SECENEKLERI, t.stajSuresi)}
          ac={() =>
            ac({
              baslik: 'Staj süresi',
              secenekler: [{ id: BELIRTILMEDI, etiket: 'Belirtilmedi' }, ...STAJ_SURESI_SECENEKLERI],
              secili: (id) => (id === BELIRTILMEDI ? t.stajSuresi == null : t.stajSuresi === id),
              sec: (id) => set({ stajSuresi: id || null }),
            })
          }
        />
      </AlanKarti>
      <AlanKarti simge="business-outline" baslik="Çalışma şekli">
        <Cipler
          secenekler={CALISMA_SEKLI_SECENEKLERI}
          secili={(id) => t.stajCalismaSekli.includes(id)}
          degistir={(id) => set({ stajCalismaSekli: cokluSecimCevir(t.stajCalismaSekli, id, CALISMA_SEKLI_SECENEKLERI) })}
        />
      </AlanKarti>
    </>
  );
}

function IsAlanlari({ t, set, ac }: { t: IsTercihi; set: (y: Partial<IsTercihi>) => void; ac: PencereAc }) {
  return (
    <>
      <AlanKarti simge="briefcase-outline" baslik="İş türü">
        <Cipler
          secenekler={IS_TURU_SECENEKLERI}
          secili={(id) => t.isTuru.includes(id)}
          degistir={(id) => set({ isTuru: cokluSecimCevir(t.isTuru, id, IS_TURU_SECENEKLERI) })}
        />
      </AlanKarti>
      <AlanKarti simge="pricetags-outline" baslik="İlgilendiğin pozisyonlar">
        <Pozisyonlar liste={t.isPozisyonlari} degistir={(liste) => set({ isPozisyonlari: liste })} />
      </AlanKarti>
      <AlanKarti simge="calendar-outline" baslik="Başlangıç tarihi">
        <AySecici baslik="İş başlangıcı" deger={t.isBaslangic} sec={(v) => set({ isBaslangic: v })} ac={ac} />
      </AlanKarti>
      <AlanKarti simge="business-outline" baslik="Çalışma şekli">
        <Cipler
          secenekler={CALISMA_SEKLI_SECENEKLERI}
          secili={(id) => t.isCalismaSekli.includes(id)}
          degistir={(id) => set({ isCalismaSekli: cokluSecimCevir(t.isCalismaSekli, id, CALISMA_SEKLI_SECENEKLERI) })}
        />
      </AlanKarti>
    </>
  );
}

/* Beyaz yuvarlak kart: solda çizgi simge (dekoratif), yanında başlık, altında içerik. */
function AlanKarti({ simge, baslik, children }: { simge: SimgeAdi; baslik: string; children: ReactNode }) {
  return (
    <View style={s.kart}>
      <View style={s.kartUst}>
        <Ionicons name={simge} size={20} color={renk.vurgu} importantForAccessibility="no" accessibilityElementsHidden />
        <Text style={yazi.kartBasligi} accessibilityRole="header">
          {baslik}
        </Text>
      </View>
      {children}
    </View>
  );
}

/*
  Seçim çipleri: tekli (radyo) ya da çoklu (onay kutusu). Seçili çip dolu
  mavi ve ✓; durum yalnız renkte değil, simgede ve erişilebilirlik
  durumunda da. flexWrap: 360 dp'de "Zorunlu staj · Gönüllü staj · Fark
  etmez" tek satıra sığmazsa alt satıra kırılır (sabit genişlik yok).
*/
function Cipler(p: { secenekler: readonly Secenek[]; secili: (id: string) => boolean; degistir: (id: string) => void; tekli?: boolean }) {
  return (
    <View style={s.cipler} accessibilityRole={p.tekli ? 'radiogroup' : undefined}>
      {p.secenekler.map((x) => {
        const secili = p.secili(x.id);
        return (
          <Pressable
            key={x.id || 'bos'}
            accessibilityRole={p.tekli ? 'radio' : 'checkbox'}
            accessibilityLabel={x.etiket}
            accessibilityState={{ checked: secili }}
            onPress={() => p.degistir(x.id)}
            style={({ pressed }) => [s.cip, secili && s.cipSecili, pressed && s.basili]}
          >
            {secili ? <Ionicons name="checkmark" size={16} color={renk.vurguMetin} /> : null}
            <Text style={[s.cipMetni, secili && s.cipMetniSecili]}>{x.etiket}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Açılır seçici satırı: değer ya da "Belirtilmedi", sağda aşağı ok; dokununca seçim penceresi. */
function SeciciSatiri({ etiket, deger, ac }: { etiket: string; deger: string | null; ac: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${etiket}: ${deger ?? 'Belirtilmedi'}`}
      accessibilityHint="Seçenekleri açar"
      onPress={ac}
      style={({ pressed }) => [s.secici, pressed && s.basili]}
    >
      <Text style={[s.seciciMetni, !deger && s.soluk]} numberOfLines={1}>
        {deger ?? 'Belirtilmedi'}
      </Text>
      <Ionicons name="chevron-down" size={20} color={renk.ikincil} />
    </Pressable>
  );
}

/*
  AY SEÇİCİ: liste o anki aydan 18 ay ileri. Kayıtlı değer listede yoksa
  (geçmiş bir ay ya da web'de girilmiş 15'i gibi bir gün) yine o ayın adı
  gösterilir ve değer dokunulmadıkça AYNEN gönderilir (veri/tercihler.ts).
*/
function AySecici({ baslik, deger, sec, ac }: { baslik: string; deger: string | null; sec: (v: string | null) => void; ac: PencereAc }) {
  const aylar = useMemo(() => aySecenekleri(), []);
  return (
    <SeciciSatiri
      etiket={baslik}
      deger={ayEtiketi(deger)}
      ac={() =>
        ac({
          baslik,
          secenekler: [{ id: BELIRTILMEDI, etiket: 'Belirtilmedi' }, ...aylar],
          secili: (id) => (id === BELIRTILMEDI ? !deger : ayniAy(id, deger)),
          sec: (id) => {
            /* Aynı ayı yeniden seçmek web'de girilmiş günü bozmasın. */
            if (id && ayniAy(id, deger)) return;
            sec(id || null);
          },
        })
      }
    />
  );
}

const SORUN_METNI: Record<Exclude<PozisyonSorunu, null>, string> = {
  bos: 'Bir pozisyon adı yaz.',
  cift: 'Bu pozisyon zaten listede.',
  sinir: `En çok ${POZISYON_SINIRI} pozisyon ekleyebilirsin.`,
};

/* Pozisyon çipleri × ile silinir; "+ Ekle" metin girişi. Sınır dolunca giriş ve Ekle kapanır. */
function Pozisyonlar({ liste, degistir }: { liste: string[]; degistir: (l: string[]) => void }) {
  const [girdi, setGirdi] = useState('');
  const [sorun, setSorun] = useState<PozisyonSorunu>(null);
  const dolu = liste.length >= POZISYON_SINIRI;
  const ekle = () => {
    const r = pozisyonEkle(liste, girdi);
    setSorun(r.sorun);
    if (r.sorun) return;
    degistir(r.liste);
    setGirdi('');
  };
  return (
    <View style={s.pozisyon}>
      {liste.length ? (
        <View style={s.cipler}>
          {liste.map((x, i) => (
            <View key={`${i}-${x}`} style={[s.cip, s.cipSecili, s.pozisyonCipi]}>
              <Text style={[s.cipMetni, s.cipMetniSecili, s.daralabilir]}>{x}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${x} pozisyonunu kaldır`}
                hitSlop={8}
                onPress={() => {
                  degistir(pozisyonCikar(liste, i));
                  setSorun(null);
                }}
                style={({ pressed }) => [s.sil, pressed && s.basili]}
              >
                <Ionicons name="close" size={16} color={renk.vurguMetin} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Text style={yazi.ikincil}>Henüz pozisyon eklemedin.</Text>
      )}
      <View style={s.ekleSatiri}>
        <TextInput
          value={girdi}
          onChangeText={(x) => {
            setGirdi(x);
            if (sorun) setSorun(null);
          }}
          onSubmitEditing={ekle}
          editable={!dolu}
          maxLength={POZISYON_EN_UZUN}
          placeholder={dolu ? 'Sınıra ulaştın' : 'Örn. Veri Analisti'}
          placeholderTextColor={renk.soluk}
          returnKeyType="done"
          blurOnSubmit={false}
          accessibilityLabel="Yeni pozisyon"
          style={[s.girdi, dolu && s.girdiKapali]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pozisyon ekle"
          accessibilityState={{ disabled: dolu }}
          disabled={dolu}
          onPress={ekle}
          style={({ pressed }) => [s.ekle, dolu && s.ekleKapali, pressed && s.basili]}
        >
          <Ionicons name="add" size={18} color={dolu ? renk.soluk : renk.vurgu} />
          <Text style={[s.ekleMetni, dolu && s.soluk]}>Ekle</Text>
        </Pressable>
      </View>
      <Text style={[s.kucuk, sorun && s.hata]} accessibilityLiveRegion="polite">
        {sorun ? SORUN_METNI[sorun] : `${liste.length}/${POZISYON_SINIRI} pozisyon`}
      </Text>
    </View>
  );
}

/* Paket yok: mevcut desen (PaylasimEylemleri) — Modal + perde; içinde FlatList. */
function SecimPenceresi({ pencere, kapat }: { pencere: Pencere | null; kapat: () => void }) {
  const alt = useSafeAreaInsets().bottom;
  return (
    <Modal visible={pencere !== null} transparent animationType="fade" onRequestClose={kapat}>
      <Pressable style={s.perde} onPress={kapat} accessibilityLabel="Seçimi kapat">
        <Pressable style={[s.tabaka, { paddingBottom: bosluk.m + alt }]} onPress={() => undefined}>
          <Text style={[yazi.bolumBasligi, s.tabakaBaslik]} accessibilityRole="header">
            {pencere?.baslik}
          </Text>
          <FlatList
            data={pencere?.secenekler ?? []}
            keyExtractor={(x) => x.id || 'bos'}
            renderItem={({ item }) => {
              const secili = pencere?.secili(item.id) === true;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: secili }}
                  onPress={() => {
                    pencere?.sec(item.id);
                    kapat();
                  }}
                  style={({ pressed }) => [s.satir, pressed && s.satirBasili]}
                >
                  <Text style={[yazi.govde, s.esnek, secili && s.satirSecili]}>{item.etiket}</Text>
                  {secili ? <Ionicons name="checkmark" size={20} color={renk.vurgu} /> : null}
                </Pressable>
              );
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const KIRMIZI = '#B91C1C';

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: bosluk.m, padding: bosluk.xl, backgroundColor: renk.zemin },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  tekrar: { minHeight: 44, justifyContent: 'center', borderRadius: kose.m, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.l },
  tekrarMetni: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xl },
  giris: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.m, backgroundColor: renk.vurguZemin, borderRadius: kose.m, padding: bosluk.m },
  esnek: { flex: 1, minWidth: 0 },
  not: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.m, color: renk.metin },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  kartUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  cip: {
    minHeight: 44,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: kose.tam,
    borderWidth: 1,
    borderColor: renk.kenar,
    backgroundColor: renk.yuzey,
    paddingHorizontal: bosluk.m,
  },
  cipSecili: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  cipMetni: { fontSize: 15, fontWeight: '600', color: renk.metin },
  cipMetniSecili: { color: renk.vurguMetin },
  pozisyonCipi: { paddingRight: bosluk.xs },
  daralabilir: { flexShrink: 1 },
  sil: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: kose.tam },
  secici: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    borderRadius: kose.m,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.m,
  },
  seciciMetni: { flex: 1, minWidth: 0, fontSize: 16, color: renk.metin },
  soluk: { color: renk.ikincil },
  pozisyon: { gap: bosluk.s },
  ekleSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  girdi: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
    paddingHorizontal: bosluk.m,
    fontSize: 16,
    color: renk.metin,
    backgroundColor: renk.yuzey,
  },
  girdiKapali: { backgroundColor: renk.zemin },
  ekle: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: kose.m, backgroundColor: renk.vurguZemin, paddingHorizontal: bosluk.m },
  ekleKapali: { backgroundColor: renk.zemin },
  ekleMetni: { fontSize: 15, fontWeight: '700', color: renk.vurgu },
  /* 13 dp ikincil: soluk renk beyazda 4.5:1'in altında (ArayisKarti'daki hesap). */
  kucuk: { fontSize: 13, lineHeight: 17, color: renk.ikincil },
  hata: { color: KIRMIZI, fontSize: 14, lineHeight: 19 },
  cubuk: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.kenar, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, gap: bosluk.s },
  kaydet: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bosluk.s, borderRadius: kose.m, backgroundColor: renk.vurgu },
  kaydetKapali: { backgroundColor: renk.iskelet },
  kaydetMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  kaydetMetniKapali: { color: renk.ikincil },
  /* Perde rengi PaylasimEylemleri'ndekiyle aynı; yeni renk eklenmedi. */
  perde: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(2,6,23,0.45)' },
  tabaka: { maxHeight: '75%', backgroundColor: renk.yuzey, borderTopLeftRadius: kose.l, borderTopRightRadius: kose.l, paddingTop: bosluk.l },
  tabakaBaslik: { paddingHorizontal: bosluk.l, paddingBottom: bosluk.s },
  satir: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: bosluk.s, paddingHorizontal: bosluk.l },
  satirBasili: { backgroundColor: renk.zemin },
  satirSecili: { color: renk.vurgu, fontWeight: '700' },
  basili: { opacity: 0.8 },
});
