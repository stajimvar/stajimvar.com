import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acikIlanMi, suzgecSecenekleri, ilanlariSuz, ilanlariSirala, ilanSimgesi, BOS_SECIM, secimSayisi, SIRALAMALAR,
} from '../src/lib/sirket-ilanlari.mjs';

const ILAN = (id, ek) => ({ id, title: 'Stajyer', workType: 'Hybrid', city: 'İstanbul', duration: '3 ay', stipend: { isPaid: true }, applicationDeadline: '', postedAt: '2026-12-01', ...ek });

test('açık ilan: son başvuru günü geçmişse açık değil, tarih yoksa açık', () => {
  assert.equal(acikIlanMi({ applicationDeadline: '2026-12-04' }, '2026-12-05'), false);
  assert.equal(acikIlanMi({ applicationDeadline: '2026-12-05' }, '2026-12-05'), true);
  assert.equal(acikIlanMi({ applicationDeadline: '' }, '2026-12-05'), true);
  assert.equal(acikIlanMi({}, '2026-12-05'), true);
});

test('seçenekler yalnız ilanlarda olandan; sayılar doğru; şehir etiketi birleştiriyor', () => {
  const ilanlar = [ILAN('a', { workType: 'On-site', city: 'Istanbul' }), ILAN('b'), ILAN('c', { stipend: { isPaid: null } })];
  const s = suzgecSecenekleri(ilanlar, (c) => (c === 'Istanbul' ? 'İstanbul' : c));
  assert.deepEqual(s.calisma.map((x) => [x.deger, x.adet]), [['Hybrid', 2], ['On-site', 1]]);
  assert.deepEqual(s.sehir.map((x) => [x.etiket, x.adet]), [['İstanbul', 3]]);
  assert.deepEqual(s.ucret.map((x) => [x.deger, x.adet]), [['ucretli', 2]], 'ücreti bilinmeyen ilan Ücretsiz sayılmıyor');
  assert.equal(s.calisma.some((x) => x.deger === 'Remote'), false, 'ilanı olmayan seçenek yok');
});

test('süzgeç: grup içinde veya, gruplar arası ve', () => {
  const ilanlar = [ILAN('a', { workType: 'On-site' }), ILAN('b', { workType: 'Hybrid', duration: '20 iş günü' }), ILAN('c', { workType: 'Remote' })];
  const sonuc = ilanlariSuz(ilanlar, { ...BOS_SECIM, calisma: ['On-site', 'Hybrid'], sure: ['3 ay'] });
  assert.deepEqual(sonuc.map((x) => x.id), ['a']);
  assert.equal(ilanlariSuz(ilanlar, BOS_SECIM).length, 3);
  assert.equal(secimSayisi({ ...BOS_SECIM, calisma: ['Hybrid'], ucret: ['ucretli'] }), 2);
});

test('sıralama: son başvurusu yaklaşan önce, tarihsiz sonda; en yeni yayın tarihine göre', () => {
  const ilanlar = [ILAN('a', { applicationDeadline: '', postedAt: '2026-12-05' }), ILAN('b', { applicationDeadline: '2026-12-20' }), ILAN('c', { applicationDeadline: '2026-12-10' })];
  assert.deepEqual(ilanlariSirala(ilanlar, 'son-basvuru').map((x) => x.id), ['c', 'b', 'a']);
  assert.deepEqual(ilanlariSirala(ilanlar, 'yeni').map((x) => x.id)[0], 'a');
});

test('görüntülenme verisi herkese açık değil: "en çok görüntülenen" sıralaması uydurulmuyor', () => {
  assert.deepEqual(SIRALAMALAR.map((s) => s.deger), ['yeni', 'son-basvuru']);
});

test('simge başlıktan', () => {
  assert.equal(ilanSimgesi('UI/UX Tasarım Stajyeri'), 'tasarim');
  assert.equal(ilanSimgesi('Veri Analisti Stajyeri'), 'veri');
  assert.equal(ilanSimgesi('Sosyal Medya Stajyeri'), 'sosyal');
  assert.equal(ilanSimgesi('Dijital Pazarlama Stajyeri'), 'pazarlama');
  assert.equal(ilanSimgesi('Yazılım Geliştirme Stajyeri'), 'yazilim');
  assert.equal(ilanSimgesi('Stajyer'), 'genel');
});
