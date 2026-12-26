import test from 'node:test';
import assert from 'node:assert/strict';
import { listeSecicisi, listeMetni, sehirIlanlari, FINANS_ALANI, SEHIR_ILAN_SECIMI } from '../src/lib/seo/sehir-ilanlari.mjs';
import { KONU_SAYFALARI, LISTE_SAYFASI_SLUGLARI } from '../src/lib/seo/sehir-sayfalari.mjs';
import { BELGE_BOLUMLERI } from '../src/lib/onbellek-politikasi.mjs';

const BUGUN = '2026-12-26';
const ilan = (o) => ({ id: o.id, title: o.title ?? `İlan ${o.id}`, status: 'published', companies: { name: o.sirket ?? `Şirket ${o.id}` }, ...o });

const YENI = ['ucretli-staj', 'uzaktan-staj', 'uzun-donem-staj', 'banka-finans-staji'];

test('yeni konu sayfaları tanımlı, rotada ve kenar önbelleğinde', () => {
  for (const slug of YENI) {
    assert.ok(KONU_SAYFALARI[slug], slug);
    assert.ok(LISTE_SAYFASI_SLUGLARI.includes(slug), slug);
    assert.ok(BELGE_BOLUMLERI.includes(`/staj-ilanlari/${slug}`), slug);
    assert.equal(typeof listeSecicisi(slug), 'function', slug);
  }
});

test('seçim için gereken alanlar sorguda', () => {
  for (const alan of ['is_paid', 'term', 'alan_idleri', 'work_type']) assert.match(SEHIR_ILAN_SECIMI, new RegExp(`\\b${alan}\\b`));
});

test('ücretli: yalnız açıkça ücretli yazan; boş ücret bilgisi girmiyor', () => {
  const l = sehirIlanlari([ilan({ id: 1, is_paid: true }), ilan({ id: 2, is_paid: null }), ilan({ id: 3, is_paid: false })], listeSecicisi('ucretli-staj'), BUGUN);
  assert.deepEqual(l.map((i) => i.id), [1]);
});

test('uzaktan: yalnız Remote, hibrit değil', () => {
  const l = sehirIlanlari([ilan({ id: 1, work_type: 'Remote' }), ilan({ id: 2, work_type: 'Hybrid' }), ilan({ id: 3, work_type: 'On-site' })], listeSecicisi('uzaktan-staj'), BUGUN);
  assert.deepEqual(l.map((i) => i.id), [1]);
});

test('uzun dönem: dönem bilgisi ya da başlık', () => {
  const l = sehirIlanlari(
    [
      ilan({ id: 1, term: 'Long-term 2026' }),
      ilan({ id: 2, title: 'Pazarlama Uzun Dönem Stajyeri' }),
      ilan({ id: 3, title: 'Part-time Intern' }),
      ilan({ id: 4, title: 'Yaz Stajı 2027', term: 'Summer 2026' }),
    ],
    listeSecicisi('uzun-donem-staj'),
    BUGUN,
  );
  assert.deepEqual(l.map((i) => i.id).sort(), [1, 2, 3]);
});

test('banka ve finans: ilanın alanı', () => {
  const l = sehirIlanlari([ilan({ id: 1, alan_idleri: [FINANS_ALANI] }), ilan({ id: 2, alan_idleri: ['baska'] }), ilan({ id: 3 })], listeSecicisi('banka-finans-staji'), BUGUN);
  assert.deepEqual(l.map((i) => i.id), [1]);
});

test('konu sayfası metni: başlık, açıklama, rehber; sayı satırı yok (bileşen çizmiyor)', () => {
  const liste = [ilan({ id: 1, is_paid: true }), ilan({ id: 2, is_paid: true, sirket: 'Şirket 1' })];
  const m = listeMetni('ucretli-staj', { liste, bugun: BUGUN });
  assert.equal(m.h1, 'Ücretli Staj İlanları');
  assert.equal(m.baslik, 'Ücretli Staj İlanları | StajımVar');
  assert.match(m.aciklama, /^İlanında ücretli olduğunu belirten 2 açık staj ilanı/);
  assert.equal(m.sayilar, undefined);
  assert.ok(Array.isArray(m.rehber));
  const m2 = listeMetni('ucretli-staj', { sayfa: 2, toplamSayfa: 3, liste, bugun: BUGUN });
  assert.equal(m2.h1, 'Ücretli staj ilanları');
  assert.equal(m2.rehber, null);
  assert.match(m2.baslik, /sayfa 2\/3/);
});
