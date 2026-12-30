import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { useBasvurular } from '../../src/bilesenler/ilan-durumu';
import { LOGO_BASLIK } from '../../src/bilesenler/Logo';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { webAdresineGit } from '../../src/bilesenler/yonlendirme';
import {
  basvuruKapanisNedeni,
  DIS_BASVURU_UYELIK_ISTER,
  UYE_GIRISI_ACIK,
  basvuruYolu,
  basvurulduMu,
  bilgiKutusu,
  bugunIstanbul,
  EDITOR_OZETI_NOTU,
  editorOzeti,
  ETIKET_ILAN_KAPALI,
  ETIKET_SURE_DOLDU,
  googleTakvimAdresi,
  ilanBolumBaglantilari,
  ilanHedefi,
  ilanKonumEtiketi,
  ilanSehirBaglantisi,
  kaynaktakiDonem,
  listingSlug,
  sigortaMetni,
  slugify,
  sonBasvuruEtkinligi,
  sonKontrolMetni,
  stajTuruSatirlari,
  tarihMetni,
  toInternshipListing,
  ucretMetniHesapla,
} from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk, ton } from '../../src/tema/renkler';
import { basvurmadanOnce } from '../../src/veri/basvurmadan-once';
import { SITE_ADRESI, ULKE_ADLARI } from '../../src/veri/ilan-bicimi';
import { supabaseAl } from '../../src/veri/istemci';
import { useOturum } from '../../src/veri/hesap';
import { kararSeridi } from '../../src/veri/karar-seridi';
import { ilaniKaydet, kaydiKaldir, kayitliMi } from '../../src/veri/kayitli';
import { basvurdumIsaretle, isaretliMi } from '../../src/veri/takip';
import { bellektekiSatir, ilanOzeti, ilanYukleyici, tekIlanSatiri, type KatalogSatiri, type YuklemeSonucu } from '../../src/veri/katalog';

/*
  İLAN AYRINTISI — webin telefon düzeni (25 Aralık 2026, ListingPage):
  kimlik kartı ve bilgi ızgarası, beceriler, "ilanda yazanlar", varsa
  StajımVar özeti, ilan metni, başvurmadan önce, uyarı ve bağlantılar.
  · Karttan açılınca katalogda zaten gelen satır kullanılır (istek yok);
    doğrudan bağlantıyla (stajimvar://ilan/<id>) açılınca tek satır okunur.
  · Alanlar web'in toInternshipListing dönüştürücüsünden, satırların kuralı
    ortak modüllerden. Boş alan gösterilmez, yerine bir şey yazılmaz.
  · Başvuru kuralları değişmedi: hedef ve metin basvuruYolu / ilanHedefi'nden.
*/

type Ilan = ReturnType<typeof toInternshipListing>;
type Durum = { durum: 'yukleniyor' } | YuklemeSonucu<KatalogSatiri | null>;

export default function IlanAyrintisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bellekte = useMemo(() => bellektekiSatir(String(id)), [id]);
  const yukleyici = useMemo(() => ilanYukleyici(() => tekIlanSatiri(supabaseAl(), String(id))), [id]);
  const [durum, setDurum] = useState<Durum>(bellekte ? { durum: 'veri', veri: bellekte } : { durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    yukleyici.yukle().then((sonuc) => {
      if (sonuc) setDurum(sonuc);
    });
  }, [yukleyici]);

  useEffect(() => {
    if (!bellekte) yukle();
  }, [bellekte, yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen
        options={LOGO_BASLIK('İlan')}
      />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.orta}>
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="İlan yükleniyor" />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={yukle} />
      ) : durum.veri ? (
        <Ayrinti satir={durum.veri} />
      ) : (
        <View style={s.orta}>
          <Text style={[yazi.govde, s.ortaMetin]}>Bu ilan artık yayında değil.</Text>
        </View>
      )}
    </View>
  );
}

function Ayrinti({ satir }: { satir: KatalogSatiri }) {
  const alt = useSafeAreaInsets().bottom;
  const ozet = ilanOzeti(satir);
  const ilan = toInternshipListing(satir as Parameters<typeof toInternshipListing>[0]);
  const yol = basvuruYolu(ilan);
  const kapanis = yol.anaEylem === 'platform-ici' ? basvuruKapanisNedeni(ilan, bugunIstanbul()) : null;
  const serit = kararSeridi(ilan);
  const seritte = (ad: string) => serit.find((x) => x.etiket === ad && !x.yok)?.deger ?? null;
  const calisma = seritte('Çalışma şekli');
  const sonBasvuru = tarihMetni(ilan.applicationDeadline);
  const etkinlik = kapanis ? null : sonBasvuruEtkinligi(ilan);
  const sureVar = Boolean(ilan.duration.trim());
  const ulke = (ilan.countryCode ?? '').toUpperCase();
  const sigortaNotu = ilan.insuranceNote?.trim();
  const bilgiler = (
    [
      ['map-pin', 'Konum', `${ilanKonumEtiketi(ilan)}${ulke && ulke !== 'TR' ? `, ${ULKE_ADLARI[ulke] ?? ulke}` : ''}${calisma ? ` (${calisma})` : ''}`],
      ['bina', 'Departman', ilan.department],
      ['clock', 'Süre', ilan.duration.trim()],
      ['calendar', 'Son başvuru', sonBasvuru],
      ['dollar-sign', 'Ücret', ucretMetniHesapla(ilan.stipend)],
      ...stajTuruSatirlari(ilan).map((x: { etiket: string; deger: string }) => ['shield', x.etiket, x.deger]),
      ['shield', 'Sigorta', sigortaMetni(ilan.insuranceProvider)],
      /* "Kaynakta belirtilmemiş" notu bilgi değil; web de yazmıyor. */
      ['shield', 'Sigorta notu', sigortaNotu && !/belirtilmemi[sş]/i.test(sigortaNotu) ? sigortaNotu : null],
      ['calendar', 'Dönem', kaynaktakiDonem(ilan)],
      ['briefcase', 'Çalışma biçimi', calisma],
      ['refresh-cw', 'Son kaynak kontrolü', sonKontrolMetni(ilan.lastSeenAt)?.replace('Son kontrol: ', '')],
    ] as Array<[SimgeAdi, string, string | null | undefined]>
  ).filter(([, , d]) => d);
  const editor = editorOzeti(ilan);
  const beceriler = [...(ilan.requiredSkills ?? []), ...(ilan.preferredSkills ?? [])];
  const ceviriMi = ilan.applicationMethod !== 'internal' && ilan.originalLanguage !== 'tr';
  const kaynak = /^https?:\/\/([^/?#]+)/i.exec(ilan.sourceUrl ?? '');
  const bolumler = ilanBolumBaglantilari({ title: ilan.title, description: ilan.description, department: ilan.department }) as Array<{ yol: string; ad: string }>;
  const sehir = ilanSehirBaglantisi({ il: ilan.il, city: ilan.city, countryCode: ilan.countryCode });
  const suresiGecti = Boolean(ilan.applicationDeadline) && ilan.applicationDeadline.slice(0, 10) < bugunIstanbul();

  const paylas = () => {
    const adres = `${SITE_ADRESI}/ilan/${listingSlug(ilan)}`;
    const baslik = `${ilan.title} — ${ilan.companyName}`;
    Share.share({ title: baslik, message: `${baslik} ilanına bak: ${adres}` }).catch(() => undefined);
  };

  return (
    <>
      <ScrollView contentContainerStyle={s.icerik}>
        <View style={s.kart}>
          <View style={s.ust}>
            <SirketLogosu ad={ozet.sirket} adres={ozet.logo} boyut={56} yuvarlak />
            <View style={s.ustMetin}>
              <Pressable accessibilityRole="link" onPress={() => webAdresineGit(`/sirket/${ilan.companySlug ?? slugify(ilan.companyName)}`)} hitSlop={12}>
                <Text style={s.sirket}>{ozet.sirket}</Text>
              </Pressable>
              <Text style={s.baslik} accessibilityRole="header">{ozet.baslik}</Text>
              <View style={s.eylemler}>
                <Hap simge="share-2" metin="Paylaş" etiket="İlanı paylaş" onPress={paylas} />
                {etkinlik ? <TakvimeEkle adres={googleTakvimAdresi(etkinlik)} /> : null}
              </View>
              {ilan.sourceTitle && ilan.sourceTitle.trim() !== ilan.title.trim() ? (
                <Text style={s.kucukNot}>Resmî ilan adı: <Text style={s.kalin}>{ilan.sourceTitle}</Text></Text>
              ) : null}
              {ilan.origin === 'scraped' ? (
                <View style={s.dogrulandi}>
                  <Simge ad="shield" boyut={14} renk={renk.basari} />
                  <Text style={s.dogrulandiMetni}>Şirketin kendi kariyer sayfasından alındı</Text>
                </View>
              ) : null}
            </View>
          </View>
          <View style={s.izgara}>
            {bilgiler.map(([simge, ad, deger], i) => (
              <View key={ad} style={[s.bilgi, i % 2 === 1 && s.bilgiSag]} accessible accessibilityLabel={`${ad}: ${deger}`}>
                <Simge ad={simge} boyut={20} renk={renk.vurgu} />
                <View style={s.ustMetin}>
                  <Text style={s.bilgiAd}>{ad.toLocaleUpperCase('tr')}</Text>
                  <Text style={s.bilgiDeger}>{deger}</Text>
                </View>
              </View>
            ))}
          </View>
          {sureVar ? null : <Text style={s.kucukNot}>Süre bilgisi resmî kaynakta açıklanmamış.</Text>}
        </View>

        {beceriler.length ? (
          <View style={s.kart}>
            <Text style={s.altBaslik} accessibilityRole="header">İlanda geçen beceriler</Text>
            <View style={s.eylemler}>
              {[...new Set(beceriler)].map((b) => (
                <Text key={b} style={s.beceri}>{b}</Text>
              ))}
            </View>
            <Text style={s.kucukNot}>Beceriler ilan metninden otomatik çıkarıldı; eksik olabilir.</Text>
          </View>
        ) : null}

        <Kutu satirlar={serit} kart />

        {editor ? (
          <Bolum baslik="StajımVar özeti">
            {(editor.paragraflar as string[]).map((p) => (
              <Text key={p} style={s.metin}>{p}</Text>
            ))}
            <Kutu satirlar={bilgiKutusu(ilan, editor, { sehir: seritte('Şehir') })} />
            <Text style={s.kucukNot}>{EDITOR_OZETI_NOTU}</Text>
          </Bolum>
        ) : null}

        <Bolum baslik={editor ? 'Şirketin ilan metni' : 'İlan metni'}>
          {ceviriMi ? (
            <Text style={s.kucukNot}>
              Bu metin kaynak ilanın otomatik Türkçe çevirisi. Anlam uyuşmazlığında şirketin resmî ilanı esas alınır.
              {kaynak ? (
                <>
                  {' '}
                  <Text style={s.bag} accessibilityRole="link" onPress={() => Linking.openURL(ilan.sourceUrl!).catch(() => undefined)}>Orijinal ilanı aç</Text>.
                </>
              ) : null}
            </Text>
          ) : null}
          {ilan.description.trim() ? <KatliMetin metin={ilan.description.trim()} satir={editor ? 6 : 12} /> : null}
          {kaynak ? <Text style={[s.kucukNot, s.kaynak]}>Kaynak: {kaynak[1]}</Text> : null}
        </Bolum>

        {suresiGecti ? null : (
          <Bolum baslik="Başvurmadan önce">
            {basvurmadanOnce({ ulke: ilan.countryCode, ucretli: ilan.stipend.isPaid ?? null, ucretMetni: ilan.stipend.amountText, sonBasvuru: seritte('Son başvuru') }).map((m, i) => (
              <View key={i} style={s.madde}>
                <Text style={s.metin}>•</Text>
                <Text style={[s.metin, s.maddeMetni]}>
                  {m.map((p, k) =>
                    p.href ? (
                      <Text key={k} style={s.bag} accessibilityRole="link" onPress={() => webAdresineGit(p.href!)}>{p.metin}</Text>
                    ) : (
                      <Text key={k} style={p.kalin && s.kalin}>{p.metin}</Text>
                    ),
                  )}
                </Text>
              </View>
            ))}
          </Bolum>
        )}

        {yol.anaEylem === 'platform-ici' && yol.teslimEdiliyor && !kapanis ? (
          <View style={[s.not, s.maviNot]}>
            <Simge ad="file-text" boyut={20} renk={renk.vurguKoyu} />
            <Text style={[yazi.ikincil, s.notMetni]}>{yol.ozet}</Text>
          </View>
        ) : null}
        {yol.teslimEdiliyor ? null : (
          <View style={[s.not, s.sariNot]}>
            <Simge ad="alert-triangle" boyut={16} renk={ton.amber.simge} />
            <Text style={[s.uyari, s.notMetni]}>
              {yol.ozet} StajımVar kaydı yalnızca senin takip listen içindir — <Text style={s.kalin}>resmî sayfadan başvurmayı unutma</Text>.
            </Text>
          </View>
        )}

        {bolumler.length ? (
          <View>
            <Text style={s.altBaslik} accessibilityRole="header">İlanda adı geçen bölümler</Text>
            {bolumler.map((b) => (
              <SatirBagi key={b.yol} metin={`${b.ad} staj rehberi`} href={b.yol} />
            ))}
          </View>
        ) : null}
        <View style={s.eylemler}>
          <SatirBagi metin="Tüm staj ilanları" href="/staj-ilanlari" />
          {sehir ? <SatirBagi metin={sehir.metin} href={sehir.yol} /> : null}
        </View>
      </ScrollView>
      <BasvuruCubugu ilan={ilan} yol={yol} alt={alt} kapanis={kapanis} />
    </>
  );
}

function Hap({ simge, metin, etiket, onPress }: { simge: SimgeAdi; metin: string; etiket?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiket ?? metin} onPress={onPress} style={({ pressed }) => [s.hap, pressed && s.basili]}>
      <Simge ad={simge} boyut={16} renk={renk.metinKoyu} />
      <Text style={s.hapMetni}>{metin}</Text>
    </Pressable>
  );
}

/*
  TAKVİME EKLE: web iki seçenek veriyor (Google Takvim ve .ics). Uygulamada
  dosya yazıp paylaşacak modül kurulu değil; .ics satırı çalışmayacağı için
  çizilmiyor, tek seçenek doğrudan açılıyor. Etkinlik kuralı web ile ortak.
*/
function TakvimeEkle({ adres }: { adres: string }) {
  return <Hap simge="calendar" metin="Takvime ekle" etiket="Son başvuruyu Google Takvim'e ekle" onPress={() => Linking.openURL(adres).catch(() => undefined)} />;
}

function Kutu({ satirlar, kart }: { satirlar: Array<{ etiket: string; deger: string; yok: boolean; baglantilar?: Array<{ yol: string; ad: string }> }>; kart?: boolean }) {
  return (
    <View style={[s.kutu, kart ? s.kutuKart : s.kutuGri]}>
      {satirlar.map((x) => (
        <View key={x.etiket} style={s.kutuHucre}>
          <Text style={s.kutuAd}>{x.etiket}</Text>
          {x.baglantilar?.length ? (
            x.baglantilar.map((b) => <SatirBagi key={b.yol} metin={b.ad} href={b.yol} />)
          ) : (
            <Text style={[s.kutuDeger, x.yok && s.kutuYok]}>{x.deger}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

function SatirBagi({ metin, href }: { metin: string; href: string }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => webAdresineGit(href)} style={s.satirBagi}>
      <Text style={s.satirBagiMetni}>{metin}</Text>
    </Pressable>
  );
}

/* Katlama gerçek satır sayısından: önce katsız çizilip ölçülüyor, uzunsa kapanıyor (kısa metinde düğme çıkmıyor). */
function KatliMetin({ metin, satir }: { metin: string; satir: number }) {
  const [adet, setAdet] = useState<number | null>(null);
  const [acik, setAcik] = useState(false);
  const uzun = adet !== null && adet > satir;
  return (
    <View>
      <Text selectable style={s.metin} numberOfLines={uzun && !acik ? satir : undefined} onTextLayout={(e) => adet === null && setAdet(e.nativeEvent.lines.length)}>
        {metin}
      </Text>
      {uzun ? (
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} onPress={() => setAcik((o) => !o)} style={s.satirBagi}>
          <Text style={s.satirBagiMetni}>{acik ? 'Metni kısalt' : 'Kaynak metnin tamamını göster'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/*
  BAŞVURU ÇUBUĞU (mobil B4-4a): metin ve hedef web'in basvuruYolu'ndan.
  · Misafir: üyelik ekranı (değişmedi).
  · Giriş yapmış + şirket sitesi (resmi-site): güvenli adres açılır; altında
    "Başvurduğumu işaretle" (application_tracking). Adres yoksa (kayit) ana
    düğme doğrudan işaretler. İşaret şirkete bir şey göndermez.
  · StajımVar içi başvuru (platform-ici, B4-4d): giriş yapmışsa başvuru
    ekranı (/basvur/<id>), misafirse üyelik ekranı.
*/
function BasvuruCubugu({ ilan, yol, alt, kapanis }: { ilan: Ilan; yol: ReturnType<typeof basvuruYolu>; alt: number; kapanis: 'sure-doldu' | 'kapali' | null }) {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const takipli = kullaniciId !== null && yol.anaEylem !== 'platform-ici';
  const [isaretli, setIsaretli] = useState<boolean | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);

  useEffect(() => {
    if (!takipli) return;
    isaretliMi(ilan.id).then(setIsaretli, () => setIsaretli(false));
  }, [takipli, ilan.id]);

  const isaretle = async () => {
    if (!kullaniciId || mesgul || isaretli) return;
    setMesgul(true);
    try {
      await basvurdumIsaretle(kullaniciId, { id: ilan.id, title: ilan.title, companyName: ilan.companyName });
      setIsaretli(true);
      setMesaj('Takip listene eklendi. Şirkete başvuru gönderilmedi.');
    } catch (e) {
      setMesaj(e instanceof Error ? e.message : 'Takip kaydı oluşturulamadı.');
    } finally {
      setMesgul(false);
    }
  };

  const anaBas = () => {
    if (kullaniciId && yol.anaEylem === 'platform-ici') router.push({ pathname: '/basvur/[id]', params: { id: ilan.id } });
    else if (yol.anaEylem === 'resmi-site' && yol.resmiAdres && (kullaniciId || !DIS_BASVURU_UYELIK_ISTER)) Linking.openURL(yol.resmiAdres);
    else if (!takipli) router.push({ pathname: '/uyelik', params: { ilan: ilan.id, yol: yol.anaEylem } });
    else isaretle();
  };
  const isaretSatiri = UYE_GIRISI_ACIK && takipli && yol.anaEylem === 'resmi-site';
  const ogrenciId = oturum.durum === 'giris' && oturum.rol === 'student' ? oturum.kullaniciId : null;
  const basvurular = useBasvurular(yol.anaEylem === 'platform-ici' ? ogrenciId : null);
  const basvurdu = yol.anaEylem === 'platform-ici' && basvurulduMu(ilan, ogrenciId, basvurular);
  /* Düğme yazısı web'le aynı: dış ilanda gerçek hedef ("İlana git"), misafirde üyelik. */
  const anaMetin =
    yol.anaEylem === 'resmi-site'
      ? kullaniciId || !DIS_BASVURU_UYELIK_ISTER
        ? ilanHedefi(ilan).etiket
        : 'Başvurmak için ücretsiz üye ol'
      : yol.anaEylem === 'kayit' && isaretli
        ? 'Başvurdum olarak işaretli'
        : yol.anaEtiket;

  return (
    <View style={[s.altKutu, { paddingBottom: bosluk.m + alt }]}>
      {mesaj ? <Text style={[yazi.ikincil, s.mesaj]} accessibilityLiveRegion="polite">{mesaj}</Text> : null}
      <View style={s.altBar}>
        <KaydetDugmesi ilanId={ilan.id} />
        {basvurdu ? (
          <Pressable accessibilityRole="link" accessibilityLabel="Başvurdun, başvurularımı aç" onPress={() => router.push('/basvurularim')} style={({ pressed }) => [s.durumKutusu, s.basvurduKutusu, pressed && s.basili]}>
            <Simge ad="check-circle" boyut={18} renk={renk.basari} />
            <Text style={[s.durumMetni, { color: renk.basari }]}>Başvurdun</Text>
            <Text style={s.satirBagiMetni}>Başvurularım</Text>
          </Pressable>
        ) : kapanis ? (
          <View style={s.durumKutusu}>
            <Simge ad={kapanis === 'sure-doldu' ? 'clock' : 'lock'} boyut={16} renk={renk.ikincil} />
            <Text style={s.durumMetni}>{kapanis === 'sure-doldu' ? ETIKET_SURE_DOLDU : ETIKET_ILAN_KAPALI}</Text>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityHint={yol.ozet} onPress={anaBas} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
            <Text style={s.dugmeMetni}>{anaMetin}</Text>
            {yol.anaEylem === 'resmi-site' && kullaniciId ? <Simge ad="external-link" boyut={16} renk={renk.vurguMetin} /> : null}
          </Pressable>
        )}
        {isaretSatiri ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isaretli ? 'Başvurdum olarak işaretli' : yol.takipEtiketi ?? 'Başvurdum'}
            accessibilityHint="Yalnızca senin takibin için; şirkete başvuru göndermez."
            accessibilityState={{ selected: isaretli === true, busy: mesgul }}
            onPress={isaretle}
            disabled={isaretli !== false || mesgul}
            style={({ pressed }) => [s.kaydet, s.basvurdum, isaretli && s.kaydetAktif, pressed && s.basili]}
          >
            {mesgul ? <ActivityIndicator color={renk.vurgu} /> : null}
            {isaretli ? <Simge ad="check" boyut={16} renk={renk.basari} /> : null}
            <Text style={[s.basvurdumMetni, isaretli && { color: renk.basari }]}>Başvurdum</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/*
  KAYDET (mobil B4-3): web'le aynı saved_listings. Misafir giriş ekranına
  gider (girişten sonra buraya döner); kayıt durumu açılışta okunur.
*/
function KaydetDugmesi({ ilanId }: { ilanId: string }) {
  const oturum = useOturum();
  const [kayitli, setKayitli] = useState<boolean | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;

  useEffect(() => {
    if (!kullaniciId) return;
    kayitliMi(kullaniciId, ilanId).then(setKayitli, () => setKayitli(false));
  }, [kullaniciId, ilanId]);

  const bas = async () => {
    if (!kullaniciId) {
      router.push({ pathname: '/giris', params: { don: '1' } });
      return;
    }
    if (mesgul || kayitli === null) return;
    setMesgul(true);
    try {
      if (kayitli) await kaydiKaldir(kullaniciId, ilanId);
      else await ilaniKaydet(kullaniciId, ilanId);
      setKayitli(!kayitli);
    } catch {
      /* Durum değişmedi; düğme eski hâlinde kalır. */
    } finally {
      setMesgul(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={kayitli ? 'Kaydedildi, kayıttan çıkar' : 'İlanı kaydet'}
      accessibilityState={{ selected: kayitli === true, busy: mesgul }}
      onPress={bas}
      style={({ pressed }) => [s.kaydet, kayitli && s.kaydetAktif, pressed && s.basili]}
    >
      <Simge ad={kayitli ? 'kayitliDolu' : 'bookmark'} boyut={20} renk={kayitli ? renk.vurgu : renk.metinKoyu} />
    </Pressable>
  );
}

function Bolum({ baslik, children }: { baslik: string; children: React.ReactNode }) {
  return (
    <View style={s.kart}>
      <Text style={s.bolumBasligi} accessibilityRole="header">{baslik}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, gap: bosluk.l, paddingBottom: bosluk.xl },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: 20, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.l, alignItems: 'flex-start' },
  ustMetin: { flex: 1, minWidth: 0 },
  sirket: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurgu },
  baslik: { marginTop: 4, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.6, color: renk.metin },
  eylemler: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: bosluk.s, rowGap: bosluk.s },
  hap: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: bosluk.s, paddingHorizontal: bosluk.l, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  hapMetni: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.metinKoyu },
  dogrulandi: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: bosluk.s },
  dogrulandiMetni: { flexShrink: 1, fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.basari },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -bosluk.m, paddingTop: bosluk.s, borderTopWidth: 1, borderTopColor: renk.gri },
  bilgi: { width: '50%', flexDirection: 'row', gap: bosluk.m, padding: bosluk.m },
  bilgiSag: { borderLeftWidth: 1, borderLeftColor: renk.gri },
  bilgiAd: { fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 0.5, color: renk.ikincil },
  bilgiDeger: { marginTop: 2, fontSize: 15, lineHeight: 21, fontWeight: '600', color: renk.metin },
  altBaslik: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin },
  bolumBasligi: { fontSize: 20, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5, color: renk.metin },
  metin: { fontSize: 15, lineHeight: 27, color: renk.metinKoyu },
  kalin: { fontWeight: '700' },
  bag: { fontWeight: '700', color: renk.vurguKoyu },
  kucukNot: { fontSize: 12, lineHeight: 18, color: renk.ikincil },
  kaynak: { paddingTop: bosluk.m, borderTopWidth: 1, borderTopColor: renk.gri },
  beceri: { overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, borderRadius: kose.s, borderWidth: 1, borderColor: renk.vurguKenar, backgroundColor: renk.vurguZemin, fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.vurguKoyu },
  kutu: { flexDirection: 'row', flexWrap: 'wrap', rowGap: bosluk.m, padding: bosluk.l, borderRadius: kose.l },
  kutuKart: { borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kutuGri: { backgroundColor: renk.zemin, borderRadius: kose.m },
  kutuHucre: { width: '50%', paddingRight: bosluk.s },
  kutuAd: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.soluk },
  kutuDeger: { marginTop: 2, fontSize: 15, lineHeight: 21, fontWeight: '700', color: renk.metin },
  kutuYok: { fontWeight: '500', color: renk.soluk },
  madde: { flexDirection: 'row', gap: 10 },
  maddeMetni: { flex: 1 },
  not: { flexDirection: 'row', gap: bosluk.m, padding: bosluk.l, borderRadius: kose.m },
  notMetni: { flex: 1 },
  maviNot: { backgroundColor: renk.vurguZemin },
  sariNot: { backgroundColor: renk.uyariZemin, borderWidth: 1, borderColor: '#FFD230' },
  uyari: { fontSize: 12, lineHeight: 19, color: renk.uyari },
  satirBagi: { minHeight: 44, justifyContent: 'center', paddingRight: bosluk.s },
  satirBagiMetni: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.vurguKoyu },
  altKutu: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, paddingHorizontal: bosluk.m, paddingTop: bosluk.m, gap: bosluk.s },
  altBar: { flexDirection: 'row', alignItems: 'stretch', gap: bosluk.s },
  mesaj: { textAlign: 'center' },
  durumKutusu: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: bosluk.m, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.gri },
  basvurduKutusu: { borderColor: '#A4F4CF', backgroundColor: renk.basariZemin },
  durumMetni: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  kaydet: { minHeight: 48, minWidth: 48, flexDirection: 'row', gap: 4, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  kaydetAktif: { backgroundColor: renk.vurguZemin, borderColor: renk.vurguKenar },
  basvurdum: { paddingHorizontal: bosluk.m },
  basvurdumMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metinKoyu },
  dugme: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 6, paddingHorizontal: bosluk.m, borderRadius: kose.l, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { flexShrink: 1, textAlign: 'center', color: renk.vurguMetin, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  basili: { opacity: 0.85 },
});
