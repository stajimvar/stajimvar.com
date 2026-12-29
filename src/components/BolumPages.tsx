import React, { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { BolumIcerik } from './BolumIcerik';
import { BolumIlanlari } from './BolumIlanlari';
import { BolumEylemleri } from './BolumEylemleri';
import type { StudentProfile } from '../types';
import { BolumRozeti } from './BolumGorseli';
import {
  BOLUMLER,
  BOLUM_GRUPLARI,
  GRUP_SIRASI,
  OKUL_YERLESTIRIR,
  bolumBul,
  type Bolum,
} from '../data/bolumler';
import { bolumSeo, BOLUM_LISTESI_BASLIGI } from '../lib/seo/bolum-seo.mjs';
import { SAYFA_GENISLIGI } from '../lib/duzen';

/**
 * Bölüm listesi (/bolumler) ve tek bölüm sayfası (/bolum/<slug>).
 *
 * İkisi de `src/data/bolumler.ts` kaydından besleniyor. Bölüm eklemek için
 * burada hiçbir şey değişmiyor.
 *
 * SAYFANIN SONU İLAN ARAMASI
 * --------------------------
 * "Makine mühendisliği stajı" arayan kişi buraya düşüyor, metni okuyor ve
 * eğer sayfanın sonunda bir yol yoksa çıkıp gidiyor. Her bölüm sayfası ilan
 * listesine o bölümün kelimeleriyle bağlanıyor — okuduğu şeyin karşılığını
 * aynı sitede buluyor.
 */

/**
 * Ortak kabuk kullaniliyor: baslik cubugu ana sayfayla ayni genislikte,
 * logo hep sol ust kosede. Ayrintisi SayfaKabugu.tsx icinde.
 */
const Kabuk: React.FC<{ onBack: () => void; children: React.ReactNode }> = ({
  onBack,
  children,
}) => <SayfaKabugu onBack={onBack}>{children}</SayfaKabugu>;

/* --------------------------------------------------------------- liste */

interface HubProps {
  onBack: () => void;
  onNavigate: (path: string) => void;
}

/*
  LİSTE ÖĞELERİ DÜĞME DEĞİL BAĞLANTI.

  Önce hepsi <button onClick={onNavigate(...)}> idi. Görsel olarak
  çalışıyordu ama tarayıcı bir düğmeyi bağlantı saymıyor: ölçüldü,
  /rehber ve /bolumler sayfalarının statik HTML'inde HİÇ bağlantı yoktu.
  Yani otuz dört bölüm ve on rehber sayfası birbirinden kopuk adalardı;
  aralarında sinyal taşınmıyordu ve tarayıcı onlara yalnızca site
  haritasından ulaşabiliyordu.

  Şimdi gerçek <a href>. Tıklama yakalanıp uygulama içi geçişe çevriliyor,
  yani kullanıcı için hiçbir şey değişmiyor: tam sayfa yenilenmesi yok.
  Karşılığında orta tuşla yeni sekmede açma ve bağlantıyı kopyalama gibi
  davranışlar da kendiliğinden geliyor — düğmede bunlar hiç yoktu.
*/
/** Bölüm kartı: geniş ekranda üçlü ızgara. */
const Kart: React.FC<{ bolum: Bolum; onNavigate?: (p: string) => void }> = ({
  bolum,
  onNavigate,
}) => (
  <a
    href={`/bolum/${bolum.slug}`}
    onClick={(e) => {
      if (!onNavigate) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onNavigate(`/bolum/${bolum.slug}`);
    }}
    className="group flex items-start gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 text-left cursor-pointer transition-all hover:border-blue-300 hover:shadow-sm h-full"
  >
    {/*
      Renkli ikon karesi. Otuz dört kart yan yana dizilince başlıklar
      birbirine karışıyordu; renk ve şekil, kişinin kendi bölümünü okumadan
      tanımasını sağlıyor. Ayrıntısı BolumGorseli.tsx içinde.
    */}
    <BolumRozeti bolum={bolum} className="transition-transform group-hover:scale-105" />

    <span className="flex flex-col gap-1.5 min-w-0 flex-1 h-full">
      <span className="block font-bold text-gray-900 leading-snug">{bolum.ad}</span>
      <span className="block text-sm text-gray-500 leading-relaxed">{bolum.ozet}</span>
      <span className="mt-auto pt-3 flex items-center gap-1.5 text-[13px] leading-[18px] font-bold text-blue-600">
        İncele
        <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </span>
  </a>
);

/**
 * Bölüm ızgarası — merkez sayfanın ASIL içeriği.
 *
 * Ayrı bileşen, çünkü bu ağaç iki yerde çiziliyor: tarayıcıda BolumHub
 * içinde, derleme sırasında ön render tarafında. Önce yalnızca BolumHub
 * içindeydi ve /bolumler adresinin statik HTML'inde HİÇ bağlantı yoktu
 * (ölçüldü) — yani tarayıcı otuz dört bölüm sayfasına bu sayfadan
 * geçemiyordu.
 *
 * onNavigate isteğe bağlı: ön render tarafında öyle bir şey yok ve
 * gerçek <a href> zaten kendi başına çalışıyor.
 */
export const BolumListesi: React.FC<{ onNavigate?: (p: string) => void }> = ({
  onNavigate,
}) => (
  <>
    {GRUP_SIRASI.map((grup) => {
      const liste = BOLUMLER.filter((b) => b.grup === grup);
      if (liste.length === 0) return null;
      return (
        <section key={grup} className="space-y-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-xl font-bold text-gray-900">{BOLUM_GRUPLARI[grup]}</h2>
            <span className="text-sm text-gray-600">{liste.length} bölüm</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {liste.map((b) => (
              <Kart key={b.slug} bolum={b} onNavigate={onNavigate} />
            ))}
          </div>
        </section>
      );
    })}
  </>
);

export const BolumHub: React.FC<HubProps> = ({ onBack, onNavigate }) => {
  useEffect(() => {
    document.title = BOLUM_LISTESI_BASLIGI;
  }, []);

  return (
    /*
      Liste sayfası GENİŞ, bölüm sayfası DAR.

      Otuz dört bölüm dar bir sütunda alt alta dizilince sayfa uzuyor ve
      kişi kendi bölümünü bulmak için kaydırmak zorunda kalıyordu. Izgarada
      hepsi neredeyse tek ekranda görünüyor.
    */
    <SayfaKabugu onBack={onBack} icerikGenisligi={SAYFA_GENISLIGI}>
      <div className="space-y-8">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">
            Bölüme göre staj
          </h1>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
            Her bölümün stajı farklı bir yerde, farklı bir işle yapılıyor. Kendi bölümünü
            seç: nerede staj yapılır, stajyer gerçekte ne iş yapar, başvurmadan önce ne
            öğrenmen gerekir.
          </p>
        </div>

        <BolumListesi onNavigate={onNavigate} />

        <p className="text-[13px] text-gray-400 leading-relaxed max-w-2xl">
          Bölümün burada yok mu? Sürekli ekliyoruz. Hangi bölümü istediğini bize yazarsan
          sıraya alırız.
        </p>
      </div>
    </SayfaKabugu>
  );
};

/* ---------------------------------------------------------- tek bölüm */

interface SayfaProps {
  slug: string;
  onBack: () => void;
  onNavigate: (path: string) => void;
  /** İlan listesine arama terimiyle gitmek için. */
  onSearch?: (terim: string) => void;
}

export const BolumPage: React.FC<
  SayfaProps & { ogrenci?: StudentProfile | null; onGirisGerekli?: () => void }
> = ({ slug, onBack, onNavigate, onSearch, ogrenci = null, onGirisGerekli }) => {
  const bolum = bolumBul(slug);
  /* Başlık, H1 ve açıklama ön render'la ortak (lib/seo/bolum-seo.mjs). */
  const seo = bolum ? bolumSeo(bolum, { okulYerlestirir: OKUL_YERLESTIRIR.includes(bolum.grup) }) : null;

  useEffect(() => {
    document.title = seo ? seo.baslik : 'Bölüm bulunamadı | StajımVar';
    if (seo) {
      const etiket = document.querySelector('meta[name="description"]');
      if (etiket) etiket.setAttribute('content', seo.aciklama);
    }
  }, [seo?.baslik, seo?.aciklama]);

  if (!bolum || !seo) {
    return (
      <Kabuk onBack={onBack}>
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
          <p className="font-bold text-gray-900">Bu bölüm bulunamadı</p>
          <button
            type="button"
            onClick={() => onNavigate('/bolumler')}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
          >
            Tüm bölümler
          </button>
        </div>
      </Kabuk>
    );
  }

  /*
    İÇERİK İÇİ BAĞLANTILARI YAKALA

    BolumIcerik yalnızca gerçek `<a href>` üretiyor; tarayıcı bağlantı
    saymak için bunu istiyor ve bu ağaç derleme sırasında Node tarafında da
    çiziliyor, orada onNavigate diye bir şey yok. Tıklamayı burada yakalayıp
    uygulama içi geçişe çeviriyoruz: işaretlemede gerçek bağlantı,
    kullanıcıda tam sayfa yenilenmesi yok.

    "/?q=..." ayrı ele alınıyor: ilan araması sayfa değiştirmek değil, ana
    sayfadaki arama kutusuna yazmak demek.
  */
  const baglantiyiYakala = (e: React.MouseEvent<HTMLDivElement>) => {
    const bag = (e.target as HTMLElement).closest('a');
    if (!bag) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (bag.target === '_blank') return;
    const adres = bag.getAttribute('href');
    if (!adres || !adres.startsWith('/')) return;
    e.preventDefault();
    const aramaEki = adres.match(/^\/\?q=(.*)$/);
    if (aramaEki && onSearch) onSearch(decodeURIComponent(aramaEki[1]));
    else onNavigate(adres);
  };

  return (
    <Kabuk onBack={onBack}>
      <article className="space-y-4">
        <button
          type="button"
          onClick={() => onNavigate('/bolumler')}
          className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          &larr; Tüm bölümler
        </button>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
          {seo.h1}
        </h1>

        {/*
          EYLEM PANELİ YALNIZCA TARAYICIDA

          Kişiye göre değişiyor (kendi kariyer merkezi, takip durumu); ön
          render bir kez üretilip herkese aynı HTML olarak sunulduğu için
          buraya giremez. Gövdenin ÜSTÜNDE: sayfayı okumadan da ne
          yapılacağı görünsün.
        */}
        <BolumEylemleri
          bolumSlug={bolum.slug}
          bolumAdi={bolum.ad}
          onNavigate={onNavigate}
          ogrenci={ogrenci}
          onGirisGerekli={onGirisGerekli}
        />

        {/* İçerik ön render ile ortak; ayrıntısı BolumIcerik.tsx içinde. */}
        <div onClick={baglantiyiYakala}>
          <BolumIcerik bolum={bolum} />
        </div>

        {/*
          BÖLÜMÜN AÇIK İLANLARI

          Sayfa bölümü anlatıyordu ama işe götürmüyordu: "İncele" bir bilgi
          sayfasına çıkıyordu, ilana değil. Oysa bu sayfaya gelen kişi zaten
          o bölümün öğrencisi — aradığı şey staj.

          Alan haritadan geliyor, tahminden değil (bkz. BOLUM_ALANI).
          Sağlık bölümleri haritada YOK ve olmaması bilinçli: hemşirelik,
          fizyoterapi ve tıbbi laboratuvar stajları ilanla değil okul
          yerleştirmesiyle yürüyor, bu sayfalar da bunu söylüyor. Oralara
          ilan bloğu koymak olmayan bir yolu varmış gibi göstermek olurdu.

          14 Ekim 2026: seçim ön render'la ORTAK (lib/bolum-ilanlari.mjs) —
          ilanın veritabanındaki birincil alanı, süresi geçmemiş, tekrarsız;
          eşleşen yoksa dolgu ilan yok. Eskiden başlık tahminiyle eşleşenleri
          öne alıp kalanı İLGİSİZ ilanlarla dolduruyordu ve ilk HTML'de yoktu.
        */}
        <BolumIlanlari bolumSlug={bolum.slug} onNavigate={onNavigate} ogrenciId={ogrenci?.id ?? null} onGirisGerekli={onGirisGerekli} />
      </article>
    </Kabuk>
  );
};
