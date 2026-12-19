/**
 * TOPLULUK YENİ DÜZENİ (19 Aralık 2026, kullanıcı tasarımı + kararları):
 * sektör kulüpleri sol sütunda (üye sayısı yok), kurucu üye kutusu gerçek
 * duruma göre, paylaşım kutusunda tür kısayolları, belirgin "Kaydet".
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kulupSirala } from '../src/lib/kulup-siralama.mjs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
/* Yorumlar ayıklanıyor: açıklamalar "en aktif yok" gibi cümleler içeriyor. */
const yorumsuz = (k) => k.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const KULUP = yorumsuz(oku('src/components/sosyal/SektorKulupleri.tsx'));
const AGIM = oku('src/components/sosyal/AgimSayfasi.tsx');
const KART = oku('src/components/sosyal/AkisKarti.tsx');
const GIRIS = oku('src/components/sosyal/FotografPaylasGirisi.tsx');
const OLUSTUR = oku('src/components/sosyal/PaylasimOlustur.tsx');
const TOPLULUK = oku('src/components/sosyal/TopluluklarSayfasi.tsx');

test('kulüp kartı: üye sayısı ve uydurma "en aktif" etiketi yok', () => {
  assert.doesNotMatch(KULUP, /uyeSayisi/);
  assert.doesNotMatch(KULUP, /En Aktif|en aktif'/i);
  assert.match(KULUP, /export const GOSTERILEN_KULUP = 6;/);
  assert.match(KULUP, /Tüm kulüpleri gör \(\{kulupler\.length\}\)/);
});

test('seçili kulübün solunda 3 px mavi çizgi; her kulübün ikonu var', () => {
  assert.match(KULUP, /absolute inset-y-1\.5 left-0 w-\[3px\] rounded-full bg-blue-600/);
  const slugSayisi = (KULUP.match(/^\s+'[a-z-]+': [A-Za-z0-9]+,$/gm) ?? []).length;
  assert.equal(slugSayisi, 24, 'canlıdaki 24 aktif sektörün her birine ikon');
});

test('kulüp sırası: üye, sonra bölüme açık, sonra katalog sırası', () => {
  const liste = [
    { slug: 'a', uyeMiyim: false, uygunMu: false },
    { slug: 'b', uyeMiyim: false, uygunMu: true },
    { slug: 'c', uyeMiyim: true, uygunMu: false },
    { slug: 'd', uyeMiyim: false, uygunMu: false },
  ];
  assert.deepEqual(kulupSirala(liste).map((k) => k.slug), ['c', 'b', 'a', 'd']);
});

test('kurucu kutusu yalnız gerçek durumda: rozet ya da açık kontenjan daveti', () => {
  assert.match(KULUP, /benimKulubum && benimDurum\?\.kurucuMuyum \?/);
  assert.match(KULUP, /benimKulubum && !benimKulubum\.uyeMiyim && benimDurum\?\.kontenjanAcik \?/);
  assert.match(KULUP, /: null\}/);
  /* Kalan kontenjan sayısı yazılmıyor. */
  assert.doesNotMatch(KULUP, /kalan|\d+ kişi kaldı/i);
  assert.match(TOPLULUK, /kurucuMu=\{kd\?\.kurucuMuyum === true\}/);
  assert.match(TOPLULUK, /kontenjanAcik=\{kd \? kd\.kontenjanAcik : null\}/);
});

test('Topluluk sol sütunu yalnız kulüpler; menü bağlantıları ve Fotoğraf paylaş kalktı', () => {
  assert.match(AGIM, /<aside aria-label="Sektör kulüpleri"[^>]*>\s*<SektorKulupleri onNavigate=\{onNavigate\} \/>\s*<\/aside>/);
  assert.doesNotMatch(AGIM, /<nav aria-label="Topluluk"/);
  assert.doesNotMatch(AGIM, /etiket="Fotoğraf paylaş"/);
});

test('geniş ekranda alan kartı yalnız alan yokken; bilgisi profil kartında; Keşfet öneri kartında', () => {
  assert.match(AGIM, /\$\{alanVerisi\.alan \? 'lg:hidden' : ''\}/);
  assert.match(AGIM, /\(alanVerisi\.uyeler\.get\(alanVerisi\.alan\.id\) \?\? \[\]\)\.length\}<\/b> öğrenci/);
  assert.match(AGIM, /<TaniyorOlabilecegin veri=\{alanVerisi\} benId=\{kullaniciId\} onNavigate=\{onNavigate\} \/>/);
});

test('paylaşım kutusu tür kısayolları besteciyi türle açıyor (fotoğraf yine zorunlu)', () => {
  for (const [tur, etiket] of [['deneyim', 'Deneyim Paylaş'], ['soru', 'Soru Sor'], ['proje', 'Proje Paylaş']]) {
    assert.match(AGIM, new RegExp(`\\{ tur: '${tur}', etiket: '${etiket}'`));
  }
  assert.match(AGIM, /varsayilanTur=\{k\.tur\}/);
  assert.match(GIRIS, /baslangicTuru=\{varsayilanTur\}/);
  assert.match(OLUSTUR, /React\.useState<PaylasimTuru \| null>\(baslangicTuru\)/);
  assert.match(OLUSTUR, /Paylaşım için en az bir fotoğraf seçmen gerekiyor\./);
});

test('kaydet belirgin; süzgeç ile ilk paylaşım arası açıldı', () => {
  assert.match(KART, /fill-blue-600 text-blue-600/);
  assert.match(AGIM, /className="mb-5 flex gap-2 overflow-x-auto/);
});

test('geniş ekranda bağlantı şeridi ve Bağlantılar düğmesi yok; öneri kartı boşken de çiziliyor', () => {
  assert.match(AGIM, /<div className="px-4 sm:mb-4 sm:px-0 lg:hidden">\s*<BaglantiSeridi/);
  assert.doesNotMatch(AGIM, /Bağlantılar · \$\{bekleyenIstek\} istek/);
  const PARCA = readFileSync(new URL('../src/components/sosyal/MeslekiAlanParcalari.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(PARCA, /if \(kisiler\.length === 0\) return null;/);
  assert.match(PARCA, /Şu an bağlantı isteği gönderebileceğin yeni kişi yok\./);
});

test('öneri kartı: "Tanışabileceğin kişiler", şirketlerin üstünde, her satırda Bağlantı kur', () => {
  const PARCA = readFileSync(new URL('../src/components/sosyal/MeslekiAlanParcalari.tsx', import.meta.url), 'utf8');
  assert.match(PARCA, /Tanışabileceğin kişiler/);
  assert.doesNotMatch(PARCA, />\s*Tanıyor olabileceğin kişiler\s*</);
  assert.match(PARCA, /await baglantiKur\(benId, kisi\.profilId\);/);
  assert.match(PARCA, /'Bağlantı kur'/);
  assert.ok(AGIM.indexOf('<TaniyorOlabilecegin') < AGIM.indexOf('aria-labelledby="agim-takip"'), 'öneriler şirketlerin üstünde');
});
