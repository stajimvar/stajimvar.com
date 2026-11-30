import React, { useEffect, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { supabase } from '../lib/supabase';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import { kesikBaslik, stajRaporu, raporOzeti, yuzde } from '../lib/staj-raporu.mjs';
import { sayaclariGetir } from '../lib/site-sayaclari.mjs';

/*
  STAJ İLANLARI RAPORU (28 Kasım 2026) — /staj-raporu

  Yayındaki ilanlardan canlı hesaplanan istatistikler. Ön render (scripts/
  onrender.mjs) aynı işlevi (lib/staj-raporu) çağırıyor: arama motorunun
  okuduğu sayılar ile ekrandaki sayılar aynı kuraldan çıkıyor. Sayfa
  başka sitelerin kaynak gösterip bağlantı vermesi için var; "Bu verileri
  kullan" kutusu hazır atıf cümlesini veriyor.
*/

type Rapor = ReturnType<typeof stajRaporu>;

/*
  SAYILAR TEK SAYAÇTAN (30 Kasım 2026): ilan satırlarını burada saymak
  /staj-ilanlari ile çelişiyordu (Türkiye 148/147, İstanbul 51/111).
  Artık sunucudaki `ilan_sayaclari()` — listeyle aynı tanım, aynı il sütunu.
*/
async function raporuGetir(): Promise<Rapor> {
  return stajRaporu(await sayaclariGetir(supabase));
}

const Kart: React.FC<{ etiket: string; deger: string; alt?: string }> = ({ etiket, deger, alt }) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-4">
    <p className="text-xs font-bold uppercase tracking-wide text-gray-500">{etiket}</p>
    <p className="mt-1 text-3xl font-extrabold tabular-nums text-gray-900">{deger}</p>
    {alt && <p className="mt-0.5 text-sm text-gray-600">{alt}</p>}
  </div>
);

const Cubuklar: React.FC<{ baslik: string; satirlar: Array<{ ad: string; sayi: number }> }> = ({ baslik, satirlar }) => {
  if (!satirlar.length) return null;
  const enBuyuk = satirlar[0].sayi || 1;
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-extrabold text-gray-900">{baslik}</h2>
      <ol className="mt-3 space-y-2.5">
        {satirlar.map((s) => (
          <li key={s.ad}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 break-words font-semibold text-gray-800">{s.ad}</span>
              <span className="shrink-0 tabular-nums text-gray-600">{s.sayi} ilan</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-gray-100" aria-hidden>
              <div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.max(4, (s.sayi / enBuyuk) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};

export const StajRaporuSayfasi: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [rapor, setRapor] = useState<Rapor | null>(null);
  const [hata, setHata] = useState(false);
  const [kopyalandi, setKopyalandi] = useState(false);

  useEffect(() => {
    let iptal = false;
    raporuGetir()
      .then((r) => !iptal && setRapor(r))
      .catch(() => !iptal && setHata(true));
    return () => {
      iptal = true;
    };
  }, []);

  useEffect(
    () =>
      sayfaMetaAyarla({
        baslik: 'Staj ilanları raporu: şehir, ülke, ücret ve uzaktan | StajımVar',
        aciklama: rapor ? raporOzeti(rapor) : 'StajımVar’da yayındaki staj ilanlarından hesaplanan güncel istatistikler.',
        yol: '/staj-raporu',
      }),
    [rapor],
  );

  const bugun = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const atif = `Kaynak: StajımVar staj ilanları raporu (stajimvar.com/staj-raporu), ${bugun}`;

  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-4xl">
      <div className="space-y-6">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900">Staj ilanları raporu</h1>
          <p className="text-base sm:text-lg leading-relaxed text-gray-600">
            StajımVar’da şu anda yayında olan staj ilanlarından hesaplanan istatistikler: ilanlar nerede, ne kadarı
            uzaktan, ne kadarı ücretli olduğunu belirtiyor, en çok kim ilan veriyor.
          </p>
          <p className="text-sm text-gray-500">Son güncelleme: {bugun} · sayılar sayfa her açıldığında yeniden hesaplanır.</p>
        </div>

        {hata ? (
          <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
            Rapor şu anda yüklenemedi. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : !rapor ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Kart etiket="Yayındaki ilan" deger={String(rapor.toplam)} alt={`${rapor.sirketSayisi} şirket`} />
              <Kart etiket="Son 30 günde" deger={String(rapor.son30Gun)} alt="yeni eklenen ilan" />
              <Kart etiket="Türkiye" deger={yuzde(rapor.turkiyeOrani)} alt={`${rapor.turkiye} ilan`} />
              <Kart etiket="Yurt dışı" deger={yuzde(rapor.yurtdisiOrani)} alt={`${rapor.yurtdisi} ilan`} />
              <Kart
                etiket="Uzaktan / hibrit"
                deger={`${yuzde(rapor.uzaktanOrani)} / ${yuzde(rapor.hibritOrani)}`}
                alt={`${rapor.uzaktan} uzaktan, ${rapor.hibrit} hibrit`}
              />
              <Kart
                etiket="Ücretli olduğunu belirten"
                deger={yuzde(rapor.ucretliBelirtenOrani)}
                alt={`${rapor.ucretliBelirten} ilan`}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Cubuklar
                baslik={kesikBaslik('Türkiye’de en çok ilan olan iller', rapor.enCokIl.length, rapor.ilToplami, 'il')}
                satirlar={rapor.enCokIl}
              />
              <Cubuklar
                baslik={kesikBaslik('Yurt dışında en çok ilan olan ülkeler', rapor.enCokUlke.length, rapor.ulkeToplami, 'ülke')}
                satirlar={rapor.enCokUlke}
              />
              <Cubuklar baslik="En çok ilan olan alanlar" satirlar={rapor.enCokAlan} />
              <Cubuklar baslik="En çok ilan veren şirketler" satirlar={rapor.enCokSirket} />
            </div>
          </>
        )}

        <section className="rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-extrabold text-gray-900">Yöntem</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
            <li>
              Sayım, StajımVar’da o anda yayında olan staj ilanlarını kapsar; kapanan ilanlar ve son başvuru tarihi
              geçmiş ilanlar sayılmaz. İlan listesindeki sayılarla aynı sorgudan gelir.
            </li>
            <li>
              İl, ilanın konum metninden çıkarılır; ilçe bulunduğu ile sayılır. Konumu boş olan, birden fazla şehir
              yazan ya da okunamayan ilan il dağılımına girmez; bu yüzden illerin toplamı Türkiye sayısından az olabilir
              {rapor && rapor.konumOkunamayan > 0 ? ` (şu an ${rapor.konumOkunamayan} ilan)` : ''}.
            </li>
            <li>
              Uzaktan ve hibrit yalnız ilanında açıkça belirtilenlerdir. Yerinde çalışma sayısı, bilgisi olmayan ilanlarla
              karıştığı için ayrıca verilmez.
            </li>
            <li>
              Ücret oranı, ilanında ücretli olduğu belirtilenlerdir. Ücret bilgisi olmayan ilan ücretsiz sayılmaz; çoğu
              ilan bu bilgiyi vermiyor.
            </li>
            <li>Ülkesi belirtilmeyen ilanlar Türkiye ya da yurt dışı oranına katılmaz.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
          <h2 className="text-lg font-extrabold text-gray-900">Bu verileri kullanın</h2>
          <p className="mt-1 text-sm leading-relaxed text-gray-700">
            Haberinizde, yazınızda ya da sunumunuzda bu sayfadaki sayıları kaynak göstererek kullanabilirsiniz.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="min-w-0 flex-1 break-words rounded-xl border border-blue-100 bg-white px-3 py-2 text-xs text-gray-800">
              {atif}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(atif).then(() => setKopyalandi(true));
              }}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
            >
              {kopyalandi ? <Check aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
              {kopyalandi ? 'Kopyalandı' : 'Atfı kopyala'}
            </button>
          </div>
        </section>
      </div>
    </SayfaKabugu>
  );
};
