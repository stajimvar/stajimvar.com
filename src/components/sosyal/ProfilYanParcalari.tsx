import React from 'react';
import {
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Crown,
  Download,
  Eye,
  FileText,
  Info,
  Link2,
  MapPin,
  PenLine,
  Plus,
  Settings,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import type { AlanToplulugu } from '../../lib/queries/sosyal';
import { KULUP_GORSELI_OLANLAR, kulupKucukGorselStili } from '../../lib/kulup-kategorileri.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { ProfilFotografi } from './ProfilFotografi';

/**
 * PROFİL SAYFASI YAN PARÇALARI (20 Aralık 2026, kullanıcı tasarımı)
 *
 * Sol: profil menüsü (Profil, Paylaşımlar, Aktivite, Kaydedilenler,
 * Ayarlar, Paylaşım Yap). Sağ: Hakkında, Kulüpler, CV & Kariyer.
 * Kullanıcı kararı: Kampüsüm, öneriler, ilanlar ve rehberler profilden
 * kalktı. Yalnız gerçek veri: tasarımdaki etiketler (#tekstil …) ve
 * takipçi sayısı yok.
 */

const KART = 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm';

/**
 * Sağ sütun kartları (Hakkında, Kulüpler, CV & Kariyer) geniş ekran
 * altında sağ sütun yokken profilin "Hakkında" sekmesinde çiziliyor
 * (21 Aralık 2026, mobil). Kartlar /cv'de hesaplanıyor; sekmeyi çizen
 * portfolyo paneli onları bu bağlamdan okuyor.
 */
export const ProfilHakkindaIcerigi = React.createContext<React.ReactNode>(null);

/** Telefonda son paylaşımın altındaki kutular (uygun ilanlar, kulüpler); aynı yoldan geliyor. */
export const ProfilSayfaSonu = React.createContext<React.ReactNode>(null);

function git(onNavigate: (yol: string) => void, yol: string) {
  return (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
}

/*
  KENDİ PROFİLİNDE SADE MENÜ (28 Aralık 2026, kullanıcı onayı): fotoğraf, ad
  ve "Paylaşımlar" satırı yok, ikisi de orta sütunda duruyor. Başkasının
  profilinde orta sütun başka birinin olduğu için kimlik satırı kalıyor;
  bu yüzden ikisi de isteğe bağlı prop.
*/
export const ProfilMenusu: React.FC<{
  /** Verilirse üstte bakanın fotoğrafı ve adı çiziliyor. */
  ad?: string;
  kullaniciAdi?: string | null;
  avatarYolu?: string | null;
  yedekAdres?: string | null;
  onPaylasimlar?: () => void;
  onAktivite?: () => void;
  onKaydedilenler?: () => void;
  /** Yalnız kendi profilinde: profili ziyaretçi görünümüyle açar. */
  onBaskasiGibi?: () => void;
  /** "Başkası gibi gör" açıkken o satır seçili. */
  baskasiGibiSecili?: boolean;
  onAyarlar: () => void;
  onPaylasimYap: () => void;
  /** Başkasının profilinde menü bakanın kendisinin: "Profil" seçili değil, kendi profiline gider. */
  onProfil?: () => void;
}> = ({ ad, kullaniciAdi, avatarYolu = null, yedekAdres = null, onPaylasimlar, onAktivite, onKaydedilenler, onBaskasiGibi, baskasiGibiSecili = false, onAyarlar, onPaylasimYap, onProfil }) => {
  const ogeler = [
    {
      etiket: 'Profil',
      ikon: User,
      secili: !onProfil,
      onClick: onProfil ?? (() => window.scrollTo({ top: 0, behavior: 'smooth' })),
    },
    ...(onPaylasimlar ? [{ etiket: 'Paylaşımlar', ikon: PenLine, secili: false, onClick: onPaylasimlar }] : []),
    ...(onAktivite ? [{ etiket: 'Aktivite', ikon: TrendingUp, secili: false, onClick: onAktivite }] : []),
    ...(onKaydedilenler ? [{ etiket: 'Kaydedilenler', ikon: Bookmark, secili: false, onClick: onKaydedilenler }] : []),
    ...(onBaskasiGibi ? [{ etiket: 'Başkası gibi gör', ikon: Eye, secili: baskasiGibiSecili, onClick: onBaskasiGibi }] : []),
    { etiket: 'Ayarlar', ikon: Settings, secili: false, onClick: onAyarlar },
  ];
  return (
    <nav aria-label="Profil menüsü" className={KART}>
      {ad && (
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <ProfilFotografi ad={ad} yol={avatarYolu} yedekAdres={yedekAdres} className="h-14 w-14 shrink-0 rounded-full" />
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold text-gray-900">{ad}</p>
            {kullaniciAdi && <p className="truncate text-sm text-gray-500">@{kullaniciAdi}</p>}
          </div>
        </div>
      )}
      <ul className={ad ? 'mt-3 space-y-1' : 'space-y-1'}>
        {ogeler.map((o) => {
          const Ikon = o.ikon;
          return (
            <li key={o.etiket}>
              <button
                type="button"
                onClick={o.onClick}
                aria-current={o.secili ? 'page' : undefined}
                className={`flex min-h-12 w-full cursor-pointer items-center gap-4 rounded-xl px-4 text-left text-[15px] font-semibold ${RENK_GECISI} ${ODAK_HALKASI} ${
                  o.secili ? 'bg-blue-50 text-blue-700' : 'text-gray-800 hover:bg-gray-50'
                }`}
              >
                <Ikon aria-hidden className="h-5 w-5" /> {o.etiket}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={onPaylasimYap}
        className={`mt-4 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 text-[15px] font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <Plus aria-hidden className="h-5 w-5" /> Paylaşım Yap
      </button>
    </nav>
  );
};

export const ProfilHakkinda: React.FC<{
  sehir: string | null;
  linkedin: string | null;
  portfolyo: string | null;
  /** Yalnız kendi profilinde: boşsa "Ekle". Başkasının profilinde verilmiyor. */
  onDuzenle?: () => void;
  /** Başkasının profilinde ek satırlar (mesleki alan gibi). */
  ekSatirlar?: string[];
  /** Satır yokken yazılan cümle; şehir orta sütundaysa yalnız bağlantıdan söz ediyor. */
  bosMetin?: string;
  /** "Aralık 2026'da katıldı"; telefonda başlıktan buraya indi. */
  katilma?: string | null;
  /** Kutunun altındaki yetenek bölümü (`ProfilYetenekleri`); boşsa bölüm hiç yok. */
  yetenekBolumu?: React.ReactNode;
}> = ({ sehir, linkedin, portfolyo, onDuzenle, yetenekBolumu, ekSatirlar = [], katilma = null, bosMetin = 'Şehir ve bağlantı eklemedin.' }) => {
  const baglanti = (adres: string) => adres.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  const satirlar = [
    sehir ? { ikon: MapPin, metin: sehir, href: null as string | null } : null,
    linkedin ? { ikon: Link2, metin: baglanti(linkedin), href: linkedin } : null,
    portfolyo ? { ikon: Link2, metin: baglanti(portfolyo), href: portfolyo } : null,
    katilma ? { ikon: CalendarDays, metin: katilma, href: null as string | null } : null,
    ...ekSatirlar.map((m) => ({ ikon: Users, metin: m, href: null as string | null })),
  ].filter(Boolean) as { ikon: typeof MapPin; metin: string; href: string | null }[];
  return (
    <section aria-labelledby="profil-hakkinda" className={KART}>
      <div className="flex items-center justify-between">
        <h2 id="profil-hakkinda" className="text-lg font-extrabold text-gray-900">Hakkında</h2>
        <Info aria-hidden className="h-5 w-5 text-gray-500" />
      </div>
      {satirlar.length ? (
        <ul className="mt-3 space-y-2.5">
          {satirlar.map((s) => {
            const Ikon = s.ikon;
            return (
              <li key={s.metin} className="flex items-center gap-3 text-sm text-gray-800">
                <Ikon aria-hidden className="h-5 w-5 shrink-0 text-gray-600" />
                {s.href ? (
                  <a href={/^https?:\/\//i.test(s.href) ? s.href : `https://${s.href}`} target="_blank" rel="noopener noreferrer" className="truncate font-semibold text-blue-700 hover:underline">
                    {s.metin}
                  </a>
                ) : (
                  <span className="truncate">{s.metin}</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : !onDuzenle && yetenekBolumu ? null : (
        <p className="mt-2 text-sm text-gray-600">
          {onDuzenle ? (
            <>
              {bosMetin}{' '}
              <button type="button" onClick={onDuzenle} className="cursor-pointer font-bold text-blue-700 hover:underline">
                Ekle
              </button>
            </>
          ) : (
            'Henüz bilgi eklenmemiş.'
          )}
        </p>
      )}
      {yetenekBolumu && (
        <div className={satirlar.length > 0 || onDuzenle ? 'mt-4 border-t border-gray-100 pt-3' : 'mt-3'}>{yetenekBolumu}</div>
      )}
    </section>
  );
};

export const ProfilKulupleri: React.FC<{
  kulupler: AlanToplulugu[] | null;
  kurucuAdlari: string[];
  onNavigate: (yol: string) => void;
  /** Başkasının profilinde "Ortak kulüpler": üyelik yalnız aynı kulübün üyesine okunuyor. */
  baslik?: string;
  bosMetin?: string;
  /** Telefonda sayfa sonunda en çok bu kadar kulüp; gerisi "Tümünü gör"de. */
  enCok?: number;
}> = ({ kulupler, kurucuAdlari, onNavigate, enCok, baslik = 'Kulüpler', bosMetin = 'Henüz bir kulübe katılmadın.' }) => {
  if (kulupler === null) return null;
  const uyesi = kulupler.filter((k) => k.uyeMiyim);
  return (
    <section aria-labelledby="profil-kulupler" className={KART}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="profil-kulupler" className="text-lg font-extrabold text-gray-900">{baslik}</h2>
        <a href="/topluluklar" onClick={git(onNavigate, '/topluluklar')} className={`inline-flex min-h-9 items-center gap-1 text-sm font-bold text-blue-700 hover:underline max-sm:min-h-11 ${ODAK_HALKASI}`}>
          {enCok ? 'Tümünü gör' : 'Tümünü Gör'} <ChevronRight aria-hidden className="h-4 w-4" />
        </a>
      </div>
      {uyesi.length === 0 ? (
        <p className="mt-2 text-sm text-gray-600">{bosMetin}</p>
      ) : (
        <ul className="mt-3 divide-y divide-gray-100">
          {uyesi.slice(0, enCok).map((k) => {
            const Ikon = KULUP_IKONLARI[k.slug] ?? Users;
            const yol = `/topluluklar/${k.slug}`;
            const kurucu = kurucuAdlari.includes(k.ad);
            const kurucuHapi = (
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800 ${enCok ? '' : 'mt-0.5'}`}>
                <Crown aria-hidden className="h-3 w-3" /> Kurucu
              </span>
            );
            return (
              <li key={k.sektorId}>
                <a href={yol} onClick={git(onNavigate, yol)} className={`group flex items-center gap-3 py-3 ${ODAK_HALKASI}`}>
                  <span aria-hidden className="block h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-800">
                    {KULUP_GORSELI_OLANLAR.has(k.slug) ? (
                      <img src={`/kulup-gorselleri/kart-${k.slug}.webp`} alt="" loading="lazy" style={kulupKucukGorselStili(k.slug)} className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-white"><Ikon className="h-5 w-5" /></span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-gray-900 group-hover:text-blue-700">{k.ad}</span>
                    {kurucu ? (
                      !enCok && kurucuHapi
                    ) : (
                      <span className="block text-xs text-gray-500">Üye</span>
                    )}
                  </span>
                  {enCok && kurucu && kurucuHapi}
                  <ChevronRight aria-hidden className="h-4 w-4 text-gray-400" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export const ProfilCvKarti: React.FC<{
  eksikler: string[];
  onDuzenle: () => void;
  onIndir?: () => void;
}> = ({ eksikler, onDuzenle, onIndir }) => (
  <section aria-labelledby="profil-cv" className={KART}>
    <h2 id="profil-cv" className="flex items-center gap-2 text-lg font-extrabold text-gray-900">
      <FileText aria-hidden className="h-5 w-5" /> CV & Kariyer
    </h2>
    <div className="mt-3 flex items-start gap-3">
      {eksikler.length === 0 ? (
        <>
          <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <p className="text-sm font-semibold text-gray-900">CV’n tamam</p>
        </>
      ) : (
        <>
          <Info aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <p className="text-sm text-gray-800">
            <b>Eksik:</b> {eksikler.join(', ')}
          </p>
        </>
      )}
    </div>
    <div className="mt-4 flex gap-2">
      <button
        type="button"
        onClick={onDuzenle}
        className={`min-h-11 flex-1 cursor-pointer rounded-full border border-gray-300 text-sm font-bold text-gray-900 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        CV’yi Düzenle
      </button>
      {onIndir && (
        <button
          type="button"
          onClick={onIndir}
          aria-label="CV’yi indir"
          className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-gray-300 text-gray-800 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <Download aria-hidden className="h-5 w-5" />
        </button>
      )}
    </div>
  </section>
);
