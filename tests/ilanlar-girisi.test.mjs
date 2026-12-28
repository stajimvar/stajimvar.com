import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

/*
  İLANLAR GİRİŞİ, SONUÇ SATIRI VE DURUMLAR (A paketi, 26 Eylül 2026)

  Hero yok: listenin üstünde iki satırlık giriş. Sayı yalnız kesinse "N
  ilan"; etkin süzgeçler görünür ve tek tek kaldırılabilir; filtre
  başlıkları öğrencinin sorusuna göre; istek hatası ile boş sonuç ayrı.
*/

const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
const GORUNUM = oku('src/components/MatchedInternshipsView.tsx');
const kod = GORUNUM.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

/*
  10 Ekim 2026: masaüstü tasarımı FiltreBlogu'na özellik ekledi (ikon,
  masaüstü başlığı, varsayılan açıklık); bazı açılış etiketleri çok
  satırlı oldu. Blok başı `<FiltreBlogu baslik=…` ÖNEKİYLE aranıyor —
  sıra ve varlık iddiaları aynı.
*/
const blokBasi = (kaynak, baslik) => {
  let i = kaynak.indexOf('<FiltreBlogu');
  while (i !== -1) {
    const geri = kaynak.slice(i + '<FiltreBlogu'.length).trimStart();
    if (geri.startsWith('baslik=' + baslik)) return i;
    i = kaynak.indexOf('<FiltreBlogu', i + 1);
  }
  return -1;
};

test('kısa giriş: tek görünür h1, açıklama gerçek veriyle uyumlu, ön render aynı', () => {
  assert.equal((kod.match(/<h1\b/g) || []).length, 1, 'ekranda tek h1');
  /* Varsayılan metin ana sayfanın; /staj-ilanlari `giris` ile kendi h1'ini veriyor (14 Ekim 2026). */
  assert.match(kod, /<h1 className="text-lg font-extrabold[^"]*">\s*\{giris\?\.baslik \?\? ANA_SAYFA_H1\}\s*<\/h1>/);
  assert.match(kod, /\{giris\?\.aciklama \?\? 'Şirketlerin kariyer sayfalarından derlenen ve StajımVar’da yayımlanan staj ilanlarını keşfet\.'\}/);
  assert.doesNotMatch(kod, /İlk adımın burada/);
  const onRender = oku('scripts/onrender.mjs');
  assert.match(onRender, /`<h1>\$\{kacir\(ANA_SAYFA_H1\)\}<\/h1>`/);
  assert.match(onRender, /Şirketlerin kariyer sayfalarından derlenen ve StajımVar’da yayımlanan staj ilanlarını keşfet\./);
});

test('liste üstünde sayaç yok; etkin süzgeçler ve tek temizleme işlevi', () => {
  /* "N ilan" satırı kaldırıldı (kullanıcı kararı, 26 Eylül 2026). */
  assert.doesNotMatch(kod, /<\/strong> ilan(\s|<)/);
  assert.doesNotMatch(kod, /ilan gösteriliyor · devamı var/);
  assert.doesNotMatch(kod, /önce bölümüne uyanlar/);
  /* Satır yalnız süzgeç etkinken. */
  assert.match(kod, /\{filteredListings\.length > 0 && aktifSuzgecler\.length > 0 && \(/);
  /* Etkin süzgeçler görünür, tek tek kaldırılabiliyor; temizleme panelle aynı işlev. */
  assert.match(kod, /<ul aria-label="Etkin filtreler"/);
  assert.match(kod, /onClick=\{f\.kaldir\}/);
  assert.match(kod, /onClick=\{suzgecleriTemizle\}[\s\S]{0,300}Filtreleri temizle/);
  /* İkinci bir sayaç ya da sabit sayı yok. */
  assert.doesNotMatch(kod, /\b(1[0-9]{2}|[2-9][0-9]{2})\s+ilan\b/);
});

test('filtre grupları: bölüm veya alan, şehir, staj türü, çalışma biçimi; Uzaktan çalışma biçiminde', () => {
  for (const baslik of ['"Alan"', '"Staj türü"', '"Çalışma biçimi"']) {
    assert.ok(blokBasi(kod, baslik) !== -1, baslik);
  }
  assert.ok(blokBasi(kod, "{seciliBolge === 'turkiye' ? 'Şehir' : 'Ülke'}") !== -1);
  const bicim = kod.slice(blokBasi(kod, '"Çalışma biçimi"'));
  assert.match(bicim.slice(0, 400), /etiket: 'Uzaktan'/);
  const tur = kod.slice(blokBasi(kod, '"Staj türü"'));
  assert.doesNotMatch(tur.slice(0, 900), /Uzaktan/);
});

test('bölüm tek kontrol: çipler yok, seçim hem eliyor hem sıralıyor', () => {
  /* 30 Kasım 2026: "Bölümün ne?" çipleri ile Bölüm seçimi birleşti. */
  assert.equal(existsSync('src/components/BolumCipleri.tsx'), false);
  const kod = oku('src/components/MatchedInternshipsView.tsx');
  assert.doesNotMatch(kod, /<BolumCipleri/);
  assert.match(kod, /const bolumAlani = acikBolumler\[0\] \? \(bolumunAlani\(acikBolumler\[0\]\)/);
  assert.equal((kod.match(/aria-label="Bölüm seç"/g) || []).length, 1);
});

test('istek hatası "0 ilan" değil: ayrı ekran ve "Yeniden dene"', () => {
  const app = oku('src/App.tsx');
  const hata = app.slice(app.indexOf("globalListings.phase === 'error'"));
  assert.match(hata.slice(0, 1200), /İlanlar yüklenemedi\./);
  assert.match(hata.slice(0, 1200), /onClick=\{globalListings\.retry\}[\s\S]{0,300}Yeniden dene/);
});

test('staj türünde önceden seçim yok; seçilirse etkin süzgeç ve temizlemeye giriyor', () => {
  /* Kullanıcı kararı (26 Eylül 2026): liste her türü gösteriyor. */
  assert.match(kod, /const \[ilanTipleri, setIlanTipleri\] = useState<string\[\]>\(gecmisten\.ilanTipleri \?\? \[\]\);/);
  assert.doesNotMatch(kod, /useState<string\[\]>\(\['staj', 'uzun_donem'\]\)/);
  assert.match(kod, /ekle\(ilanTipleri\.length > 0, `Staj türü \(\$\{ilanTipleri\.length\}\)`, 'tip', \(\) => setIlanTipleri\(\[\]\)\);/);
  const temizle = kod.slice(kod.indexOf('const suzgecleriTemizle = () => {'));
  assert.match(temizle.slice(0, 500), /setIlanTipleri\(\[\]\);/);
});
