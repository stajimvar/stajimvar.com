import { UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import { CIHAZ_SAHIBI } from '../lib/cihaz-kayitlari.mjs';
import { konumEtiketi } from '../lib/sehir';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Info } from 'lucide-react';
import type { InternshipListing } from '../types';
import { fetchCompanyPage } from '../lib/queries';
import { ilanBellegi } from '../lib/ilan-ayrinti';
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { IsverenKimlikSayfasi } from './IsverenKimlikSayfasi';
import { ListingLogo } from './ListingLogo';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import { BOLUMLER } from '../data/bolumler';
import { Logo } from './Logo';
import { CompanyClaimForm } from './CompanyClaimForm';
import { TakipDugmesi } from './sosyal/TakipDugmesi';
import { SirketKariyerSayfasi } from './sirket-profili/SirketKariyerSayfasi';
import { fetchSavedListingIds, toggleSavedListing } from '../lib/opportunities';
import { sirketFotograflari, type SirketFotografi } from '../lib/sirket-galerisi';
import { HAP_BIRINCIL } from './sosyal/ProfilKimlikKalibi';
import { sirketSosyalProfili, sosyalSayaclariGetir } from '../lib/queries/sosyal';
import type { SirketAcikKimlik } from '../lib/sirket-veri';
import { sirketSayfaBasligi, sirketYedekAciklamasi } from '../lib/seo/sirket-seo.mjs';

/**
 * Şirket sayfası.
 *
 * İki işi var: öğrenciye şirketin tüm açık ilanlarını tek yerde göstermek, ve
 * şirkete "platformda böyle görünüyorsunuz" diye gösterilebilecek bir adres
 * vermek. İkincisi davet akışının temeli.
 *
 * Şirket bilgileri şu an toplanan ilanlardan geliyor, yani eksik olabilir.
 * Eksik alanı uydurmuyoruz; sahiplenme akışıyla şirket kendisi dolduracak.
 *
 * KARİYER SAYFASI (5 Aralık 2026, kullanıcının tasarım referansı): geniş
 * üst alan (büyük logo, rozet, sayaçlar, takip/paylaş), dört sekme ve
 * İlanlar'da solda süzgeç paneli — `SirketKariyerSayfasi`. Hesaplı
 * şirketin topluluk sayfası (/profil/<ad>) eski profil görünümünde
 * (`SirketProfilGorunumu`); bu sayfa öğrencinin şirketi tanıyıp başvurduğu
 * kariyer sayfası. Künye, sahiplenme, benzer şirketler ve ilgili bölümler
 * Hakkında sekmesinin yan sütununda.
 */

interface CompanyPageProps {
  /** Site kabuğunda mı (üst çubuk App'ten). Öyleyse kendi başlığını çizmiyor. */
  gomulu?: boolean;
  slug: string;
  onBack: () => void;
  onNavigate: (path: string) => void;
  /** Giriş yapan kullanıcı; sahiplenme formu için gerekiyor. */
  userId?: string | null;
  userEmail?: string;
  onRequireLogin?: () => void;
  /** Öğrenci girişi (takip için); giriş bitince bu sayfaya dönülüyor. */
  onOgrenciGirisi?: () => void;
  /** Öğrenci profili kimliği (ilan kaydetme); işveren oturumunda null. */
  ogrenciId?: string | null;
  /** İlan sayfasıyla aynı giriş kapısı: misafirin dış başvurusu kayda gidiyor. */
  onGirisGerekli?: (niyet?: { tur: 'dis' | 'ic'; ilanId: string; yol: string; disAdres?: string; baslik?: string }) => void;
}

type Durum = 'yukleniyor' | 'hazir' | 'yok' | 'hata';
type Veri = Awaited<ReturnType<typeof fetchCompanyPage>>;

export const CompanyPage: React.FC<CompanyPageProps> = ({
  gomulu = false,
  slug,
  onBack,
  onNavigate,
  userId = null,
  userEmail,
  onRequireLogin,
  onOgrenciGirisi,
  ogrenciId = null,
  onGirisGerekli,
}) => {
  const [veri, setVeri] = useState<Veri>(null);
  /* Slug tabloda yoksa büyük işverenler dizininde karşılığı olabilir. */
  const dizinKaydi = React.useMemo(
    () => STAJ_PROGRAMLARI.find((p) => p.slug === slug) ?? null,
    [slug]
  );
  const [durum, setDurum] = useState<Durum>('yukleniyor');

  /*
    TAKİP (30 Kasım 2026): aramadan bu sayfaya gelen öğrenci şirketi takip
    edemiyordu; düğme yalnız topluluk sayfasındaydı (/profil/<ad>). Şirketin
    yayındaki topluluk profili varsa aynı düğme burada da çiziliyor. Oturum
    yoksa "Takip et" öğrenci girişini açıyor. Sahibin kendi sayfasında yok.
  */
  const [sosyal, setSosyal] = useState<{ profilId: string; kullaniciAdi: string; kapakYolu: string | null } | null>(null);
  const sirketKimligi = veri?.company.id ?? null;
  useEffect(() => {
    setSosyal(null);
    if (!sirketKimligi || !userId) return;
    let iptal = false;
    sirketSosyalProfili(sirketKimligi).then((s) => { if (!iptal) setSosyal(s); });
    return () => { iptal = true; };
  }, [sirketKimligi, userId]);
  /* Takipçi sayısı topluluk profilinin sayaç sorgusundan; dokunuş farkı üstüne ekleniyor. */
  const [takipciSayisi, setTakipciSayisi] = useState<number | null>(null);
  const [takipciFarki, setTakipciFarki] = useState(0);
  useEffect(() => {
    setTakipciSayisi(null);
    setTakipciFarki(0);
    if (!sosyal) return;
    let iptal = false;
    sosyalSayaclariGetir(sosyal.profilId)
      .then((s) => { if (!iptal) setTakipciSayisi(s ? s.takipci : null); })
      .catch(() => undefined);
    return () => { iptal = true; };
  }, [sosyal]);
  const takipEylemi = !veri?.company.sahiplenilmis || (!userId && !UYE_GIRISI_ACIK)
    ? undefined
    : !userId
      ? onOgrenciGirisi && (
          <button type="button" onClick={onOgrenciGirisi} className={`${HAP_BIRINCIL} min-w-36`}>
            + Takip et
          </button>
        )
      : sosyal && sosyal.profilId !== userId
        ? <TakipDugmesi bakanId={userId} hedefId={sosyal.profilId} onTakipciFarki={(fark) => setTakipciFarki((f) => f + fark)} />
        : undefined;

  useEffect(() => {
    let iptal = false;
    setDurum('yukleniyor');
    fetchCompanyPage(slug)
      .then((d) => {
        if (iptal) return;
        setVeri(d);
        if (d) ilanBellegi.onBilgiYaz(d.listings);
        setDurum(d ? 'hazir' : 'yok');
      })
      .catch(() => {
        if (!iptal) setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [slug]);

  /* Galeri (20270208010000): herkese açık; okunamazsa sekme boş durumda kalıyor. */
  const [fotograflar, setFotograflar] = useState<SirketFotografi[] | null>(null);
  useEffect(() => {
    setFotograflar(null);
    if (!sirketKimligi) return;
    let iptal = false;
    sirketFotograflari(sirketKimligi)
      .then((f) => { if (!iptal) setFotograflar(f); })
      .catch(() => { if (!iptal) setFotograflar([]); });
    return () => { iptal = true; };
  }, [sirketKimligi]);

  /* Kaydedilen ilanlar: ilan listesiyle aynı tablo ve aynı iyimser güncelleme. */
  const [kayitlilar, setKayitlilar] = useState<Set<string>>(new Set());
  const kayitSahibi = ogrenciId ?? CIHAZ_SAHIBI;
  useEffect(() => {
    if (!kayitSahibi) { setKayitlilar(new Set()); return; }
    let iptal = false;
    fetchSavedListingIds(kayitSahibi).then((idler) => { if (!iptal) setKayitlilar(new Set(idler)); }).catch(() => undefined);
    return () => { iptal = true; };
  }, [kayitSahibi]);
  const kaydiDegistir = (ilanId: string) => {
    if (!kayitSahibi) return;
    const kayitliydi = kayitlilar.has(ilanId);
    const cevir = (ekle: boolean) => setKayitlilar((o) => { const y = new Set(o); if (ekle) y.add(ilanId); else y.delete(ilanId); return y; });
    cevir(!kayitliydi);
    toggleSavedListing(kayitSahibi, ilanId, kayitliydi).catch(() => cevir(kayitliydi));
  };

  useEffect(() => {
    if (!veri) return;
    return sayfaMetaAyarla({
      baslik: sirketSayfaBasligi(veri.company.name),
      aciklama:
        (veri.company.description || '').replace(/\s+/g, ' ').trim().slice(0, 155) ||
        sirketYedekAciklamasi({ ad: veri.company.name }),
    });
  }, [veri]);

  /*
    İLGİLİ BÖLÜMLER

    Şirket sayfası masaüstünde neredeyse boştu ve hiçbir yere bağlanmıyordu.
    Buradaki bağlantılar uydurma değil: yayındaki ilanların `department`
    alanı ve başlıkları, bölüm sayfalarının adıyla eşleştiriliyor. Eşleşme
    yoksa bölüm listesi hiç çizilmiyor — boş bir başlık, olmayan bir
    içeriği varmış gibi gösterir.
  */
  const ilgiliBolumler = React.useMemo(() => {
    if (!veri) return [];
    const metin = veri.listings
      .map((i: InternshipListing) => `${i.title} ${i.department || ''}`)
      .join(' ')
      .toLocaleLowerCase('tr-TR');
    if (!metin.trim()) return [];
    return BOLUMLER.filter((b) => metin.includes(b.ad.toLocaleLowerCase('tr-TR'))).slice(0, 6);
  }, [veri]);

  /*
    Kariyer sayfası: ilanların geldiği kaynağın kök adresi. Şirketin kendi
    sitesinden ayrı bir bilgi — ilanlar çoğu zaman bir işe alım
    sağlayıcısında (Workable, Lever) duruyor ve öğrenci oraya gidiyor.
  */
  const kariyerAdresi = React.useMemo(() => {
    const kaynak = veri?.listings.find((i: InternshipListing) => i.sourceUrl)?.sourceUrl;
    if (!kaynak) return null;
    try {
      const u = new URL(kaynak);
      return { adres: u.origin + u.pathname.split('/').slice(0, 3).join('/'), konak: u.hostname };
    } catch {
      return null;
    }
  }, [veri]);

  if (durum === 'hazir' && veri) {
    const kimlik: SirketAcikKimlik = {
      id: veri.company.id,
      ad: veri.company.name,
      slug: veri.company.slug ?? slug,
      logoUrl: veri.company.logoUrl ?? null,
      sektor: veri.company.industry?.trim() || null,
      calisanSayisi: veri.company.size?.trim() || null,
      konum: veri.company.location ? konumEtiketi(veri.company.location) : null,
      siteUrl: veri.company.websiteUrl ?? null,
      aciklama: veri.company.description?.trim() || null,
      dogrulandi: veri.company.verified === true,
      yanHaklar: veri.company.yanHaklar ?? [],
      linkedinUrl: veri.company.linkedinUrl ?? null,
      instagramUrl: veri.company.instagramUrl ?? null,
      videoUrl: veri.company.videoUrl ?? null,
      kurulusYili: veri.company.kurulusYili ?? null,
      kultur: veri.company.kultur ?? null,
      faaliyetSehirleri: veri.company.faaliyetSehirleri ?? [],
    };
    const git = (yol: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      onNavigate(yol);
    };

    /*
      Bu not "ilanlar derlendi, yetkiliyseniz yazın" diyor. Sahiplenilmiş
      ya da doğrulanmış profilde yersiz: yetkilisi zaten burada.
    */
    const derlemeNotu = !veri.company.verified && !veri.company.sahiplenilmis && (
      <p className="flex items-start gap-1.5">
        <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
        <span>
          İlanlar {veri.company.name} şirketinin kendi kariyer sisteminden derlendi. Yetkiliyseniz{' '}
          {UYE_GIRISI_ACIK && 'sayfayı sahiplenebilir ya da '}
          <a className="font-semibold text-blue-700 hover:underline" href="mailto:iletisim@stajimvar.com">
            iletisim@stajimvar.com
          </a>{' '}
          adresine yazabilirsiniz.
        </span>
      </p>
    );

    const KUCUK_KART = 'rounded-2xl border border-slate-200 bg-white p-5';

    /* BENZER ŞİRKETLER: aynı sektör/şehir, yayında ilanı olan; eşleşme yoksa blok yok. */
    const benzerBlok = veri.benzerler.length > 0 && (
      <section className={KUCUK_KART} aria-labelledby="sirket-benzerler">
        <h2 id="sirket-benzerler" className="text-base font-extrabold text-[#0B1B3F]">
          {veri.listings.length === 0 ? 'Bunun yerine bakabilirsin' : 'Benzer şirketler'}
        </h2>
        <ul className="mt-2 space-y-1">
          {veri.benzerler.map((b) => (
            <li key={b.slug}>
              <a
                href={`/sirket/${b.slug}`}
                onClick={git(`/sirket/${b.slug}`)}
                className="-mx-2 flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-gray-50"
              >
                <ListingLogo name={b.name} logoUrl={b.logoUrl} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-gray-900">{b.name}</span>
                  {b.industry && <span className="block truncate text-xs text-gray-500">{b.industry}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    );

    /* Hakkında sekmesinin yan blokları — hepsi var olan veriden; veri yoksa blok yok. */
    const yanBloklar = (
      <>
        {kariyerAdresi && (
          <section className={KUCUK_KART} aria-labelledby="sirket-kariyer">
            <h2 id="sirket-kariyer" className="text-base font-extrabold text-[#0B1B3F]">Kariyer sayfası</h2>
            <a
              href={kariyerAdresi.adres}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-1 block truncate text-sm font-semibold text-blue-700 hover:underline"
            >
              {kariyerAdresi.konak}
            </a>
          </section>
        )}
        {/*
          SAHİPLENİLMİŞ ŞİRKET TEKRAR SAHİPLENİLEMEZ: kendi şirketini açmış
          bir yetkili kendi sayfasında "Bu şirketin yetkilisi misiniz?"
          çağrısını görmesin.
        */}
        {!veri.company.sahiplenilmis && (UYE_GIRISI_ACIK || userId) && (
          <CompanyClaimForm
            companyId={veri.company.id}
            companyName={veri.company.name}
            userId={userId}
            userEmail={userEmail}
            onRequireLogin={onRequireLogin ?? (() => undefined)}
          />
        )}
        {ilgiliBolumler.length > 0 && (
          <section className={KUCUK_KART} aria-labelledby="sirket-bolumler">
            <h2 id="sirket-bolumler" className="text-base font-extrabold text-[#0B1B3F]">İlgili bölümler</h2>
            <p className="mt-1 text-sm text-gray-600">Bu şirketin ilanları şu bölümlerle örtüşüyor.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ilgiliBolumler.map((b) => (
                <a
                  key={b.slug}
                  href={`/bolum/${b.slug}`}
                  onClick={git(`/bolum/${b.slug}`)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-blue-300"
                >
                  {b.ad}
                </a>
              ))}
            </div>
          </section>
        )}
        {benzerBlok}
      </>
    );

    return (
      <div className={`${SAYFA_GENISLIGI} mx-auto w-full px-4 pb-[calc(120px+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12 xl:px-10`}>
        <SirketKariyerSayfasi
          kimlik={kimlik}
          ilanlar={veri.listings}
          sahiplenilmis={veri.company.sahiplenilmis}
          kapakYolu={sosyal?.kapakYolu ?? null}
          takipEylemi={takipEylemi}
          takipciSayisi={takipciSayisi === null ? null : Math.max(0, takipciSayisi + takipciFarki)}
          ogrenciId={ogrenciId}
          oturumVar={Boolean(userId)}
          kayitlilar={kayitlilar}
          onKaydet={kaydiDegistir}
          onGirisGerekli={onGirisGerekli ?? (onOgrenciGirisi ? () => onOgrenciGirisi() : undefined)}
          onNavigate={onNavigate}
          yanBloklar={yanBloklar}
          ilanYokEki={benzerBlok || undefined}
          bilgiNotu={derlemeNotu || undefined}
          fotograflar={fotograflar}
          kullaniciId={userId}
        />
      </div>
    );
  }

  return (
    <div className={gomulu ? 'flex-1 text-gray-900' : 'min-h-screen bg-[#F9FAFB] text-gray-900'}>
      {!gomulu && (
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <button type="button" onClick={onBack} aria-label="Ana sayfa">
            <Logo />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Tüm ilanlar
          </button>
        </div>
      </header>
      )}

      {/*
        YERLEŞİM (17 Eylül 2026): ilan ve fırsat detayıyla aynı dil — site
        genişliği, üstte kimlik kartı, geniş ekranda iki sütun (solda ilanlar,
        sağda künye ve sahiplenme).
      */}
      <main
        className={
          gomulu
            ? `${SAYFA_GENISLIGI} w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 sm:pt-7 pb-[calc(120px+env(safe-area-inset-bottom))] lg:pb-10 space-y-6`
            : 'max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6'
        }
      >
        {durum === 'yukleniyor' && (
          <div className="h-40 rounded-3xl bg-gray-100 animate-pulse"/>
        )}

        {durum === 'yok' && dizinKaydi && (
          /*
            DİZİN KAYNAKLI KİMLİK

            `companies` tablosunda karşılığı olmayan slug doğrudan
            "bulunamadı" oluyordu. Oysa büyük işverenler dizinindeki 44
            kurumun hiçbirinin tabloda kaydı yok (ölçüldü: 0/44 alan adı
            eşleşmesi) — yani dizinden gelen her tıklama çıkmaza
            düşüyordu.
          */
          <IsverenKimlikSayfasi
            program={dizinKaydi}
            onBack={() => onNavigate('/staj-programlari')}
            onNavigate={onNavigate}
          />
        )}

        {durum === 'yok' && !dizinKaydi && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center space-y-3">
            <p className="font-bold">Bu şirket bulunamadı</p>
            <button
              type="button"
              onClick={onBack}
              className="text-xs font-bold px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white"
            >
              İlanlara dön
            </button>
          </div>
        )}

        {durum === 'hata' && (
          <p className="text-sm text-red-700">Şirket bilgisi yüklenemedi.</p>
        )}

      </main>
    </div>
  );
};
