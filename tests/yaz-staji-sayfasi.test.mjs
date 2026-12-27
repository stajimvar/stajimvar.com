import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { listeMetni, sehirSayfasi } from '../src/lib/seo/sehir-ilanlari.mjs';
import {
  BOS_SUZGEC,
  siralamaSecenekleri,
  yazIlanlariniSirala,
  yazIlanlariniSuz,
  yazSecenekleri,
} from '../src/lib/yaz-staji-suzgec.mjs';

/* /staj-ilanlari/yaz-staji — süzgeç, sıralama ve ortak metin (25 Aralık 2026). */

const BUGUN = '2026-12-25';
const etiketler = { konum: (i) => i.il || i.city || '', calisma: (w) => ({ 'On-site': 'Ofisten', Hybrid: 'Hibrit' })[w] || w };
const ilan = (n, ek = {}) => ({
  id: `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`,
  title: `2027 Yaz Dönemi Staj ${n}`,
  city: 'İstanbul', il: 'İstanbul', country_code: 'TR',
  work_type: 'On-site', origin: 'scraped', alan_idleri: [],
  posted_at: null, application_deadline: null, status: 'published',
  companies: { name: `Şirket ${n % 3}`, logo_url: null },
  ...ek,
});
const liste = Array.from({ length: 65 }, (_, n) => ilan(n));
liste[50] = ilan(50, { work_type: 'Hybrid', alan_idleri: ['a1'], posted_at: '2026-12-01', application_deadline: '2027-02-01' });
liste[64] = ilan(64, { city: 'Dublin', il: null, country_code: 'IE', alan_idleri: ['a1', 'a2'], posted_at: '2026-12-10', application_deadline: '2027-01-05' });

test('süzgeç açık sayfayı değil tüm listeyi süzüyor; boş süzgeç sırayı bozmuyor', () => {
  const kimlik = (s) => yazIlanlariniSuz(liste, { ...BOS_SUZGEC, ...s }).map((i) => i.id);
  assert.deepEqual(kimlik({ calisma: ['Hybrid'] }), [liste[50].id]);
  assert.deepEqual(kimlik({ sehir: 'Dublin' }), [liste[64].id]);
  assert.deepEqual(kimlik({ alan: 'a1' }), [liste[50].id, liste[64].id]);
  assert.deepEqual(kimlik({ alan: 'a2', calisma: ['Hybrid'] }), []);
  assert.equal(yazIlanlariniSuz(liste, BOS_SUZGEC), liste);
  assert.equal(yazIlanlariniSirala(liste, 'onerilen'), liste);
});

test('seçenekler yalnız veriden; beyan edilmemiş çalışma yeri "Ofisten" sayılmıyor', () => {
  const s = yazSecenekleri(liste, [{ id: 'a1', ad: 'Bilişim' }, { id: 'yok', ad: 'Boş alan' }]);
  assert.deepEqual(s.calisma.map((c) => [c.ad, c.adet]), [['Hibrit', 1], ['Belirtilmemiş', 64]]);
  assert.deepEqual(s.sehirler.map((c) => [c.ad, c.adet]), [['İstanbul', 64], ['Dublin', 1]]);
  assert.deepEqual(s.alanlar.map((c) => [c.ad, c.adet]), [['Bilişim', 2]]);
  assert.equal(s.alansiz, 63);
});

test('sıralama: tarihsiz sonda; verisi olmayan seçenek yok; varsayılan "En yeni" değil', () => {
  assert.deepEqual(yazIlanlariniSirala(liste, 'yeni').slice(0, 2).map((i) => i.id), [liste[64].id, liste[50].id]);
  assert.deepEqual(yazIlanlariniSirala(liste, 'basvuru').slice(0, 2).map((i) => i.id), [liste[64].id, liste[50].id]);
  assert.deepEqual(siralamaSecenekleri(liste).map((s) => s.ad), ['Önerilen', 'En yeni', 'Son başvurusu yaklaşan']);
  assert.deepEqual(siralamaSecenekleri([ilan(1)]).map((s) => s.ad), ['Önerilen']);
});

test('ön render gövdesi uygulamayla aynı metin ve sayılar; h1 yılı ayrı parça', () => {
  const { s } = sehirSayfasi({ slug: 'yaz-staji', sayfa: 1, ilanlar: liste, etiketler, bugun: BUGUN });
  const m = listeMetni('yaz-staji', { sayfa: 1, toplamSayfa: 3, liste, bugun: BUGUN });
  assert.equal(`${m.h1On} ${m.yil}`, m.h1);
  assert.deepEqual(m.sayilar, [[65, 'açık ilan'], [3, 'şirket'], [65, '2027 yaz dönemi']]);
  assert.ok(s.govde.includes(m.giris));
  for (const [n, ad] of m.sayilar) assert.ok(s.govde.includes(`<strong>${n}</strong> ${ad}`), ad);
  assert.doesNotMatch(s.govde, /Çalışma şekli:/);
  assert.match(s.govde, /href="\/staj-ilanlari\/yaz-staji\/sayfa\/2"/);
});

test('şehir sayfası değişmedi: eski giriş cümlesi, çalışma şekli satırı, yeni alan yok', () => {
  const { s } = sehirSayfasi({ slug: 'istanbul', sayfa: 1, ilanlar: liste, etiketler, bugun: BUGUN });
  assert.match(s.govde, /<p>İstanbul(?:'|&#39;)daki 64 açık staj ilanı, 3 şirketten\. Başvuru şirketin kendi sayfasında yapılıyor;/);
  assert.match(s.govde, /<p>Çalışma şekli: Ofisten 63 · Hibrit 1<\/p>/);
  assert.equal(listeMetni('istanbul', { liste, bugun: BUGUN }).sayilar, undefined);
});

test('onay işareti yalnız companies.verified === true iken; misafir kaydederken giriş açılıyor', () => {
  const b = fs.readFileSync(new URL('../src/components/YazStajiIlanlari.tsx', import.meta.url), 'utf8');
  assert.equal(b.match(/<BadgeCheck/g).length, 1);
  assert.match(b, /companies\?\.verified === true && \(\s*<>\s*<BadgeCheck/);
  assert.match(b, /useKayitliIlanlar\(ogrenciId, onGirisGerekli\)/);
  const kanca = fs.readFileSync(new URL('../src/lib/kayitli-ilanlar.ts', import.meta.url), 'utf8');
  assert.match(kanca, /if \(!ogrenciId\) return guncel\.current\.onGirisGerekli\(\);/);
});
