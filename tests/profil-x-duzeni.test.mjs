import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* `sm` ve üstünde öğrenci profili: tek kart, marka bandı, altında kimlik (29 Aralık 2026, kullanıcı onaylı görsel). */
const oku = (y) => readFileSync(new URL(`../src/${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const bant = oku('components/ProfilTelefonBasligi.tsx');
const kart = oku('components/ProfilBasligi.tsx');
const ziyaretci = oku('components/sosyal/SosyalProfilGorunumu.tsx');
const kalip = oku('components/sosyal/ProfilKimlikKalibi.tsx');
const liste = oku('components/sosyal/ProfilPaylasimListesi.tsx');
const sayfa = oku('components/sosyal/SosyalProfilSayfasi.tsx');
const sirket = oku('sirket/SirketProfilGorunumu.tsx');

test('marka bandı tek bileşen; telefon ölçüsü aynı, geniş ekranda sütuna bağlı', () => {
  assert.equal(bant.match(/const MarkaBandi\b/g)?.length, 1);
  assert.match(bant, /telefon: `\$\{KAPAK_SINIFI\} \[--bant-yazi:max\(10\.6px,2\.7vw\)\] \[--logo-punto:11vw\]`/);
  const genis = bant.match(/genis:\n\s*'([^']+)'/)[1];
  assert.match(genis, /container-type:inline-size/);
  assert.doesNotMatch(genis, /vw/);
  for (const e of [kart, ziyaretci]) assert.equal(e.match(/<MarkaBandi genis \/>/g)?.length, 1);
  /* Şirket kendi kapağında. */
  assert.doesNotMatch(sirket, /MarkaBandi|OGRENCI_SUTUNU/);
});

test('eylemler kimliğin üstünde, rozet sayaçlarla aynı satırda', () => {
  assert.ok(kart.indexOf('<div className={OGRENCI_HAP_SIRASI}>') < kart.indexOf('<h1 className={`${OGRENCI_AD}'));
  assert.match(kart, /justify-between gap-x-4">\s*\{sosyalHucre !== 'yok'[\s\S]*?aria-label="Rozetler"/);
  assert.match(ziyaretci, /\{!sahibiMi && onPaylas && <PaylasIkonDugmesi/);
  /* Arayış düğmeleri ziyaretçi ekranında yok. */
  assert.doesNotMatch(ziyaretci, /arayisAlani|ArayisKartlari/);
});

test('paylaşımlar kartın içinde tek çizgiyle ayrılıyor; telefon kuralları ayrı', () => {
  assert.match(liste, /OGRENCI_PAYLASIM_AKISI/);
  const akis = kalip.match(/OGRENCI_PAYLASIM_AKISI =\n\s*'([^']+)'/)[1].split(' ');
  assert.ok(akis.every((s) => s.startsWith('sm:')));
  assert.ok(akis.includes('sm:[&>article]:border-x-0'));
});

test('iskelet hazır profilin kartında ve bandında', () => {
  assert.match(sayfa, /<div aria-busy="true" className=\{OGRENCI_SUTUNU\}>\s*<ProfilGenisIskeleti \/>/);
  assert.match(bant, /<MarkaBandi genis logosuz \/>/);
});
