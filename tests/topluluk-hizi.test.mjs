/**
 * TOPLULUK HIZI VE TELEFON ÖNERİ ŞERİDİ (22 Aralık 2026, kullanıcı isteği):
 * akış yalnız kendi sorgusunu bekliyor, öneriler gruplar hâlinde soruluyor,
 * telefonda gönderiler kart, kişiler yana kaydırılan kartlarda.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gruplaSec } from '../src/lib/oneri-secimi.mjs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const AGIM = oku('src/components/sosyal/AgimSayfasi.tsx');
const PARCA = oku('src/components/sosyal/MeslekiAlanParcalari.tsx');
const KART = oku('src/components/sosyal/AkisKarti.tsx');

test('gruplaSec: sıra ve sınır tek tek sormakla aynı; yeterli bulununca duruyor', async () => {
  const adaylar = Array.from({ length: 23 }, (_, i) => i);
  const uygun = (n) => n % 3 !== 0;
  let sorulan = 0;
  let ayniAnda = 0;
  let enCok = 0;
  const sonuc = await gruplaSec(
    adaylar,
    async (n) => {
      sorulan += 1;
      ayniAnda += 1;
      enCok = Math.max(enCok, ayniAnda);
      /* Yanıtlar ters sırada dönüyor; liste yine aday sırasında. */
      await new Promise((r) => setTimeout(r, 10 - (n % 5) * 2));
      ayniAnda -= 1;
      return uygun(n);
    },
    5,
  );
  assert.deepEqual(sonuc, adaylar.filter(uygun).slice(0, 5));
  assert.equal(sorulan, 10, 'ikinci gruptan sonra durdu');
  assert.equal(enCok, 5);
});

test('gruplaSec: kuralı sorulamayan kişi önerilmiyor', async () => {
  const sonuc = await gruplaSec([1, 2, 3], async (n) => { if (n === 2) throw new Error('ağ'); return true; }, 5);
  assert.deepEqual(sonuc, [1, 3]);
  assert.deepEqual(await gruplaSec([], async () => true, 5), []);
});

test('akış öteki okumaları beklemiyor; beğeni ve kayıt bilinmeden düğmeler pasif', () => {
  const etki = AGIM.slice(AGIM.indexOf('akisiGetir({\n'), AGIM.indexOf('}, [kullaniciId, oturumHazir, tazeleme]);'));
  assert.ok(etki.length > 0);
  assert.doesNotMatch(etki, /await /);
  assert.match(etki, /setAkis\(paylasimlar\);\s*setDurum\('hazir'\);/);
  assert.match(etki, /onKimlikler: \(idler\) => \{/);
  assert.match(AGIM, /profilDurumu === 'hazir' \? \(benim\?\.bolumId \?\? null\) : undefined/);
  assert.match(AGIM, /kayitBilinmiyor=\{kayitlilar === null\}/);
  assert.match(KART, /disabled=\{!begeni\}/);
  assert.match(KART, /disabled=\{kayitBilinmiyor\}/);
});

test('kırılım kancası oturum kapısının üstünde: /agim doğrudan açılınca sayfa çökmüyor', () => {
  const kanca = AGIM.indexOf('useGenisEkran(LG_SORGUSU)');
  assert.ok(kanca > 0 && kanca < AGIM.indexOf('if (!oturumHazir) {'));
  assert.doesNotMatch(AGIM.slice(AGIM.indexOf('if (!oturumHazir) {')), /React\.use[A-Z]\w+[(<]|= use[A-Z]\w+\(/);
});

test('telefonda akışın başında alan kartı ve iskeleti yok; alanı olmayana tamamlama kartı kalıyor', () => {
  /* Alan belli olana kadar yer de açılmıyor: iskelet sayfayı aşağı itip geri zıplatıyordu (28 Aralık 2026). */
  assert.match(AGIM, /alanVerisi\.durum === 'yukleniyor' \? !genisEkran && bolum !== 'akis' : bolum !== 'akis' \|\| !alanVerisi\.alan\);/);
  assert.match(AGIM, /\{alanKartiVar && \(/);
  assert.match(PARCA, /if \(!veri\.alan && kullaniciId && onAlanDegisti\) \{[\s\S]*?<AlanTamamlamaKarti/);
  assert.doesNotMatch(PARCA, /\bsade\?: boolean/);
});

test('Üyeler telefonda Bağlantılar sayfasının başında; üst çubuktaki zil oraya gidiyor', () => {
  const sayfa = oku('src/components/sosyal/BaglantilarSayfasi.tsx');
  const nav = sayfa.slice(sayfa.indexOf('<nav aria-label="Topluluk sayfaları"'), sayfa.indexOf('</nav>'));
  assert.match(nav, /lg:hidden/);
  assert.match(nav, /href="\/agim\/alanim"/);
  assert.match(nav, /min-h-11/);
  assert.match(AGIM, /onNavigate\('\/agim\/baglantilar'\)\}\s*aria-label="Bildirimler"/);
});

test('sıkı paylaşım kutusu kendi profilinde, yalnız telefonda; Topluluk akışında sade kutu; metin varken kimin göreceği hep yazıyor', () => {
  const kutu = oku('src/components/sosyal/YaziPaylasimKutusu.tsx');
  assert.match(kutu, /const secimlerGorunur = !siki \|\| acildi \|\| metin\.length > 0;/);
  assert.match(kutu, /onFocus=\{\(\) => setAcildi\(true\)\}/);
  assert.match(kutu, /\{!secimlerGorunur && fotograf\}[\s\S]*?\{secimlerGorunur && altSatir\}/);
  assert.match(kutu, /\{secimlerGorunur && gorunurluk\}/);
  assert.equal(AGIM.match(/^\s+sade$/gm)?.length, 1);
  assert.match(kutu, /\{acik \? \(\s*<>\s*\{alinti && \([\s\S]*?\/>\s*\)\}[\s\S]*?\{gorunurluk\}/);
  /* 23 Aralık 2026: profil aynı kutuyu kullanıyor, tek örnek; kulüp sayfası eski hâlinde. */
  const profil = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
  assert.match(profil, /siki=\{!genisEkran\}/);
  assert.equal(profil.match(/<YaziPaylasimKutusu/g)?.length, 1);
  assert.match(oku('src/components/sosyal/KulupSayfasi.tsx'), /siki=\{!genisEkran\}/);
});

test('telefon kartı Topluluk akışında ve profil listesinde; ek sınıfların hepsi lg altında', () => {
  assert.match(AGIM, /^\s+telefonKarti$/m);
  assert.match(oku('src/components/sosyal/ProfilPaylasimListesi.tsx'), /^\s+telefonKarti$/m);
  for (const y of ['KulupSayfasi', 'PaylasimSayfasi']) {
    assert.doesNotMatch(oku(`src/components/sosyal/${y}.tsx`), /telefonKarti/);
  }
  const ekler = [...KART.matchAll(/tk\('([^']+)'\)/g)].flatMap((e) => e[1].split(' '));
  assert.ok(ekler.length > 10);
  for (const sinif of ekler) assert.match(sinif, /^max-lg:/);
});

test('bağlantı şeridi okunurken yeri iskeletle tutuluyor', () => {
  const serit = oku('src/components/sosyal/BaglantiSeridi.tsx');
  assert.match(AGIM, /baglantilar\.length === 0 && haric === null\) \|\|[\s\S]{0,140}?kulupVerisi\.durum === 'yukleniyor'\) \? \(\s*<BaglantiSeridiIskeleti \/>/);
  const iskelet = serit.slice(serit.indexOf('BaglantiSeridiIskeleti'), serit.indexOf('export const BaglantiSeridi:'));
  for (const olcu of ['SERIT_KABI', 'OGE', 'KURE', 'AD']) assert.ok(iskelet.includes(olcu), olcu);
});

test('öneri şeridi: bağlantı modeli, kimse yoksa çizilmiyor, sorgu sürerken "kimse yok" denmiyor', () => {
  const serit = PARCA.slice(PARCA.indexOf('const OneriKarti'));
  assert.match(serit, /Bağlantı kur/);
  assert.doesNotMatch(serit, /Takip et/);
  assert.match(serit, /if \(!yukleniyor && kisiler\.length === 0\) return null;/);
  assert.match(serit, /snap-x snap-mandatory/);
  /* Uzun alan adı iki satır; yer sabit, düğmeler hizalı (28 Aralık 2026). */
  assert.match(serit, /line-clamp-2 h-9 /);
  assert.match(serit, /href="\/agim\/alanim"/);
  assert.match(PARCA, /\) : !veri\.oneriHazir \? \(/);
});
