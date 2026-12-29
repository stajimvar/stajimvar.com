import React from 'react';
import { BadgeCheck, Bookmark, Heart, MessageCircle, Pin, Send } from 'lucide-react';
import { YUZEY } from '../../ui/tokens';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  SOSYAL_PAYLASIM_KOVASI,
  begen,
  begeniyiKaldir,
  kaydet,
  kaydiKaldir,
  PAYLASIM_TURLERI,
  type AkisPaylasimi,
  type BegeniDurumu,
} from '../../lib/queries/sosyal';
import { useGorselAdresleri } from './useGorselAdresleri';
import { ProfilFotografi } from './ProfilFotografi';
import { ResmiTik } from './ResmiTik';
import { PaylasimAciklamasi } from './PaylasimAciklamasi';
import { SoruAlintisi } from './SoruAlintisi';
import { sorudanAyir } from '../../lib/gunun-sorusu.mjs';
import { ogrenciKimligiGorunurMu } from '../../lib/sosyal-profil-kimligi.mjs';
import { gecenSure } from '../../lib/gecen-sure.mjs';
import { YorumBolumu } from './YorumBolumu';
import { KisalanGorsel, gorselKisaltilirMi } from './KisalanGorsel';
import { useOneCikar } from './OneCikarma';
import { PaylasimSecenekleri } from './PaylasimSecenekleri';
import { PaylasimSilOnayi } from './PaylasimSil';
import { LG_SORGUSU, SM_SORGUSU, useGenisEkran } from './useGenisEkran';
import { AlanaAc } from './AlanaAc';

/**
 * Akıştaki tek paylaşım.
 *
 * YOĞUNLUK INSTAGRAM'DAN, RENKLER STAJIMVAR'DAN
 * ---------------------------------------------
 * Telefonda kart kabuğu yok: yazar satırı, tam genişlikte görsel, eylem
 * satırı, açıklama. Aralarında gri bant yok — akış kesintisiz bir beyaz
 * yüzey ve paylaşımları ayıran şey görselin kendisi.
 *
 * `sm:` üstünde ortalanmış sütunun içinde kart kenarlığı geri geliyor:
 * orada içerik ekranın tamamını kaplamıyor ve nerede bittiğinin
 * görünmesi gerekiyor.
 *
 * YORUM EYLEMİ YOK
 * ----------------
 * Beğeni (`post_likes`) ve kaydetme (`post_saves`) tabloları var ve bu
 * satırdaki iki düğme gerçekten onlara yazıyor. Yorum için tablo, RLS
 * ve uç HİÇ YOK — çalışmayan bir yorum düğmesi çizmek, olmayan bir
 * özelliği varmış gibi göstermek olurdu. Eklenmesi bir veritabanı göçü
 * gerektiriyor.
 */

interface Props {
  paylasim: AkisPaylasimi;
  /** Beğeni durumu akıştan toplu geliyor; her kart kendi isteğini atmıyor. */
  begeni: BegeniDurumu | undefined;
  kayitliMi: boolean;
  /**
   * Kayıt durumu okundu mu. Akış kayıt sorgusunu beklemeden çiziliyor;
   * okunmadan basılan "Kaydet", zaten kayıtlı paylaşımda ters işlem yapardı.
   */
  kayitBilinmiyor?: boolean;
  /**
   * Yazarın eski kamera düğmesiyle yüklenmiş fotoğrafı — YEDEK.
   *
   * `social_profiles.avatar_path` boş olan kullanıcı akışta baş harfle
   * görünüyordu; oysa fotoğrafı var, yalnız eski kolonda
   * (`student_profiles.avatar_url`). Profil ekranı bu yedeği zaten
   * kullanıyor (`ogrenciAvatarAdresi`), akış kullanmıyordu.
   *
   * Yalnız OTURUM SAHİBİNİN kendi paylaşımında dolu geliyor: başkasının
   * `student_profiles` satırı akışa açık değil ve olmayan bir adresi
   * uydurmak yerine baş harf çiziliyor.
   */
  yedekAvatarAdresi?: string | null;
  onProfilAc: (kullaniciAdi: string) => void;
  /**
   * Resmî içerikleri sessize alma.
   *
   * Yalnız resmî kartta anlamlı; verilmezse düğme hiç çizilmiyor.
   * Kaynağı kaldırmak diye bir şey yok — bu, kullanıcının elindeki tek
   * düğme ve geri alınabilir olması bilinçli.
   */
  onSessizeAl?: () => void | Promise<void>;
  /** Beğeni/kayıt değişince üst bileşen kendi haritasını güncelliyor. */
  onBegeniDegisti: (postId: string, yeni: BegeniDurumu) => void;
  onKayitDegisti: (postId: string, kayitli: boolean) => void;
  /** Yorum sayısı akıştan toplu geliyor (20270328010000); bilinmiyorsa yazılmıyor. */
  yorumAdedi?: number;
  /** Paylaşım sayfasında (bildirimden gelinen) yorumlar açık başlıyor. */
  yorumlarAcikBaslar?: boolean;
  /**
   * Topluluk akışında telefonda kart (22 Aralık 2026, kullanıcı isteği): açık
   * gri zeminde yuvarlak köşe, ince kenar, sıkı iç boşluk. Kulüp, profil ve
   * paylaşım sayfaları vermiyor; geniş ekranda bir şey değiştirmiyor.
   */
  telefonKarti?: boolean;
  /**
   * Topluluk akışının görünümü (28 Aralık 2026, kullanıcı tasarımı): eylemler
   * yazılı, geniş ekranda altta "Yorum yaz…" satırı, kısa yazı daha büyük, fotoğraf kartın
   * tam genişliğinde ve uzunsa kısaltılmış, şirkette "Şirket" etiketi. Öteki
   * sayfalar vermiyor; onların kartı değişmedi.
   */
  yazili?: boolean;
  /** Yalnız `yazili`de: "Yorum yaz…" satırının başındaki kendi fotoğrafın. */
  benimAvatarim?: React.ReactNode;
  /** Profil listesinde öne çıkan paylaşım: kartın başında etiketi çiziliyor. */
  oneCikan?: boolean;
  /** Yalnız sahibin kendi profil listesinde: öne çıkar / kaldır. Verilmezse düğme DOM'a girmiyor. */
  onOneCikar?: () => Promise<void>;
  /** Yalnız sahibin kendi listesinde; kart onu eski "bağlantılarım" paylaşımında çiziyor. */
  onAlanaAc?: () => Promise<void>;
  /** Yalnız sahibin kendi listesinde: ⋯ menüsünde "Sil". Sunucu sildikten sonra çağrılıyor. */
  onSilindi?: (postId: string) => void;
  /** Başlığın sağındaki ⋯ menüsü (kulüp paylaşımı). */
  menu?: React.ReactNode;
}

const EYLEM = `inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-gray-800 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`;

const ONE_CIKAR = `inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`;

/* 320 pikselde dört eylem kartı 1 piksel taşırıyordu (ölçüldü); orada simge arası dar. */
const YAZILI_EYLEM = `inline-flex min-h-11 cursor-pointer items-center gap-2 max-[359px]:gap-1.5 rounded-lg px-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 sm:px-3 ${RENK_GECISI} ${ODAK_HALKASI}`;

/** Bu uzunluğa kadar yazı tek başına bir cümle; büyük punto kartı doldurmuyor. */
const KISA_YAZI = 100;

export const AkisKarti: React.FC<Props> = ({
  paylasim,
  begeni,
  kayitliMi,
  kayitBilinmiyor = false,
  yedekAvatarAdresi = null,
  onProfilAc,
  onSessizeAl,
  onBegeniDegisti,
  onKayitDegisti,
  yorumAdedi = 0,
  yorumlarAcikBaslar = false,
  telefonKarti = false,
  yazili = false,
  benimAvatarim,
  oneCikan = false,
  onOneCikar,
  onAlanaAc,
  onSilindi,
  menu,
}) => {
  const vitrin = useOneCikar(oneCikan, onOneCikar);
  const secenekRef = React.useRef<HTMLButtonElement>(null);
  const [silAcik, setSilAcik] = React.useState(false);
  /*
    PROFİLDEKİ KART TELEFONDA (29 Aralık 2026, kullanıcı onaylı görsel):
    fotoğraf kartın iki kenarına yaslı. 4:5 çerçevede `contain` dik fotoğrafın
    yanlarında gri şerit bırakıyordu; Topluluk'taki kısalan görsel burada da,
    dokununca tamamı açılıyor.
  */
  const genisEkran = useGenisEkran(SM_SORGUSU);
  const telefonda = telefonKarti && !yazili && !genisEkran;
  const tk = (sinif: string) => (telefonKarti ? ` ${sinif}` : '');
  const [yorumlarAcik, setYorumlarAcik] = React.useState(yorumlarAcikBaslar);
  /*
    Satırdan açılınca imleç yorum kutusunda. Düğmeyle açılınca yalnız telefonda
    ve henüz yorum yokken: okunacak yorum varken klavye onları örterdi.
  */
  const [yorumaOdaklan, setYorumaOdaklan] = React.useState(false);
  const [kopyalandi, setKopyalandi] = React.useState(false);
  const [gorselAcik, setGorselAcik] = React.useState(false);
  const [yorumSayisi, setYorumSayisi] = React.useState(yorumAdedi);
  React.useEffect(() => setYorumSayisi(yorumAdedi), [yorumAdedi]);
  const { adresler } = useGorselAdresleri(
    SOSYAL_PAYLASIM_KOVASI,
    paylasim.gorseller.map((g) => g.storageYolu),
  );
  const [sira, setSira] = React.useState(0);
  const [islemde, setIslemde] = React.useState(false);

  const ad = paylasim.yazar.gorunenAd ?? (paylasim.yazar.kullaniciAdi ? `@${paylasim.yazar.kullaniciAdi}` : 'Kişi');
  /* 20 Aralık 2026 (kullanıcı tasarımı): ad altında kulüp (sektör) · geçen süre. */
  /* Kulüpte sektör adı her kartta aynı olurdu; orada bölüm yazıyor. */
  const kulupte = paylasim.kitle === 'kulup';
  /* Resmî hesabın bölümü yazılmıyor (profildeki kural); satırda yalnız zaman kalıyor. */
  const altSatir = [kulupte ? (ogrenciKimligiGorunurMu(paylasim.yazar.resmiMi) ? paylasim.yazar.bolumAdi : null) : (paylasim.yazar.sektorAdi ?? paylasim.yazar.bolumAdi), gecenSure(paylasim.olusturmaAni)]
    .filter(Boolean)
    .join(' · ');

  /* Günün sorusuna cevapsa: cevap üstte, soru alıntı kartında. */
  const yanit = sorudanAyir(paylasim.aciklama);
  const govde = yanit?.cevap ?? paylasim.aciklama ?? '';

  const profilAc = () => {
    if (paylasim.yazar.kullaniciAdi) onProfilAc(paylasim.yazar.kullaniciAdi);
  };

  const begeniDegistir = async () => {
    if (islemde || !begeni) return;
    setIslemde(true);
    const hedef = !begeni.begendimMi;
    /* İyimser güncelleme: dokunma ile boyama arasında bekleme olmuyor. */
    onBegeniDegisti(paylasim.id, {
      begendimMi: hedef,
      adet: Math.max(0, begeni.adet + (hedef ? 1 : -1)),
    });
    try {
      await (hedef ? begen(paylasim.id) : begeniyiKaldir(paylasim.id));
    } catch {
      /* Sunucu kabul etmediyse ekrandaki durum geri alınıyor: sessiz
         başarısızlık, beğenilmiş gibi görünen bir satır bırakırdı. */
      onBegeniDegisti(paylasim.id, begeni);
    } finally {
      setIslemde(false);
    }
  };

  const kayitDegistir = async () => {
    const hedef = !kayitliMi;
    onKayitDegisti(paylasim.id, hedef);
    try {
      await (hedef ? kaydet(paylasim.id) : kaydiKaldir(paylasim.id));
    } catch {
      onKayitDegisti(paylasim.id, kayitliMi);
    }
  };

  const paylas = async () => {
    /* Yazılı "Gönder" paylaşımın kendisini gönderiyor; kim açabilir, onu sunucu belirliyor. */
    const adres = yazili
      ? `${window.location.origin}/paylasim/${paylasim.id}`
      : paylasim.yazar.kullaniciAdi
      ? `${window.location.origin}/profil/${paylasim.yazar.kullaniciAdi}`
      : window.location.origin;
    try {
      if (navigator.share) await navigator.share({ url: adres, title: ad });
      else {
        await navigator.clipboard.writeText(adres);
        setKopyalandi(true);
        window.setTimeout(() => setKopyalandi(false), 2000);
      }
    } catch {
      /* Kullanıcı paylaşım sayfasını kapattıysa yapılacak bir şey yok. */
    }
  };

  return (
    /*
      Kabuk ortak belirteçten: liste ekranlarındaki kartlarla AYNI —
      telefonda köşesiz ve yalnız bir alt çizgi, `sm:` üstünde kart.
      Akış tek yerde elle yazılınca ötekilerden farklı kalıyordu
      (ayırıcı çizgisi yoktu, komşu paylaşımlar birbirine yapışıyordu).
    */
    <article className={`bg-white ${YUZEY.kabuk}${tk('max-lg:mx-2.5 max-lg:rounded-2xl max-lg:border')}`}>
      {oneCikan && (
        <div className={`flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-4 pt-1${tk('max-lg:px-3.5')}`}>
          <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-blue-700">
            <Pin aria-hidden className="h-4 w-4" /> Öne çıkan paylaşım
          </p>
          {onOneCikar && !telefonda && (
            <button type="button" ref={vitrin.dugmeRef} onClick={() => void vitrin.cevir()} className={ONE_CIKAR}>
              {vitrin.etiket}
            </button>
          )}
        </div>
      )}
      {vitrin.hata && (
        <p role="alert" className="px-4 pt-2 text-[13px] font-semibold text-rose-700">{vitrin.hata}</p>
      )}
      {/* -------------------------------------------------- yazar satırı */}
      <header className={`flex items-center gap-3 px-4 py-2.5${tk('max-lg:px-3.5 max-lg:pb-2 max-lg:pt-3')}`}>
        <button type="button" onClick={profilAc} className={`shrink-0 cursor-pointer rounded-full ${ODAK_HALKASI}`}>
          {/*
            ŞİRKET LOGOSU YEDEKTE (27 Eylül 2026): takip listesindeki
            kuralın aynısı — sosyal profil fotoğrafı varsa o, yoksa
            kurumsal logo, o da yoksa baş harf. Öğrencinin eski kolondaki
            fotoğrafı (`yedekAvatarAdresi`) yalnız kendi paylaşımında dolu
            ve şirket yazarda hiç dolu gelmiyor; ikisi çakışmıyor.
          */}
          <ProfilFotografi
            ad={ad}
            yol={paylasim.yazar.avatarYolu}
            yedekAdres={yedekAvatarAdresi ?? paylasim.yazar.logoAdresi}
            tur={paylasim.yazar.sirketId ? 'kurum' : 'kisi'}
            className={`${yazili ? `h-11 w-11 ${paylasim.yazar.sirketId ? 'rounded-xl' : 'rounded-full'}` : 'h-9 w-9 rounded-full'} text-sm${tk('max-lg:h-11 max-lg:w-11')}`}
          />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          {/*
            AD VE TİK TEK SATIRDA, AMA TİK METNİN DIŞINDA

            Ad `truncate`: uzun bir ad dar ekranda kesiliyor. Tik
            düğmenin metnine katılsaydı onunla birlikte kesilirdi.
            Sarmalayıcı `flex` ve tik `shrink-0`, yani ad ne kadar
            kısalırsa kısalsın tik görünür kalıyor.

            TİK DÜĞMENİN DIŞINDA: iç içe tıklama hedefi kurmamak için.
            Ada basmak profili açıyor, tik ise yalnız bir gösterge.
          */}
          <span className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={profilAc}
              className={`min-w-0 truncate text-sm font-bold text-gray-900 cursor-pointer ${ODAK_HALKASI}`}
            >
              {ad}
            </button>
            <ResmiTik resmiMi={paylasim.yazar.resmiMi} className="h-3.5 w-3.5" />
          </span>
          {/*
            RESMÎ İÇERİK ETİKETİ ALT SATIRIN YERİNE GEÇİYOR

            Alt satır normalde "bölüm · alan" yazıyor. Resmî hesapta o
            iki alan ya boş ya anlamsız (kurumun bölümü yok); etiketi
            oraya koymak hem yeri boşa harcamıyor hem de kullanıcının
            adın hemen altında aradığı "bu kim" sorusunu cevaplıyor.

            ETİKET PAYLAŞIMDAN OKUNUYOR, YAZARDAN DEĞİL: "bu paylaşım
            resmî kitleyle yayımlandı" demek. Yazarın bayrağına
            bakılsaydı, resmî hesabın ileride sıradan bir paylaşımı da
            resmî içerik gibi etiketlenirdi.
          */}
          {paylasim.resmiMi ? (
            <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-blue-50 px-1.5 py-0.5 text-[13px] font-bold text-blue-700">
              <BadgeCheck aria-hidden className="h-3 w-3" />
              StajımVar'dan · Resmî içerik
            </span>
          ) : (
            altSatir && <span className={`block truncate text-gray-600 ${kulupte || yazili ? 'text-[13px]' : 'text-xs'}`}>{altSatir}</span>
          )}
        </div>

        {/*
          SESSİZE ALMA YALNIZ RESMÎ KARTTA

          Kullanıcı bu kaynağı KALDIRAMIYOR (kaldırılacak bir bağlantı
          yok, bkz. 20260928010000) — elindeki tek düğme bu. Düğmeyi
          yalnız resmî kartta çizmek, kullanıcı içeriğinde olmayan bir
          eylemi vaat etmemek demek.

          `onSessizeAl` verilmezse hiç çizilmiyor: eylemi olmayan bir
          düğme, basınca hiçbir şey yapmayan bir düğmedir.
        */}
        {paylasim.resmiMi && onSessizeAl && (
          <button
            type="button"
            onClick={() => void onSessizeAl()}
            className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer ${ODAK_HALKASI}${tk('max-lg:min-h-11')}`}
          >
            Sessize al
          </button>
        )}
        {onOneCikar && !oneCikan && !telefonda && (
          <button type="button" ref={vitrin.dugmeRef} onClick={() => void vitrin.cevir()} className={`shrink-0 ${ONE_CIKAR}`}>
            <Pin aria-hidden className="h-4 w-4" /> {vitrin.etiket}
          </button>
        )}
        {kulupte && paylasim.tur && (
          <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-[13px] font-bold text-blue-700">
            {PAYLASIM_TURLERI.find((t) => t.deger === paylasim.tur)?.etiket}
          </span>
        )}
        {yazili && paylasim.yazar.sirketId && (
          <span className="shrink-0 rounded-full bg-gray-100 px-3 py-0.5 text-[13px] font-semibold text-gray-600">Şirket</span>
        )}
        {onSilindi && (
          <PaylasimSecenekleri
            oneCikar={onOneCikar && telefonda ? { etiket: vitrin.etiket, onSec: () => void vitrin.cevir() } : undefined}
            dugmeRef={telefonda ? vitrin.dugmeRef : secenekRef}
            onSil={() => setSilAcik(true)}
          />
        )}
        {onSilindi && silAcik && (
          <PaylasimSilOnayi postId={paylasim.id} onSilindi={onSilindi} onKapat={() => setSilAcik(false)} />
        )}
        {menu}
      </header>

      {/* ------------------------------------------------------- görseller */}
      {/*
        METİN GÖRSELİN ÜSTÜNDE (20 Aralık 2026, kullanıcı tasarımı; 26 Eylül
        kararının yerini aldı). Tür etiketi metnin başında. Yazı paylaşımında
        metin kartın gövdesi; fotoğraflıda uzun açıklama "daha fazla" ile açılıyor.
      */}
      {((paylasim.tur && !kulupte) || paylasim.aciklama) && (
        <div className={`space-y-1.5 px-4 pb-3${tk('max-lg:px-3.5')}${yazili ? '' : tk('max-lg:pb-1')}`}>
          {paylasim.tur && !kulupte && (
            <span className="inline-flex w-fit items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[13px] font-bold text-blue-700">
              {PAYLASIM_TURLERI.find((t) => t.deger === paylasim.tur)?.etiket}
            </span>
          )}
          {paylasim.aciklama && paylasim.gorselSayisi === 0 && (
            <p className={`whitespace-pre-line break-words text-gray-900 ${yazili && govde.length <= KISA_YAZI ? 'text-[19px] leading-snug' : `text-[17px] leading-relaxed${tk('max-lg:text-base max-lg:leading-normal')}`}`}>{govde}</p>
          )}
          {yanit && paylasim.gorselSayisi === 0 && <SoruAlintisi soru={yanit.soru} onProfilAc={onProfilAc} />}
          {paylasim.aciklama && paylasim.gorselSayisi > 0 && <PaylasimAciklamasi metin={paylasim.aciklama} onProfilAc={onProfilAc} />}
        </div>
      )}
      {paylasim.gorselSayisi > 0 && (
      <div className={`relative overflow-hidden ${yazili ? '' : `sm:mx-4 sm:rounded-xl${tk('max-lg:mt-1')}`}${kulupte ? ' sm:max-w-[520px]' : ''}`}>
        {/*
          Yatay kaydırma ile geziniyor — telefonda parmak zaten bunu
          bekliyor. `snap` sıraya oturtuyor ki iki fotoğrafın arasında
          durulamasın.
        */}
        <div
          className="flex snap-x snap-mandatory items-start overflow-x-auto scroll-smooth"
          onScroll={(o) => {
            const k = o.currentTarget;
            setSira(Math.round(k.scrollLeft / Math.max(1, k.clientWidth)));
          }}
        >
          {paylasim.gorseller.map((g) => {
            const adres = adresler.get(g.storageYolu) ?? null;
            if (yazili || telefonda) {
              return (
                <div key={g.sira} className="w-full shrink-0 snap-center">
                  <KisalanGorsel
                    adres={adres}
                    gorsel={g}
                    kisalir={paylasim.gorseller.some(gorselKisaltilirMi)}
                    acik={gorselAcik}
                    onCevir={() => setGorselAcik((a) => !a)}
                  />
                </div>
              );
            }
            return (
              <div key={g.sira} className="w-full shrink-0 snap-center">
                {/*
                  KIRPMA YOK: portfolyo ve atölye fotoğrafı kenarından
                  kesilmesin diye `object-contain`; çerçeve 4:5 kalıyor ki
                  seri paylaşımda fotoğraflar arasında yükseklik zıplamasın.
                */}
                <div className="aspect-[4/5] w-full overflow-hidden bg-gray-50">
                  {adres ? (
                    <img src={adres} alt={g.alt ?? ''} loading="lazy" className="h-full w-full object-contain" />
                  ) : (
                    <span className="block h-full w-full animate-pulse bg-gray-100" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sıra göstergesi yalnız seri paylaşımda; tek fotoğrafta anlamsız. */}
        {paylasim.gorselSayisi > 1 && (
          <>
            <span className={`absolute right-3 top-3 rounded-full bg-slate-950/60 px-2 py-0.5 font-semibold text-white ${yazili ? 'text-[13px]' : 'text-xs'}`}>
              {Math.min(sira + 1, paylasim.gorselSayisi)}/{paylasim.gorselSayisi}
            </span>
            <div className="flex items-center justify-center gap-1.5 py-2">
              {paylasim.gorseller.map((g, i) => (
                <span
                  key={g.sira}
                  aria-hidden
                  className={`h-1.5 w-1.5 rounded-full ${i === sira ? 'bg-blue-600' : 'bg-gray-300'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      )}

      {/* --------------------------------------------------- eylem satırı */}
      {/* `px-2.5`: düğmenin kendi 44 piksellik kutusu 6 piksel iç boşluk
          taşıyor; ikonun görsel sol kenarı böylece yazıyla aynı 16
          piksele oturuyor. */}
      {yazili ? (
        <div className="border-t border-gray-100 px-3.5 sm:px-4">
          {/* Dar kartta (1024) ve telefonda dört eylem tek satıra sığsın diye boşluk küçük. */}
          <div className="-mx-2 flex items-center py-1 sm:-mx-3 xl:gap-2">
            <button
              type="button"
              onClick={begeniDegistir}
              disabled={!begeni}
              aria-pressed={begeni?.begendimMi ?? false}
              className={`${YAZILI_EYLEM} ${begeni?.begendimMi ? 'text-rose-600' : ''}`}
            >
              <Heart aria-hidden className={`h-5 w-5 ${begeni?.begendimMi ? 'fill-rose-600' : ''}`} />
              {(begeni?.adet ?? 0) > 0 ? `${begeni!.adet} beğeni` : 'Beğen'}
            </button>
            <button
              type="button"
              onClick={() => {
                setYorumaOdaklan(telefonKarti && yorumSayisi === 0 && !window.matchMedia(LG_SORGUSU).matches);
                setYorumlarAcik((a) => !a);
              }}
              aria-expanded={yorumlarAcik}
              className={YAZILI_EYLEM}
            >
              <MessageCircle aria-hidden className="h-5 w-5" />
              {yorumSayisi > 0 ? `${yorumSayisi} yorum` : 'Yorum yap'}
            </button>
            {!kulupte && (
              <button type="button" onClick={paylas} className={YAZILI_EYLEM}>
                <Send aria-hidden className="h-5 w-5" />
                <span aria-live="polite">{kopyalandi ? 'Kopyalandı' : 'Gönder'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={kayitDegistir}
              disabled={kayitBilinmiyor}
              aria-pressed={kayitliMi}
              aria-label={kayitliMi ? 'Kaydı kaldır' : 'Kaydet'}
              className={`${EYLEM} ml-auto shrink-0 ${kayitliMi ? 'text-blue-600' : 'hover:text-blue-600'}`}
            >
              <Bookmark aria-hidden className={`h-5 w-5 ${kayitliMi ? 'fill-blue-600' : ''}`} />
            </button>
          </div>
          {/* Telefon kartında yok (kullanıcı tasarımı): üstteki "Yorum yap" aynı işi yapıyor. */}
          {!yorumlarAcik && (
            <button
              type="button"
              onClick={() => {
                setYorumaOdaklan(true);
                setYorumlarAcik(true);
              }}
              className={`mb-3 flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-full text-left ${ODAK_HALKASI}${tk('max-lg:hidden')}`}
            >
              {benimAvatarim}
              <span className="flex h-10 flex-1 items-center rounded-full bg-gray-100 px-4 text-sm text-gray-600">Yorum yaz…</span>
            </button>
          )}
        </div>
      ) : (
      <div className={`flex items-center gap-1 px-2.5 pt-1${tk('max-lg:px-1 max-lg:pt-0')}`}>
        <button
          type="button"
          onClick={begeniDegistir}
          /* Beğeni durumu henüz bilinmiyor: ters işlem yaptırmamak için pasif. */
          disabled={!begeni}
          aria-pressed={begeni?.begendimMi ?? false}
          aria-label={begeni?.begendimMi ? 'Beğeniyi kaldır' : 'Beğen'}
          className={`${EYLEM} w-auto gap-1.5 px-2.5`}
        >
          <Heart
            aria-hidden
            className={`h-6 w-6 ${begeni?.begendimMi ? 'fill-rose-600 text-rose-600' : ''}`}
          />
          {/* Sıfır beğeni yazılmıyor: sayı görünürlük kapısından geliyor (bkz. `BegeniDurumu.adet`). */}
          {(begeni?.adet ?? 0) > 0 && <span className="text-sm font-bold">{begeni!.adet}</span>}
        </button>
        <button
          type="button"
          onClick={() => setYorumlarAcik((a) => !a)}
          aria-expanded={yorumlarAcik}
          aria-label="Yorumlar"
          className={`${EYLEM} w-auto gap-1 px-2.5`}
        >
          <MessageCircle aria-hidden className="h-6 w-6" />
          {yorumSayisi > 0 && <span className="text-sm font-bold">{yorumSayisi}</span>}
        </button>
        {/* Kulüp paylaşımı dışarı taşınmıyor; bu düğme de yazarın profilini paylaşıyor. */}
        {!kulupte && (
          <button type="button" onClick={paylas} aria-label="Paylaş" className={EYLEM}>
            <Send aria-hidden className="h-6 w-6" />
          </button>
        )}
        <button
          type="button"
          onClick={kayitDegistir}
          disabled={kayitBilinmiyor}
          aria-pressed={kayitliMi}
          aria-label={kayitliMi ? 'Kaydı kaldır' : 'Kaydet'}
          /* Kaydet daha belirgin (19 Aralık 2026, öneri 4): kayıtlıyken dolu mavi,
             üstüne gelince mavi. */
          className={`${EYLEM} ml-auto ${kayitliMi ? 'text-blue-600' : 'hover:text-blue-600'}`}
        >
          <Bookmark aria-hidden className={`h-6 w-6 ${kayitliMi ? 'fill-blue-600 text-blue-600' : ''}`} />
        </button>
      </div>
      )}

      {onAlanaAc && paylasim.kitle === 'baglantilarim' && (
        <div className="px-3 pt-1">
          <AlanaAc onAc={onAlanaAc} fotografli={paylasim.gorselSayisi > 0} />
        </div>
      )}
      {!yazili && <div className={`h-2${tk('max-lg:h-1')}`} aria-hidden />}
      {/* YORUMLAR (19 Aralık 2026): yorum + tek seviye yanıt + yorumda kalp. */}
      {!yazili && !yorumlarAcik && yorumSayisi > 0 && (
        <button
          type="button"
          onClick={() => setYorumlarAcik(true)}
          /* Telefon kartında çizilmiyor: hemen üstteki yorum düğmesi aynı işi yapıyor ve sayıyı yazıyor. */
          className={`mb-3 ml-4 cursor-pointer text-sm font-semibold text-gray-500 hover:text-gray-800 ${ODAK_HALKASI}${tk('max-lg:hidden')}`}
        >
          {yorumSayisi} yorumun tümünü gör
        </button>
      )}
      {yorumlarAcik && (
        <YorumBolumu postId={paylasim.id} onProfilAc={onProfilAc} onSayiDegisti={setYorumSayisi} odakla={yorumaOdaklan} />
      )}
    </article>
  );
};
