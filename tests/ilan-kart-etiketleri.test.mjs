import test from 'node:test';
import assert from 'node:assert/strict';
import { basvurulduMu, gosterilecekBasvuru, gosterilecekUyum, ilanEtiketleri, sonBasvuruDurumu } from '../src/lib/ilan-kart-etiketleri.mjs';

/* Ana sayfa ilan kartı etiketleri (23 Aralık 2026): yalnız gerçek veri. */
const SIMDI = new Date('2026-12-23T09:00:00Z');
const idler = (ilan, secenek) => ilanEtiketleri(ilan, { simdi: SIMDI, ...secenek }).map((e) => e.id);

test('verisi olmayan ilanda etiket yok', () => {
  assert.deepEqual(idler({ featured: false, postedAt: '2026-11-01T00:00:00Z', applicationDeadline: '', term: 'All Year', workType: 'Remote', duration: '90 iş günü' }), []);
});

test('Yeni: son 7 gün', () => {
  assert.deepEqual(idler({ postedAt: '2026-12-20T00:00:00Z' }), ['yeni']);
  assert.deepEqual(idler({ postedAt: '2026-12-10T00:00:00Z' }), []);
});

test('kalan süre: bugün, 7 gün, 8 gün, uzak, geçmiş', () => {
  assert.deepEqual(sonBasvuruDurumu('2026-12-23', SIMDI), { metin: '23 Ara', yakin: true, kalanMetni: 'Bugün son gün!', bugun: true });
  assert.deepEqual(sonBasvuruDurumu('2026-12-30', SIMDI), { metin: '30 Ara', yakin: true, kalanMetni: '7 gün kaldı', bugun: false });
  assert.deepEqual(sonBasvuruDurumu('2026-12-31', SIMDI), { metin: '31 Ara', yakin: false, kalanMetni: '8 gün kaldı', bugun: false });
  assert.deepEqual(sonBasvuruDurumu('2027-12-23', SIMDI), { metin: '23 Ara 2027', yakin: false, kalanMetni: null, bugun: false });
  /* Geçmiş tarih "Bugün son gün!" demesin. */
  assert.deepEqual(sonBasvuruDurumu('2026-12-15', SIMDI), { metin: '15 Ara', yakin: false, kalanMetni: null, bugun: false });
  assert.equal(sonBasvuruDurumu('', SIMDI), null);
});

test('gün İstanbul saatine göre: UTC 21:30, İstanbul ertesi gün', () => {
  assert.equal(sonBasvuruDurumu('2026-12-24', new Date('2026-12-23T21:30:00Z')).kalanMetni, 'Bugün son gün!');
});

test('en fazla iki etiket, önem sırasıyla; uzun dönem yalnız açık alandan', () => {
  const ilan = { featured: true, applicationDeadline: '2026-12-24', postedAt: '2026-12-22T00:00:00Z', ilanTipi: 'uzun_donem' };
  assert.deepEqual(idler(ilan), ['one-cikan', 'son-cagri']);
  assert.deepEqual(idler({ ilanTipi: 'uzun_donem' }), ['uzun-donem']);
  assert.deepEqual(idler({ term: 'Long-term 2026' }), ['uzun-donem']);
});

test('haric tutulan etiket sınırdan önce eleniyor', () => {
  const ilan = { featured: true, applicationDeadline: '2026-12-24', postedAt: '2026-12-22T00:00:00Z', ilanTipi: 'uzun_donem' };
  assert.deepEqual(idler(ilan, { haric: ['yeni', 'son-cagri'] }), ['one-cikan', 'uzun-donem']);
});

test('Başvuruldu yalnız kendi, geri çekilmemiş, site içi başvuruda', () => {
  const ilan = { id: 'i1', applicationMethod: 'internal' };
  const kayit = (ek) => [{ listingId: 'i1', studentId: 'u1', status: 'submitted', ...ek }];
  assert.equal(basvurulduMu(ilan, 'u1', kayit()), true);
  assert.equal(basvurulduMu(ilan, 'u1', kayit({ status: 'rejected' })), true);
  assert.equal(basvurulduMu(ilan, 'u1', kayit({ status: 'withdrawn' })), false);
  assert.equal(basvurulduMu(ilan, 'u1', kayit({ listingId: 'i2' })), false);
  /* Hesap değişince eski kişinin listesi bir an kalsa da. */
  assert.equal(basvurulduMu(ilan, 'u2', kayit()), false);
  /* Yükleniyor / okunamadı: App listeyi boş tutuyor. */
  assert.equal(basvurulduMu(ilan, 'u1', []), false);
  assert.equal(basvurulduMu(ilan, 'u1', undefined), false);
  assert.equal(basvurulduMu(ilan, undefined, kayit()), false);
  /* Dış ilandaki takip kaydı başvuru değil. */
  assert.equal(basvurulduMu({ id: 'i1', applicationMethod: 'external', applyUrl: 'https://ornek.com/is' }, 'u1', kayit()), false);
});

test("başvuru sayısı ancak 10'u geçince", () => {
  assert.equal(gosterilecekBasvuru(0), null);
  assert.equal(gosterilecekBasvuru(10), null);
  assert.equal(gosterilecekBasvuru(11), 11);
  assert.equal(gosterilecekBasvuru(undefined), null);
});

test('uyum: misafirde, yeteneksiz profilde, şartsız ilanda ve düşük puanda yok', () => {
  const hesapla = (puan) => () => ({ isScorable: true, overallScore: puan });
  const ogrenci = { id: 'u', skills: [{ name: 'SQL', level: 'Advanced' }] };
  const ilan = { requiredSkills: ['SQL'] };
  assert.equal(gosterilecekUyum(ogrenci, ilan, hesapla(92)), 92);
  assert.equal(gosterilecekUyum(ogrenci, ilan, hesapla(79)), null);
  assert.equal(gosterilecekUyum(null, ilan, hesapla(92)), null);
  assert.equal(gosterilecekUyum({ id: 'u', skills: [] }, ilan, hesapla(92)), null);
  assert.equal(gosterilecekUyum(ogrenci, { requiredSkills: [] }, hesapla(92)), null);
});
