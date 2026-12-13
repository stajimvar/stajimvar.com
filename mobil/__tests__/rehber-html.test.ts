/**
 * Rehber gövdesi dönüştürücüsü (mobil B6-3). El yapımı küçük HTML
 * parçaları; biçimleri canlı rehber gövdesinden (rehber-veri.json) alındı.
 * 77 rehberin tamamı üzerindeki kapsama ölçümü raporda (depoya 1 MB
 * kopya girmesin diye burada değil).
 */
import { baglantiHedefi, metinParcalari, parcaMetni, rehberBloklari, varlikCoz, type Blok } from '../src/veri/rehber-html';

const metni = (b: Blok): string => {
  switch (b.tur) {
    case 'baslik':
    case 'paragraf':
    case 'not':
      return parcaMetni(b.parcalar);
    case 'liste':
      return b.maddeler.map((m) => parcaMetni(m.parcalar)).join(' | ');
    default:
      return '';
  }
};
const turler = (html: string) => rehberBloklari(html).map((b) => b.tur);

test('boş ya da metin olmayan girdi boş dizi', () => {
  expect(rehberBloklari('')).toEqual([]);
  expect(rehberBloklari(null)).toEqual([]);
});

test('p, h2, strong ve boşluk sadeleştirme', () => {
  const b = rehberBloklari('<h2 class="x">Süreç   sırası</h2>\n<p>Önce <strong>okula</strong>  git,\n sonra şirkete.</p>');
  expect(b.map((x) => x.tur)).toEqual(['baslik', 'paragraf']);
  expect(metni(b[0])).toBe('Süreç sırası');
  expect(b[1]).toEqual({ tur: 'paragraf', parcalar: [{ metin: 'Önce ' }, { metin: 'okula', kalin: true }, { metin: ' git, sonra şirkete.' }] });
});

test('HTML varlıkları çözülüyor (adlı, ondalık, onaltılık, nbsp)', () => {
  expect(varlikCoz('&amp; &lt; &gt; &quot; &#39; &#x27; &#287; a&nbsp;b &bilinmeyen;')).toBe('& < > " \' \' ğ a b &bilinmeyen;');
  expect(metni(rehberBloklari('<p>TEV&#x27;in &quot;koşul&quot;u&nbsp;&nbsp;kalktı</p>')[0])).toBe('TEV\'in "koşul"u kalktı');
});

test('ul ve ol; ol numarası, adım kartının kendi numarası tekrar yazılmıyor', () => {
  const [ul] = rehberBloklari('<ul><li>Bir</li><li><strong>İki.</strong> açıklama</li></ul>');
  expect(ul).toMatchObject({ tur: 'liste', sirali: false });
  expect(metni(ul)).toBe('Bir | İki. açıklama');

  const [ol] = rehberBloklari('<ol start="3"><li>Üç</li><li>Dört</li></ol>');
  expect(ol.tur === 'liste' && ol.maddeler.map((m) => m.numara)).toEqual(['3', '4']);

  /* Web'in adım kartı: süs çizgisi aria-hidden, numara metinde, iki "block" span alt alta. */
  const [adim] = rehberBloklari(
    '<ol><li class="relative flex gap-4"><span aria-hidden="true" class="absolute"></span><span class="font-bold flex">1</span>' +
      '<span class="min-w-0"><span class="block font-bold">Okulun kurallarını öğren</span><span class="block">Staj birimine git.</span></span></li></ol>',
  );
  expect(adim.tur === 'liste' && adim.maddeler[0].numara).toBe('1');
  expect(metni(adim)).toBe('Okulun kurallarını öğren\nStaj birimine git.');
});

test('a: href taşınıyor; bağlantı hedefi kuralı', () => {
  const [p] = rehberBloklari('<p>Bkz. <a href="/rehber/gonullu-staj-rehberi" class="x">gönüllü staj</a> ve <a href="https://www.sgk.gov.tr">SGK</a>.</p>');
  expect(p.tur === 'paragraf' && p.parcalar.filter((x) => x.adres).map((x) => [x.metin, x.adres])).toEqual([
    ['gönüllü staj', '/rehber/gonullu-staj-rehberi'],
    ['SGK', 'https://www.sgk.gov.tr'],
  ]);
  expect(baglantiHedefi('/rehber/gonullu-staj-rehberi')).toEqual({ tur: 'rehber', slug: 'gonullu-staj-rehberi' });
  expect(baglantiHedefi('/rehber/kyk#bolum-2')).toEqual({ tur: 'rehber', slug: 'kyk' });
  expect(baglantiHedefi('/araclar/staj-gunu-hesaplama')).toEqual({ tur: 'dis', adres: 'https://stajimvar.com/araclar/staj-gunu-hesaplama' });
  expect(baglantiHedefi('/rehber')).toEqual({ tur: 'dis', adres: 'https://stajimvar.com/rehber' });
  expect(baglantiHedefi('https://www.sgk.gov.tr')).toEqual({ tur: 'dis', adres: 'https://www.sgk.gov.tr' });
  for (const kotu of ['http://ornek.com', 'javascript:alert(1)', 'mailto:a@b.c', '//ornek.com', '#bolum-1', 'tel:123', undefined]) {
    expect(baglantiHedefi(kotu)).toBeNull();
  }
});

test('aria-hidden span ve bütün svg atlanıyor; yanındaki metin kalıyor', () => {
  const b = rehberBloklari('<p class="flex items-center gap-2"><span aria-hidden="true">✓</span>Olur</p><p><svg viewBox="0 0 1 1"><path d="M0"/><text>süs</text></svg>Ek: CV.pdf</p>');
  expect(b.map(metni)).toEqual(['Olur', 'Ek: CV.pdf']);
});

test('tablo: her satır bir kart; etiket th başlığından, yoksa data-etiket; hücre düşmüyor', () => {
  const [t] = rehberBloklari(
    '<table><caption class="sr-only">Açıklama</caption><thead class="hidden sm:table-header-group"><tr><th>Alan</th><th>Öne çıkar</th></tr></thead>' +
      '<tbody><tr><td data-etiket="Alan:">Yazılım</td><td data-etiket="Öne çıkar:">Çalışan <strong>bir</strong> şey</td></tr>' +
      '<tr><td data-etiket="Alan:">Makine</td><td data-etiket="Öne çıkar:"><span aria-hidden="true">×</span><span class="block">Olmaz</span></td></tr></tbody></table>',
  );
  expect(t.tur).toBe('tablo');
  if (t.tur !== 'tablo') return;
  expect(parcaMetni(t.baslik)).toBe('Açıklama');
  expect(t.sutunlar).toEqual(['Alan', 'Öne çıkar']);
  expect(t.satirlar.map((s) => s.map((h) => `${h.etiket}: ${parcaMetni(h.parcalar)}`))).toEqual([
    ['Alan: Yazılım', 'Öne çıkar: Çalışan bir şey'],
    ['Alan: Makine', 'Öne çıkar: Olmaz'],
  ]);

  const [t2] = rehberBloklari('<table><tbody><tr><td data-etiket="Süre:">20 iş günü</td></tr></tbody></table>');
  expect(t2.tur === 'tablo' && t2.satirlar[0][0]).toEqual({ etiket: 'Süre', parcalar: [{ metin: '20 iş günü' }] });
});

test('görsel: webp → mutlak adres, sorgu korunur, oran width/height; svg → şema satırı; figcaption not', () => {
  const b = rehberBloklari(
    '<figure><div class="relative"><picture class="block"><source srcSet="/a.avif 1280w" type="image/avif"/>' +
      '<img width="1280" height="720" src="/rehber-gorselleri/ogrenci/001-a.webp?v=ogrenci-20261011" alt="Öğrenci masada"/></picture>' +
      '<span class="absolute">Temsili görsel</span></div><figcaption><span class="block font-extrabold">Başlık</span><span class="block">Özet</span></figcaption></figure>' +
      '<figure><img src="/rehber-gorseller/surec.svg" alt="Süreç altı adımda" width="400" height="636"/><figcaption>Sürecin tamamı.</figcaption></figure>',
  );
  expect(b.map((x) => x.tur)).toEqual(['gorsel', 'not', 'not', 'sema', 'not']);
  expect(b[0]).toEqual({ tur: 'gorsel', adres: 'https://stajimvar.com/rehber-gorselleri/ogrenci/001-a.webp?v=ogrenci-20261011', alt: 'Öğrenci masada', oran: 1280 / 720 });
  expect(metni(b[1])).toBe('Temsili görsel');
  expect(metni(b[2])).toBe('Başlık\nÖzet');
  expect(b[3]).toEqual({ tur: 'sema', adres: 'https://stajimvar.com/rehber-gorseller/surec.svg', yol: '/rehber-gorseller/surec.svg', oran: 400 / 636, alt: 'Süreç altı adımda' });
  expect(metni(b[4])).toBe('Sürecin tamamı.');
});

test('pre boşluğu koruyor; Kopyala düğmesi atlanıyor; dl/dt/dd', () => {
  const b = rehberBloklari(
    '<figure><dl><div class="flex"><dt>Kime</dt><dd>ik@ornek.com</dd></div><div class="flex"><dt>Konu</dt><dd>Staj Başvurusu</dd></div></dl>' +
      '<div class="flex"><span>Konu satırı</span><button type="button">Kopyala</button></div>' +
      '<pre class="whitespace-pre-wrap">Merhaba,\n\n[Ad]  [Soyad]\n</pre></figure>',
  );
  expect(b.map((x) => x.tur)).toEqual(['tanim', 'not', 'kod']);
  expect(b[0].tur === 'tanim' && b[0].ogeler.map((o) => [parcaMetni(o.terim), parcaMetni(o.tanim)])).toEqual([
    ['Kime', 'ik@ornek.com'],
    ['Konu', 'Staj Başvurusu'],
  ]);
  expect(metni(b[1])).toBe('Konu satırı');
  expect(b[2]).toEqual({ tur: 'kod', metin: 'Merhaba,\n\n[Ad]  [Soyad]' });
});

/* burs-cakisma'nın yapısı (canlı gövdeden kısaltıldı): seçim kartı, durum açıklaması, matris, çift listesi. */
const ARAC =
  '<p>Giriş.</p><section class="space-y-4">' +
  '<div class="rounded-2xl"><h2>Çift çift bak</h2><p>Bursunu seç.</p><div class="flex flex-col"><div><label for="a" class="block">Şu an aldığım</label>' +
  '<select id="a"><option selected="">KYK bursu</option><option>TEV</option></select></div></div>' +
  '<div class="mt-3"><p class="flex"><span aria-hidden="true">✓</span>Olur</p><p>Varsayılan çiftin gerekçesi.</p></div></div>' +
  '<div class="rounded-2xl"><p>Dört durum</p><ul><li class="flex"><span>Olur</span><span>Resmî metin izin veriyor.</span></li></ul></div>' +
  '<h2>Tüm matris</h2><div class="hidden lg:block"><table><thead><tr><th>Aldığım</th><th>TEV</th></tr></thead><tbody><tr><th>KYK bursu</th>' +
  '<td><button type="button" aria-pressed="false"><span class="block" aria-hidden="true">✓</span><span class="block">Olur</span></button></td></tr></tbody></table>' +
  '<p>Bir kutuya tıkla, gerekçesi ve kaynağı yukarıdaki kartta açılsın.</p></div>' +
  '<h2>Çiftlerin tamamı</h2><div class="space-y-2"><div><p>KYK bursu + TEV</p><p>Gerekçe.</p></div></div></section>';

test('etkileşimli araç: seçim kartı ve düğmeli matris tek bilgi bloğuna iniyor; çevredeki metin kalıyor', () => {
  const b = rehberBloklari(ARAC);
  expect(b.map((x) => x.tur)).toEqual(['paragraf', 'etkilesim', 'paragraf', 'liste', 'baslik', 'paragraf', 'paragraf']);
  expect(b.map(metni)).toEqual(['Giriş.', '', 'Dört durum', 'Olur Resmî metin izin veriyor.', 'Çiftlerin tamamı', 'KYK bursu + TEV', 'Gerekçe.']);
  const hepsi = b.map(metni).join(' ');
  for (const yok of ['Çift çift bak', 'Şu an aldığım', 'Varsayılan', 'Tüm matris', 'Bir kutuya tıkla']) expect(hepsi).not.toContain(yok);
  expect(b.filter((x) => x.tur === 'etkilesim')).toHaveLength(1);
});

test('kabı tanınmayan tekil select de bilgi satırı; seçenek listesi yazılmıyor', () => {
  const b = rehberBloklari('<p>Seç.</p><div><label class="block">Bölüm</label><select><option>A</option><option>B</option></select></div>');
  expect(b.map((x) => x.tur)).toEqual(['paragraf', 'paragraf', 'etkilesim']);
  expect(metni(b[1])).toBe('Bölüm');
});

test('tanınmayan etiketin metni kaybolmuyor; yetim kapanış ve yorum zarar vermiyor', () => {
  const b = rehberBloklari('<custom-kutu><em>vurgu</em> ve <mark>işaret</mark></custom-kutu></span><!-- not --><details><summary>Soru</summary>Cevap</details>');
  expect(b.map(metni)).toEqual(['vurgu ve işaret', 'Soru', 'Cevap']);
});

test('flex/grid çocukları kelime birleştirmiyor', () => {
  const b = rehberBloklari('<div class="flex gap-2"><span class="inline-flex"><span aria-hidden="true">×</span>Olmaz</span><span>Resmî metin yok.</span></div><div class="grid"><span>A</span><span>B</span></div>');
  expect(b.map(metni)).toEqual(['Olmaz Resmî metin yok.', 'A\nB']);
});

test('kısa cevap ve SSS: [metin](/adres) bağlantıya çevriliyor', () => {
  expect(metinParcalari('Bkz. [KYK başvuruları](/rehber/kyk-burs-ve-kredi) ve [SGK](https://www.sgk.gov.tr).')).toEqual([
    { metin: 'Bkz. ' },
    { metin: 'KYK başvuruları', adres: '/rehber/kyk-burs-ve-kredi' },
    { metin: ' ve ' },
    { metin: 'SGK', adres: 'https://www.sgk.gov.tr' },
    { metin: '.' },
  ]);
  expect(metinParcalari('Düz metin')).toEqual([{ metin: 'Düz metin' }]);
  expect(metinParcalari(null)).toEqual([]);
});

test('satır içi görsel kaybolmuyor: içinde bulunduğu bloktan sonra yazılıyor', () => {
  expect(turler('<p>Önce <img src="/x.webp" alt="x" width="2" height="1"/> sonra</p><p>Son</p>')).toEqual(['paragraf', 'gorsel', 'paragraf']);
});
