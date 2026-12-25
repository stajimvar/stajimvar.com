import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { DevamListesi } from '../../src/bilesenler/DevamListesi';
import { useFirsatKayitlari } from '../../src/bilesenler/ilan-durumu';
import { LOGO_BASLIK } from '../../src/bilesenler/Logo';
import { Simge } from '../../src/bilesenler/Simge';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import {
  aciklamaBloklari, aciklamaYapili, firsatDurumu, firsatEylemleri, opportunityCta, OPPORTUNITY_STATUS_LABELS, opportunityStatus,
  opportunityTypeLabel, tarihMetni, TUP_RENKLERI, tupDolulugu, tupDurumu, tupErisilebilirAd, tupMetni, turkiyeGeneliMi,
} from '../../src/ortak/ortak';
import { bosluk, golge, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { dogrulanmisTutar, dogrulanmisUygunluk, firsatAyrintisi, type Firsat } from '../../src/veri/firsat';
import { useOturum } from '../../src/veri/hesap';
import { SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';

/*
  FIRSAT AYRINTISI (mobil B6-2), web'in OpportunityDetailPage'inin sade
  hâli. Başvuru kurumun kendi sayfasında: düğme etiketi ve adresi
  opportunityCta'dan (yalnız güvenli https), cihazın tarayıcısında açılır.
  Süresi dolmuş kayıtta düğme yok (web'le aynı: kapalı forma gönderilmez).
  Kutu yalnız veri varsa çizilir; tutar ve uygunluk yalnız doğrulanmışsa (B6-2).
  Webdeki "Başvuru hazırlığın" listesi burada yok: mobilde o tabloya yazılmıyor.
  Açıklama aciklamaBloklari ile paragraf/başlık/madde; HTML çizilmiyor,
  satır içi bağlantılar düz metin (yalnız tek, denetlenmiş dış düğme var).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; firsat: Firsat | null };
type Parca = { metin: string };
type Blok = { tur: 'baslik' | 'paragraf'; parcalar: Parca[] } | { tur: 'liste'; maddeler: Parca[][] };

const duz = (parcalar: Parca[]) => parcalar.map((p) => p.metin).join('');

export default function FirsatAyrintisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    firsatAyrintisi(String(id ?? '')).then(
      (firsat) => setDurum({ durum: 'veri', firsat }),
      (e) => setDurum({ durum: 'hata', tur: hataTuru(e) }),
    );
  }, [id]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Fırsat')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.orta}>
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="Fırsat yükleniyor" />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={yukle} sunucuMetni="Fırsat şu an yüklenemedi." />
      ) : durum.firsat ? (
        <Ayrinti f={durum.firsat} />
      ) : (
        <View style={s.orta}>
          <Text style={[yazi.govde, s.ortaMetin]}>Bu fırsat bulunamadı ya da artık yayında değil.</Text>
        </View>
      )}
    </View>
  );
}

const uzunTarih = (d?: string): string | null => (d ? tarihMetni(d) || null : null);
const KATILIM: Record<string, string> = { online: 'Çevrim içi', hybrid: 'Karma (yüz yüze + çevrim içi)', in_person: 'Yüz yüze' };

/* Web OpportunityDetailPage'in bilgi kutuları, aynı sıra. */
function bilgiKutulari(f: Firsat): { baslik: string; metin: string }[] {
  const yer = [...f.cities, ...f.countries];
  const acilis = uzunTarih(f.applicationStartAt);
  const kapanis = uzunTarih(f.applicationDeadline);
  const etkinlikGunu = uzunTarih(f.startsAt);
  const kutular: [string, string | number | null | undefined][] = [
    /* Yapılı açıklama koşulları kendi bölümünde anlatıyor; kutu tekrar etmiyor. */
    ['Kimler başvurabilir?', aciklamaYapili(f.description) ? null : dogrulanmisUygunluk(f)],
    ['Eğitim seviyesi ve bölümler', [...f.educationLevels, ...f.eligibleDepartments, ...f.eligibleClassYears].join(', ')],
    ['Akademik yıl', f.academicYear],
    /* Susmak "şart yok" sanılırdı; "Türkiye geneli" yalnız doğrulanmışsa. */
    ['Şehir şartı', yer.length ? yer.join(', ') : turkiyeGeneliMi(f) ? 'Şehir şartı yok; Türkiye geneli.' : 'Şehir şartını resmî kaynaktan kontrol edin.'],
    ['Etkinlik', [f.eventMode ? KATILIM[f.eventMode] : null, f.venueName, etkinlikGunu ? `${etkinlikGunu} tarihinde` : null].filter(Boolean).join(' · ')],
    ['En düşük not ortalaması', f.minimumGpa],
    ['Dil şartı', f.languageRequirements.join(', ')],
    ['Yaş şartı', f.ageMin != null && f.ageMax != null ? `${f.ageMin}–${f.ageMax} yaş` : f.ageMin != null ? `En az ${f.ageMin} yaş` : f.ageMax != null ? `En çok ${f.ageMax} yaş` : null],
    ['Gelir şartı', f.incomeRequirement],
    ['Tutar ve ödeme', dogrulanmisTutar(f, 'ayrinti')],
    ['Gerekli belgeler', f.requiredDocuments.join(', ')],
    ['Önemli tarihler', acilis && kapanis ? `${acilis} — ${kapanis}` : kapanis ? `Son başvuru: ${kapanis}` : acilis ? `Başvuru açılışı: ${acilis}` : null],
  ];
  return kutular.flatMap(([baslik, metin]) => (metin == null || metin === '' ? [] : [{ baslik, metin: String(metin) }]));
}

function Ayrinti({ f }: { f: Firsat }) {
  const alt = useSafeAreaInsets().bottom;
  const oturum = useOturum();
  const { gorunum, degistir } = useFirsatKayitlari(oturum.durum === 'giris' ? oturum.kullaniciId : null);
  const kayit = gorunum(f.id);
  const kayitli = kayit === 'kayitli';
  const kapandi = firsatDurumu(f.status, f.applicationDeadline ?? null) === 'expired';
  const cta = opportunityCta(f) as { adres: string; etiket: string } | null;
  const durum = opportunityStatus(f) as keyof typeof OPPORTUNITY_STATUS_LABELS;
  const kurum = f.organizationName.trim();
  const bloklar = aciklamaBloklari(f.description.trim() || f.shortDescription.trim()) as Blok[];
  /* İki damgadan yeni olanı: otomatik kontrol ve elle doğrulama ayrı sütunda. */
  const sonKontrol = uzunTarih([f.sourceCheckedAt, f.lastCheckedAt].filter((x): x is string => Boolean(x)).sort().pop());
  const [mesaj, setMesaj] = useState<string | null>(null);

  const ac = () => {
    if (!cta) return;
    setMesaj(null);
    Linking.openURL(cta.adres).catch(() => setMesaj('Bağlantı açılamadı. Daha sonra tekrar dene.'));
  };
  const kaydet = async () => {
    setMesaj(null);
    if (!(await degistir(f.id))) setMesaj('Kayıt değiştirilemedi. Bağlantını kontrol edip tekrar dene.');
  };
  const paylas = () => {
    Share.share({ title: f.title, message: `${f.title}: ${SITE_ADRESI}/firsatlar/${f.slug}` }).catch(() => undefined);
  };

  return (
    <>
      <ScrollView contentContainerStyle={s.icerik}>
        {kapandi ? (
          <Text style={s.kapandi}>Bu fırsatın süresi doldu. Aşağıdaki bilgiler geçmiş döneme ait; yeni takvim açıklandığında kayıt güncelleniyor.</Text>
        ) : null}
        <View style={s.ana}>
          <View style={s.ust}>
            <SirketLogosu ad={kurum || f.title} adres={f.organizationLogoUrl} boyut={64} />
            <Text style={s.kurum}>{kurum}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Paylaş" onPress={paylas} style={({ pressed }) => [s.yuvarlak, pressed && s.basili]}>
              <Simge ad="share-2" boyut={17} renk={renk.metinKoyu} />
            </Pressable>
            {kayit === 'bilinmiyor' ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={kayitli ? 'Kaydedildi, kaydı kaldır' : 'Kaydet'}
                accessibilityHint={kayit === 'misafir' ? 'Giriş ekranını açar' : undefined}
                accessibilityState={{ selected: kayitli }}
                onPress={kaydet}
                style={({ pressed }) => [s.yuvarlak, kayitli && s.yuvarlakDolu, pressed && s.basili]}
              >
                <Simge ad={kayitli ? 'kayitliDolu' : 'bookmark'} boyut={17} renk={kayitli ? renk.vurguMetin : renk.metinKoyu} />
              </Pressable>
            )}
          </View>
          <View style={s.rozetler}>
            <Hap metin={opportunityTypeLabel(f.opportunityType)} zemin={renk.vurguZemin} yaziRengi={renk.vurguKoyu} />
            <Hap
              metin={OPPORTUNITY_STATUS_LABELS[durum]}
              zemin={durum === 'acik' ? renk.basariZemin : durum === 'yakinda' ? renk.vurguZemin : renk.gri}
              yaziRengi={durum === 'acik' ? renk.basari : durum === 'yakinda' ? renk.vurguKoyu : renk.ikincil}
            />
            {f.verifiedAt ? (
              <View style={s.dogrulandi}>
                <Simge ad="check-circle" boyut={14} renk={renk.basari} />
                <Text style={s.dogrulandiMetni}>Resmî kaynaktan doğrulandı</Text>
              </View>
            ) : null}
          </View>
          <Text style={s.baslik} accessibilityRole="header">{f.title}</Text>
          <ZamanTupu f={f} />
          {bloklar.length ? (
            <View style={s.aciklama}>
              {bloklar.map((b, i) =>
                b.tur === 'liste' ? (
                  <View key={i} style={s.liste}>
                    {b.maddeler.map((m, j) => (
                      <View key={j} style={s.madde}>
                        <Text style={s.metin}>•</Text>
                        <Text style={[s.metin, s.esnek]} selectable>{duz(m)}</Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text key={i} style={b.tur === 'baslik' ? s.araBaslik : s.metin} selectable accessibilityRole={b.tur === 'baslik' ? 'header' : undefined}>
                    {duz(b.parcalar)}
                  </Text>
                ),
              )}
            </View>
          ) : null}
        </View>

        {bilgiKutulari(f).map((b) => (
          <View key={b.baslik} style={s.bilgi}>
            <Text style={s.bilgiAd} accessibilityLabel={b.baslik}>{b.baslik.toLocaleUpperCase('tr')}</Text>
            <Text style={s.bilgiMetni} selectable>{b.metin}</Text>
          </View>
        ))}

        <View style={s.kaynak}>
          <Text style={s.kaynakBaslik} accessibilityRole="header">Resmî kaynak</Text>
          {cta ? (
            <Pressable accessibilityRole="link" accessibilityHint="Kurumun sayfasını tarayıcıda açar" onPress={ac} style={({ pressed }) => [s.kaynakBaglantisi, pressed && s.basili]}>
              <Text style={s.kaynakAdresi}>{cta.adres}</Text>
              <Simge ad="external-link" boyut={14} renk={renk.vurguKoyu} />
            </Pressable>
          ) : (
            <Text style={yazi.ikincil}>Kaynak bağlantısı kayıtta yok.</Text>
          )}
          <Text style={s.kaynakNotu}>
            {sonKontrol ? `Bu kaydı en son ${sonKontrol} tarihinde resmî kaynağından kontrol ettik. ` : f.verifiedAt ? 'Bu kaydın kaynağı doğrulandı. ' : ''}
            Koşullar ve tarihler kurum tarafından değiştirilebilir; başvurmadan önce resmî kaynağı kontrol et.
          </Text>
        </View>
        <DevamListesi eylemler={firsatEylemleri(f.opportunityType)} />
      </ScrollView>

      {mesaj || (cta && !kapandi) ? (
        <View style={[s.altKutu, { paddingBottom: bosluk.m + alt }]}>
          {mesaj ? <Text style={[yazi.ikincil, s.ortaMetin]} accessibilityLiveRegion="polite">{mesaj}</Text> : null}
          {cta && !kapandi ? (
            <>
              <Pressable accessibilityRole="link" accessibilityHint="Kurumun sayfasını tarayıcıda açar" onPress={ac} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
                <Text style={s.dugmeMetni}>{f.applicationUrl ? 'Resmî sitede başvur' : 'Resmî kaynağa git'}</Text>
                <Simge ad="external-link" boyut={17} renk={renk.vurguMetin} />
              </Pressable>
              <Text style={s.altNot}>Başvuru kurumun kendi sayfasında yapılıyor.</Text>
            </>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

/* Web ZamanTupu: kısa vurgu, kesin tarih ve doluluk çubuğu; tarih yoksa çubuk yok, yalnız yönlendirme. */
function ZamanTupu({ f }: { f: Firsat }) {
  const durum = tupDurumu(f) as string;
  const { vurgu, tarih } = tupMetni(f) as { vurgu: string | null; tarih: string | null };
  const r = (TUP_RENKLERI as Record<string, { dolgu: string; kanal: string; yazi: string }>)[durum];
  if (durum === 'takvimsiz' || !r) return <Text style={[yazi.ikincil, s.tup]}>{vurgu}</Text>;
  return (
    <View style={s.tup} accessible accessibilityLabel={tupErisilebilirAd(f)}>
      <View style={s.tupYazi}>
        {vurgu ? <Text style={[s.tupVurgu, { color: r.yazi }]}>{vurgu}</Text> : null}
        {tarih ? <Text style={vurgu ? s.tupTarih : [s.tupVurgu, { color: r.yazi }]}>{tarih}</Text> : null}
      </View>
      <View style={[s.kanal, { backgroundColor: r.kanal }]}>
        <View style={[s.dolgu, { backgroundColor: r.dolgu, width: `${Math.round(tupDolulugu(f) * 100)}%` }]} />
      </View>
    </View>
  );
}

function Hap({ metin, zemin, yaziRengi }: { metin: string; zemin: string; yaziRengi: string }) {
  return (
    <View style={[s.hap, { backgroundColor: zemin }]}>
      <Text style={[s.hapMetni, { color: yaziRengi }]}>{metin}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xl },
  kapandi: { padding: bosluk.m, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.gri, fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.metinKoyu },
  ana: { padding: 20, borderRadius: 24, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge },
  ust: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kurum: { flex: 1, minWidth: 0, marginLeft: 6, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  yuvarlak: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  yuvarlakDolu: { borderColor: renk.vurgu, backgroundColor: renk.vurgu },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: bosluk.l },
  hap: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: kose.tam },
  hapMetni: { fontSize: 11, lineHeight: 17, fontWeight: '700' },
  dogrulandi: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dogrulandiMetni: { fontSize: 11, lineHeight: 17, fontWeight: '600', color: renk.basari },
  baslik: { marginTop: 10, fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.4, color: renk.metin },
  tup: { marginTop: bosluk.m },
  tupYazi: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 8 },
  tupVurgu: { fontSize: 13, lineHeight: 18, fontWeight: '800' },
  tupTarih: { fontSize: 12, lineHeight: 17, fontWeight: '600', color: renk.ikincil },
  kanal: { marginTop: 6, height: 8, borderRadius: 4, overflow: 'hidden' },
  dolgu: { height: 8, borderRadius: 4 },
  aciklama: { marginTop: 20, gap: bosluk.m },
  araBaslik: { marginTop: 4, fontSize: 16, lineHeight: 23, fontWeight: '800', color: renk.metin },
  metin: { fontSize: 15, lineHeight: 24, color: renk.metinKoyu },
  liste: { gap: 6 },
  madde: { flexDirection: 'row', gap: 8 },
  esnek: { flex: 1 },
  bilgi: { gap: 4, padding: 14, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  bilgiAd: { fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 0.5, color: renk.soluk },
  bilgiMetni: { fontSize: 14, lineHeight: 21, color: renk.metin },
  kaynak: { padding: 20, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kaynakBaslik: { fontSize: 16, lineHeight: 24, fontWeight: '800', color: renk.metin },
  kaynakBaglantisi: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  kaynakAdresi: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  kaynakNotu: { marginTop: 8, paddingTop: bosluk.m, borderTopWidth: 1, borderTopColor: renk.gri, fontSize: 12, lineHeight: 19, color: renk.soluk },
  altKutu: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, gap: 6 },
  altNot: { fontSize: 11, lineHeight: 16, textAlign: 'center', color: renk.soluk },
  dugme: { minHeight: 48, flexDirection: 'row', gap: 8, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  basili: { opacity: 0.85 },
});
