import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Calculator,
  CalendarDays,
  Wallet,
  TrendingUp,
} from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { bugununTarihi, stajBitisi, stajTakvimi } from '../lib/staj-gunu.mjs';
import { StajTakvimi } from './StajTakvimi';

/*
  Resmî tatil listesinin en son ne zaman gözden geçirildiği.

  Hesaplayıcı bir mevzuata dayanıyor ve mevzuat değişebiliyor; kullanıcıya
  "bu bilgi ne kadar taze" sorusunun cevabını vermeden hesap göstermek,
  doğruluğu kanıtlanamayan bir sayı göstermek olur.
*/
import { paraCoz, yuzdeKurus, kurusBicim } from '../lib/para.mjs';
import { satirNeti, toplamNet } from '../lib/net-hesap.mjs';
import { KAYNAK as TATIL_KAYNAK } from '../lib/resmi-tatiller.mjs';
import {
  YIL as ASGARI_YIL,
  NET_KURUS as ASGARI_NET_KURUS,
  DOGRULANDI as ASGARI_DOGRULANDI,
  KAYNAK as ASGARI_KAYNAK,
  ORAN as STAJ_ORAN,
  KAPSAM_DISI as STAJ_KAPSAM_DISI,
  ONCEKI as ASGARI_ONCEKI,
} from '../lib/asgari-ucret.mjs';

const MEVZUAT_TARIHI = '25 Ağustos 2026';
import {
  SINAV_DAGILIMI,
  YERLESTIRME_DAGILIMI,
  PUAN_TURU_ADI,
  YKS_KAYNAK,
  siralamaTahmin,
  TEST_ORTALAMALARI,
  type PuanTuru,
} from '../data/yks2025';

/**
 * Hesaplama araçları.
 *
 * NEDEN BU ÜÇÜ
 * ------------
 * Kariyer.net'te maaş hesaplama, YKS puan hesaplama, KPSS puan hesaplama gibi
 * araçlar var ve siteye en çok trafiği bunlar getiriyor: kimse rehber okumak
 * için arama yapmıyor, "kaç net yaptım" diye arama yapıyor.
 *
 * Buradaki üç araç da bir öğrencinin gerçekten hesap makinesi açıp yaptığı iş:
 *   1. Net hesaplama      — sınavdan çıkınca ilk yapılan şey
 *   2. Staj ücreti        — "bana ne kadar ödenmesi gerekiyor?"
 *   3. Staj günü sayacı   — "20 iş günü ne zaman biter?"
 *
 * NEYİ HESAPLAMIYORUZ, NEDEN
 * --------------------------
 * Net'ten puana ve sıralamaya geçiş YAPILMIYOR. O dönüşüm ÖSYM'nin o yıla ait
 * istatistiklerine bağlı; sabit bir katsayıyla üretilen "tahmini sıralama"
 * bir öğrencinin tercih kararını yanlış yönlendirir. Net hesabı matematiktir
 * ve her yıl aynıdır — onu yapıyoruz, gerisi için ÖSYM'ye yönlendiriyoruz.
 *
 * Aynı sebeple staj ücreti aracında asgari ücret ve oran SABİT YAZILMIYOR;
 * kullanıcıdan alınıyor. Böylece araç seneye de doğru çalışıyor.
 */

/**
 * Ortak kabuk kullaniliyor: baslik cubugu ana sayfayla ayni genislikte,
 * logo hep sol ust kosede. Ayrintisi SayfaKabugu.tsx icinde.
 */
/*
  ARAÇ DETAYINDA TEK GERİ YOLU

  Sayfada iki tane vardı: kabuğun genel "Geri" düğmesi ve gövdedeki
  "← Tüm araçlar". İkisi aynı işi yapıyordu ama biri nereye gittiğini
  söylüyordu, öteki söylemiyordu. Nereye gittiğini söyleyen kaldı.

  `onBack` prop'u imzada duruyor: araç bileşenleri onu alıyor ve
  kullanmıyor olsalar bile App tarafındaki çağrılar değişmesin.
*/
const Kabuk: React.FC<{ onBack?: () => void; children: React.ReactNode }> = ({ children }) => (
  <SayfaKabugu>{children}</SayfaKabugu>
);

const Uyari: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 leading-relaxed">
    {children}
  </div>
);

const Alan: React.FC<{
  etiket: string;
  ipucu?: string;
  children: React.ReactNode;
}> = ({ etiket, ipucu, children }) => (
  <label className="block space-y-1">
    <span className="block text-sm font-semibold text-gray-700">{etiket}</span>
    {children}
    {ipucu && <span className="block text-xs text-gray-600">{ipucu}</span>}
  </label>
);

const girdiSinifi =
  'w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400';

/* ==================================================================== hub */

import { ARACLAR } from './AraclarListesi';
export { ARACLAR };
import { STAJ_ARACLARI, SINAV_ARACLARI } from './AraclarListesi';

interface HubProps {
  onBack: () => void;
  onNavigate: (path: string) => void;
}

export const AracHub: React.FC<HubProps> = ({ onBack, onNavigate }) => {
  useEffect(() => {
    document.title = 'Staj hesaplama araçları | StajımVar';
  }, []);

  return (
    <Kabuk onBack={onBack}>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
            Staj hesaplama araçları
          </h1>
          <p className="text-gray-600 leading-relaxed">
            Kısa hesaplar. Hepsi tarayıcında çalışıyor; girdiğin hiçbir bilgi bize
            gönderilmiyor.
          </p>
        </div>

        {/*
          STAJ ARAÇLARI ÖNCE VE ASIL

          Dört araç tek listede eşit ağırlıktaydı ve ilk iki sıra sınav
          araçlarındaydı: staj sitesinde "Hesaplama araçları" başlığı
          altında önce TYT neti görmek yanlış vaat. Araçlar silinmedi —
          çalışıyorlar; yalnızca hangisinin bu sitenin işi olduğu
          netleştirildi.
        */}
        <ul className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {STAJ_ARACLARI.map((a) => {
            const Ikon = a.ikon;
            return (
              <li key={a.slug} className="border-b border-gray-100 last:border-b-0">
                <button
                  type="button"
                  onClick={() => onNavigate(`/araclar/${a.slug}`)}
                  className="w-full flex items-center gap-3 px-4 py-4 text-left cursor-pointer hover:bg-blue-50/60 transition-colors"
                >
                  <span className="w-9 h-9 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Ikon className="w-4.5 h-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-gray-900">{a.baslik}</span>
                    <span className="block text-sm text-gray-500">{a.ozet}</span>
                  </span>
                  <ChevronRight className="w-5 h-5 shrink-0 text-gray-300" />
                </button>
              </li>
            );
          })}
        </ul>

        {/*
          SINAV ARAÇLARI AYRI BÖLÜMDE

          Bunlar çalışan ve işe yarayan araçlar ama sitenin konusu değil.
          Ayrı başlık altında ve ne oldukları yazılı duruyorlar; gizlemek
          yerine doğru yere koymak.
        */}
        <div className="space-y-2 pt-2">
          <h2 className="text-lg font-bold text-gray-900">Sınav araçları</h2>
          <p className="text-sm leading-relaxed text-gray-600">
            Bunlar staj değil sınav hesapları. Üniversiteye hazırlanırken ya da KPSS
            çalışırken işine yarıyor; staj sürecinle ilgisi yok.
          </p>
          <ul className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            {SINAV_ARACLARI.map((a) => {
              const Ikon = a.ikon;
              return (
                <li key={a.slug} className="border-b border-gray-100 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/araclar/${a.slug}`)}
                    className="flex w-full cursor-pointer items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-gray-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
                      <Ikon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-gray-900">{a.baslik}</span>
                      <span className="block text-sm text-gray-500">{a.ozet}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Kabuk>
  );
};

/* ========================================================= net hesaplama */

interface Ders {
  ad: string;
  soru: number;
}

const SINAVLAR: Record<string, { ad: string; dersler: Ders[]; not: string }> = {
  tyt: {
    ad: 'TYT',
    dersler: [
      { ad: 'Türkçe', soru: 40 },
      { ad: 'Sosyal Bilimler', soru: 20 },
      { ad: 'Temel Matematik', soru: 40 },
      { ad: 'Fen Bilimleri', soru: 20 },
    ],
    not: 'TYT 120 sorudan oluşuyor.',
  },
  ayt_say: {
    ad: 'AYT — Sayısal',
    dersler: [
      { ad: 'Matematik', soru: 40 },
      { ad: 'Fizik', soru: 14 },
      { ad: 'Kimya', soru: 13 },
      { ad: 'Biyoloji', soru: 13 },
    ],
    not: 'Sayısal puan türü için çözülen testler.',
  },
  ayt_ea: {
    ad: 'AYT — Eşit Ağırlık',
    dersler: [
      { ad: 'Matematik', soru: 40 },
      { ad: 'Türk Dili ve Edebiyatı', soru: 24 },
      { ad: 'Tarih-1', soru: 10 },
      { ad: 'Coğrafya-1', soru: 6 },
    ],
    not: 'Eşit ağırlık puan türü için çözülen testler.',
  },
  ayt_soz: {
    ad: 'AYT — Sözel',
    dersler: [
      { ad: 'Türk Dili ve Edebiyatı', soru: 24 },
      { ad: 'Tarih-1', soru: 10 },
      { ad: 'Coğrafya-1', soru: 6 },
      { ad: 'Tarih-2', soru: 11 },
      { ad: 'Coğrafya-2', soru: 11 },
      { ad: 'Felsefe Grubu', soru: 12 },
      { ad: 'Din Kültürü', soru: 6 },
    ],
    not: 'Sözel puan türü için çözülen testler.',
  },
  kpss_lisans: {
    ad: 'KPSS Lisans',
    dersler: [
      { ad: 'Genel Yetenek', soru: 60 },
      { ad: 'Genel Kültür', soru: 60 },
    ],
    not: 'Alan sınavları ve ÖABT bu hesaba dahil değil.',
  },
  kpss_onlisans: {
    ad: 'KPSS Önlisans',
    dersler: [
      { ad: 'Genel Yetenek', soru: 60 },
      { ad: 'Genel Kültür', soru: 60 },
    ],
    not: 'Önlisans oturumu.',
  },
};

interface AracProps {
  onBack: () => void;
  onNavigate: (path: string) => void;
}

export const NetHesaplama: React.FC<AracProps> = ({ onBack, onNavigate }) => {
  const [sinav, setSinav] = useState<string>('tyt');
  const [degerler, setDegerler] = useState<Record<string, { d: string; y: string }>>({});

  useEffect(() => {
    document.title = 'Net hesaplama (TYT, AYT, KPSS) | StajımVar';
  }, []);

  const secili = SINAVLAR[sinav];

  /*
    HESAP KURALI lib/net-hesap.mjs'TE

    Burada girdiler `Math.min(ders.soru, …)` ile KIRPILIYORDU: 35 doğru + 10
    yanlış girildiğinde satır "aşım" diye kırmızıya boyanıyor, ama net yine
    hesaplanıp toplama ekleniyordu. Araç aynı anda hem "bu satır yanlış"
    diyor hem o satırın netini sonuca katıyordu.

    Artık geçersiz satırın neti YOK (null); toplam da üretilmiyor.
  */
  const netler = useMemo(
    () =>
      secili.dersler.map((ders) => {
        const v = degerler[`${sinav}-${ders.ad}`] || { d: '', y: '' };
        return { ders, ...satirNeti(ders.soru, v.d, v.y) };
      }),
    [degerler, sinav, secili],
  );

  const toplamSonuc = toplamNet(netler);
  const hataliVar = !toplamSonuc.gecerli;

  // KPSS oturumlarının ÖSYM YKS tablosunda karşılığı yok; orada gösterilmiyor.
  const ortalamaKarsilastirmasi = netler
    .filter((n) => n.gecerli && (n.net ?? 0) > 0 && TEST_ORTALAMALARI[n.ders.ad])
    .map((n) => {
      const ist = TEST_ORTALAMALARI[n.ders.ad];
      const net = n.net ?? 0;
      return { ad: n.ders.ad, net, ortalama: ist.ortalama, fark: net - ist.ortalama };
    });

  const guncelle = (ders: string, alan: 'd' | 'y', deger: string) => {
    const anahtar = `${sinav}-${ders}`;
    setDegerler((o) => ({
      ...o,
      [anahtar]: { ...(o[anahtar] || { d: '', y: '' }), [alan]: deger.replace(/\D/g, '') },
    }));
  };

  return (
    <Kabuk onBack={onBack}>
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onNavigate('/araclar')}
          className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          &larr; Tüm araçlar
        </button>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
            Net hesaplama
          </h1>
          <p className="text-gray-600 leading-relaxed">
            Doğru ve yanlış sayını gir, netini gör. Dört yanlış bir doğruyu götürüyor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {Object.entries(SINAVLAR).map(([anahtar, s]) => (
            <button
              key={anahtar}
              type="button"
              onClick={() => setSinav(anahtar)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                sinav === anahtar
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300'
              }`}
            >
              {s.ad}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="grid grid-cols-[1fr_5rem_5rem_4.5rem] gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-xs font-bold uppercase tracking-wider text-gray-600">
            <span>Ders</span>
            <span className="text-center">Doğru</span>
            <span className="text-center">Yanlış</span>
            <span className="text-right">Net</span>
          </div>
          {netler.map(({ ders, net, gecerli, hata }) => {
            const v = degerler[`${sinav}-${ders.ad}`] || { d: '', y: '' };
            return (
              <div
                key={ders.ad}
                className="grid grid-cols-[1fr_5rem_5rem_4.5rem] gap-2 items-center px-4 py-2.5 border-b border-gray-100 last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-gray-900 truncate">
                    {ders.ad}
                  </span>
                  <span className="block text-xs text-gray-600">{ders.soru} soru</span>
                </span>
                <input
                  inputMode="numeric"
                  value={v.d}
                  onChange={(e) => guncelle(ders.ad, 'd', e.target.value)}
                  className={`${girdiSinifi} text-center px-2 py-2 ${
                    gecerli ? '' : 'border-red-300 bg-red-50'
                  }`}
                  placeholder="0"
                  aria-invalid={gecerli ? undefined : true}
                  aria-label={`${ders.ad} doğru`}
                />
                <input
                  inputMode="numeric"
                  value={v.y}
                  onChange={(e) => guncelle(ders.ad, 'y', e.target.value)}
                  className={`${girdiSinifi} text-center px-2 py-2 ${
                    gecerli ? '' : 'border-red-300 bg-red-50'
                  }`}
                  placeholder="0"
                  aria-invalid={gecerli ? undefined : true}
                  aria-label={`${ders.ad} yanlış`}
                />
                {/*
                  Geçersiz satırda net YAZILMIYOR. Bir sayı yazmak, kırmızı
                  çerçeveyi görmeyen kullanıcıya o satırın hesaplandığını
                  söylerdi.
                */}
                <span
                  className="text-right font-bold tabular-nums text-gray-900"
                  title={hata ?? undefined}
                >
                  {gecerli && net !== null ? net.toFixed(2) : '—'}
                </span>
              </div>
            );
          })}
          {/*
            Ülke ortalaması karşılaştırması.

            Net tek başına bir şey ifade etmiyor: "Temel Matematik 12 net" iyi
            mi kötü mü? 2025 ortalaması 6,01 — bunu görünce anlam kazanıyor.
            Sayılar ÖSYM'nin yayınladığı tablodan, tahmin değil.
          */}
          {ortalamaKarsilastirmasi.length > 0 && (
            <div className="px-4 py-3 border-t border-gray-100 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
                {YKS_KAYNAK.yil} ülke ortalamasıyla
              </p>
              {ortalamaKarsilastirmasi.map((k) => (
                <p key={k.ad} className="text-sm text-gray-600">
                  {k.ad}: <strong className="text-gray-900">{k.net.toFixed(2)}</strong> net —
                  ortalama {k.ortalama.toFixed(2)}{' '}
                  <span
                    className={
                      k.fark >= 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-gray-400'
                    }
                  >
                    ({k.fark >= 0 ? '+' : ''}
                    {k.fark.toFixed(2)})
                  </span>
                </p>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between px-4 py-3 bg-blue-50 border-t border-blue-100">
            <span className="font-bold text-blue-900">Toplam net</span>
            <span className="text-xl font-extrabold text-blue-900 tabular-nums">
              {toplamSonuc.gecerli ? toplamSonuc.toplam.toFixed(2) : '—'}
            </span>
          </div>
        </div>

        {/*
          Uyarı artık tek başına değil: geçersiz satırın neti ve genel toplam
          da "—" gösteriyor. Metni okumayan kullanıcı da hesabın yapılmadığını
          görüyor.
        */}
        {hataliVar && (
          <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-sm font-bold text-red-800">
              Toplam net hesaplanmadı: {toplamSonuc.gecersizSayisi} derste sorun var.
            </p>
            <ul className="list-disc pl-5 text-sm text-red-700">
              {netler
                .filter((n) => !n.gecerli)
                .map((n) => (
                  <li key={n.ders.ad}>
                    <strong>{n.ders.ad}:</strong> {n.hata}
                  </li>
                ))}
            </ul>
          </div>
        )}

        <p className="text-sm text-gray-500">{secili.not}</p>

        <Uyari>
          <strong>Netten puan hesaplamıyoruz.</strong> ÖSYM puanı iki aşamalı
          standartlaştırmayla üretiyor ve ikinci aşamadaki dağılım bilgisini yayınlamıyor;
          o sayı olmadan netten puana geçiş ancak uydurma bir katsayıyla yapılır. Puanın
          elindeyse sıralamanı gerçek ÖSYM tablosundan öğrenebilirsin.
        </Uyari>

        <button
          type="button"
          onClick={() => onNavigate('/araclar/siralama-tahmini')}
          className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
        >
          <TrendingUp className="w-4 h-4" />
          Puanım kaçıncı sıraya denk geliyor?
        </button>
      </div>
    </Kabuk>
  );
};

/* ====================================================== sıralama tahmini */

export const SiralamaTahmini: React.FC<AracProps> = ({ onBack, onNavigate }) => {
  const [tur, setTur] = useState<PuanTuru>('SAY');
  const [puan, setPuan] = useState('');
  const [yerlestirme, setYerlestirme] = useState(true);

  useEffect(() => {
    document.title = `YKS sıralama tahmini (${YKS_KAYNAK.yil} dağılımı) | StajımVar`;
  }, []);

  const sayi = Number(puan.replace(',', '.'));
  const sonuc = useMemo(() => {
    if (!puan.trim() || !Number.isFinite(sayi)) return null;
    return siralamaTahmin(sayi, tur, yerlestirme ? YERLESTIRME_DAGILIMI : SINAV_DAGILIMI);
  }, [puan, sayi, tur, yerlestirme]);

  const bicim = (n: number) => n.toLocaleString('tr-TR');

  return (
    <Kabuk onBack={onBack}>
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onNavigate('/araclar')}
          className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          &larr; Tüm araçlar
        </button>

        <div className="space-y-2">
          {/*
            YIL BAŞLIKTA VE İLK CÜMLEDE (30 Kasım 2026): tablo hâlâ 2025 ÖSYM
            dağılımı; yeni yılın tablosu yayımlanmadan sonuç o yılınmış gibi
            okunmasın. Dipnot yetmiyordu. Yeni yıl verisi uydurulmuyor.
          */}
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
            Sıralama tahmini: {YKS_KAYNAK.yil} ÖSYM dağılımı
          </h1>
          <p className="text-gray-600 leading-relaxed">
            Bu hesap {YKS_KAYNAK.yil} dağılımıdır: puanın, ÖSYM'nin {YKS_KAYNAK.yil} YKS için
            yayınladığı resmî yığınsal dağılım tablosunda kaçıncı sıraya denk geldiğini
            gösterir.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-gray-700">Puan türü</span>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PUAN_TURU_ADI) as PuanTuru[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTur(t)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                    tur === t
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {PUAN_TURU_ADI[t]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-gray-700">Puan tipi</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setYerlestirme(true)}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  yerlestirme
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-200'
                }`}
              >
                Yerleştirme puanı
              </button>
              <button
                type="button"
                onClick={() => setYerlestirme(false)}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  !yerlestirme
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-200'
                }`}
              >
                Sınav puanı
              </button>
            </div>
            <span className="block text-xs text-gray-600">
              Yerleştirme puanı okul başarı puanın (OBP) eklenmiş hâli — tercihte kullanılan
              puan budur.
            </span>
          </div>

          <Alan etiket="Puanın">
            <input
              inputMode="decimal"
              value={puan}
              onChange={(e) => setPuan(e.target.value.replace(/[^\d.,]/g, ''))}
              className={girdiSinifi}
              placeholder="örn. 425,318"
            />
          </Alan>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 space-y-1">
          <p className="text-sm font-semibold text-blue-900/80">
            {YKS_KAYNAK.yil}'te yaklaşık sıralaman
          </p>
          <p className="text-3xl font-extrabold text-blue-900 tabular-nums">
            {sonuc ? bicim(sonuc.siralama) : '—'}
          </p>
          {sonuc && (
            <p className="text-sm text-blue-900/80">
              {PUAN_TURU_ADI[tur]} puan türünde {bicim(sonuc.toplamAday)} aday arasından
              {sonuc.sinirDisi === 'ust' && ' — tablonun en üst basamağının da üstündesin'}
              {sonuc.sinirDisi === 'alt' && ' — tablonun kapsadığı en alt basamağın altında'}
            </p>
          )}
        </div>

        <Uyari>
          <strong>Bu bir tahmin, garanti değil.</strong> Gösterilen sayı, girdiğin puanın{' '}
          {YKS_KAYNAK.yil} sınavında kaçıncı sıraya denk geldiğidir — bu yılki yerin değil.
          Sınavın zorluğu ve aday sayısı her yıl değiştiği için sıralama kayıyor. Tablo 20
          puanlık basamaklarla yayınlandığı için ara değerler hesaplanarak bulunuyor.
        </Uyari>

        <p className="text-xs text-gray-600 leading-relaxed">
          Kaynak:{' '}
          <a
            href={YKS_KAYNAK.url}
            target="_blank"
            rel="noreferrer noopener"
            className="font-semibold underline"
          >
            ÖSYM — {YKS_KAYNAK.baslik}
          </a>
          . Sayılar bu belgeden olduğu gibi alınmıştır.
        </p>
      </div>
    </Kabuk>
  );
};

/* ================================================= staj ücreti hesaplama */

export const StajUcretiHesaplama: React.FC<AracProps> = ({ onBack, onNavigate }) => {
  /*
    Tutar merkezî yapılandırmadan geliyor (lib/asgari-ucret.mjs) ve kutuda
    yazılı başlıyor. Kullanıcı yine değiştirebiliyor: geçmiş bir yılı ya da
    kendi sözleşmesindeki tutarı hesaplamak isteyebilir.
  */
  const [asgari, setAsgari] = useState(kurusBicim(ASGARI_NET_KURUS));
  const [buyuk, setBuyuk] = useState(false); // 20 ve üzeri personel
  const [oranKucuk, setOranKucuk] = useState(String(STAJ_ORAN.kucukIsyeri));
  const [oranBuyuk, setOranBuyuk] = useState(String(STAJ_ORAN.buyukIsyeri));

  useEffect(() => {
    document.title = 'Staj ücreti hesaplama | StajımVar';
  }, []);

  const [kopyalandi, setKopyalandi] = useState(false);

  /*
    AYRIŞTIRMA ARTIK KURUŞ DUYARLI

    Burada `Number(asgari.replace(/[^\d]/g, ''))` vardı: ondalık ayırıcıyı da
    siliyordu. "28075,50" önce 2807550 oluyor, yüzde 15'i 421.132,50 TL
    çıkıyordu — doğrusunun tam yüz katı. Ayrıştırma ve kuruş aritmetiği
    lib/para.mjs'e taşındı ve testleri var (tests/para.test.mjs).
  */
  const cozum = paraCoz(asgari);
  const oranHam = (buyuk ? oranBuyuk : oranKucuk).trim();
  const oranGecerli = /^\d{1,3}$/.test(oranHam) && Number(oranHam) > 0 && Number(oranHam) <= 100;
  const oran = oranGecerli ? Number(oranHam) : 0;
  const hesaplanabilir = cozum.gecerli && oranGecerli;
  const sonucKurus = hesaplanabilir ? yuzdeKurus(cozum.kurus, oran) : null;
  const hataMetni = !asgari.trim()
    ? null
    : !cozum.gecerli
      ? cozum.hata
      : !oranGecerli
        ? 'Oran 1 ile 100 arasında olmalı.'
        : null;

  /* Girdi değişince "Kopyalandı" yazısı eski sonuca ait kalmasın. */
  useEffect(() => {
    setKopyalandi(false);
  }, [asgari, buyuk, oranKucuk, oranBuyuk]);

  /* Görüntüleme tek yerden: lib/para.mjs → kurusBicim. */
  const bicim = kurusBicim;

  return (
    <Kabuk onBack={onBack}>
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onNavigate('/araclar')}
          className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          &larr; Tüm araçlar
        </button>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
            Staj ücreti hesaplama
          </h1>
          <p className="text-gray-600 leading-relaxed">
            3308 sayılı Mesleki Eğitim Kanunu, işletmede mesleki eğitim gören ve staj yapan
            öğrenciye ödenecek ücret için bir <strong>alt sınır</strong> koyuyor: net asgari
            ücretin belirli bir yüzdesi. Bu oran, işletmenin çalışan sayısına göre değişiyor.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
          <Alan
            etiket={`Net asgari ücret (TL) — ${ASGARI_YIL}`}
            ipucu="Kutuda güncel tutar yazılı. Başka bir yıl için değiştirebilirsin."
          >
            {/*
              `inputMode="decimal"` ve süzgeçsiz onChange: eskiden her tuşta
              rakam dışı her şey siliniyordu, yani kullanıcı virgülü YAZAMIYOR,
              yazsa da kayboluyordu. Doğrulama artık girerken değil
              hesaplarken yapılıyor (lib/para.mjs).
            */}
            <input
              inputMode="decimal"
              value={asgari}
              onChange={(e) => setAsgari(e.target.value)}
              aria-invalid={hataMetni ? true : undefined}
              aria-describedby={hataMetni ? 'ucret-hata' : undefined}
              className={girdiSinifi}
            />
            {hataMetni && (
              <p id="ucret-hata" role="alert" className="mt-1.5 text-sm font-semibold text-red-700">
                {hataMetni}
              </p>
            )}
          </Alan>

          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-gray-700">
              İşletmenin çalışan sayısı
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBuyuk(false)}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  !buyuk
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-200'
                }`}
              >
                20'den az
              </button>
              <button
                type="button"
                onClick={() => setBuyuk(true)}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  buyuk
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-200'
                }`}
              >
                20 ve üzeri
              </button>
            </div>
          </div>

          {/*
            Oranlar da değişebiliyor (kanun ve bütçe düzenlemeleriyle). Sabit
            yazıp yanlış hesap ürettirmektense düzenlenebilir bıraktık.
          */}
          <div className="grid grid-cols-2 gap-3">
            <Alan etiket="20'den az için oran (%)">
              <input
                inputMode="numeric"
                value={oranKucuk}
                onChange={(e) => setOranKucuk(e.target.value.replace(/[^\d]/g, ''))}
                className={girdiSinifi}
              />
            </Alan>
            <Alan etiket="20 ve üzeri için oran (%)">
              <input
                inputMode="numeric"
                value={oranBuyuk}
                onChange={(e) => setOranBuyuk(e.target.value.replace(/[^\d]/g, ''))}
                className={girdiSinifi}
              />
            </Alan>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            Oranlar mevzuatla belirleniyor ve değişebiliyor. Değiştiyse buradan güncelleyip
            hesaplayabilirsin.
          </p>
        </div>

        {/*
          SONUÇ KARTI

          Boş girdide "—" duruyordu ve neden boş olduğunu söylemiyordu.
          Artık eksik olan alan yazılıyor; kopyalama da var, çünkü öğrenci
          bu tutarı işverene yazdığı e-postaya aktarıyor.
        */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 space-y-2">
          <p className="text-sm font-semibold text-blue-900/80">Aylık en az ödenmesi gereken</p>
          <p className="text-3xl font-extrabold tabular-nums text-blue-900">
            {hesaplanabilir ? `${bicim(sonucKurus)} TL` : 'Hesaplanamadı'}
          </p>
          {hesaplanabilir ? (
            <>
              <p className="text-sm text-blue-900/80">Net asgari ücretin %{oran || 0}'i</p>
              <button
                type="button"
                onClick={() => {
                  const metin = `Staj ücreti alt sınırı: ${bicim(sonucKurus)} TL (${ASGARI_YIL} net asgari ücretinin %${oran}'i, ${bicim(cozum.kurus)} TL üzerinden).`;
                  navigator.clipboard
                    ?.writeText(metin)
                    .then(() => setKopyalandi(true))
                    .catch(() => setKopyalandi(false));
                }}
                className="min-h-11 cursor-pointer rounded-xl border border-blue-300 bg-white px-4 text-sm font-bold text-blue-800"
              >
                {kopyalandi ? 'Kopyalandı' : 'Sonucu kopyala'}
              </button>
            </>
          ) : (
            <p className="text-sm text-blue-900/80">
              {hataMetni
                ? 'Geçerli bir tutar girilene kadar sonuç gösterilmiyor.'
                : 'Net asgari ücreti yaz; oranı bu tutar üzerinden hesaplıyoruz.'}
            </p>
          )}
        </div>

        {/*
          NASIL HESAPLANDI

          Oran mevzuattan geliyor ve yıldan yıla değişiyor. Hangi kanuna
          dayandığını ve ne zaman gözden geçirildiğini söylemeden bir sayı
          göstermek, doğruluğu kanıtlanamayan bir sayı göstermek olur.
        */}
        <details className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <summary className="cursor-pointer font-bold text-gray-900">Nasıl hesaplandı?</summary>
          <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
            {hesaplanabilir
              ? `${bicim(cozum.kurus)} TL × %${oran} = ${bicim(sonucKurus)} TL.`
              : 'Girdiğin net asgari ücret, seçtiğin oranla çarpılıyor.'}{' '}
            Oran işletmenin personel sayısına göre değişiyor; yukarıdaki kutu 20 ve üzeri
            personel için farklı oranı uyguluyor. Oranları elle değiştirebilirsin, çünkü her
            yıl güncelleniyorlar.
          </p>
          {/*
            KAYNAK BAKANLIK ANA SAYFASI DEĞİL, KARARIN KENDİSİ

            Burada csgb.gov.tr kökü vardı: kullanıcıyı bir kurumun ana
            sayfasına atmak, iddiayı doğrulanamaz bırakmak demek. Artık hem
            oranın dayandığı kanun maddesi hem tutarın çıktığı Resmî Gazete
            kararı doğrudan bağlı. Adresler lib/asgari-ucret.mjs'te.
          */}
          <p className="mt-3 text-xs leading-relaxed text-gray-600">
            <strong>Oran:</strong> {STAJ_ORAN.kaynak.etiket} — yirmiden az personel
            çalıştıran işyerinde net asgari ücretin %{STAJ_ORAN.kucukIsyeri}'i, yirmi ve
            üzerinde %{STAJ_ORAN.buyukIsyeri}'u.{' '}
            <a
              href={STAJ_ORAN.kaynak.adres}
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-blue-700 hover:underline"
            >
              Kanun metni
            </a>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-gray-600">
            <strong>Tutar:</strong> {ASGARI_YIL} yılı net asgari ücreti{' '}
            {bicim(ASGARI_NET_KURUS)} TL (1 Ocak {ASGARI_YIL}'den itibaren; {ASGARI_ONCEKI.yil} günleri için{' '}
            {bicim(ASGARI_ONCEKI.netKurus)} TL).{' '}
            <a
              href={ASGARI_KAYNAK.karar.adres}
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-blue-700 hover:underline"
            >
              {ASGARI_KAYNAK.karar.etiket}
            </a>
            {' · '}
            <a
              href={ASGARI_KAYNAK.duyuru.adres}
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-blue-700 hover:underline"
            >
              Bakanlık duyurusu
            </a>
            {' · '}Son doğrulama: {ASGARI_DOGRULANDI}. Oranlar {MEVZUAT_TARIHI} tarihinde
            gözden geçirildi.
          </p>
          {/*
            KAPSAM SINIRI

            Kanunun aynı fıkrası stajını okulunda/üniversitesinde yapan
            öğrenciyi bu alt sınırın dışında bırakıyor. Söylemezsek, hakkı
            olmayan bir tutarı hakkıymış gibi göstermiş oluruz.
          */}
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
            <strong>Kapsam:</strong> {STAJ_KAPSAM_DISI}
          </p>
        </details>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-2">
          <h2 className="font-bold text-gray-900">Bilmen gereken üç şey</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-gray-600 leading-relaxed">
            {/*
              "çoğu zaman ödüyor" KALDIRILDI

              Kaynağı olmayan bir genellemeydi: şirketlerin fiilen ne ödediğine
              dair elimizde doğrulanmış veri yok. Öğrenciye "nasılsa daha fazla
              verirler" beklentisi kurmak, pazarlık masasına yanlış bilgiyle
              oturtuyordu. Kanunun söylediği şey kaldı: bu bir alt sınır.
            */}
            <li>
              Bu bir <strong>alt sınır</strong>. Kanun üst sınır koymuyor; işletme daha
              fazlasını ödeyebilir. Ne ödendiğini ilandan ve işverene sorarak öğrenirsin.
            </li>
            <li>
              Devletin bu ödemenin bir kısmını karşıladığı bir destek mekanizması var. Yani
              işletmenin cebinden çıkan tutar, hesapladığın rakamın tamamı olmayabiliyor —
              işverene bunu hatırlatmak işe yarıyor.
            </li>
            <li>
              Zorunlu stajda iş kazası ve meslek hastalığı sigortası genellikle okul
              tarafından yapılıyor. Bu, işletmenin en çok tereddüt ettiği konu.
            </li>
          </ul>
        </div>

        <Uyari>
          Bu araç bilgilendirme amaçlıdır, hukuki danışmanlık değildir. Oranlar ve destekler
          mevzuatla değişebiliyor; bağlayıcı bilgi için okulunun staj birimine ve{' '}
          <a
            href="https://www.sgk.gov.tr"
            target="_blank"
            rel="noreferrer noopener"
            className="font-semibold underline"
          >
            SGK
          </a>
          'ya danış.
        </Uyari>

        <button
          type="button"
          onClick={() => onNavigate('/rehber/zorunlu-staj-rehberi')}
          className="w-full px-5 py-3 rounded-2xl text-sm font-bold text-gray-700 bg-white border border-gray-200 hover:border-gray-300 cursor-pointer"
        >
          Zorunlu staj rehberini oku
        </button>
      </div>
    </Kabuk>
  );
};

/* =================================================== staj günü hesaplama */

/**
 * Sabit tarihli resmî tatiller. Dinî bayramlar kamerî takvime göre kaydığı
 * için buraya yazılmıyor; kullanıcı "ek tatil günü" alanından ekliyor.
 * Sabit yazsaydık bir sonraki yıl yanlış hesap üretirdi.
 */
/* Sabit tatiller ve hesap src/lib/staj-gunu.mjs içinde: orada test edilebiliyor. */

/** Başka sitelerin yapıştıracağı ekleme kodu (/gomulu/staj-gunu-hesaplama). */
const GOMME_KODU =
  '<iframe src="https://stajimvar.com/gomulu/staj-gunu-hesaplama" width="100%" height="560" ' +
  'style="border:0;max-width:480px" title="Staj günü hesaplama" loading="lazy"></iframe>\n' +
  '<p><a href="https://stajimvar.com/araclar/staj-gunu-hesaplama">Staj günü hesaplama</a> — StajımVar</p>';

export const StajGunuHesaplama: React.FC<AracProps> = ({ onBack, onNavigate }) => {
  const [kodKopyalandi, setKodKopyalandi] = useState(false);
  /*
    Başlangıç tarihi BUGÜNLE doluyor.

    Alan boşken sonuç kutusunda "—" duruyordu ve neden boş olduğunu hiçbir
    şey söylemiyordu. Denetimde "tarih girdim ama sonuç çıkmadı" bildirimi
    geldi: masaüstünde tarih alanına elle yazarken değer, tarih tamamlanana
    kadar boş kalıyor — kullanıcı yazdığını görüyor ama araç görmüyor.
    Bugünle başlamak aracın ilk saniyeden itibaren çalışır olmasını
    sağlıyor; tarih değişince sonuç anında güncelleniyor.
  */
  const [baslangic, setBaslangic] = useState(() => bugununTarihi());
  const [gunSayisi, setGunSayisi] = useState('20');
  const [cumartesi, setCumartesi] = useState(false);
  const [ekTatil, setEkTatil] = useState('0');

  useEffect(() => {
    document.title = 'Staj günü hesaplama | StajımVar';
  }, []);

  const [kopyalandi, setKopyalandi] = useState(false);

  const sonuc = useMemo(
    () => stajBitisi({ baslangic, gunSayisi, cumartesi, ekTatil }),
    [baslangic, gunSayisi, cumartesi, ekTatil]
  );

  const takvim = useMemo(
    () => stajTakvimi({ baslangic, gunSayisi, cumartesi, ekTatil }),
    [baslangic, gunSayisi, cumartesi, ekTatil]
  );

  /* Girdi değişince "Kopyalandı" yazısı eski sonuca ait kalmasın. */
  useEffect(() => {
    setKopyalandi(false);
  }, [baslangic, gunSayisi, cumartesi, ekTatil]);

  const tarihYaz = (d: Date) =>
    d.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    });

  return (
    <Kabuk onBack={onBack}>
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => onNavigate('/araclar')}
          className="text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          &larr; Tüm araçlar
        </button>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
            Staj günü hesaplama
          </h1>
          <p className="text-gray-600 leading-relaxed">
            Okullar stajı takvim günü değil <strong>iş günü</strong> olarak istiyor.
            Başlangıç tarihini gir, stajın hangi tarihte biteceğini gör.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-4">
          <Alan etiket="Başlangıç tarihi">
            <input
              type="date"
              value={baslangic}
              onChange={(e) => setBaslangic(e.target.value)}
              className={girdiSinifi}
            />
          </Alan>

          <Alan etiket="Kaç iş günü?" ipucu="Okulun istediği süre. Genellikle 20 veya 30.">
            <input
              inputMode="numeric"
              value={gunSayisi}
              onChange={(e) => setGunSayisi(e.target.value.replace(/\D/g, ''))}
              className={girdiSinifi}
            />
          </Alan>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={cumartesi}
              onChange={(e) => setCumartesi(e.target.checked)}
              className="w-5 h-5 rounded-md border-gray-300 text-blue-600 focus:ring-blue-500/30 cursor-pointer"
            />
            <span className="text-sm font-semibold text-gray-700">
              Cumartesi de çalışılıyor
            </span>
          </label>

          {/*
            KUTU ARTIK YALNIZCA KURUMA ÖZEL İZİN

            Etiketi "Dinî bayram ve idari tatil günü sayısı"ydı: öğrencinin
            Ramazan ve Kurban Bayramı'nın hangi güne düştüğünü bilip elle
            yazması bekleniyordu. Bilmiyorsa hesap sessizce yanlış çıkıyordu.
            Resmî tatillerin tamamı (dinî bayramlar dahil) artık otomatik —
            lib/resmi-tatiller.mjs. Burada yalnızca kurumun kendi verdiği,
            kimsenin bilemeyeceği izinler kalıyor.
          */}
          <Alan
            etiket="Kuruma özel ek izin (gün)"
            ipucu="Resmî tatiller otomatik düşülüyor. Buraya yalnızca kurumun kendi verdiği idari izinleri yaz."
          >
            <input
              inputMode="numeric"
              value={ekTatil}
              onChange={(e) => setEkTatil(e.target.value.replace(/\D/g, ''))}
              className={girdiSinifi}
            />
          </Alan>
        </div>

        {/*
          SONUÇ KARTI

          Sayfanın asıl çıktısı bu ve boyutu bunu söylemeli. Kopyalama
          düğmesi var: öğrenci bu tarihi staj formuna yazacak ve elle
          aktarırken hata yapıyor.
        */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 space-y-2">
          <p className="text-sm font-semibold text-blue-900/80">Stajın biteceği tarih</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-blue-900 leading-tight">
            {sonuc ? tarihYaz(sonuc.bitis) : 'Hesaplanamadı'}
          </p>
          {/*
            "—" neden boş olduğunu söylemiyordu. Eksik olan alan neyse onu
            yazıyoruz ki kullanıcı düzeltebilsin.
          */}
          {!sonuc && (
            <p className="text-sm text-blue-900/80">
              {!baslangic
                ? 'Başlangıç tarihini seç.'
                : !(Number(gunSayisi) >= 1 && Number(gunSayisi) <= 400)
                  ? 'Kaç iş günü staj yapacağını yaz (1–400).'
                  : 'Girdiğin değerlerle hesap yapılamadı.'}
            </p>
          )}
          {sonuc && (
            <>
              <p className="text-sm text-blue-900/80">
                Toplam {sonuc.toplamTakvim} takvim günü · {sonuc.atlanan} gün çalışılmıyor
              </p>
              <button
                type="button"
                onClick={() => {
                  const metin = `${gunSayisi} iş günü staj: ${tarihYaz(sonuc.bitis)} tarihinde biter (başlangıç ${tarihYaz(new Date(`${baslangic}T00:00:00`))}).`;
                  navigator.clipboard
                    ?.writeText(metin)
                    .then(() => setKopyalandi(true))
                    .catch(() => setKopyalandi(false));
                }}
                className="min-h-11 cursor-pointer rounded-xl border border-blue-300 bg-white px-4 text-sm font-bold text-blue-800"
              >
                {kopyalandi ? 'Kopyalandı' : 'Sonucu kopyala'}
              </button>
            </>
          )}
        </div>

        {/* TAKVİM: hangi günlerin neden sayılmadığı bir sayıda değil, günlerde. */}
        {takvim.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-bold text-gray-900">Gün gün takvim</h2>
            <StajTakvimi gunler={takvim} />
          </section>
        )}

        {/*
          ÇIKARILAN GÜNLER TEK TEK

          Önce yalnızca "12 gün çalışılmıyor" yazıyordu. Hangi günler
          olduğunu göstermeden verilen bir sayı doğrulanamaz; öğrenci staj
          formunu doldururken bu listeye bakıyor.
        */}
        {sonuc && sonuc.cikarilanlar.length > 0 && (
          <details className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <summary className="cursor-pointer font-bold text-gray-900">
              Hesaptan çıkarılan {sonuc.cikarilanlar.length} gün
            </summary>
            <ul className="mt-3 space-y-1 text-sm text-gray-700">
              {sonuc.cikarilanlar.map((c) => (
                <li key={c.tarih.toISOString()} className="flex flex-wrap gap-x-2">
                  <span className="font-semibold tabular-nums text-gray-900">
                    {tarihYaz(c.tarih)}
                  </span>
                  <span className="text-gray-600">
                    {c.ad}
                    {c.durum === 'yarim' ? ' — yarım gün sayıldı' : ''}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-gray-600">
              Resmî tatiller {TATIL_KAYNAK.kanun.etiket} ve{' '}
              <a
                href={TATIL_KAYNAK.diyanet.adres}
                target="_blank"
                rel="noreferrer noopener"
                className="font-semibold text-blue-700 hover:underline"
              >
                Diyanet dinî günler takvimi
              </a>{' '}
              esas alınarak otomatik düşülüyor.
            </p>
          </details>
        )}

        {/*
          NASIL HESAPLANDI

          Açılır kutu: kuralı merak eden açıyor, sonucu isteyen kutunun
          altına inmeden görüyor. Önce her zaman açık bir listeydi ve
          sonucu aşağı itiyordu.
        */}
        <details className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <summary className="cursor-pointer font-bold text-gray-900">Nasıl hesaplandı?</summary>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-600 sm:text-base">
            <li>Pazar günleri her zaman hariç.</li>
            <li>Cumartesi, yukarıdaki kutuyu işaretlemediysen hariç.</li>
            <li>
              Sabit tarihli resmî tatiller hariç: 1 Ocak, 23 Nisan, 1 Mayıs, 19 Mayıs, 15 Temmuz,
              30 Ağustos, 29 Ekim.
            </li>
            <li>
              Dinî bayramlar her yıl kaydığı için listeye gömülmüyor — gömülen bir tarih ertesi yıl
              sessizce yanlış olur. Senin girdiğin gün sayısı kadar düşülüyor.
            </li>
            {sonuc && (
              <li>
                Bu hesapta {sonuc.toplamTakvim} takvim gününün {sonuc.atlanan} tanesi sayılmadı,
                geriye {gunSayisi} iş günü kaldı.
              </li>
            )}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-gray-600">
            Resmî tatil listesi 2429 sayılı Ulusal Bayram ve Genel Tatiller Hakkında Kanun'a
            dayanıyor.{' '}
            <a
              href="https://www.mevzuat.gov.tr/mevzuatmetin/1.5.2429.pdf"
              target="_blank"
              rel="noreferrer noopener"
              className="font-semibold text-blue-700 hover:underline"
            >
              Kanun metni
            </a>
            {' · '}Bu araçtaki liste {MEVZUAT_TARIHI} tarihinde gözden geçirildi.
          </p>
        </details>

        {/*
          BU ARACI SİTENE EKLE (28 Kasım 2026)

          Kariyer merkezleri, bölüm sayfaları ve bloglar aracı kendi
          sayfalarına <iframe> ile ekleyebiliyor (/gomulu/staj-gunu-hesaplama).
          Kodun altındaki bağlantı gömen sitenin KENDİ sayfasında duruyor;
          çerçevenin içindeki bağlantı arama motoru için sayılmıyor.
        */}
        <details className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <summary className="cursor-pointer font-bold text-gray-900">Bu aracı sitene ekle</summary>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Kariyer merkezi, bölüm ya da kulüp sayfana ekleyebilirsin; ücretsiz, kayıt gerekmiyor. Aşağıdaki kodu
            sayfanın HTML'ine yapıştır.
          </p>
          <textarea
            readOnly
            rows={4}
            value={GOMME_KODU}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Ekleme kodu"
            className="mt-3 w-full rounded-xl border border-gray-300 bg-gray-50 p-3 font-mono text-xs text-gray-800"
          />
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(GOMME_KODU).then(() => setKodKopyalandi(true));
            }}
            className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
          >
            {kodKopyalandi ? 'Kopyalandı' : 'Kodu kopyala'}
          </button>
        </details>

        <Uyari>
          Okullar arasında fark var: bazıları yarım günü tam gün sayıyor, bazıları
          cumartesiyi kabul etmiyor. Bu hesap yol göstermek için — kesin süreyi okulunun
          staj birimine onaylat.
        </Uyari>
      </div>
    </Kabuk>
  );
};
