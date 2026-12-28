import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  TOPLULUK — MESLEKİ ALAN ARAYÜZÜ (Faz C, kullanıcı kararı 8 Aralık 2026)

  Faz A'nın 45 alan / 84 ilişki / 656 bölüm tabloları arayüze bağlandı.
  Yeni göç yok; 24 ilan alanına (sectors) arayüzün bu katmanı dokunmuyor.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
const parca = oku('src/components/sosyal/MeslekiAlanParcalari.tsx');
const sorgu = oku('src/lib/queries/mesleki-alan.ts');

test('sol menü kalktı (19 Aralık 2026); Alanım, Keşfet ve Bağlantılar başka kartlardan gerçek adresle açılıyor', () => {
  /* Kullanıcı işaretli ekranla menüyü kaldırdı; adresler ve görünümler duruyor. */
  assert.doesNotMatch(agim, /\{ ad: 'Akış', yol: '\/agim'/);
  /* 20 Aralık 2026: Alanım ve Keşfet soldaki Topluluk menüsünden. */
  assert.match(oku('src/components/sosyal/ToplulukMenusu.tsx'), /yol: '\/agim\/alanim'/);
  assert.match(agim, /onNavigate\('\/agim\/baglantilar'\)/);
  assert.match(parca, /href="\/agim\/kesfet"/);
  const app = oku('src/App.tsx');
  assert.match(app, /temizYol === '\/agim\/alanim' \? 'alanim' : temizYol === '\/agim\/kesfet' \? 'kesfet' : 'akis'/);
  const ara = oku('functions/_middleware.ts');
  assert.match(ara, /'\/agim\/alanim',\s*'\/agim\/kesfet',/);
});

test('ana akış kuralı sunucuda (B-1): istemci ikinci kural yazmıyor', () => {
  /* 20270227010000: akis_paylasimlari — kendin, resmî, takip edilen şirket, aynı mesleki alan. */
  assert.match(oku('src/lib/queries/sosyal.ts'), /db\.rpc\('akis_paylasimlari', \{ p_adet: limit, p_oncesi: secenek\.oncesi \?\? null \}\)/);
  assert.match(agim, /const akistakiler = akis;/);
  /* Alanım: yalnız alan öğrencileri ve sen; şirket ve resmî yok (sunucu akışının daraltması). */
  assert.match(agim, /!p\.resmiMi && !p\.yazar\.sirketId && \(p\.yazarId === kullaniciId \|\| alanUyeSeti\.has\(p\.yazarId\)\)/);
});

test('veri Faz A tablolarından; 24 ilan alanı okunmuyor ve yazılmıyor', () => {
  const kod = yorumsuz(sorgu);
  for (const tablo of ['bolum_mesleki_alanlari', 'mesleki_alan_iliskileri', 'mesleki_alanlar']) {
    assert.match(kod, new RegExp(`from\\('${tablo}'\\)`));
  }
  assert.doesNotMatch(kod, /from\('sectors'\)|department_sectors|sector_id/);
  assert.doesNotMatch(kod, /\.(insert|update|upsert|delete)\(/);
  /* Paylaşım sayısını sunucu sayıyor. */
  assert.match(kod, /count: 'exact', head: true/);
});

test('öneriler yalnız istek atılabilen, adı dolu kişiler', () => {
  assert.match(sorgu, /gruplaSec\(sorulacak, async \(k\) => \(await baglantiEngeli\(k\.profilId\)\) === 'yok', adet\)/);
  assert.match(sorgu, /adaylar\.filter\(\(k\) => !haric\.has\(k\.profilId\) && Boolean\(k\.gorunenAd\)\)/);
  assert.match(agim, /new Set\(\[kullaniciId, \.\.\.\[\.\.\.baglantilar\.kabul, \.\.\.baglantilar\.gelen, \.\.\.baglantilar\.giden\]/);
});

test('sahte sayı yok: sayılar veriden, alınamayınca açıkça yazıyor', () => {
  const kod = yorumsuz(parca);
  assert.match(kod, /veri\.uyeler\.get\(veri\.alan\.id\)\?\.length \?\? 0/);
  assert.match(kod, /paylaşım sayısı alınamadı/);
  assert.match(kod, /Mesleki alan bilgin şu anda alınamadı/);
  assert.doesNotMatch(kod, /yakında|Yakında|örnek|Lorem|Math\.random/);
});

test('Keşfet 84 ilişkiden besleniyor; ilişkili alan akışa karışmıyor', () => {
  assert.match(sorgu, /\.or\(`alan_a\.eq\.\$\{alanId\},alan_b\.eq\.\$\{alanId\}`\)/);
  assert.match(parca, /paylaşımları akışına karışmaz/);
  assert.match(agim, /<IliskiliAlanlarKesfi veri=\{alanVerisi\} benId=\{kullaniciId\} onNavigate=\{onNavigate\} \/>/);
});

test('korunanlar: mesaj kutusu, takip ettiğin şirketler, bağlantı şeridi, paylaşım girişi', () => {
  assert.match(agim, /<MesajKutusuDugmesi onNavigate=\{onNavigate\}/);
  assert.match(agim, /useTakipListesi\(takipEttiklerimiGetir/);
  assert.match(agim, /<BaglantiSeridi/);
  /* 28 Aralık 2026: tek örnek; haftanın sorusu gizli bir kopyaya yazılmasın. */
  assert.equal((agim.match(/<YaziPaylasimKutusu/g) ?? []).length, 1);
  assert.match(agim, /\(bolum === 'akis' \|\| !genisEkran\) && !kulupBekleniyor && \(/);
  assert.match(oku('src/components/sosyal/YaziPaylasimKutusu.tsx'), /<FotografPaylasGirisi/);
});

test('Keşfet UX: öğrencili alanlar önce, iki sütun, bağlantı durumu sunucudan, boş alanlar sade', () => {
  const kod = yorumsuz(parca);
  /* Sıralama: öğrenci sayısı azalan, eşitlikte ad. */
  assert.match(kod, /\.sort\(\(a, b\) => uyeleri\(b\.id\)\.length - uyeleri\(a\.id\)\.length \|\| a\.ad\.localeCompare\(b\.ad, 'tr'\)\)/);
  assert.match(kod, /grid grid-cols-1 gap-3 px-4 sm:px-0 md:grid-cols-2/);
  /* Durumlar: bağlı, gönderildi, sana gönderdi, red, kapalı, bağlan. */
  for (const metin of ['Bağlantın', 'İstek gönderildi', 'Sana istek gönderdi', 'Şu an istek gönderilemiyor', 'Bağlantı isteği şu an kapalı', "'Bağlan'"]) {
    assert.ok(kod.includes(metin), metin);
  }
  assert.match(kod, /Promise\.all\(\[baglantiDurumu\(hedefId\), baglantiEngeli\(hedefId\)\.catch\(\(\) => null\)\]\)/);
  assert.match(kod, /await baglantiKur\(bakanId, hedefId\)/);
  /* Gerekçe "Neden ilişkili" başlığıyla; boş alanlar ayrı ve düğmesiz listede. */
  assert.match(kod, /Neden ilişkili/);
  assert.match(kod, /Henüz yayında öğrencisi olmayan ilişkili alanlar/);
  const bosBlok = kod.slice(kod.indexOf('Henüz yayında öğrencisi olmayan'));
  assert.doesNotMatch(bosBlok.slice(0, 600), /<button|KesfetBaglantiDugmesi/);
});
