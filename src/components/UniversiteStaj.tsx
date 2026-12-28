import React, { useEffect } from 'react';
import { ExternalLink, GraduationCap } from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import VERI from '../data/universite-stajlari.json';
import { KARIYER_MERKEZLERI } from '../data/kariyerMerkezleri';
import { universiteSayfaLogosu } from '../lib/universite-logosu.mjs';
import {
  BOLUM_BASLIKLARI as B,
  UNIVERSITE_LISTE_BASLIGI,
  UNIVERSITE_LISTE_H1,
  UNIVERSITE_LISTE_OZETI,
  UNIVERSITE_STAJ_YOLU,
  UNIVERSITE_UYARISI,
  ayniSehirdekiler,
  bulunmaEki,
  kapsamCumlesi,
  ozetSatiri,
  sehirGruplari,
  sehirIlanMetni,
  sehirIlanYolu,
  tarihYazisi,
  universiteBasligi,
  universiteH1,
  universiteOzeti,
  universiteStajYolu,
} from '../lib/universite-staj.mjs';

/*
  ÜNİVERSİTE STAJ REHBERLERİ (27 Aralık 2026) — /universite-staj ve
  /universite-staj/<slug>

  Veri data/universite-stajlari.json; metinler lib/universite-staj.mjs.
  Ön render aynı işlevlerden (universiteHtml, universiteListesiHtml)
  çiziliyor; buradaki başlık ve sıralar onunla aynı tutulmalı.
*/

type Bag = { ad?: string; etiket?: string; url: string };
export type UniversiteStaji = {
  slug: string;
  universite: string;
  kisaAd: string;
  sehir: string;
  kontrol: string;
  yonergeKapsami: 'universite' | 'fakulte' | 'bolum';
  yonerge?: { ad: string; url: string; tarih?: string };
  stajBirimi?: { ad: string; url?: string };
  fakulteler: { ad: string; staj: string; url: string }[];
  surec: string[];
  sigorta?: { ozet: string; url: string };
  belgeler?: string[];
  donemler?: string;
  teslim?: string;
  notlar?: string[];
  kaynaklar: { etiket: string; url: string }[];
};

export const UNIVERSITELER = (VERI as { universiteler: UniversiteStaji[] }).universiteler;

const BAG = 'font-semibold text-blue-700 hover:underline';
const H2 = 'text-xl font-extrabold text-gray-900';

const DisBag: React.FC<Bag & { children?: React.ReactNode }> = ({ url, children }) => (
  <a href={url} target="_blank" rel="noopener" className={`inline-flex items-center gap-0.5 ${BAG}`}>
    {children}
    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
  </a>
);

type Gezinti = { onBack: () => void; onNavigate?: (p: string) => void };

const icBag = (onNavigate: Gezinti['onNavigate']) =>
  function Ic({ yol, children }: { yol: string; children: React.ReactNode }) {
    return (
      <a
        href={yol}
        onClick={(e) => {
          if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onNavigate(yol);
        }}
        className={BAG}
      >
        {children}
      </a>
    );
  };

const Logo: React.FC<{ ad: string }> = ({ ad }) => {
  const adres = universiteSayfaLogosu(ad);
  if (!adres) return null;
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white p-1">
      <img
        src={adres}
        alt=""
        aria-hidden="true"
        width={40}
        height={40}
        decoding="async"
        onError={(e) => {
          const kap = e.currentTarget.parentElement;
          if (kap) kap.style.display = 'none';
        }}
        className="h-10 w-10 object-contain"
      />
    </span>
  );
};

/** Kariyer merkezi dizinindeki doğrulanmış adres (varsa). */
export function kariyerMerkeziAdresi(universite: string): string | null {
  return KARIYER_MERKEZLERI.find((m) => m.universite === universite)?.url ?? null;
}

/** Okulun staj rehberi adresi (varsa) — kariyer merkezi kartı kullanıyor. */
export function universiteStajRehberi(universite: string): string | null {
  const u = UNIVERSITELER.find((x) => x.universite === universite);
  return u ? universiteStajYolu(u.slug) : null;
}

export const UniversiteStajListesiSayfasi: React.FC<Gezinti> = ({ onBack, onNavigate }) => {
  useEffect(
    () => sayfaMetaAyarla({ baslik: UNIVERSITE_LISTE_BASLIGI, aciklama: UNIVERSITE_LISTE_OZETI, yol: UNIVERSITE_STAJ_YOLU }),
    []
  );
  const Ic = icBag(onNavigate);
  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl">
      <article className="space-y-8">
        <header className="space-y-3">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            <GraduationCap className="h-8 w-8 shrink-0 text-blue-600" aria-hidden />
            {UNIVERSITE_LISTE_H1}
          </h1>
          <p className="text-base leading-relaxed text-gray-600 sm:text-lg">{UNIVERSITE_LISTE_OZETI}</p>
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{UNIVERSITE_UYARISI}</p>
        </header>
        {sehirGruplari(UNIVERSITELER).map(([sehir, okullar]: [string, UniversiteStaji[]]) => (
          <section key={sehir} className="space-y-3">
            <h2 className={H2}>{sehir}</h2>
            <ul className="space-y-2">
              {okullar.map((u) => (
                <li key={u.slug} className="rounded-2xl border border-gray-200 bg-white p-4">
                  <Ic yol={universiteStajYolu(u.slug)}>{u.universite}</Ic>{' '}
                  <span className="text-sm text-gray-600">{ozetSatiri(u)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </article>
    </SayfaKabugu>
  );
};

export const UniversiteStajSayfasi: React.FC<Gezinti & { slug: string }> = ({ slug, onBack, onNavigate }) => {
  const u = UNIVERSITELER.find((x) => x.slug === slug);
  useEffect(() => {
    if (!u) return undefined;
    return sayfaMetaAyarla({ baslik: universiteBasligi(u), aciklama: universiteOzeti(u), yol: universiteStajYolu(u.slug) });
  }, [u]);
  const Ic = icBag(onNavigate);

  if (!u) {
    return (
      <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl">
        <p className="text-gray-700">
          Bu üniversitenin staj rehberi henüz yok. <Ic yol={UNIVERSITE_STAJ_YOLU}>Tüm üniversite staj rehberleri</Ic>
        </p>
      </SayfaKabugu>
    );
  }

  const kariyer = kariyerMerkeziAdresi(u.universite);
  const komsular = ayniSehirdekiler(u, UNIVERSITELER) as UniversiteStaji[];
  const kutu = 'space-y-3 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6';
  const metin = 'text-sm leading-relaxed text-gray-700';

  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl">
      <article className="space-y-6">
        <header className="space-y-3">
          <div className="flex items-center gap-3">
            <Logo ad={u.universite} />
            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">{universiteH1(u)}</h1>
          </div>
          <p className="text-base leading-relaxed text-gray-600 sm:text-lg">{universiteOzeti(u)}</p>
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{UNIVERSITE_UYARISI}</p>
        </header>

        <section className={kutu}>
          <h2 className={H2}>{B.yonerge}</h2>
          <p className={metin}>{kapsamCumlesi(u)}</p>
          {u.yonerge && (
            <p className={metin}>
              <DisBag url={u.yonerge.url}>{u.yonerge.ad}</DisBag>
              {u.yonerge.tarih ? ` (${u.yonerge.tarih})` : ''}
            </p>
          )}
          {u.stajBirimi && (
            <p className={metin}>
              <strong className="font-semibold text-gray-900">Staj işlerini yürüten:</strong>{' '}
              {u.stajBirimi.url ? <DisBag url={u.stajBirimi.url}>{u.stajBirimi.ad}</DisBag> : u.stajBirimi.ad}
            </p>
          )}
          {kariyer && (
            <p className={metin}>
              <strong className="font-semibold text-gray-900">Kariyer merkezi:</strong> <DisBag url={kariyer}>resmî site</DisBag>
            </p>
          )}
        </section>

        <section className={kutu}>
          <h2 className={H2}>{B.fakulteler}</h2>
          <ul className="space-y-2">
            {u.fakulteler.map((f) => (
              <li key={f.ad} className={metin}>
                <strong className="font-semibold text-gray-900">{f.ad}:</strong> {f.staj} <DisBag url={f.url}>Kaynak</DisBag>
              </li>
            ))}
          </ul>
        </section>

        <section className={kutu}>
          <h2 className={H2}>{B.surec}</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
            {u.surec.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>

        {u.sigorta && (
          <section className={kutu}>
            <h2 className={H2}>{B.sigorta}</h2>
            <p className={metin}>
              {u.sigorta.ozet} <DisBag url={u.sigorta.url}>Kaynak</DisBag>
            </p>
          </section>
        )}

        {u.belgeler && u.belgeler.length > 0 && (
          <section className={kutu}>
            <h2 className={H2}>{B.belgeler}</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-gray-700">
              {u.belgeler.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p className={metin}>
              Okulunun formu yoksa <Ic yol="/staj-belgeleri">staj belgeleri şablonlarına</Ic> bak.
            </p>
          </section>
        )}

        {u.donemler && (
          <section className={kutu}>
            <h2 className={H2}>{B.donemler}</h2>
            <p className={metin}>{u.donemler}</p>
          </section>
        )}

        {u.teslim && (
          <section className={kutu}>
            <h2 className={H2}>{B.teslim}</h2>
            <p className={metin}>{u.teslim}</p>
          </section>
        )}

        {u.notlar && u.notlar.length > 0 && (
          <section className={kutu}>
            <h2 className={H2}>{B.notlar}</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-gray-700">
              {u.notlar.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        )}

        <section className={kutu}>
          <h2 className={H2}>{B.kaynaklar}</h2>
          <ul className="space-y-1 text-sm">
            {u.kaynaklar.map((k) => (
              <li key={k.url}>
                <DisBag url={k.url}>{k.etiket}</DisBag>
              </li>
            ))}
          </ul>
          <p className="text-[13px] leading-[18px] text-gray-600">Son kontrol: {tarihYazisi(u.kontrol)}.</p>
        </section>

        <section className="space-y-2">
          <h2 className={H2}>Staj yeri arıyorsan</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>
              <Ic yol={sehirIlanYolu(u)}>{sehirIlanMetni(u)}</Ic>
            </li>
            <li>
              <Ic yol="/staj-takvimi">2027 staj takvimi</Ic>
            </li>
            <li>
              <Ic yol="/araclar/staj-gunu-hesaplama">Staj günü hesaplama</Ic>
            </li>
          </ul>
        </section>

        {komsular.length > 0 && (
          <section className="space-y-2">
            <h2 className={H2}>{bulunmaEki(u.sehir)} diğer üniversiteler</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {komsular.map((o) => (
                <li key={o.slug}>
                  <Ic yol={universiteStajYolu(o.slug)}>{o.universite}</Ic>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-sm">
          <Ic yol={UNIVERSITE_STAJ_YOLU}>Tüm üniversite staj rehberleri</Ic>
        </p>
      </article>
    </SayfaKabugu>
  );
};
