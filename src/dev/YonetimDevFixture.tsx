import React from 'react';
import { supabase } from '../lib/supabase';
import { YonetimPaneli } from '../components/yonetim/YonetimPaneli';

/**
 * Yalnızca Vite development girişinden (`yonetim-test.html`) ulaşılan
 * yönetim paneli yüzeyi. Üretim paketine girmiyor (build yalnız
 * index.html'i alıyor) ve ağa çıkmıyor: Supabase istemcisinin `rpc` ve
 * `from` çağrıları aşağıdaki ÖRNEK yanıtlarla değiştiriliyor. Buradaki
 * sayılar gerçek değil; yalnız düzeni ve durumları gözle görmek için.
 */

const bugun = new Date();
const gunOnce = (n: number) => new Date(bugun.getTime() - n * 86400000);
const iso = (d: Date) => d.toISOString().slice(0, 10);

const gunler = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = gunOnce(n - 1 - i);
    const tekil = 40 + Math.round(30 * Math.sin(i / 2) + i * 3);
    return { tarih: iso(d), etiket: `${iso(d).slice(8, 10)}.${iso(d).slice(5, 7)}`, tekil, goruntuleme: tekil * 3 };
  });

const trafik = (donem: string) => {
  const g = donem === 'otuz' ? gunler(30) : donem === 'bugun' ? gunler(1) : gunler(7);
  const tekil = g.reduce((a, x) => a + x.tekil, 0);
  return {
    donem, tekil, goruntuleme: tekil * 3, bounce: 0.4, ortalamaOturum: 95, gunler: g,
    kaynaklar: [
      { ad: 'doğrudan', adet: Math.round(tekil * 0.42) },
      { ad: 'google.com', adet: Math.round(tekil * 0.31) },
      { ad: 'instagram.com', adet: Math.round(tekil * 0.12) },
      { ad: 'linkedin.com', adet: Math.round(tekil * 0.08) },
      { ad: 'bing.com', adet: Math.round(tekil * 0.04) },
      { ad: 'l.facebook.com', adet: Math.round(tekil * 0.03) },
    ],
    sehirler: [{ ad: 'İstanbul', adet: 120 }, { ad: 'Ankara', adet: 48 }, { ad: 'İzmir', adet: 31 }, { ad: 'Trabzon', adet: 12 }],
    cihazlar: [{ ad: 'telefon', adet: 160 }, { ad: 'masaüstü', adet: 70 }],
    sayfalar: [{ ad: '/', adet: 300 }, { ad: '/ilanlar', adet: 210 }, { ad: '/rehber/staj-sigortasi', adet: 95 }, { ad: '/burslar', adet: 60 }],
    huni: [{ ad: 'Ziyaret', adet: tekil }, { ad: 'İlan detayı', adet: Math.round(tekil * 0.4) }, { ad: 'Başvuru', adet: 9 }],
  };
};

const kaynak = (ad: string, durum: string, ek: Record<string, unknown> = {}) => ({
  kaynak_id: `${ad}-0000-0000-0000-000000000000`.slice(0, 36), slug: ad, ad, adapter: 'greenhouse', etkin: true,
  duraklatildi_at: null, duraklatma_notu: null, manuel_istendi_at: null, toplam: 100, basarili: 90, basarisiz: 10,
  kosu_24s: 24, basarili_24s: 24, kosu_7g: 168, basarili_7g: 160, ardisik: 0, son_kosu_at: bugun.toISOString(),
  son_durum: 'ok', son_basari_at: bugun.toISOString(), son_hata_at: null, son_hata: null, son_hata_sinifi: null,
  ortalama_sure_sn: 3.2, yeni_ilan: 2, yayinda_ilan: 4, kapanan_ilan: 1, sonraki_deneme_at: null, durum, durum_nedeni: null, ...ek,
});

const kaynaklar = [
  ...Array.from({ length: 12 }, (_, i) => kaynak(`ornek-saglikli-${i}`, 'saglikli')),
  kaynak('ornek-hatali', 'hatali', { ardisik: 9, yayinda_ilan: 3, son_hata_sinifi: 'bulunamadi' }),
  kaynak('ornek-erisilemiyor', 'erisilemiyor', { ardisik: 7, yayinda_ilan: 0 }),
  kaynak('ornek-uyarili', 'uyarili', { ardisik: 2, manuel_istendi_at: bugun.toISOString() }),
  kaynak('ornek-durdurulan', 'duraklatildi'),
];

const YANIT: Record<string, (a?: Record<string, unknown>) => unknown> = {
  yonetim_ozet: () => ({
    ogrenci: 412, profilDolu: 280, teklifeAcik: 96, rozet: 133, basvuru: 39, basvuruEkip: 4,
    ilanYayinToplam: 318, ilanNative: 7, ilanElle: 120, ilanTaranan: 191, taslakToplam: 5, taslakNative: 1, taslakTaranan: 4,
    sirket: 272, sahiplenmis: 3, bekleyenTalep: 2,
    sonTarama: { zaman: new Date(bugun.getTime() - 50 * 60000).toISOString(), durum: 'ok', bulunan: 1840 },
    sonKayitlar: Array.from({ length: 7 }, (_, i) => ({ tarih: iso(gunOnce(6 - i)), sayi: [3, 5, 2, 8, 4, 6, 9][i] })),
  }),
  yonetim_trafik: (a) => trafik(String(a?.p_donem ?? 'yedi')),
  yonetim_haftalik_olcum: () =>
    Array.from({ length: 8 }, (_, i) => ({
      hafta: iso(gunOnce(i * 7 + ((bugun.getDay() + 6) % 7))),
      yeniOgrenci: 20 + i * 2, basvuruDis: i % 3, basvuruKurucu: 3 + (i % 2), yonlendirme: 12 + ((i * 5) % 9), disIsverenIlan: i === 1 ? 1 : 0,
    })),
  yonetim_huni: (a) => ({
    gun: Number(a?.p_gun ?? 7), olcumBaslangici: { dis_basvuru: iso(gunOnce(3)) },
    ogrenci: [
      { anahtar: 'kayit', kaynak: 'tablo', deger: 41, onceki: 33 },
      { anahtar: 'profil', kaynak: 'tablo', deger: 22, onceki: 20 },
      { anahtar: 'dis_basvuru', kaynak: 'olay', deger: 14, onceki: 0 },
    ],
    isveren: [{ anahtar: 'sirket_kaydi', kaynak: 'tablo', deger: 2, onceki: 1 }],
    toplam: { ogrenci: 412, cvHazir: 180, sahiplenilmisSirket: 3, yayindakiIsverenIlani: 7 },
  }),
  yonetim_canli: () => ({
    oturumlar: [{ kimlik: 'a', rol: 'student', ad: 'Örnek Öğrenci', sehir: 'İstanbul', yol: '/ilanlar', sayfaAdi: 'İlanlar', kaynak: 'google.com', cihaz: 'telefon', basladi: bugun.toISOString() }],
    olaylar: Array.from({ length: 6 }, (_, i) => ({
      tur: i % 2 ? 'sayfa' : 'girdi', an: new Date(bugun.getTime() - i * 240000).toISOString(), rol: i % 3 ? null : 'student',
      ad: i % 3 ? null : 'Örnek Öğrenci', sehir: 'İstanbul', sayfaAdi: ['/ilanlar', '/', '/burslar', '/rehber'][i % 4], kaynak: 'google.com', cihaz: 'telefon',
    })),
    bugunGiren: 64, bugunCikan: 59, sayfaBakisi: 211,
  }),
  yonetim_kaynak_sagligi: () => kaynaklar,
};

/* Zincirlenebilir sorgu taklidi: her yöntem kendini döndürüyor, beklenince boş liste. */
function sorgu(tablo: string) {
  const sonuc = tablo === 'notifications'
    ? {
        data: [
          { id: '1', type: 'yonetici_kaynak_sorunu', title: 'Kaynak sorunu: ornek-hatali', body: 'Art arda 9 başarısız tarama; yayında 3 ilan var.', target_url: '/yonetim/tarama', application_id: null, read_at: null, created_at: bugun.toISOString(), dedupe_key: null },
          { id: '2', type: 'genel', title: 'Örnek okunmuş bildirim', body: null, target_url: null, application_id: null, read_at: bugun.toISOString(), created_at: gunOnce(1).toISOString(), dedupe_key: null },
        ],
        error: null, count: 1,
      }
    : { data: [], error: null, count: 0 };
  const zincir: Record<string, unknown> = {};
  const vekil: unknown = new Proxy(zincir, {
    get(_, ad) {
      if (ad === 'then') return (coz: (v: unknown) => unknown) => Promise.resolve(sonuc).then(coz);
      return () => vekil;
    },
  });
  return vekil;
}

const istemci = supabase as unknown as {
  rpc: (ad: string, a?: Record<string, unknown>) => Promise<unknown>;
  from: (t: string) => unknown;
};
istemci.rpc = async (ad, a) => {
  await new Promise((r) => setTimeout(r, 250));
  const f = YANIT[ad];
  return f ? { data: f(a), error: null } : { data: [], error: null };
};
istemci.from = sorgu;

export const YonetimDevFixture: React.FC = () => {
  const [yol, setYol] = React.useState(() => new URLSearchParams(window.location.search).get('yol') || '/yonetim');
  return (
    <>
      <YonetimPaneli yol={yol} onNavigate={(y) => { setYol(y); window.scrollTo(0, 0); }} />
      <p className="pointer-events-none fixed bottom-2 right-2 z-[70] rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
        örnek veri · geliştirme
      </p>
    </>
  );
};
