import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { KisiEylemleri } from '../../src/bilesenler/KisiEylemleri';
import { KisiHakkinda, useOrtakKulupler } from '../../src/bilesenler/KisiHakkinda';
import { ProfilListesi } from '../../src/bilesenler/ProfilListesi';
import { FOTO, ProfilUstBlogu } from '../../src/bilesenler/ProfilParcalari';
import { ProfilSekmeleri } from '../../src/bilesenler/ProfilSekmeleri';
import type { SimgeAdi } from '../../src/bilesenler/Simge';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { bolumSinifMetni, GORUNTULENEMIYOR, kisiOkulu, kisiProfiliOku, ogrenciKimligiCizilir, type KisiProfili } from '../../src/veri/kisi';
import { katilmaMetni, paylasimlariGetir, profilSayaclariGetir, type ProfilSayaclari } from '../../src/veri/profil-ozeti';
import { ekranHataTuru, type AkisPaylasimi, type SosyalPaylasim } from '../../src/veri/topluluk';

/*
  BAŞKASININ PROFİLİ (mobil, 14 Aralık 2026) — topluluk
  akışında yazar adına dokununca açılır (PaylasimKarti).

  EYLEMLER (25 Aralık 2026, kullanıcı: "web nasılsa öyle"): bağlantı,
  mesaj ve engelle web'in ziyaretçi satırıyla aynı, ayrı bileşende
  (KisiEylemleri). 14 Aralık'taki "eylem yok" kararının yerine geçti;
  takip et web'de de yok. Bu dosya yalnız okur; sahibe özel hiçbir parça
  (düzenle, CV, arayış anahtarı) DOM'a girmez.

  NE GÖSTERİLİYOR (yalnız RLS'in verdiği herkese açık alanlar,
  veri/kisi.ts): foto ya da baş harf, ad, doğrulama tiki (yalnız
  resmi_mi), @kullanıcı adı, okul (sosyal_okullari), bölüm · sınıf,
  şehir, katılma; Paylaşım | Bağlantı | Takip sayaçları (aynı RPC, aynı
  bileşen); biyografi yalnız varsa, adın altında; Paylaşımlar (akış
  kartları) ve Medya (ızgara) sekmeleri. Şirket sayfası ve resmî hesapta
  öğrenci kimliği (okul, bölüm, sınıf) çizilmez (web kuralı).

  DÖRT DURUM AYRI: yükleniyor (iskelet), alınamadı (Tekrar dene),
  görüntülenemiyor (satır gelmedi: profil gizli, engel var ya da ad yok —
  üçü bilerek AYNI cümle, "böyle biri var mı" sızmasın), ve profil.
  Misafir: profiller yalnız giriş yapmış kullanıcıya açık (web kararı).

  Üst blok, sekmeler ve liste kendi profilindekiyle AYNI bileşenler.
  "Hakkında" web'in ziyaretçi sekmesi: şehir ve ortak kulüpler
  (KisiHakkinda). Kendi adresinde ve şirket sayfasında eylem ve
  Hakkında yok.
*/
type Sekme = 'liste' | 'medya' | 'hakkinda';
const SEKMELER: { ad: Sekme; metin: string; simge: SimgeAdi }[] = [
  { ad: 'liste', metin: 'Paylaşımlar', simge: 'edit' },
  { ad: 'medya', metin: 'Medya', simge: 'image' },
  { ad: 'hakkinda', metin: 'Hakkında', simge: 'info' },
];
const IKI_SEKME = SEKMELER.slice(0, 2);

type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'yok' } | { durum: 'veri'; profil: KisiProfili };
type PaylasimDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: SosyalPaylasim[] };

export default function KisiProfiliEkrani() {
  const { kullaniciAdi } = useLocalSearchParams<{ kullaniciAdi: string }>();
  const oturum = useOturum();
  const girisli = oturum.durum === 'giris';
  const ad = typeof kullaniciAdi === 'string' ? kullaniciAdi : '';

  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const yukle = useCallback(
    (cekme = false) => {
      if (!girisli) return;
      if (cekme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
      kisiProfiliOku(ad)
        .then(
          (p) => canli.current && setDurum(p ? { durum: 'veri', profil: p } : { durum: 'yok' }),
          (e) => canli.current && setDurum((d) => (cekme && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
        )
        .finally(() => canli.current && setYenileniyor(false));
    },
    [ad, girisli],
  );
  useEffect(() => {
    yukle();
  }, [yukle]);

  let icerik: ReactElement;
  if (oturum.durum === 'yukleniyor' || (girisli && durum.durum === 'yukleniyor')) {
    icerik = <ProfilIskeleti />;
  } else if (oturum.durum === 'misafir') {
    icerik = (
      <View style={s.kutu}>
        <Text style={[yazi.govde, s.kalin]}>Profilleri görmek için giriş yap.</Text>
        <Text style={yazi.ikincil}>Profiller yalnızca giriş yapmış kullanıcılara açık.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={({ pressed }) => [s.anaDugme, pressed && s.basili]}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </View>
    );
  } else if (durum.durum === 'hata') {
    icerik = <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Profil şu an yüklenemedi." />;
  } else if (durum.durum === 'veri') {
    icerik = <KisiGorunumu key={durum.profil.profilId} kullaniciId={oturum.kullaniciId} profil={durum.profil} yenileniyor={yenileniyor} yenile={() => yukle(true)} />;
  } else {
    icerik = (
      <View style={s.kutu}>
        <Text style={[yazi.govde, s.kalin]} accessibilityRole="header">
          {GORUNTULENEMIYOR}
        </Text>
      </View>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Profil')} />
      {icerik}
    </View>
  );
}

/*
  Profil geldikten sonra okul, sayaçlar ve ızgara birbirinden bağımsız:
  biri düşerse yalnız onun parçası çizilmez (okul, sayaç) ya da kendi
  hata cümlesini yazar (ızgara). Aşağı çekme profili ve üçünü yeniler.
*/
function KisiGorunumu({ kullaniciId, profil, yenileniyor, yenile }: { kullaniciId: string; profil: KisiProfili; yenileniyor: boolean; yenile: () => void }) {
  const [sekme, setSekme] = useState<Sekme>('liste');
  const [okul, setOkul] = useState<string | null>(null);
  const [sayac, setSayac] = useState<ProfilSayaclari | null>(null);
  const [paylasimlar, setPaylasimlar] = useState<PaylasimDurumu>({ durum: 'yukleniyor' });
  const [deneme, setDeneme] = useState(0);

  useEffect(() => {
    let canli = true;
    kisiOkulu(profil).then((x) => canli && setOkul(x));
    profilSayaclariGetir(profil.profilId).then((x) => canli && setSayac(x));
    paylasimlariGetir(profil.profilId).then(
      (liste) => canli && setPaylasimlar({ durum: 'veri', liste }),
      (e) => canli && setPaylasimlar((d) => (d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
    );
    return () => {
      canli = false;
    };
  }, [profil, deneme]);

  /*
    Şirket sayfasında bağlantı, mesaj ve öğrenci Hakkında'sı yok (web orada
    ayrı bir görünüm çiziyor); "bölümünü girsin" cümlesi şirkete anlamsızdı.
  */
  const ogrenciZiyareti = kullaniciId !== profil.profilId && !profil.sirketId;
  const kulupler = useOrtakKulupler(profil.profilId, sekme === 'hakkinda');

  const liste = paylasimlar.durum === 'veri' ? paylasimlar.liste : BOS;
  const yazar = useMemo<AkisPaylasimi['yazar']>(
    () => ({
      kullaniciAdi: profil.kullaniciAdi,
      gorunenAd: profil.gorunenAd,
      sektorAdi: null,
      bolumAdi: ogrenciKimligiCizilir(profil) ? profil.bolumAdi : null,
      avatarYolu: profil.avatarYolu,
      resmiMi: profil.resmiMi,
      sirketId: profil.sirketId,
      logoAdresi: profil.logoAdresi,
    }),
    [profil],
  );

  const gorunenAd = profil.gorunenAd ?? `@${profil.kullaniciAdi}`;
  const ogrenciKimligi = ogrenciKimligiCizilir(profil);
  const bolumSinif = ogrenciKimligi ? bolumSinifMetni(profil) : '';
  const katilma = katilmaMetni(profil.katilmaAni);

  const ust = (
    <View>
      <View style={s.ust}>
        <ProfilUstBlogu
          ad={gorunenAd}
          kullaniciAdi={profil.gorunenAd ? profil.kullaniciAdi : null}
          resmiMi={profil.resmiMi}
          avatarYolu={profil.avatarYolu}
          logo={profil.logoAdresi}
          sayac={sayac}
          biyografi={profil.biyografi}
          okul={ogrenciKimligi && okul ? okul : ''}
          bolumSinif={bolumSinif}
          sehir={profil.sehir ?? ''}
          katilma={katilma}
        />
        {ogrenciZiyareti ? <KisiEylemleri benId={kullaniciId} profil={profil} ad={gorunenAd} /> : null}
      </View>
      <ProfilSekmeleri sekmeler={ogrenciZiyareti ? SEKMELER : IKI_SEKME} secili={sekme} onSec={setSekme} />
      <View style={s.ara} />
    </View>
  );

  const bos =
    sekme === 'hakkinda' ? (
      <KisiHakkinda sehir={profil.sehir} kulupler={kulupler} />
    ) : paylasimlar.durum === 'yukleniyor' ? (
      <ActivityIndicator style={s.sekmeIcerik} color={renk.vurgu} accessibilityLabel="Paylaşımlar yükleniyor" />
    ) : paylasimlar.durum === 'hata' ? (
      <View style={s.hataKutusu}>
        <BaglantiHatasi tur={paylasimlar.tur} onTekrar={() => setDeneme((n) => n + 1)} sunucuMetni="Paylaşımlar şu an yüklenemedi." />
      </View>
    ) : (
      <View style={s.sekmeIcerik}>
        {/* RLS yalnız sana açık olanları veriyor: "hiç paylaşımı yok" iddia edilmez. */}
        <Text style={[yazi.ikincil, s.ortaMetin]}>{sekme === 'medya' ? 'Sana açık fotoğraflı bir paylaşım yok.' : 'Sana açık bir paylaşım yok.'}</Text>
      </View>
    );

  return (
    <ProfilListesi
      kullaniciId={kullaniciId}
      yazarId={profil.profilId}
      yazar={yazar}
      paylasimlar={liste}
      gorunum={sekme === 'hakkinda' ? 'metin' : sekme}
      ust={ust}
      bos={bos}
      yenileniyor={yenileniyor}
      onYenile={() => {
        yenile();
        setDeneme((n) => n + 1);
      }}
    />
  );
}

/* Gerçek üst blokla aynı yerleşim (ad ve @ fotonun yanında, satırlar altta); sahte metin yok, sabit (Iskelet.tsx'teki gerekçe). */
function ProfilIskeleti() {
  return (
    <View style={s.ust} accessible accessibilityLabel="Yükleniyor">
      <View style={s.kimlik}>
        <View style={[s.iskelet, { width: FOTO, height: FOTO, borderRadius: FOTO / 2 }]} />
        <View style={s.kimlikMetin}>
          <View style={[s.iskelet, { width: '70%', height: 18 }]} />
          <View style={[s.iskelet, { width: '45%' }]} />
        </View>
      </View>
      <View style={s.kimlikMetin}>
        <View style={[s.iskelet, { width: '75%' }]} />
        <View style={[s.iskelet, { width: '55%' }]} />
        <View style={[s.iskelet, { width: '40%' }]} />
      </View>
    </View>
  );
}

const BOS: SosyalPaylasim[] = [];

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  kutu: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  kalin: { fontWeight: '700' },
  anaDugme: { marginTop: bosluk.s, minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },

  /* Kendi profilindeki kapla aynı (profil.tsx); bloğun iç ölçüleri ProfilUstBlogu'nda. */
  ust: { backgroundColor: renk.yuzey, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, paddingBottom: bosluk.s, gap: bosluk.m },
  ara: { height: 10 },
  /* Yalnız iskelet için: gerçek blok ProfilParcalari'ndaki kimlik ölçüleriyle aynı. */
  kimlik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  kimlikMetin: { flex: 1, minWidth: 0, gap: bosluk.s },
  sekmeIcerik: { padding: bosluk.l, gap: bosluk.m, alignItems: 'stretch' },
  hataKutusu: { minHeight: 220 },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  iskelet: { height: 12, borderRadius: 6, backgroundColor: renk.iskelet },
  basili: { opacity: 0.8 },
});
