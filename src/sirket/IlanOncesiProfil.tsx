import React from 'react';
import { ArrowLeft, ArrowRight, CircleAlert } from 'lucide-react';
import {
  BIRINCIL_DUGME,
  birincilStil,
  KUTU,
  kutuStil,
  SIRKET_METIN,
  SIRKET_METIN_IKINCIL,
  SIRKET_ROZET,
  SIRKET_VURGU,
} from './renk';

/*
  YENİ İLANDAN ÖNCE PROFİL (30 Kasım 2026)

  /sirket/ilan/yeni açıldığında profilde zorunlu alan eksikse form yerine
  bu ekran çiziliyor. Formu doldurtup kayıtta reddetmek emeği boşa
  harcatırdı; eksik baştan, adıyla söyleniyor. Liste ve gerekçe
  `lib/ilan-icin-profil.mjs` içinde.

  "Profili tamamla" düzenleme sayfasına `?sonra=ilan` ile gidiyor; kayıt
  bitince şirket doğrudan yeni ilan formuna dönüyor.
*/
export const IlanOncesiProfil: React.FC<{
  eksikler: { alan: string; ad: string }[];
  onNavigate: (yol: string) => void;
}> = ({ eksikler, onNavigate }) => (
  <div className="mx-auto max-w-xl space-y-4">
    <button
      type="button"
      onClick={() => onNavigate('/sirket/ilanlar')}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold hover:underline"
      style={{ color: SIRKET_METIN_IKINCIL }}
    >
      <ArrowLeft aria-hidden className="h-4 w-4" />
      İlanlarıma dön
    </button>

    <section className={KUTU} style={kutuStil} aria-labelledby="ilan-oncesi-profil-baslik">
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: SIRKET_ROZET, color: SIRKET_VURGU }}
        >
          <CircleAlert aria-hidden className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h1 id="ilan-oncesi-profil-baslik" className="text-lg font-extrabold" style={{ color: SIRKET_METIN }}>
            İlan oluşturmadan önce şirket profilinizi tamamlayın
          </h1>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: SIRKET_METIN_IKINCIL }}>
            Öğrenciler ilana bakmadan önce şirket sayfanızı görüyor. Logosu ve tanıtımı olmayan
            bir şirket "bu gerçek mi" sorusunu doğuruyor. Aşağıdakiler dolmadan yeni ilan
            açılamıyor:
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {eksikler.map((e) => (
          <li
            key={e.alan}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold"
            style={{ background: SIRKET_ROZET, color: SIRKET_METIN }}
          >
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: SIRKET_VURGU }} />
            {e.ad}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onNavigate('/sirket/profil/duzenle?sonra=ilan')}
        className={`mt-5 w-full sm:w-auto ${BIRINCIL_DUGME}`}
        style={birincilStil}
      >
        Profili tamamla
        <ArrowRight aria-hidden className="h-4 w-4" />
      </button>
    </section>
  </div>
);
