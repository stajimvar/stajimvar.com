import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ANA_KAYNAKLAR, KAYNAK, analitikCsv, degisim, degisimYazisi, huniAdimlari, kaynaklariTamamla, oran, yuzdeYaz,
} from '../src/lib/analitik.mjs';

/*
  ANALİTİK ARAYÜZÜ (20270223010000): oran ve değişim hesabı, huni, kaynak
  listesinin ana beşliyi içermesi, CSV dışa aktarımı ve ekranın dürüstlük
  kuralları (yönlendirme başvuru değil, örnek sayı yok, karşılaştırma yoksa yazılmıyor).
*/

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const kod = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const GOC = oku('supabase/migrations/20270223010000_gelismis_analitik.sql');

test('oran ve değişim: payda/önceki yoksa uydurulmuyor', () => {
  assert.equal(oran(1, 4), 0.25);
  assert.equal(oran(3, 0), null);
  assert.equal(degisim(10, null), null, 'önceki dönem ölçülmediyse karşılaştırma yok');
  assert.deepEqual(degisim(5, 0), { tur: 'yeni' });
  assert.deepEqual(degisim(0, 0), { tur: 'ayni' });
  assert.equal(degisimYazisi(degisim(125, 100)), '+%25');
  assert.equal(degisimYazisi(degisim(95, 100)), '−%5');
  assert.equal(degisimYazisi(degisim(5, 0)), 'önceki dönemde yoktu');
  assert.equal(yuzdeYaz(0.2083), '%20,8');
  assert.equal(yuzdeYaz(null), '—');
});

test('huni adımları bir önceki adıma oranla', () => {
  const h = huniAdimlari({ ziyaret: 100, ilanGorenZiyaret: 60, tiklayanZiyaret: 15, yonlendirilenZiyaret: 12 });
  assert.deepEqual(h.map((a) => a.adet), [100, 60, 15, 12]);
  assert.equal(h[1].oncekine, 0.6);
  assert.equal(h[2].oncekine, 0.25);
  assert.equal(h[3].oncekine, 0.8);
  assert.equal(h[3].ilke, 0.12);
  assert.equal(huniAdimlari({ ziyaret: 0, ilanGorenZiyaret: 0, tiklayanZiyaret: 0, yonlendirilenZiyaret: 0 })[1].oncekine, null);
});

test('kaynaklar: istenen beş kaynak sıfır olsa da listede; gruplar sunucuyla aynı', () => {
  const k = kaynaklariTamamla([{ grup: 'google', ziyaret: 5, ilanGoren: 2, tiklayan: 1, yonlendirilen: 1, alanlar: [] }]);
  for (const g of ANA_KAYNAKLAR) assert.ok(k.some((x) => x.grup === g), g);
  assert.equal(k[0].grup, 'google');
  for (const g of Object.keys(KAYNAK)) assert.match(GOC, new RegExp(`'${g}'`), `${g} sunucuda üretilmeli`);
});

test('CSV: formül hücreleri etkisiz, önceki dönem yoksa boş', () => {
  const v = {
    baslangic: 'a', bitis: 'b', onceki: null,
    simdi: { ziyaret: 3, sayfaGoruntuleme: 5, ilanGoruntuleme: 2, ilanGorenZiyaret: 1, basvuruTiklamasi: 1, tiklayanZiyaret: 1, yonlendirme: 1, siteIciBasvuru: 0 },
    kaynaklar: [{ grup: 'google', ziyaret: 3, ilanGoren: 1, tiklayan: 1, yonlendirilen: 1 }],
    sehirler: [{ ad: 'İstanbul', ziyaret: 3, ilanGoren: 1, tiklayan: 1, yonlendirilen: 1 }],
    ilanlar: [{ baslik: '=HYPERLINK("x")', sirket: 'A;B', goruntuleme: 2, goren: 1, tiklama: 1, yonlendirme: 1, siteIciBasvuru: 0 }],
  };
  const c = analitikCsv(v, 'Son 7 gün');
  assert.match(c, /Ziyaret \(tekil oturum\);3;\r\n/);
  assert.match(c, /'=HYPERLINK/);
  assert.match(c, /"A;B"/);
});

test('ekran: gerçek uç, örnek sayı yok, yönlendirme başvuru diye yazılmıyor', () => {
  const s = kod(oku('src/components/yonetim/AnalitikSayfasi.tsx'));
  assert.match(s, /fetchYonetimAnalitik/);
  /* Referans görseldeki örnek sayılar koda girmemeli. */
  for (const ornek of ['292', '168', '%24,7', '%61,1', '%29,5', '3,07']) assert.ok(!s.includes(ornek), ornek);
  assert.match(s, /başvurunun tamamlandığını göstermez|başvurunun orada tamamlandığı ölçülemiyor/);
  assert.match(s, /karşılaştırma yok/);
  assert.doesNotMatch(s, /Tamamlanan başvuru|Başvuru tamamlandı/);
  for (const d of ['bugun', 'yedi', 'otuz', 'doksan']) assert.match(s, new RegExp(`'${d}'`));
});

test('panel bağlantısı: Analitik menüsü yeni ekranı çiziyor', () => {
  const panel = oku('src/components/yonetim/YonetimPaneli.tsx');
  assert.match(panel, /etkin === 'trafik' && <AnalitikSayfasi/);
  assert.doesNotMatch(panel, /TrafikSayfasi/);
});
