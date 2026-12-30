import { UYE_GIRISI_ACIK } from '../src/lib/acik-site.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANASAYFA_BANNERLARI,
  anaSayfaBannerlari,
  erasmusFirsatiMi,
  sonTarihiGelecekte,
} from '../src/lib/anasayfa-bannerlari.mjs';

/*
  ANA SAYFA BANNERLARI (17 Aralık 2026, site sahibinin gönderdiği görseller)

  Yazı görselin içinde olduğu için her banner yalnız söylediği şey doğruyken
  görünmeli: yarışma bannerı tarihli kayıt gelene kadar gizli, Erasmus+
  bannerı açık bir Erasmus kaydı varken (tarihi geçmiş kayıt saymaz), yaz
  stajı bannerı yalnız 2027 başvuru döneminde. Üçü yan yana (18 Aralık 2026).
*/

const ARALIK = new Date('2026-12-17T10:00:00+03:00');
const burs = { opportunityType: 'scholarship', title: 'Örnek Burs' };
const erasmusTarihsiz = { opportunityType: 'international', title: 'Erasmus+ Gençlik Değişimi' };
const erasmusGelecek = { ...erasmusTarihsiz, applicationDeadline: '2027-02-10' };
const erasmusGecmis = { ...erasmusTarihsiz, applicationDeadline: '2026-11-01' };
const yarismaTarihsiz = { opportunityType: 'competition', title: 'Kod Yarışması' };
const yarismaGelecek = { ...yarismaTarihsiz, applicationDeadline: '2027-01-20' };

const idler = (liste) => liste.map((b) => b.id);

test('Aralık 2026: yaz stajı, açık Erasmus ve burs yan yana; tarihsiz yarışma gizli', () => {
  const sonuc = anaSayfaBannerlari({
    simdi: ARALIK,
    firsatlar: [burs, erasmusTarihsiz, yarismaTarihsiz],
  });
  assert.deepEqual(idler(sonuc), ['yaz-staji', 'erasmus', 'burs']);
});

test('fırsatlar yüklenmeden yalnız takvime bağlı banner çizilir', () => {
  assert.deepEqual(idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: null })), ['yaz-staji']);
});

test('Erasmus bannerı açık Erasmus kaydı varken görünür; tarihi geçmiş kayıt saymaz', () => {
  assert.ok(!idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [erasmusGecmis], enFazla: 4 })).includes('erasmus'));
  assert.ok(idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [erasmusGelecek], enFazla: 4 })).includes('erasmus'));
  assert.ok(idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [erasmusTarihsiz], enFazla: 4 })).includes('erasmus'));
  assert.ok(!idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [burs], enFazla: 4 })).includes('erasmus'));
});

test('yarışma bannerı yalnız gelecek tarihli yarışma kaydı varken görünür', () => {
  assert.ok(!idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [yarismaTarihsiz], enFazla: 4 })).includes('yarisma'));
  assert.ok(idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [yarismaGelecek], enFazla: 4 })).includes('yarisma'));
});

test('Erasmus, dönem dışı burs dolgusunun önüne geçer; iki banner sınırında burs düşer', () => {
  const sonuc = anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [burs, erasmusGelecek], enFazla: 2 });
  assert.deepEqual(idler(sonuc), ['yaz-staji', 'erasmus']);
});

test('yaz stajı bannerı 2027 yazına aittir: Ekim 2027 sonrası ve Nisan-Eylül gizli', () => {
  assert.ok(!idler(anaSayfaBannerlari({ simdi: new Date('2027-10-05T10:00:00+03:00') })).includes('yaz-staji'));
  assert.ok(!idler(anaSayfaBannerlari({ simdi: new Date('2027-05-05T10:00:00+03:00') })).includes('yaz-staji'));
  assert.ok(idler(anaSayfaBannerlari({ simdi: new Date('2027-03-20T10:00:00+03:00') })).includes('yaz-staji'));
});

test('burs döneminde (eylül-kasım) burs bannerı başa geçer', () => {
  const sonuc = anaSayfaBannerlari({ simdi: new Date('2026-10-05T10:00:00+03:00'), firsatlar: [burs] });
  assert.deepEqual(idler(sonuc), ['burs', 'yaz-staji']);
});

test('burs kaydı yoksa burs bannerı yok', () => {
  assert.ok(!idler(anaSayfaBannerlari({ simdi: ARALIK, firsatlar: [] })).includes('burs'));
});

test('son tarih yardımcıları', () => {
  assert.equal(sonTarihiGelecekte({}, ARALIK), false);
  assert.equal(sonTarihiGelecekte({ applicationDeadline: '2026-12-17' }, ARALIK), true);
  assert.equal(sonTarihiGelecekte({ applicationDeadline: '2026-12-16' }, ARALIK), false);
  assert.equal(erasmusFirsatiMi({ description: 'Erasmus+ kapsamında' }), true);
  assert.equal(erasmusFirsatiMi({ title: 'Burs' }), false);
});

test('her bannerın avif ve webp dosyaları depoda ve kaynak.json kaydında', () => {
  const dizin = path.resolve('public/anasayfa-gorselleri');
  const kaynak = JSON.parse(fs.readFileSync(path.join(dizin, 'kaynak.json'), 'utf8'));
  const kayitli = new Set(Object.values(kaynak).flatMap((k) => k.dosyalar));
  for (const b of Object.values(ANASAYFA_BANNERLARI)) {
    assert.ok(b.alt.length > 20, `${b.id}: görseldeki yazı alt metinde yok`);
    for (const ad of [`${b.dosya}-400`, `${b.dosya}-${b.genislik}`]) {
      for (const uzanti of ['avif', 'webp']) {
        const dosya = `${ad}.${uzanti}`;
        assert.ok(fs.existsSync(path.join(dizin, dosya)), `${dosya} yok`);
        assert.ok(kayitli.has(dosya), `${dosya} kaynak.json'da yok`);
      }
    }
  }
  /* 19 Aralık 2026: vitrin yerine dönüşümlü pano; görselleri kayıtlı ve dosyası var. */
  for (const ad of ['staj-ilanlari', 'kulupler', 'rehber', 'firsatlar', 'topluluk']) {
    for (const ek of ['1000.avif', '1000.webp', '2000.avif', '2000.webp']) {
      const dosya = `pano-${ad}-${ek}`;
      assert.ok(fs.existsSync(path.join(dizin, dosya)), `${dosya} yok`);
      assert.ok(kayitli.has(dosya), `${dosya} kaynak.json'da yok`);
    }
  }
});

test('vitrin bannerları sahte sayı göstermez; pano koyu/açık dönüşümlü, sosyal medya bannerı (uydurma sayılar) yok', async () => {
  const kaynak = fs.readFileSync('src/components/anasayfa/AnaSayfaVitrini.tsx', 'utf8');
  assert.match(kaynak, /anaSayfaBannerlari\(/);
  assert.match(kaynak, /<AnaSayfaPanosu tik=\{tik\} /);
  assert.doesNotMatch(kaynak, /402|\b120 yurt/);
  const { ANASAYFA_PANOSU, temalarDonusumlu } = await import('../src/lib/anasayfa-panosu.mjs');
  assert.ok(temalarDonusumlu());
  assert.deepEqual(ANASAYFA_PANOSU.map((b) => b.id), UYE_GIRISI_ACIK ? ['staj-ilanlari', 'kulupler', 'rehber', 'firsatlar', 'topluluk'] : ['staj-ilanlari', 'firsatlar', 'rehber']);
  assert.ok(!ANASAYFA_PANOSU.some((b) => b.id === 'sosyal-medya'));
});

test('Pano tablette 20:7 (basılı metni kırpmayan en uzun oran), geniş ekranda 3:1, telefonda 188 px', () => {
  const vitrin = fs.readFileSync(new URL('../src/components/anasayfa/AnaSayfaVitrini.tsx', import.meta.url), "utf8");
  const pano = fs.readFileSync(new URL('../src/components/anasayfa/AnaSayfaPanosu.tsx', import.meta.url), "utf8");
  assert.match(vitrin, /className="order-1 min-w-0 lg:order-none">\s*<AnaSayfaPanosu/);
  assert.match(pano, /relative aspect-\[20\/7\] w-full touch-pan-y overflow-hidden rounded-2xl bg-blue-900 shadow-sm lg:aspect-\[3\/1\] max-sm:aspect-auto max-sm:h-\[188px\]/);
});

test('telefon afişi: yazı HTML, fotoğraf ayrı dosya, noktalar afişin içinde', async () => {
  const { ANASAYFA_PANOSU } = await import('../src/lib/anasayfa-panosu.mjs');
  const { PANO_TEL, PANO_TEL_MEDYA, panoGorseli, panoIlkGorselHtml, panoOnYukle } = await import('../src/lib/lcp-gorselleri.mjs');
  for (const b of ANASAYFA_PANOSU) {
    assert.ok(b.telBaslik && b.telDugme, b.id);
    const g = panoGorseli(b.id);
    for (const yol of [g.telAvif, g.telWebp]) assert.ok(fs.existsSync(new URL(`../public${yol}`, import.meta.url)), yol);
  }
  /* Ön render, yedek ve pano aynı kutuyu ve aynı kaynağı çiziyor. */
  const ilk = ANASAYFA_PANOSU[0];
  const html = panoIlkGorselHtml(ilk);
  for (const p of [PANO_TEL.kutu, PANO_TEL.yazi, ilk.telBaslik, ilk.telDugme, `<source media="${PANO_TEL_MEDYA}" type="image/avif" srcset="${panoGorseli(ilk.id).telAvif}"`]) assert.ok(html.includes(p), p);
  for (const ad of ['AnaSayfaPanosu', 'AnaSayfaYedegi']) {
    const kod = fs.readFileSync(new URL(`../src/components/anasayfa/${ad}.tsx`, import.meta.url), 'utf8');
    assert.match(kod, /<source media=\{PANO_TEL_MEDYA\} type="image\/avif" srcSet=\{g\.telAvif\} \/>/, ad);
    assert.match(kod, /<PanoTelefonYazisi banner=/, ad);
  }
  /* Tek bağlantı: içteki "düğme" gerçek düğme değil. */
  const yazi = fs.readFileSync(new URL('../src/components/anasayfa/PanoTelefonYazisi.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(yazi, /<(a|button)\b/);
  const pano = fs.readFileSync(new URL('../src/components/anasayfa/AnaSayfaPanosu.tsx', import.meta.url), 'utf8');
  assert.match(pano, /className="absolute bottom-2 left-1\/2 flex -translate-x-1\/2/);
  /* Önyükleme iki parça: hiçbir ekran ötekinin görselini indirmiyor. */
  assert.deepEqual(panoOnYukle(ilk.id).map((g) => g.media), [PANO_TEL_MEDYA, '(min-width: 640px)']);
});
