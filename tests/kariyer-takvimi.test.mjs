/**
 * KARİYER TAKVİMİ (18 Aralık 2026): ana sayfa sağ sütunu yalnız gerçek
 * tarihlerle dolar — ilan ve fırsatın son başvurusu, kariyer etkinliğinin
 * başlangıcı. Geçmiş ya da tarihsiz kayıt girmez; sıra yalnız tarih.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kariyerTakvimi, kurumlariYay, siganSatirSayisi, sonGunUyarisi } from '../src/lib/kariyer-takvimi.mjs';

const bugun = '2026-12-18';
const ilan = (id, tarih) => ({ id, title: `İlan ${id}`, companyName: 'Şirket', applicationDeadline: tarih, href: `/ilan/${id}` });
const firsat = (id, tur, tarih, ek = {}) => ({ id, slug: `f-${id}`, title: `Fırsat ${id}`, organizationName: 'Kurum', opportunityType: tur, applicationDeadline: tarih, ...ek });

test('staj, burs, yarışma ve program tarihe göre tek listede; tür etiketi ve bağlantı doğru', () => {
  const t = kariyerTakvimi({
    ilanlar: [ilan('a', '2026-12-30'), ilan('b', '2026-12-21')],
    firsatlar: [firsat('1', 'scholarship', '2026-12-25'), firsat('2', 'competition', '2026-12-19'), firsat('3', 'international', '2027-01-10')],
    bugun,
  });
  assert.deepEqual(t.map((s) => [s.tarih, s.tur]), [
    ['2026-12-19', 'Yarışma'],
    ['2026-12-21', 'Staj'],
    ['2026-12-25', 'Burs'],
    ['2026-12-30', 'Staj'],
    ['2027-01-10', 'Program'],
  ]);
  assert.equal(t[0].href, '/firsatlar/f-2');
  assert.equal(t[1].href, '/ilan/b');
});

test('geçmiş ve tarihsiz kayıt girmez; son gün (bugün) açık sayılır; en fazla sınırı', () => {
  const t = kariyerTakvimi({
    ilanlar: [ilan('eski', '2026-12-17'), ilan('bugun', '2026-12-18T00:00:00Z'), ilan('tarihsiz', null)],
    firsatlar: [firsat('x', 'kyk', null), firsat('y', 'student_support', '2026-12-20')],
    bugun,
    enFazla: 1,
  });
  assert.deepEqual(t.map((s) => s.anahtar), ['ilan-bugun']);
});

test('en yakın tarihler hep staj olsa da her türün en yakın kaydı takvimde yer alır', () => {
  const t = kariyerTakvimi({
    ilanlar: ['19', '20', '21', '22', '23', '24', '25'].map((g) => ilan(g, `2026-12-${g}`)),
    firsatlar: [firsat('b', 'scholarship', '2027-01-15'), firsat('y', 'competition', '2027-02-01'), firsat('p', 'international', '2027-03-01')],
    bugun,
    enFazla: 6,
  });
  assert.deepEqual(t.map((s) => s.tur), ['Staj', 'Staj', 'Staj', 'Burs', 'Yarışma', 'Program']);
  assert.deepEqual(t.map((s) => s.tarih), ['2026-12-19', '2026-12-20', '2026-12-21', '2027-01-15', '2027-02-01', '2027-03-01']);
});

test('havuz büyüyünce ilk N satır aynı: her tür görünen listede kalıyor', () => {
  const girdi = {
    ilanlar: Array.from({ length: 12 }, (_, i) => ilan(String(i), `2026-12-${19 + i}`)),
    firsatlar: [firsat('b', 'scholarship', '2027-01-15'), firsat('y', 'competition', '2027-02-01'), firsat('p', 'international', '2027-03-01')],
    bugun,
  };
  const havuz = kariyerTakvimi({ ...girdi, enFazla: 16 });
  for (const n of [6, 8, 11]) {
    assert.deepEqual(havuz.filter((s) => s.oncelik < n), kariyerTakvimi({ ...girdi, enFazla: n }));
  }
  assert.deepEqual([...new Set(havuz.filter((s) => s.oncelik < 6).map((s) => s.tur))].sort(), ['Burs', 'Program', 'Staj', 'Yarışma']);
});

test('kurum başına bir kayıt: boşalan yer sıradaki farklı kurumla doluyor', () => {
  const sirketli = (id, gun, ad) => ({ ...ilan(id, `2026-12-${gun}`), companyName: ad });
  const t = kariyerTakvimi({
    ilanlar: [sirketli('m1', 19, 'Mercari'), sirketli('m2', 19, ' MERCARI '), sirketli('m3', 20, 'Mercari'), sirketli('a', 21, 'A'), sirketli('b', 22, 'B')],
    firsatlar: [firsat('burs', 'scholarship', '2026-12-30', { organizationName: 'TÜBİTAK' })],
    bugun,
    enFazla: 4,
  });
  assert.deepEqual(t.map((s) => s.anahtar), ['ilan-m1', 'ilan-a', 'ilan-b', 'firsat-burs']);
});

test('farklı kurum yetmezse tekrarla tamamlanıyor; kurumu yazmayan kayıt tekrar sayılmıyor', () => {
  const s = (id, tur, alt) => ({ id, tur, alt });
  const satirlar = [s(1, 'Staj', 'X'), s(2, 'Staj', 'X'), s(3, 'Staj', ''), s(4, 'Staj', ''), s(5, 'Burs', 'X'), s(6, 'Staj', 'Y')];
  assert.deepEqual(kurumlariYay(satirlar).map((x) => x.id), [1, 3, 4, 6, 5, 2]);
  assert.deepEqual(kurumlariYay([]), []);
});

test('sığan satır: yarım satır sayılmıyor, aralık yalnız satırların arasında', () => {
  assert.equal(siganSatirSayisi([60, 80, 60], 208, 4), 3);
  assert.equal(siganSatirSayisi([60, 80, 60], 207, 4), 2);
  assert.equal(siganSatirSayisi([60], 59, 4), 0);
  assert.equal(siganSatirSayisi([], 500, 4), 0);
});

test('kariyer etkinliği başlangıç günüyle girer; geçmiş etkinlik girmez', () => {
  const t = kariyerTakvimi({
    firsatlar: [
      firsat('e1', 'career_fair', null, { startsAt: '2026-12-22T09:00:00Z' }),
      firsat('e2', 'career_day', '2026-12-30', { startsAt: '2026-12-10T09:00:00Z' }),
    ],
    bugun,
  });
  assert.deepEqual(t.map((s) => [s.anahtar, s.tarih, s.tur]), [['firsat-e1', '2026-12-22', 'Etkinlik']]);
});

test('son gün uyarısı yalnız bugün ve yarın; ay ve yıl sınırında da; etkinlikte yok', () => {
  const u = (tarih, b, tur = 'Staj') => sonGunUyarisi({ tarih, tur }, b);
  assert.equal(u('2026-12-18', bugun), 'Bugün son gün');
  assert.equal(u('2026-12-19', bugun), 'Yarın son gün');
  assert.equal(u('2026-12-20', bugun), null);
  assert.equal(u('2026-12-17', bugun), null);
  assert.equal(u('2027-01-01', '2026-12-31'), 'Yarın son gün');
  assert.equal(u('2026-12-18', bugun, 'Etkinlik'), null);
});

test('ana sayfa: takvim, rehber kartları ve doğru vitrin metinleri yerinde; masaüstü menüde Fırsatlar yok', () => {
  const vitrin = readFileSync(new URL('../src/components/anasayfa/AnaSayfaVitrini.tsx', import.meta.url), 'utf8');
  assert.match(vitrin, /<KariyerTakvimi satirlar=\{takvim\}/);
  assert.match(vitrin, /<KariyeriniGelistir tik=\{tik\} \/>/);
  /* 19 Aralık 2026: metinli vitrin yerine dönüşümlü pano (yazılar görselde). */
  assert.match(vitrin, /<AnaSayfaPanosu tik=\{tik\} \/>/);
  assert.doesNotMatch(vitrin, /Yurt dışı program/);
  for (const yol of ['/rehber/staj-cv-nasil-yazilir', '/rehber/staj-mulakati', '/rehber/staj-nasil-bulunur', '/rehber/maas-beklentisi-nasil-soylenir']) {
    assert.ok(vitrin.includes(`'${yol}'`), yol);
  }
  const header = readFileSync(new URL('../src/components/Header.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(header, /id="nav-tab-opportunities"/);
});
