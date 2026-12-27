/*
  TELEGRAM KANALI PAYLAŞIMI (27 Aralık 2026)

  Kilitler: yalnız son 24 saatin ilanı, süresi geçen ve ince ilan yok,
  şirket başına iki ilan, HTML kaçışı, boş günde ileti yok, ileti sınırı,
  elle tetiklemede varsayılan kuru koşu, bot anahtarı günlüğe yazılmıyor.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunlukIleti, haftalikIleti, yeniIlanlar, sonTarihiYaklasanlar, ILETI_SINIRI, pencereSonu } from '../src/lib/telegram-paylasim.mjs';

const oku = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const uzun = 'Staj programı kapsamında yazılım geliştirme, test ve dokümantasyon işlerinde ekibe destek olacak öğrenciler arıyoruz. '.repeat(8);
const SIMDI = Date.parse('2026-12-27T15:00:00Z');
let n = 0;
const ilan = (o = {}) => {
  n += 1;
  const id = `${String(n).padStart(8, '0')}-x`;
  return { id, title: `İlan ${n}`, description: uzun, status: 'published', country_code: 'TR', city: 'İstanbul', companies: { name: `Şirket ${n}` }, posted_at: '2026-12-27T09:00:00Z', ...o };
};

test('yeni: yalnız son 24 saat, süresi geçen ve ince ilan yok, Türkiye önce', () => {
  const l = [
    ilan({ country_code: 'DE' }),
    ilan(),
    ilan({ posted_at: '2026-12-25T09:00:00Z' }),
    ilan({ application_deadline: '2026-12-20' }),
    ilan({ description: 'kısa' }),
    ilan({ posted_at: null, created_at: '2026-12-27T08:00:00Z' }),
  ];
  const s = yeniIlanlar(l, SIMDI).map((i) => i.title);
  assert.deepEqual(s, ['İlan 2', 'İlan 6', 'İlan 1']);
});

test('şirket başına en çok iki ilan', () => {
  const l = [1, 2, 3].map((k) => ilan({ title: `Aynı ${k}`, companies: { name: 'Tek' } })).concat(ilan());
  assert.deepEqual(yeniIlanlar(l, SIMDI, 3).map((i) => i.title), ['Aynı 1', 'Aynı 2', l[3].title]);
});

test('son tarih: yalnız tam iki gün sonrası, her ilan bir kez', () => {
  const l = [
    ilan({ posted_at: '2026-11-01T00:00:00Z', application_deadline: '2026-12-29' }),
    ilan({ posted_at: '2026-11-01T00:00:00Z', application_deadline: '2026-12-28' }),
    ilan({ posted_at: '2026-11-01T00:00:00Z', application_deadline: '2026-12-30' }),
  ];
  assert.deepEqual(sonTarihiYaklasanlar(l, SIMDI).map((i) => i.application_deadline), ['2026-12-29']);
  const ertesi = SIMDI + 24 * 3600 * 1000;
  assert.deepEqual(sonTarihiYaklasanlar(l, ertesi).map((i) => i.application_deadline), ['2026-12-30']);
});

test('pencere zamanlanmış saate sabit: gecikmeli çalışma ilanı iki kez düşürmüyor', () => {
  const l = [ilan({ posted_at: '2026-12-27T15:10:00Z' }), ilan({ posted_at: '2026-12-26T15:30:00Z' })];
  assert.equal(pencereSonu(Date.parse('2026-12-27T15:40:00Z')), Date.parse('2026-12-27T15:00:00Z'));
  assert.equal(pencereSonu(Date.parse('2026-12-27T14:00:00Z')), Date.parse('2026-12-26T15:00:00Z'));
  assert.deepEqual(yeniIlanlar(l, Date.parse('2026-12-27T15:40:00Z')).map((i) => i.posted_at), ['2026-12-26T15:30:00Z']);
  assert.deepEqual(yeniIlanlar(l, Date.parse('2026-12-28T15:05:00Z')).map((i) => i.posted_at), ['2026-12-27T15:10:00Z']);
});

test('sığmayanlar sayılıyor', () => {
  const l = Array.from({ length: 11 }, () => ilan());
  assert.match(gunlukIleti(l, { simdi: SIMDI }), /<i>ve 3 yeni ilan daha sitede<\/i>/);
});

test('günlük ileti: HTML kaçışı, bağlantılar, boş günde null', () => {
  const m = gunlukIleti([ilan({ title: 'A <b> & C', companies: { name: 'X & Y' } })], { simdi: SIMDI });
  assert.match(m, /^<b>Yeni staj ilanları · 27 Aralık<\/b>/);
  assert.match(m, /A &lt;b&gt; &amp; C/);
  assert.match(m, /X &amp; Y · İstanbul/);
  assert.match(m, /href="https:\/\/stajimvar\.com\/ilan\//);
  assert.match(m, /<a href="https:\/\/stajimvar\.com\/staj-ilanlari">Tüm staj ilanları<\/a>$/);
  assert.equal(gunlukIleti([ilan({ posted_at: '2026-12-01T00:00:00Z' })], { simdi: SIMDI }), null);
});

test('ileti sınırı aşılmıyor', () => {
  const l = Array.from({ length: 40 }, (_, k) => ilan({ title: 'U'.repeat(500) + k, posted_at: '2026-11-01T00:00:00Z', application_deadline: '2026-12-29' }));
  l.push(...Array.from({ length: 10 }, (_, k) => ilan({ title: 'Y'.repeat(500) + k })));
  const m = gunlukIleti(l, { simdi: SIMDI });
  assert.ok(m.length <= ILETI_SINIRI + 100, String(m.length));
});

test('haftalık: açık ve iki hafta içinde açılacak programlar, yoksa null', () => {
  const k = (o) => ({ isveren: 'A', program: 'P', programUrl: 'https://ornek.com/p', kontrol: '2026-12-26', ...o });
  const t = [
    k({ isveren: 'Açık', donem2027: { acilis: '2026-12-01', kapanis: '2027-01-10', kaynak: 'x' } }),
    k({ isveren: 'Yakın', donem2027: { acilis: '2027-01-05', kapanis: '2027-02-01', kaynak: 'x' } }),
    k({ isveren: 'Uzak', donem2027: { acilis: '2027-03-01', kaynak: 'x' } }),
    k({ isveren: 'Kapandı', donem2027: { kapanis: '2026-12-01', kaynak: 'x' } }),
  ];
  const m = haftalikIleti(t, { simdi: SIMDI });
  assert.match(m, /Açık: P/);
  assert.match(m, /Yakın: P/);
  assert.doesNotMatch(m, /Uzak|Kapandı/);
  assert.equal(haftalikIleti([t[2]], { simdi: SIMDI }), null);
});

test('iş akışı: elle tetikleme varsayılan kuru, iki zamanlama, anahtar günlüğe yazılmıyor', () => {
  const w = oku('.github/workflows/telegram-paylasim.yml');
  assert.match(w, /kuru:\n\s+description: .*\n\s+type: boolean\n\s+default: true/);
  assert.match(w, /cron: "0 15 \* \* \*"/);
  assert.match(w, /cron: "30 6 \* \* 1"/);
  assert.match(w, /SUPABASE_ANON_KEY: \$\{\{ secrets\.VITE_SUPABASE_ANON_KEY \}\}/);
  const b = oku('scripts/telegram-paylasim.mjs');
  assert.doesNotMatch(b, /console\.(log|error)\([^)]*TELEGRAM_BOT_TOKEN/);
  assert.doesNotMatch(b, /console\.(log|error)\([^)]*anahtar\b/);
});

test('geçmiş iletiler: yalnız açık ilanlar, eskiden yeniye, aralıklar çakışmıyor', async () => {
  const { gecmisIletileri } = await import('../src/lib/telegram-paylasim.mjs');
  const l = [
    ilan({ title: 'Eski', posted_at: '2026-12-10T09:00:00Z' }),
    ilan({ title: 'Yeni', posted_at: '2026-12-25T09:00:00Z' }),
    ilan({ title: 'Kapalı', posted_at: '2026-12-24T09:00:00Z', application_deadline: '2026-12-20' }),
    ilan({ title: 'Çok eski', posted_at: '2026-11-01T09:00:00Z', application_deadline: '2027-01-02' }),
  ];
  const m = gecmisIletileri(l, { simdi: SIMDI });
  assert.equal(m.length, 3);
  assert.match(m[0], /^<b>7-20 Aralık arası eklenen/);
  assert.match(m[0], /Eski/);
  assert.doesNotMatch(m[0], /Yeni|Kapalı/);
  assert.match(m[1], /^<b>Bu hafta eklenen staj ilanları \(21-27 Aralık\)/);
  assert.doesNotMatch(m[1], /Eski|Kapalı/);
  assert.match(m[2], /Çok eski<\/a>\n  .* · son gün 2 Ocak/);
  const tekrar = gecmisIletileri([ilan({ title: 'Yakın', posted_at: '2026-12-25T09:00:00Z', application_deadline: '2026-12-29' })], { simdi: SIMDI });
  assert.equal(tekrar.length, 1, 'ilk iletide görünen ilan son tarih iletisinde tekrar etmiyor');
});

test('geçmiş iletiler: posted_at boş olanlar da tarihine göre sıralanıyor', async () => {
  const { gecmisIletileri } = await import('../src/lib/telegram-paylasim.mjs');
  const l = [
    ...Array.from({ length: 10 }, (_, k) => ilan({ title: `Eski${k}`, posted_at: '2026-12-09T09:00:00Z' })),
    ilan({ title: 'Boş tarihli yeni', posted_at: null, created_at: '2026-12-19T09:00:00Z' }),
  ];
  assert.match(gecmisIletileri(l, { simdi: SIMDI })[0], /^<b>[^\n]*\n\n• <a [^>]*>Boş tarihli yeni</);
});

test('görselli iletiler: açıklama 1024 karakteri aşmıyor, sığmayan sayılıyor', async () => {
  const { gunlukFotoIletileri, haftalikFotoIletisi, ACIKLAMA_SINIRI } = await import('../src/lib/telegram-paylasim.mjs');
  const l = Array.from({ length: 9 }, (_, k) => ilan({ title: 'Çok uzun bir staj ilanı başlığı '.repeat(4) + k }));
  l.push(ilan({ posted_at: '2026-11-01T00:00:00Z', application_deadline: '2026-12-29' }));
  const x = gunlukFotoIletileri(l, { simdi: SIMDI });
  assert.deepEqual(x.map((i) => i.tur), ['yeni', 'son-tarih']);
  for (const i of x) assert.ok(i.aciklama.length <= ACIKLAMA_SINIRI, String(i.aciklama.length));
  const yeni = x[0];
  assert.equal(yeni.kart.satirlar.length + yeni.kart.daha, 9);
  assert.match(yeni.aciklama, new RegExp(`ve ${yeni.kart.daha} ilan daha sitede`));
  assert.equal(gunlukFotoIletileri([ilan({ posted_at: '2026-11-01T00:00:00Z' })], { simdi: SIMDI }).length, 0);
  assert.equal(haftalikFotoIletisi([], { simdi: SIMDI }), null);
});

test('kart görseli: SVG kaçışı ve baş harf rozeti', async () => {
  const { kartSvg, yerelLogoAdresi } = await import('../scripts/telegram-gorsel.mjs');
  const svg = kartSvg({ etiket: '28 Aralık', baslik: ['3 yeni', 'staj ilanı'], satirlar: [{ sirket: 'A & <B>', unvan: 'X', sag: 'İstanbul' }], daha: 2 });
  assert.match(svg, /A &amp; &lt;B&gt;/);
  assert.match(svg, /ve 2 ilan daha sitede/);
  assert.equal(yerelLogoAdresi('Henkel Türkiye'), 'https://stajimvar.com/isveren-logolari/henkel-turkiye.png');
  assert.equal(yerelLogoAdresi('Böyle Bir Şirket Yok'), null);
});
