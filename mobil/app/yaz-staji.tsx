import { router, Stack } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { useKayitlar, type KayitGorunumu } from '../src/bilesenler/ilan-durumu';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { SecenekSatiri, SecimKutusu, SecimPenceresi } from '../src/bilesenler/Secim';
import { Simge, type SimgeAdi } from '../src/bilesenler/Simge';
import { SirketLogosu } from '../src/bilesenler/SirketLogosu';
import { ilaniAc, webAdresineGit } from '../src/bilesenler/yonlendirme';
import { ilanKonumEtiketi, yazStajiYili } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import { logoAdresi } from '../src/veri/ilan-bicimi';
import { supabaseAl } from '../src/veri/istemci';
import { CALISMA_ADI } from '../src/veri/karar-seridi';
import { ilanYukleyici, type YuklemeSonucu } from '../src/veri/katalog';
import {
  BOS_YAZ_SUZGECI,
  yazCalismasi,
  yazSayilari,
  yazSecenekleri,
  yazSirala,
  yazSiralamalari,
  yazSuz,
  yazVerisiniOku,
  yazYiliYaziyor,
  type YazIlani,
  type YazSirasi,
  type YazSuzgeci,
  type YazVerisi,
} from '../src/veri/yaz-staji';

/*
  YAZ STAJI — web /staj-ilanlari/yaz-staji'nin telefon düzeni (25 Aralık 2026).
  Ana sayfa bannerı ve takvim artık buraya geliyor, tarayıcıya değil.
  Webdeki numaralı sayfalar yok: uzun liste burada sanal, tek akışta kayıyor.
*/
const SAYI_SIMGELERI: SimgeAdi[] = ['briefcase', 'bina', 'calendar'];

const YazKarti = memo(function YazKarti({ ilan, yil, kayit, onKaydet }: { ilan: YazIlani; yil: number; kayit: KayitGorunumu; onKaydet: (id: string) => void }) {
  const sirket = ilan.companies?.name ?? '';
  const calisma = yazCalismasi(ilan);
  const haplar = (
    [
      ['map-pin', ilan.il || ilan.city ? ilanKonumEtiketi(ilan as never) : null],
      ['dizustu', calisma && CALISMA_ADI[calisma]],
      ['calendar', yazYiliYaziyor(ilan, yil) ? `${yil} Yaz Stajı` : null],
    ] as Array<[SimgeAdi, string | null]>
  ).filter(([, m]) => m);
  const kayitli = kayit === 'kayitli';
  return (
    <View style={s.kart}>
      <View style={s.kartUst}>
        <SirketLogosu ad={sirket} adres={logoAdresi(ilan.companies?.logo_url)} boyut={64} />
        <View style={s.esnek}>
          <Text style={s.kartBasligi} accessibilityRole="header">{ilan.title}</Text>
          {sirket ? (
            <View style={s.sirketSatiri} accessible accessibilityLabel={ilan.companies?.verified ? `${sirket}, doğrulanmış şirket` : sirket}>
              <Text style={s.sirket}>{sirket}</Text>
              {ilan.companies?.verified === true ? <Simge ad="onayli" boyut={16} renk={renk.vurgu} /> : null}
            </View>
          ) : null}
          <View style={s.haplar}>
            {haplar.map(([simge, metin]) => (
              <View key={simge} style={s.hap}>
                <Simge ad={simge} boyut={14} renk={renk.vurguKoyu} />
                <Text style={s.hapMetni}>{metin}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
      <View style={s.kartAlt}>
        {kayit === 'bilinmiyor' ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: kayitli }}
            accessibilityLabel={`${kayit === 'misafir' ? 'Kaydetmek için giriş yap' : kayitli ? 'Kayıtlardan çıkar' : 'Daha sonra bakmak için kaydet'}: ${ilan.title}`}
            onPress={() => onKaydet(ilan.id)}
            style={({ pressed }) => [s.kaydet, pressed && s.basili]}
          >
            <Simge ad={kayitli ? 'kayitliDolu' : 'bookmark'} boyut={20} renk={kayitli ? renk.vurgu : renk.metinKoyu} />
          </Pressable>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel={`${ilan.title} ilanını incele`} onPress={() => ilaniAc(ilan.id)} style={({ pressed }) => [s.incele, pressed && s.basili]}>
          <Text style={s.inceleMetni}>İlanı İncele</Text>
          <Simge ad="arrow-right" boyut={16} renk={renk.vurguMetin} />
        </Pressable>
      </View>
    </View>
  );
});

const BOS: YazIlani[] = [];

export default function YazStajiEkrani() {
  const alt = useSafeAreaInsets().bottom;
  const yukleyici = useMemo(() => ilanYukleyici(() => yazVerisiniOku(supabaseAl())), []);
  const [sonuc, setSonuc] = useState<YuklemeSonucu<YazVerisi> | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);
  const yukle = useCallback(async () => {
    const gelen = await yukleyici.yukle();
    /* Yenileme düşerse eldeki liste kalır. */
    if (gelen) setSonuc((o) => (gelen.durum === 'hata' && o?.durum === 'veri' ? o : gelen));
  }, [yukleyici]);
  useEffect(() => {
    yukle();
  }, [yukle]);

  const [suzgec, setSuzgec] = useState<YazSuzgeci>(BOS_YAZ_SUZGECI);
  const [sira, setSira] = useState<YazSirasi>('onerilen');
  const [panelAcik, setPanelAcik] = useState(false);
  const [siraAcik, setSiraAcik] = useState(false);
  const sec = (ek: Partial<YazSuzgeci>) => setSuzgec((o) => ({ ...o, ...ek }));

  const oturum = useOturum();
  const { gorunum, degistir } = useKayitlar(oturum.durum === 'giris' ? oturum.kullaniciId : null);

  const veri = sonuc?.durum === 'veri' ? sonuc.veri : null;
  const ilanlar = veri?.ilanlar ?? BOS;
  const yil = veri?.yil ?? yazStajiYili();
  const secenek = useMemo(() => yazSecenekleri(ilanlar, veri?.alanlar ?? []), [ilanlar, veri]);
  const siralar = useMemo(() => yazSiralamalari(ilanlar), [ilanlar]);
  const gorunen = useMemo(() => yazSirala(yazSuz(ilanlar, suzgec), sira), [ilanlar, suzgec, sira]);
  const seciliAdet = suzgec.calisma.length + Number(suzgec.sehir !== '') + Number(suzgec.alan !== '');
  const sayili = (x: { id: string; ad: string; adet: number }) => ({ id: x.id, etiket: `${x.ad} (${x.adet})` });

  const temizle = (
    <Pressable accessibilityRole="button" onPress={() => setSuzgec(BOS_YAZ_SUZGECI)} style={s.temizle}>
      <Text style={s.bag}>Temizle</Text>
    </Pressable>
  );

  const ust = (
    <View style={s.ust}>
      <View style={s.kahraman}>
        <View style={s.kahramanMetni}>
          <View style={s.rozet}>
            <Simge ad="sun" boyut={16} renk={renk.vurgu} />
            <Text style={s.rozetMetni}>Yaz stajı</Text>
          </View>
          <Text style={s.baslik} accessibilityRole="header">
            Yaz Stajı İlanları <Text style={s.yil}>{yil}</Text>
          </Text>
          <Text style={s.giris}>Başlığında yaz dönemi geçen açık staj ilanları tek yerde. Başvuru şirketin kendi sayfasında yapılıyor.</Text>
          {veri ? (
            <View style={s.sayilar}>
              {yazSayilari(ilanlar, yil).map(([n, ad], i) => (
                <View key={ad} style={s.sayi} accessible accessibilityLabel={`${n} ${ad}`}>
                  <View style={s.sayiSimgesi}>
                    <Simge ad={SAYI_SIMGELERI[i]} boyut={20} renk={renk.vurgu} />
                  </View>
                  <Text style={s.sayiDegeri}>{n}</Text>
                  <Text style={s.sayiAdi}>{ad}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
        <Image source={require('../assets/yaz-staji-ogrenciler.webp')} style={s.gorsel} accessibilityIgnoresInvertColors />
      </View>

      <View style={s.bilgi}>
        <Simge ad="info" boyut={20} renk={renk.vurgu} />
        <Text style={s.bilgiMetni}>
          Yaz stajının başvurusu yazın değil, kışın yapılıyor:{' '}
          <Text style={s.bag} accessibilityRole="link" onPress={() => webAdresineGit('/rehber/yaz-staji-ne-zaman-basvurulur')}>hangi ay ne açılıyor</Text>. Okulun stajı zorunlu tutuyorsa{' '}
          <Text style={s.bag} accessibilityRole="link" onPress={() => webAdresineGit('/rehber/zorunlu-staj-rehberi')}>zorunlu staj rehberine</Text> de bak.
        </Text>
      </View>

      {ilanlar.length > 0 ? (
        <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: panelAcik }} onPress={() => setPanelAcik((o) => !o)} style={({ pressed }) => [s.filtre, pressed && s.basili]}>
            <Simge ad="filter" boyut={16} renk={renk.vurgu} />
            <Text style={s.filtreMetni}>Filtreler{seciliAdet > 0 ? ` (${seciliAdet})` : ''}</Text>
            <Simge ad={panelAcik ? 'chevron-up' : 'chevron-down'} boyut={16} renk={renk.metin} />
          </Pressable>
          {panelAcik ? (
            <View style={s.panel}>
              {seciliAdet > 0 ? temizle : null}
              <View>
                <Text style={s.alanBasligi}>Çalışma yeri</Text>
                {secenek.calisma.map((x) => (
                  <SecenekSatiri
                    key={x.id}
                    tip="checkbox"
                    etiket={x.ad}
                    adet={x.adet}
                    secili={suzgec.calisma.includes(x.id)}
                    onPress={() => sec({ calisma: suzgec.calisma.includes(x.id) ? suzgec.calisma.filter((y) => y !== x.id) : [...suzgec.calisma, x.id] })}
                  />
                ))}
              </View>
              {secenek.sehirler.length > 0 ? (
                <View style={s.secim}>
                  <Text style={s.alanBasligi}>Şehir</Text>
                  <SecimKutusu baslik="Şehir" secili={suzgec.sehir} secenekler={[{ id: '', etiket: 'Tüm şehirler' }, ...secenek.sehirler.map(sayili)]} onSec={(sehir) => sec({ sehir })} />
                </View>
              ) : null}
              {secenek.alanlar.length > 0 ? (
                <View style={s.secim}>
                  <Text style={s.alanBasligi}>Alan</Text>
                  <SecimKutusu baslik="Alan" secili={suzgec.alan} secenekler={[{ id: '', etiket: 'Tüm alanlar' }, ...secenek.alanlar.map(sayili)]} onSec={(alan) => sec({ alan })} />
                  {/* Alanı boş ilan bir alan seçilince düşüyor; sessizce kaybolmasın. */}
                  {secenek.alansiz > 0 ? <Text style={yazi.kucuk}>{secenek.alansiz} ilanın alanı belli değil; alan seçince listede görünmezler.</Text> : null}
                </View>
              ) : null}
            </View>
          ) : null}
          <View style={s.siraSatiri}>
            <Text style={s.adet} accessibilityLiveRegion="polite">
              <Text style={s.kalin}>{gorunen.length}</Text> ilan listeleniyor
            </Text>
            {siralar.length > 1 ? (
              <Pressable accessibilityRole="button" accessibilityHint="Sıralama seçeneklerini açar" onPress={() => setSiraAcik(true)} style={({ pressed }) => [s.sira, pressed && s.basili]}>
                <Text style={s.siraMetni}>
                  Sıralama: <Text style={s.kalin}>{siralar.find((x) => x.id === sira)?.ad}</Text>
                </Text>
                <Simge ad="chevron-down" boyut={16} renk={renk.soluk} />
              </Pressable>
            ) : null}
          </View>
          <SecimPenceresi baslik="İlanları sırala" acik={siraAcik} kapat={() => setSiraAcik(false)} secili={sira} secenekler={siralar.map((x) => ({ id: x.id, etiket: x.ad }))} onSec={setSira} />
        </>
      ) : null}
    </View>
  );

  return (
    <>
      <Stack.Screen options={LOGO_BASLIK('Yaz stajı')} />
      <FlatList
        style={s.sayfa}
        contentContainerStyle={[s.icerik, { paddingBottom: alt + bosluk.xl }]}
        data={gorunen}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <YazKarti ilan={item} yil={yil} kayit={gorunum(item.id)} onKaydet={degistir} />}
        ItemSeparatorComponent={Ayrac}
        initialNumToRender={5}
        maxToRenderPerBatch={6}
        windowSize={5}
        ListHeaderComponent={ust}
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            onRefresh={() => {
              setYenileniyor(true);
              yukle().finally(() => setYenileniyor(false));
            }}
            colors={[renk.vurgu]}
            tintColor={renk.vurgu}
          />
        }
        ListEmptyComponent={
          sonuc === null ? (
            <IskeletListesi />
          ) : sonuc.durum === 'hata' ? (
            <BaglantiHatasi
              tur={sonuc.tur}
              onTekrar={() => {
                setSonuc(null);
                yukle();
              }}
            />
          ) : ilanlar.length === 0 ? (
            <Text style={s.bos}>Şu anda açık yaz stajı ilanı yok.</Text>
          ) : (
            <View style={s.bosKutu}>
              <Text style={s.bos}>Bu filtrelere uyan yaz stajı ilanı yok.</Text>
              <Text style={yazi.ikincil}>Filtreleri temizleyince {ilanlar.length} ilan yeniden listelenir.</Text>
              {temizle}
            </View>
          )
        }
        ListFooterComponent={
          sonuc ? (
            <Pressable accessibilityRole="link" onPress={() => router.navigate('/ilanlar')} style={s.altBag}>
              <Text style={s.bag}>Türkiye'deki tüm staj ilanları →</Text>
            </Pressable>
          ) : undefined
        }
      />
    </>
  );
}

function Ayrac() {
  return <View style={s.ayrac} />;
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l },
  ust: { gap: bosluk.l, paddingBottom: bosluk.m },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.8 },
  kahraman: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#E3EDFE', backgroundImage: 'linear-gradient(to bottom right, #EFF6FF, #DBEAFE)' },
  kahramanMetni: { padding: 20, paddingBottom: bosluk.s },
  rozet: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32, paddingHorizontal: bosluk.m, borderRadius: kose.m, backgroundColor: renk.vurguKenar },
  rozetMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  baslik: { marginTop: bosluk.m, fontSize: 28, lineHeight: 36, fontWeight: '900', letterSpacing: -0.7, color: renk.metin },
  yil: { color: renk.vurgu },
  giris: { marginTop: bosluk.s, fontSize: 14, lineHeight: 23, color: renk.metinKoyu },
  sayilar: { flexDirection: 'row', gap: bosluk.s, marginTop: bosluk.l },
  sayi: { flex: 1 },
  sayiSimgesi: { width: 40, height: 40, borderRadius: kose.m, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  sayiDegeri: { marginTop: 6, fontSize: 18, lineHeight: 24, fontWeight: '800', color: renk.metin },
  sayiAdi: { fontSize: 13, lineHeight: 19, color: renk.metinKoyu },
  gorsel: { width: '100%', height: undefined, aspectRatio: 785 / 270 },
  bilgi: { flexDirection: 'row', gap: bosluk.m, padding: bosluk.l, borderRadius: kose.l, borderWidth: 1, borderColor: renk.vurguKenar, backgroundColor: renk.vurguZemin },
  bilgiMetni: { flex: 1, fontSize: 14, lineHeight: 23, color: renk.metinKoyu },
  bag: { fontSize: 14, lineHeight: 23, fontWeight: '700', color: renk.vurguKoyu },
  filtre: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: bosluk.l, borderRadius: kose.m, borderWidth: 1, borderColor: renk.nokta, backgroundColor: renk.yuzey },
  filtreMetni: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  panel: { gap: bosluk.l, padding: bosluk.l, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  temizle: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.s },
  secim: { gap: 6 },
  alanBasligi: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  siraSatiri: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s },
  adet: { fontSize: 15, lineHeight: 22, color: renk.metinKoyu },
  kalin: { fontWeight: '700', color: renk.metin },
  sira: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.nokta, backgroundColor: renk.yuzey },
  siraMetni: { fontSize: 13, lineHeight: 18, color: renk.ikincil },
  kart: { gap: bosluk.m, padding: bosluk.l, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kartUst: { flexDirection: 'row', gap: bosluk.m },
  kartBasligi: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin },
  sirketSatiri: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sirket: { flexShrink: 1, fontSize: 14, lineHeight: 22, color: renk.ikincil },
  haplar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: bosluk.s },
  hap: { maxWidth: '100%', minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: bosluk.m, borderRadius: kose.tam, backgroundColor: renk.vurguZemin },
  hapMetni: { flexShrink: 1, fontSize: 13, lineHeight: 18, color: renk.metinKoyu },
  kartAlt: { flexDirection: 'row', gap: bosluk.m },
  kaydet: { width: 44, height: 44, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, alignItems: 'center', justifyContent: 'center' },
  incele: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: kose.m, backgroundColor: renk.vurgu },
  inceleMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },
  ayrac: { height: bosluk.m },
  bosKutu: { alignItems: 'center', gap: bosluk.xs, paddingVertical: bosluk.l },
  bos: { textAlign: 'center', fontSize: 15, lineHeight: 22, fontWeight: '600', color: renk.metin },
  altBag: { minHeight: 48, justifyContent: 'center', marginTop: bosluk.s },
});
