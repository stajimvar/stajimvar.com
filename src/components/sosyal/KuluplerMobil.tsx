import React from 'react';
import { ArrowRight, Briefcase, ChevronRight, MessageCircle, Search, Users } from 'lucide-react';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { KULUP_GORSELI_OLANLAR, KULUP_KATEGORILERI, kulupAciklamasi, kulupBolumleri } from '../../lib/kulup-kategorileri.mjs';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import type { AlanToplulugu } from '../../lib/queries/sosyal';

/**
 * TÜM KULÜPLER — TELEFON VE TABLET (lg altı), 24 Aralık 2026 kullanıcı isteği.
 *
 * Masaüstü sunumu `TopluluklarSayfasi` içinde olduğu gibi duruyor; bu
 * bileşen yalnız dar ekranın yerleşimi. Veri, üyelik kuralı ve istekler
 * aynı: liste, süzgeç ve katıl işlevi üst bileşenden geliyor.
 *
 * YALNIZ GERÇEK FAYDA
 * -------------------
 * Fayda satırı sitede bugün çalışan üç şeyi söylüyor: kulüp sayfasındaki
 * Üyeler sekmesi (tanışma), kulüp paylaşımları ve sektör ilanları. Etkinlik ve ortak proje özelliği
 * olmadığı için yazılmıyor.
 *
 * SAYI YOK
 * --------
 * Üye sayısı üyesine de yazılmıyor (28 Aralık 2026, kullanıcı kararı);
 * kulüp başına paylaşım sayısını veren bir sorgu da yok.
 */

const FAYDALAR = [
  { ikon: Users, metin: 'Öğrencilerle tanış' },
  { ikon: MessageCircle, metin: 'Deneyim ve soru paylaş' },
  { ikon: Briefcase, metin: 'Sektörün ilanlarını gör' },
] as const;

interface Props {
  /** Liste henüz gelmedi: yalnız veriye bağlı yerler iskelet. */
  okunuyor: boolean;
  liste: AlanToplulugu[];
  gorunenler: AlanToplulugu[];
  kategori: string;
  setKategori: (id: string) => void;
  arama: string;
  setArama: (metin: string) => void;
  islemdeki: string | null;
  kurucuMu: (sektorId: string) => boolean;
  onKatil: (topluluk: AlanToplulugu) => void;
  /** Şirket hesabında false: düğme yerine yalnız kulüp bağlantısı. */
  katilabilirMi: boolean;
  git: (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Uyarı ve hata cümleleri (boş liste, bölüm eşleşmesi, işlem hatası). */
  mesajlar: React.ReactNode;
}

/* Kulüp kart görseli; görseli olmayan yeni kulüpte ikonlu koyu zemin. */
const KulupGorseli: React.FC<{ topluluk: AlanToplulugu; className: string; yukleme?: 'lazy' | 'eager' }> = ({
  topluluk,
  className,
  yukleme = 'lazy',
}) => {
  const Ikon = KULUP_IKONLARI[topluluk.slug] ?? Users;
  return (
    <span aria-hidden className={`relative block overflow-hidden bg-slate-800 ${className}`}>
      {KULUP_GORSELI_OLANLAR.has(topluluk.slug) ? (
        <picture>
          <source type="image/avif" srcSet={`/kulup-gorselleri/kart-${topluluk.slug}.avif`} />
          <img
            src={`/kulup-gorselleri/kart-${topluluk.slug}.webp`}
            alt=""
            width={320}
            height={170}
            loading={yukleme}
            decoding="async"
            className="h-full w-full object-cover"
          />
        </picture>
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-blue-900 to-indigo-800 text-white">
          <Ikon className="h-6 w-6" />
        </span>
      )}
    </span>
  );
};

export const KuluplerMobil: React.FC<Props> = ({
  okunuyor,
  liste,
  gorunenler,
  kategori,
  setKategori,
  arama,
  setArama,
  islemdeki,
  kurucuMu,
  onKatil,
  katilabilirMi,
  git,
  mesajlar,
}) => {
  /*
    Karşılamadaki kişisel satırlar: üye olunan kulüplerin hepsi (birden çok
    olabiliyor), hiç yoksa "Sana uygun" kulüp. Çok kulüpte karşılama listeyi
    ekrandan itmesin diye ilk üçü; hepsi aşağıda da en üstte.
  */
  const uyelikler = liste.filter((t) => t.uyeMiyim);
  const oneri = katilabilirMi ? liste.find((t) => t.uygunMu) : undefined;
  const kisisel = uyelikler.length > 0 ? uyelikler.slice(0, 3) : oneri ? [oneri] : [];

  const katilDugmesi = (t: AlanToplulugu, genis = false) => (
    <button
      type="button"
      onClick={() => onKatil(t)}
      disabled={islemdeki !== null}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-blue-600 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 ${
        genis ? 'w-full' : ''
      } ${RENK_GECISI} ${ODAK_HALKASI}`}
    >
      {islemdeki === t.sektorId ? 'Katılıyor…' : 'Kulübe Katıl'}
    </button>
  );

  return (
    <div className="space-y-5">
      <h1 className="sr-only">Tüm Kulüpler</h1>

      {/* KARŞILAMA: kısa başlık, tek cümle, sağda afişin fotoğraf kısmı, altta kişisel satır. */}
      <section
        aria-labelledby="kulup-karsilama"
        className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-white shadow-sm"
      >
        <picture>
          <source type="image/avif" srcSet="/kulup-gorselleri/afis-800.avif" />
          <img
            src="/kulup-gorselleri/afis-800.webp"
            alt=""
            aria-hidden
            width={800}
            height={162}
            className="absolute inset-y-0 right-0 h-full w-[42%] object-cover object-[72%_center]"
          />
        </picture>
        {/* Fotoğrafın sol kenarını zemine eritiyor; yazı her zaman düz zeminde. */}
        <span aria-hidden className="absolute inset-y-0 right-[22%] w-[24%] bg-gradient-to-r from-white via-white/80 to-transparent" />

        <div className="relative w-[64%] px-4 pb-3 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100/80 px-2.5 py-1 text-[13px] font-bold text-blue-700">
            <Users aria-hidden className="h-3.5 w-3.5" />
            StajımVar Kulüpleri
          </span>
          <h2 id="kulup-karsilama" className="mt-2 text-[19px] font-extrabold leading-tight tracking-tight text-gray-900">
            Aynı ilgiyi paylaşan öğrencilerle bir araya gel
          </h2>
          <p className="mt-1.5 text-[13px] leading-snug text-gray-600">
            İstediğin kulüplere katıl, deneyimini paylaş, sorularını sor.
          </p>
        </div>

        <div className="relative space-y-2 px-3 pb-3">
          {okunuyor ? (
            <div aria-hidden className="h-[62px] animate-pulse rounded-xl bg-gray-100" />
          ) : kisisel.length > 0 ? (
            kisisel.map((benimki) => (
            <div key={benimki.sektorId} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white/95 p-2 shadow-sm backdrop-blur">
              <KulupGorseli topluluk={benimki} yukleme="eager" className="aspect-[32/17] w-16 shrink-0 rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-blue-700">
                  {benimki.uyeMiyim ? 'Kulübün' : 'Sana uygun'}
                </span>
                <span className="block truncate text-sm font-bold text-gray-900">{benimki.ad}</span>
              </span>
              {benimki.uyeMiyim ? (
                <a
                  href={`/topluluklar/${benimki.slug}`}
                  onClick={git(`/topluluklar/${benimki.slug}`)}
                  className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
                >
                  Kulübe Git <ArrowRight aria-hidden className="h-4 w-4" />
                </a>
              ) : (
                katilDugmesi(benimki)
              )}
            </div>
            ))
          ) : (
            <a
              href="#tum-kulupler"
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
            >
              Kulüpleri Keşfet <ArrowRight aria-hidden className="h-4 w-4" />
            </a>
          )}
        </div>
      </section>

      {/* FAYDALAR: yalnız sitede çalışan üç şey. */}
      <ul aria-label="Kulüpte neler var" className="grid grid-cols-3 gap-2">
        {FAYDALAR.map(({ ikon: Ikon, metin }) => (
          <li key={metin} className="flex flex-col items-start gap-1.5 rounded-xl border border-gray-100 bg-white p-2.5">
            <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-600">
              <Ikon className="h-4 w-4" />
            </span>
            <span className="text-[13px] font-semibold leading-tight text-gray-800">{metin}</span>
          </li>
        ))}
      </ul>

      <section id="tum-kulupler" aria-labelledby="tum-kulupler-baslik" className="scroll-mt-24 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="tum-kulupler-baslik" className="text-lg font-extrabold tracking-tight text-gray-900">
            Tüm Kulüpler <span className="ml-1 text-sm font-semibold text-gray-500">{okunuyor ? '' : liste.length}</span>
          </h2>
          <a href="#kulup-kurallari" className={`inline-flex min-h-11 items-center gap-0.5 text-sm font-bold text-blue-700 ${ODAK_HALKASI}`}>
            Kurallar <ChevronRight aria-hidden className="h-4 w-4" />
          </a>
        </div>

        <label className="relative block">
          <span className="sr-only">Kulüp ara</span>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Kulüp ara…"
            className="min-h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-[15px] text-gray-900 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        {/* Dokuz çip telefonda ya yana kayıyor ya dört satır tutuyordu; tek seçim kutusu. */}
        <select
          aria-label="Kulüp kategorisi"
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
          className={`min-h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-[15px] font-semibold text-gray-800 ${ODAK_HALKASI}`}
        >
          <option value="tumu">Bütün kategoriler</option>
          {KULUP_KATEGORILERI.map((k) => (
            <option key={k.id} value={k.id}>{k.etiket}</option>
          ))}
        </select>

        {mesajlar}
        {okunuyor && (
          <div aria-busy="true" className="min-h-dvh space-y-3 pt-1">
            <span className="block h-6 w-32 animate-pulse rounded bg-gray-100" />
            {[0, 1, 2].map((i) => (
              <div key={i} aria-hidden className="h-[156px] animate-pulse rounded-2xl border border-gray-200 bg-gray-100" />
            ))}
          </div>
        )}

        {kulupBolumleri(gorunenler).map((bolum) => (
        <section key={bolum.id} aria-labelledby={`kulupler-${bolum.id}`} className="space-y-3 pt-1">
        <h3 id={`kulupler-${bolum.id}`} className="text-base font-extrabold text-gray-900">{bolum.baslik}</h3>
        <ul className="space-y-3">
          {bolum.kulupler.map((topluluk) => {
            const yol = `/topluluklar/${topluluk.slug}`;
            return (
              <li key={topluluk.sektorId} className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
                <a href={yol} onClick={git(yol)} className={`flex gap-3 rounded-xl ${ODAK_HALKASI}`}>
                  <KulupGorseli topluluk={topluluk} className="aspect-[32/17] w-[116px] shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-[15px] font-bold leading-snug text-gray-900">{topluluk.ad}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-gray-600">
                      {kulupAciklamasi(topluluk.slug, topluluk.ad)}
                    </span>
                  </span>
                </a>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold">
                    {topluluk.uyeMiyim ? (
                      <span className="text-blue-700">{kurucuMu(topluluk.sektorId) ? 'Kurucu üyesin' : 'Üyesin'}</span>
                    ) : katilabilirMi && topluluk.uygunMu ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700">
                        <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-500" />
                        Sana uygun
                      </span>
                    ) : null}
                  </span>
                  {topluluk.uyeMiyim ? (
                    <a
                      href={yol}
                      onClick={git(yol)}
                      className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-4 text-sm font-bold text-blue-700 hover:bg-blue-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
                    >
                      Kulübe Git <ChevronRight aria-hidden className="h-4 w-4" />
                    </a>
                  ) : katilabilirMi ? (
                    katilDugmesi(topluluk)
                  ) : (
                    <a
                      href={yol}
                      onClick={git(yol)}
                      className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-gray-200 bg-white px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
                    >
                      Kulübü Keşfet <ChevronRight aria-hidden className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        </section>
        ))}
      </section>
    </div>
  );
};
