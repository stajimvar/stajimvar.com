import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ilanTakvimi, yapilacaklar, kalanMetni, takvimParcalari } from '../src/lib/sirket-pano.mjs';

const simdi = new Date('2026-12-30T09:00:00Z');

test('ilan takvimi: yalnız yayındaki ve tarihi yakın ilanlar, en yakını önce', () => {
  const ilanlar = [
    { id: 'a', title: 'Stilist', status: 'published', application_deadline: '2026-12-31', applicants_count: 1 },
    { id: 'b', title: 'Grafik', status: 'published', application_deadline: '2027-12-31' },
    { id: 'c', title: 'Modelist', status: 'published', application_deadline: '2026-12-30' },
    { id: 'd', title: 'Taslak', status: 'draft', application_deadline: '2026-12-31' },
    { id: 'e', title: 'Geçmiş', status: 'published', application_deadline: '2026-12-01' },
    { id: 'f', title: 'Tarihsiz', status: 'published', application_deadline: null },
  ];
  const t = ilanTakvimi(ilanlar, simdi);
  assert.deepEqual(t.map((s) => s.id), ['c', 'a']);
  assert.equal(t[0].kalan, 0);
  assert.equal(t[1].kalan, 1);
  assert.equal(t[1].acil, true);
  assert.equal(t[1].basvuru, 1);
});

test('kalan metni ve takvim parçaları', () => {
  assert.equal(kalanMetni(0), 'Bugün son gün');
  assert.equal(kalanMetni(1), 'Yarın son gün');
  assert.equal(kalanMetni(5), '5 gün kaldı');
  assert.deepEqual(takvimParcalari('2026-12-31'), { gun: '31', ay: 'Ara' });
  assert.equal(takvimParcalari('yok'), null);
});

test('yapılacaklar: yeni başvuru, biten ilan, taslak, profil, doğrulama', () => {
  const ilanlar = [
    { id: 'a', title: 'Stilist', status: 'published', application_deadline: '2026-12-31' },
    { id: 't', title: 'Finans', status: 'draft' },
  ];
  const basvurular = [
    { ilanId: 'a', durum: 'submitted' },
    { ilanId: 'a', durum: 'under_review' },
  ];
  const s = yapilacaklar({ ilanlar, basvurular, eksikler: ['logo'], dogrulandi: false, simdi });
  assert.deepEqual(s.map((x) => x.tur), ['basvuru', 'bitiyor', 'taslak', 'profil', 'dogrulama']);
  assert.equal(s[0].baslik, '1 yeni başvuru');
  assert.equal(s[0].yol, '/sirket/basvuranlar?ilan=a');
  assert.match(s[1].alt, /Yarın son gün/);
});

test('yapılacaklar: kart görülemiyorsa başvuru satırı yok, iş yoksa boş', () => {
  assert.deepEqual(yapilacaklar({ ilanlar: [], basvurular: null, simdi }), []);
});
