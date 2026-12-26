import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  AramaKutusu,
  Bannerlar,
  Duyurular,
  HosGeldin,
  KariyeriniGelistir,
  KariyerTakvimi,
  Kategoriler,
  ProfilKarti,
} from '../../src/bilesenler/anasayfa/Bolumler';
import { OneCikanIlanlar } from '../../src/bilesenler/anasayfa/OneCikanIlanlar';
import { Pano } from '../../src/bilesenler/anasayfa/Pano';
import { anaSayfaBannerlari, anaSayfaDuyurulari, istanbulBugun, kariyerTakvimi, tarihMetni } from '../../src/ortak/ortak';
import { bosluk } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { anaSayfaVerisi, onayliSirketler, populerIlanlar, sonBasvuruIlanlari, tembelYukleyici, type AnaSayfaVerisi, type TembelDurum } from '../../src/veri/ana-sayfa';
import { acikFirsatlar, type Firsat } from '../../src/veri/firsat';
import { useOturum } from '../../src/veri/hesap';
import { supabaseAl } from '../../src/veri/istemci';
import { ilanYukleyici, type IlanOzeti, type YuklemeSonucu } from '../../src/veri/katalog';
import { ogrenciVeIlerleme } from '../../src/veri/profil';

/*
  ANA SAYFA — webin telefon ana sayfasıyla aynı bölümler, aynı sıra
  (25 Aralık 2026, kullanıcı kararı; AnaSayfaVitrini `order` değerleri):
  pano, arama, kategoriler, öne çıkan ilanlar, karşılama ya da profil
  kartı, dönem bannerları, Kariyerini Geliştir, Duyurular, Kariyer Takvimi.

  Katalog hatası yalnız ilan bölümünü etkiler. Fırsat sorgusu düşerse o
  veriye bağlı bölüm çizilmez; "yok" denmez.

  Popüler ve Son Başvuru açılışta okunmuyor, sekmesine ilk dokununca
  okunuyor. Son Başvuru listesi aşağıdaki Duyurular ve Kariyer Takvimi'nin
  de verisi; en yakın tarihler eksik kalmasın diye sayfa ilk kaydırıldığında
  da isteniyor (iki yol tek isteği paylaşıyor).
*/
type Durum = YuklemeSonucu<AnaSayfaVerisi> | { durum: 'yukleniyor' };
type OgrenciSonucu = { kullaniciId: string; veri: Awaited<ReturnType<typeof ogrenciVeIlerleme>> };

const BOS_LISTE: IlanOzeti[] = [];

export default function AnaSayfa() {
  const yukleyici = useMemo(() => ilanYukleyici(() => anaSayfaVerisi(supabaseAl())), []);
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [firsatlar, setFirsatlar] = useState<Firsat[] | null>(null);
  const [populer, setPopuler] = useState<TembelDurum<IlanOzeti[]>>(null);
  const [sonBasvuruDurumu, setSonBasvuru] = useState<TembelDurum<IlanOzeti[]>>(null);
  const tembel = useMemo(
    () => ({
      populer: tembelYukleyici(() => populerIlanlar(supabaseAl()), setPopuler),
      'son-basvuru': tembelYukleyici(() => sonBasvuruIlanlari(supabaseAl()), setSonBasvuru),
    }),
    [],
  );
  const sonBasvuru = sonBasvuruDurumu?.durum === 'veri' ? sonBasvuruDurumu.veri : BOS_LISTE;
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const ogrenciId = oturum.durum === 'giris' && oturum.rol === 'student' ? oturum.kullaniciId : null;

  const yukle = useCallback(
    (yenileme = false) => {
      if (yenileme) {
        setYenileniyor(true);
        void onayliSirketler(supabaseAl(), true);
        void tembel.populer.yenile();
        void tembel['son-basvuru'].yenile();
      } else setDurum({ durum: 'yukleniyor' });
      yukleyici.yukle().then((sonuc) => {
        setYenileniyor(false);
        if (!sonuc) return; /* eski istek */
        /* Yenileme düşerse eldeki liste korunur. */
        setDurum((onceki) => (yenileme && sonuc.durum === 'hata' && onceki.durum === 'veri' ? onceki : sonuc));
      });
      acikFirsatlar().then(setFirsatlar, () => setFirsatlar((o) => o ?? []));
    },
    [yukleyici, tembel],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  /*
    Profil ekrana her dönüşte yeniden okunur: düzenlemeden dönünce kart
    güncellenir ya da kaybolur. Okunamazsa kart da "Senin İçin" de çizilmez.
  */
  const [ogrenciSonucu, setOgrenciSonucu] = useState<OgrenciSonucu | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!ogrenciId) return;
      let canli = true;
      ogrenciVeIlerleme(ogrenciId).then(
        (veri) => canli && setOgrenciSonucu({ kullaniciId: ogrenciId, veri }),
        () => canli && setOgrenciSonucu((o) => (o?.kullaniciId === ogrenciId ? o : { kullaniciId: ogrenciId, veri: null })),
      );
      return () => {
        canli = false;
      };
    }, [ogrenciId]),
  );
  const okunan = ogrenciId && ogrenciSonucu?.kullaniciId === ogrenciId ? ogrenciSonucu : null;
  const ogrenci = okunan?.veri?.ogrenci ?? null;
  const ilerleme = okunan?.veri?.ilerleme ?? null;

  const { bannerlar, duyurular, takvim } = useMemo(() => {
    const simdi = new Date();
    /* En yakın gerçek son başvuru: ilan ya da fırsat, hangisi önceyse (web enYakinSonTarih). */
    const ilan = sonBasvuru[0];
    const firsat = firsatlar?.find((f) => f.applicationDeadline);
    const ilk = [
      ilan?.sonBasvuru ? { baslik: `${ilan.sirket}: ${ilan.baslik}`, tarih: ilan.sonBasvuru, href: `/ilan/${ilan.id}` } : null,
      firsat?.applicationDeadline ? { baslik: firsat.title, tarih: firsat.applicationDeadline, href: `/firsatlar/${firsat.id}` } : null,
    ]
      .filter((x) => x !== null)
      .sort((a, b) => Date.parse(a.tarih) - Date.parse(b.tarih))[0];
    return {
      bannerlar: anaSayfaBannerlari({ simdi, firsatlar: firsatlar as never }),
      duyurular: anaSayfaDuyurulari({
        simdi,
        sonTarih: ilk ? { ...ilk, tarih: tarihMetni(ilk.tarih, { yil: false }) ?? ilk.tarih } : null,
        enFazla: 3,
      }),
      takvim: kariyerTakvimi({
        ilanlar: sonBasvuru.map((i) => ({ id: i.id, title: i.baslik, companyName: i.sirket, applicationDeadline: i.sonBasvuru, href: `/ilan/${i.id}` })),
        /* Uygulamanın fırsat ekranı kimlikle açılıyor; slug yerine kimlik veriliyor. */
        firsatlar: (firsatlar ?? []).map((f) => ({ ...f, slug: f.id })),
        bugun: istanbulBugun(simdi),
        enFazla: 6,
      }),
    };
  }, [sonBasvuru, firsatlar]);

  return (
    <ScrollView
      style={s.sayfa}
      contentContainerStyle={s.icerik}
      onScrollBeginDrag={() => void tembel['son-basvuru'].iste()}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
    >
      <Pano />
      <AramaKutusu />
      <Kategoriler
        toplam={durum.durum === 'veri' ? durum.veri.toplam : 0}
        yurtDisi={durum.durum === 'veri' ? durum.veri.yurtDisi : 0}
        /* Katalog gelmeden fırsat kutucukları çizilseydi ilan kutucukları gelince yerleri kayardı. */
        firsatlar={durum.durum === 'yukleniyor' ? null : firsatlar}
      />
      <OneCikanIlanlar
        durum={durum}
        populer={populer}
        sonBasvuru={sonBasvuruDurumu}
        onSekme={(id) => void tembel[id].iste()}
        onSekmeTekrar={(id) => void tembel[id].tekrar()}
        ogrenci={ogrenci}
        ogrenciBekleniyor={oturum.durum === 'yukleniyor' || (ogrenciId !== null && !okunan)}
        kullaniciId={kullaniciId}
        onTekrar={() => yukle()}
      />
      {oturum.durum === 'misafir' ? <HosGeldin /> : ilerleme && !ilerleme.tamam ? <ProfilKarti oran={ilerleme.oran} /> : null}
      {bannerlar.length > 0 ? (
        <View style={s.bannerlar}>
          <Bannerlar liste={bannerlar} />
        </View>
      ) : null}
      <KariyeriniGelistir />
      <Duyurular satirlar={duyurular} />
      <KariyerTakvimi satirlar={takvim} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { paddingHorizontal: bosluk.l, paddingTop: bosluk.m, paddingBottom: bosluk.xl, gap: bosluk.m },
  bannerlar: { gap: bosluk.m },
});
