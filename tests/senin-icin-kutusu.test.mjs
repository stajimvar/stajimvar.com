import test from 'node:test';
import assert from 'node:assert/strict';
import { kalanGun, seninIcinSatirlari, sonSiteIciBasvuru, yaklasanKayitliIlanlar } from '../src/lib/senin-icin-kutusu.mjs';

const simdi = new Date('2026-12-28T09:00:00Z');
const ilan = (id, sonTarih, ek = {}) => ({ id, title: `İlan ${id}`, status: 'published', sonTarih, ...ek });
const basvuru = (id, ek = {}) => ({
  id, listingId: 'x', status: 'submitted', applicationMethod: 'internal', appliedAt: '2026-12-01T10:00:00Z', ...ek,
});

test('kalan gün Istanbul gününe göre: 21.00 UTC sonrası ertesi gün', () => {
  assert.equal(kalanGun('2026-12-28', new Date('2026-12-28T20:59:00Z')), 0);
  assert.equal(kalanGun('2026-12-28', new Date('2026-12-28T21:01:00Z')), -1);
  /* Saatli değer: 28 Aralık 22.00 UTC, Istanbul'da 29 Aralık. */
  assert.equal(kalanGun('2026-12-28T22:00:00Z', simdi), 1);
  assert.equal(kalanGun(null, simdi), null);
  assert.equal(kalanGun('dönemsel', simdi), null);
});

test('kayıtlı ilan: en yakın son gün; geçmiş, 14 günden uzak, tarihsiz, yayında olmayan ve kaydedilmeyen dışarıda', () => {
  const ilanlar = [
    ilan('gecmis', '2026-12-27'),
    ilan('uzak', '2027-01-12'),
    ilan('tarihsiz', null),
    ilan('kapali', '2026-12-29', { status: 'closed' }),
    ilan('kaydedilmemis', '2026-12-28'),
    ilan('sinir', '2027-01-11'),
  ];
  const idler = ilanlar.map((i) => i.id).filter((i) => i !== 'kaydedilmemis');
  assert.deepEqual(yaklasanKayitliIlanlar(ilanlar, idler, simdi), [{ ilan: ilanlar[5], kalan: 14 }]);
  const yakin = ilan('yakin', '2026-12-31');
  const orta = ilan('orta', '2027-01-03');
  /* En yakın iki ilan, yakından uzağa; üçüncüsü (sınırdaki) düşüyor. */
  assert.deepEqual(
    yaklasanKayitliIlanlar([...ilanlar, orta, yakin], [...idler, 'yakin', 'orta'], simdi).map((k) => k.ilan.id),
    ['yakin', 'orta'],
  );
  assert.deepEqual(yaklasanKayitliIlanlar(ilanlar.slice(0, 4), idler, simdi), []);
});

test('başvuru: durumu en son değişen site içi başvuru; dış başvuru sayılmıyor, updatedAt ölçü değil', () => {
  const secilen = sonSiteIciBasvuru([
    basvuru('dis', { applicationMethod: 'external', statusChangedAt: '2026-12-27T10:00:00Z' }),
    basvuru('yalniz-izin', { updatedAt: '2026-12-27T10:00:00Z' }),
    basvuru('durum', { statusChangedAt: '2026-12-20T10:00:00Z' }),
    basvuru('yeni', { appliedAt: '2026-12-15T10:00:00Z' }),
  ]);
  assert.equal(secilen.id, 'durum');
  assert.equal(sonSiteIciBasvuru([basvuru('dis', { applicationMethod: 'external' })]), null);
});

test('satırlar: sıra kayıtlı, başvuru; metinler sitenin sözlüğünden', () => {
  const satirlar = seninIcinSatirlari({
    ilanlar: [ilan('a', '2026-12-31'), ilan('x', null, { status: 'closed' })],
    kayitliIdler: new Set(['a']),
    basvurular: [basvuru('b', { status: 'under_review' })],
    simdi,
  });
  assert.deepEqual(satirlar.map((s) => [s.tur, s.baslik, s.alt]), [
    ['kayitli', 'İlan a', 'Kaydettin · 3 gün kaldı'],
    ['basvuru', 'İlan x', 'Başvurun inceleniyor'],
  ]);
  const bugun = seninIcinSatirlari({ ilanlar: [ilan('a', '2026-12-28')], kayitliIdler: ['a'], basvurular: [], simdi });
  assert.equal(bugun[0].alt, 'Kaydettin · Bugün son gün');
  const davet = basvuru('b', { status: 'interview_scheduled', interviewResponse: 'accepted' });
  assert.deepEqual(
    seninIcinSatirlari({ ilanlar: [], kayitliIdler: [], basvurular: [davet], simdi }).map((s) => [s.baslik, s.alt]),
    [['Staj Başvurusu', 'Görüşmeye katılacağını bildirdin']],
  );
});

test('en çok üç satır: iki kayıtlı ilan, sonra başvuru', () => {
  const ilanlar = ['2027-01-05', '2026-12-30', '2027-01-02'].map((t, i) => ilan(`k${i}`, t));
  const satirlar = seninIcinSatirlari({ ilanlar, kayitliIdler: ['k0', 'k1', 'k2'], basvurular: [basvuru('b')], simdi });
  assert.deepEqual(satirlar.map((s) => s.ilan?.id ?? s.tur), ['k1', 'k2', 'basvuru']);
});

test('veri yoksa satır yok', () => {
  assert.deepEqual(seninIcinSatirlari({ ilanlar: [], kayitliIdler: [], basvurular: [], simdi }), []);
});
