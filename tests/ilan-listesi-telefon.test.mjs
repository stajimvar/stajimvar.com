import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { adSatirlari, sirketUclusu } from '../src/lib/sirket-uclusu.mjs';

/* /staj-ilanlari TELEFON DÜZENİ (25 Aralık 2026, kullanıcının tasarımı). */
const oku = (yol) => fs.readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const UST = oku('src/components/MobilIlanUstu.tsx');
const LISTE = oku('src/components/MatchedInternshipsView.tsx');
const KART = oku('src/components/InternshipCard.tsx');

const S = 'ABCDEFG'.split('').map((ad) => ({ ad }));
const adlar = (u) => u.gorunen.map((s) => s.ad).join('');

test('ok sıradaki üçlüyü getiriyor, sonda başa dönüyor, her şirket görünüyor', () => {
  let bas = 0;
  const gorulen = [];
  do {
    const u = sirketUclusu(S, [], bas);
    gorulen.push(adlar(u));
    bas = u.sonraki;
  } while (bas !== 0);
  assert.deepEqual(gorulen, ['ABC', 'DEF', 'G']);
});

test('seçili şirket ok ilerleyince de görünür; dokunulan hap yerinden oynamıyor', () => {
  assert.equal(adlar(sirketUclusu(S, ['B'], 0)), 'ABC');
  let bas = 0;
  const gorulen = new Set();
  do {
    const u = sirketUclusu(S, ['B'], bas);
    assert.match(adlar(u), /B/);
    u.gorunen.forEach((s) => gorulen.add(s.ad));
    bas = u.sonraki;
  } while (bas !== 0);
  assert.equal(gorulen.size, S.length);
  /* Üçten çok seçimde bile ok yeni şirket getiriyor. */
  assert.notEqual(adlar(sirketUclusu(S, ['A', 'B', 'C'], 0)), adlar(sirketUclusu(S, ['A', 'B', 'C'], 1)));
});

test('üç ya da daha az şirkette ok yok; liste daralınca başa dönülüyor', () => {
  assert.equal(sirketUclusu(S.slice(0, 3), [], 0).okVar, false);
  assert.equal(adlar(sirketUclusu(S.slice(0, 4), [], 6)), 'ABC');
});

test('ad iki satıra kelimeden bölünüyor; sığmayan sayfada iki hap ve seçili yine görünür', () => {
  assert.deepEqual(adSatirlari('Öğretmenim Dergisi'), ['Öğretmenim', 'Dergisi']);
  assert.deepEqual(adSatirlari('Plus Bahçeşehir Eğitim'), ['Plus Bahçeşehir', 'Eğitim']);
  assert.deepEqual(adSatirlari('Bosch'), ['Bosch']);
  assert.equal(adlar(sirketUclusu(S, [], 0, 2)), 'AB');
  assert.equal(adlar(sirketUclusu(S, ['A', 'B'], 3, 2)), 'AE');
});

test('telefon üstü yatay kaymıyor ve yalnız sm altında', () => {
  assert.doesNotMatch(UST, /overflow-x-auto|YatayKaydirma/);
  assert.equal((UST.match(/sm:hidden/g) || []).length, 2);
  assert.match(LISTE, /sinif="lg:hidden max-sm:hidden"/);
  assert.match(oku('src/components/Header.tsx'), /telefondaSayfaKutusuVar = stajIlanlarindaMi && !profilKisiAramasi/);
});

test('sayı kesin toplamdan; varsayılan sıranın adı uygulanan sırayı söylüyor', () => {
  assert.match(LISTE, /sayi=\{\(uygunAcik && !uygunluk\) \|\| \(sonucBekleniyor && okumaHatasi\) \? undefined : sonucSayisi\}/);
  assert.match(LISTE, /varsayilanAdi=\{uygunAcik \? 'Sana uygun' : acikBolumler\.length > 0 \? 'Bölüme uygun' : 'En yeni'\}/);
});

test('tik companies.verified sorgusundan, Başvuruldu ortak kuraldan', () => {
  assert.match(LISTE, /onayliSirketler\.has\(ilan\.companyId\)/);
  assert.match(LISTE, /basvuruldu=\{!anaGiris && basvurdun\(listing\)\}/);
  assert.match(LISTE, /basvurulduMu\(ilan, student\?\.id, applications\) \|\| disBasvurular\.has\(ilan\.id\)/);
  const blok = KART.slice(KART.indexOf('data-telefon-haplari'), KART.indexOf('data-sade-satir="bilgi"'));
  assert.match(blok, /flex-wrap/);
  assert.match(blok, /\{durum && \(/);
  assert.doesNotMatch(blok.slice(0, blok.indexOf('</ul>')), /İlanı İncele|<a /);
});

test('telefon hapları masaüstü kuralıyla: düz "Staj" yok, kalan gün ya da "Son gün", boşsa satır yok', () => {
  assert.match(KART, /telefonHaplari = sadeBilgiler\.filter\(\(b\) => b\.Ikon !== Layers \|\| listing\.ilanTipi !== 'staj'\)/);
  assert.match(KART, /telefonSonu = sade \? sonBasvuruDurumu\(listing\.applicationDeadline\) : null/);
  assert.match(KART, /\{sade && \(telefonHaplari\.length > 0 \|\| telefonSonu \|\| durum\) && \(/);
  assert.match(KART, /telefonSonu\.yakin \? 'bg-rose-50 text-rose-700' : 'bg-blue-100 text-blue-800'/);
  assert.match(KART, /Son gün: \{telefonSonu\.metin\}/);
  /* Renkler masaüstü kartıyla aynı kalsın. */
  assert.match(oku('src/components/IlanYanAyrinti.tsx'), /son\.yakin \? `\$\{HAP\} bg-rose-50 text-rose-700` : son\.kalanMetni \? `\$\{HAP\} bg-blue-100 text-blue-800`/);
});

test('telefonda kısa üst alan, kartlar kutularla aynı hizada', () => {
  assert.doesNotMatch(UST, /part-time ve yeni mezun/);
  assert.doesNotMatch(LISTE, /max-sm:-mx-1\.5/);
});

test('bilgi bölümü: telefonda kapalı <details>, geniş ekranda açık kart; metin hep HTML içinde', () => {
  const b = oku('src/components/StajIlanlariIcerik.tsx');
  assert.match(b, /const genis = useGenisEkran\('\(min-width: 640px\)'\);\s*if \(genis\) \{/);
  assert.match(b, /<details\s/);
  assert.doesNotMatch(b, /<details[^>]*\sopen/);
  /* İçerik açılınca eklenmiyor: koşulsuz çocuk. */
  assert.match(b, /<\/summary>\s*<div className="px-4 pb-4 sm:p-0">\{children\}<\/div>/);
  assert.match(b, /min-h-13 cursor-pointer/);
  assert.match(b, /sm:\[&::details-content\]:\[content-visibility:visible\]/);
  assert.equal((b.match(/<Kart\s/g) ?? []).length, 6);
});
