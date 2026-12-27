import React from 'react';
import { supabase } from '../lib/supabase';
import { DeneyimlerSekmesi } from '../components/sirket-profili/DeneyimlerSekmesi';
import { DeneyimOnaylari } from '../components/yonetim/DeneyimOnaylari';
import { StajyerlerimizBolumu } from '../components/sirket-profili/StajyerlerimizBolumu';
import { IsverenRozeti } from '../sirket/IsverenRozeti';

/**
 * Yalnızca Vite development girişinden (`deneyim-test.html`) ulaşılan
 * şirket deneyimleri yüzeyi. Ağa çıkmıyor: `rpc` ve `from` ÖRNEK
 * yanıtlarla değiştiriliyor. `?bos=1` boş durumu, `?yonetim=1` yönetici
 * kuyruğunu, `?stajyerler=1` Hakkında sekmesindeki "Stajyerlerimiz ne
 * yapıyor" bölümünü, `?rozet=1` şirket sahibinin işveren rozeti ekranını
 * gösteriyor.
 */
const q = new URLSearchParams(window.location.search);
const simdi = new Date().toISOString();
const ornek = [
  { id: 'd1', iliski: 'eski_stajyer', pozisyon: 'Yazılım Stajyeri', yil: 2026, puan: 5, baslik: 'Öğretici ve destekleyici bir ekip', metin: 'Gerçek projelerde çalıştım, her hafta mentorumla görüştüm. Kod incelemeleri çok şey öğretti.', surec: 'Başvurudan iki hafta sonra teknik görüşmeye çağrıldım; süreç açık ve hızlıydı.', tarih: simdi },
  { id: 'd3', iliski: 'stajyer', pozisyon: 'Pazarlama Stajyeri', yil: 2026, puan: 4, baslik: 'Kampanya verisiyle her gün çalışıyorum', metin: 'Haftalık kampanya raporlarını hazırlıyor, sosyal medya içerik takvimine fikir veriyorum. Ekip sorularıma her zaman zaman ayırıyor; ilk ayın sonunda kendi küçük kampanyamı yönettim.', surec: null, tarih: simdi },
  { id: 'd4', iliski: 'eski_stajyer', pozisyon: 'Üretim Planlama Stajyeri', yil: 2025, puan: 4, baslik: 'Sahada öğrendiğim çok şey oldu', metin: 'Üretim hattında kapasite planlamasına yardım ettim, tedarikçi teslim tarihlerini takip eden bir tablo hazırladım.', surec: null, tarih: simdi },
  { id: 'd2', iliski: 'mulakat', pozisyon: null, yil: 2025, puan: 3, baslik: 'Mülakat süreci uzun sürdü', metin: 'Üç aşamalı bir süreçti, geri dönüşler zaman zaman gecikti ama ekip saygılıydı.', surec: null, tarih: simdi },
];
const istemci = supabase as unknown as { rpc: (f: string, a?: unknown) => Promise<unknown>; from: (t: string) => unknown };
istemci.rpc = async (f: string) => {
  if (f === 'sirket_deneyimleri_listele') {
    const d = q.get('bos') ? [] : ornek;
    return { data: { ozet: { adet: d.length, ortalama: d.length ? 4 : null }, deneyimler: d }, error: null };
  }
  if (f === 'yonetim_sirket_deneyimleri') {
    return { data: [{ ...ornek[0], sirket: 'Örnek Şirket', sirketSlug: 'ornek', durum: 'beklemede', guncel: simdi, sikayetler: [] }, { ...ornek[1], sirket: 'Örnek Şirket', sirketSlug: 'ornek', durum: 'yayinda', guncel: simdi, sikayetler: [{ neden: 'yaniltici', aciklama: 'örnek şikâyet', tarih: simdi }] }], error: null };
  }
  return { data: null, error: null };
};
istemci.from = () => {
  const vekil: unknown = new Proxy({}, {
    get(_, ad) {
      if (ad === 'then') return (c: (v: unknown) => unknown) => Promise.resolve({ data: null, error: null }).then(c);
      return () => vekil;
    },
  });
  return vekil;
};

export const DeneyimDevFixture: React.FC = () => (
  <div className="min-h-screen bg-[#F4F6FA] p-4 sm:p-8">
    <div className="mx-auto max-w-4xl">
      {q.get('rozet') ? (
        <IsverenRozeti slug="ornek-sirket" ad="Örnek Şirket" />
      ) : q.get('stajyerler') ? (
        <StajyerlerimizBolumu companyId="c1" onTumDeneyimler={() => undefined} />
      ) : q.get('yonetim') ? (
        <div className="km rounded-xl p-4"><DeneyimOnaylari /></div>
      ) : (
        <DeneyimlerSekmesi companyId="c1" sirketAdi="Örnek Şirket" kullaniciId={q.get('misafir') ? null : 'u1'} ogrenciMi onGiris={() => undefined} />
      )}
    </div>
    <p className="pointer-events-none fixed bottom-2 right-2 rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">örnek veri · geliştirme</p>
  </div>
);
