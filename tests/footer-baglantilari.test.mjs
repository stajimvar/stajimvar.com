import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { SEHIR_SAYFALARI, sehirYolu } from '../src/lib/seo/sehir-sayfalari.mjs';
import { ALT_BILGI_SUTUNLARI, ALT_BILGI_YASAL } from '../src/lib/alt-bilgi-baglantilari.mjs';
import { ONRENDER_ALT_BILGI_BAGLANTILARI } from '../src/lib/seo/sayfa-html.mjs';

/*
  ALT BİLGİ BAĞLANTILARI (20 Ekim 2026)

  Footer.tsx ilk hâliyle beş şehir sayfasına (Ankara, İzmir, Kocaeli,
  Manisa, Tekirdağ) ve /kvkk adresine bağlanıyordu; hiçbiri yoktu, hepsi
  404 veriyordu. Alt bilgi her sayfada olduğu için kırık bir bağlantı
  yüzlerce sayfaya birden yayılıyor.
*/
const KOK = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8');
const FOOTER = oku('src/components/Footer.tsx');
const APP = oku('src/App.tsx');
const LISTE = oku('src/lib/alt-bilgi-baglantilari.mjs');
const adresler = [...LISTE.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);

test('şehir bağlantıları yalnız açık şehir sayfalarına gidiyor', () => {
  const sehirler = adresler.filter((a) => /^\/staj-ilanlari\/[^/]+$/.test(a));
  assert.ok(sehirler.length > 0);
  for (const a of sehirler) {
    const slug = a.slice('/staj-ilanlari/'.length);
    assert.ok(Object.hasOwn(SEHIR_SAYFALARI, slug), `${a} şehir sayfası değil`);
    assert.equal(a, sehirYolu(slug));
  }
});

test('yasal metin bağlantıları LEGAL_ROUTES içindeki adresler', () => {
  const yasal = oku('src/lib/yasal-rotalar.ts');
  for (const a of ['/gizlilik', '/kvkk-aydinlatma-metni', '/cerez-politikasi', '/kullanim-kosullari']) {
    assert.ok(adresler.includes(a), `${a} alt bilgide yok`);
    assert.ok(yasal.includes(`'${a}'`), `${a} yasal rota değil`);
  }
  assert.ok(!adresler.includes('/kvkk'));
});

test('eski alt bilginin bağlantıları korunuyor', () => {
  for (const a of ['/rehber', '/bolumler', '/staj-programlari', '/universite-kariyer-merkezleri', '/araclar',
    '/isveren', '/isveren/ilan-ver', '/ilan-kurallari', '/ilan-bildir', '/hakkimizda', '/iletisim']) {
    assert.ok(adresler.includes(a), `${a} alt bilgiden düştü`);
  }
  assert.match(FOOTER, /Çerez tercihleri/);
  assert.match(APP, /onCookiePreferences=\{\(\) => setTercihlerAcik\(true\)\}/);
});

test('alt bilgi iki kabukta da; telefonda alt menü payı var', () => {
  assert.equal((APP.match(/<Footer /g) || []).length, 1);
  assert.equal((APP.match(/\{altBilgi\}/g) || []).length, 2);
  assert.match(APP, /pb-\[calc\(88px\+env\(safe-area-inset-bottom\)\)\] lg:pb-0">\s*<Footer /);
  assert.ok(!/<footer className="border-t/.test(APP), 'eski alt bilgi duruyor');
});

test('iç bağlantılar uygulama içinde açılıyor, değiştirici tuşlar tarayıcıda kalıyor', () => {
  assert.match(FOOTER, /e\.metaKey \|\| e\.ctrlKey \|\| e\.shiftKey \|\| e\.altKey/);
  assert.equal((FOOTER.match(/onClick=\{\(e\) => go\(e, /g) || []).length, 3);
});

/*
  STAJ TÜRLERİ SÜTUNU VE SOSYAL HESAPLAR (20 Ekim 2026)

  "Şehre Göre Staj" iki satıra inince boş görünüyordu; sütun "Staj Türleri"
  oldu. Rehber ve bölüm adresleri içerik kayıtlarındaki slug'larla, ilan
  arşivi adresi App.tsx'teki eşleşmeyle denetleniyor.
*/
const slugKumesi = (dosyalar) => new Set(dosyalar.flatMap((d) =>
  [...oku(d).matchAll(/slug: '([a-z0-9-]+)'/g)].map((m) => m[1])));

test('rehber bağlantıları gerçek rehber yazılarına gidiyor', () => {
  const klasor = path.join(KOK, 'src/data/rehber-yazilari');
  const dosyalar = ['src/data/rehberler.tsx', ...readdirSync(klasor).map((d) => `src/data/rehber-yazilari/${d}`)];
  const slugs = slugKumesi(dosyalar);
  const rehber = adresler.filter((a) => a.startsWith('/rehber/'));
  assert.ok(rehber.length >= 15);
  for (const a of rehber) assert.ok(slugs.has(a.slice('/rehber/'.length)), `${a} rehber yazısı değil`);
});

test('bölüm bağlantıları gerçek bölüm sayfalarına gidiyor', () => {
  const slugs = slugKumesi(['src/data/bolumler.ts']);
  for (const a of adresler.filter((x) => x.startsWith('/bolum/'))) {
    assert.ok(slugs.has(a.slice('/bolum/'.length)), `${a} bölüm sayfası değil`);
  }
});

test('Staj İlanları sütunu istenen sırada; yurt dışı stajı tek yerde', () => {
  const sutun = LISTE.slice(LISTE.indexOf('title: "Staj İlanları"'), LISTE.indexOf('title: "Bölüme Göre Staj"'));
  assert.deepEqual([...sutun.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]), [
    '/staj-ilanlari/istanbul', '/rehber/zorunlu-staj-rehberi', '/rehber/gonullu-staj-rehberi',
    '/rehber/uzaktan-staj-kabul-edilir-mi', '/rehber/yurtdisinda-staj', '/rehber/erasmus-staj-hareketliligi',
    '/rehber/iaeste-ile-yurtdisinda-staj', '/staj-ilanlari/sayfa/1', '/staj-ilanlari',
  ]);
  assert.match(sutun, /\{ label: "Tüm staj ilanları", href: "\/staj-ilanlari", highlight: true \}/);
  assert.equal(adresler.filter((a) => a === '/rehber/yurtdisinda-staj').length, 1);
  assert.ok(adresler.includes('/rehber/staj-ucreti-nasil-hesaplanir'));
  assert.ok(APP.includes(String.raw`/^\/staj-ilanlari\/sayfa\/([1-9]\d{0,3})$/`), 'ilan arşivi rotası yok');
});

test('sosyal hesaplar dolu (Telegram kanalı 27 Aralık 2026)', () => {
  const hesap = (ad) => FOOTER.match(new RegExp(`name: "${ad}", href: "([^"]*)"`))?.[1];
  assert.equal(hesap('Instagram'), 'https://www.instagram.com/stajimvar/');
  assert.equal(hesap('LinkedIn'), 'https://www.linkedin.com/company/stajimvar/');
  assert.equal(hesap('X'), 'https://x.com/StajimVar');
  assert.equal(hesap('TikTok'), 'https://www.tiktok.com/@stajimvar');
  assert.equal(hesap('YouTube'), 'https://www.youtube.com/@stajimvar');
  assert.equal(hesap('Telegram'), 'https://t.me/stajimvar');
  assert.match(FOOTER, /target="_blank" rel="noopener noreferrer"/);
});

test('zorunlu staj rehberi tek yerde (Staj İlanları); Öğrenci Rehberi\'nde ATS CV rehberi', () => {
  assert.equal(adresler.filter((a) => a === '/rehber/zorunlu-staj-rehberi').length, 1);
  const sutun = LISTE.slice(LISTE.indexOf('title: "Öğrenci Rehberi"'), LISTE.indexOf('title: "Fırsatlar ve Araçlar"'));
  assert.match(sutun, /\{ label: "ATS uyumlu CV", href: "\/rehber\/ats-uyumlu-cv" \}/);
});

test('tanıtım cümlesi yurt dışı ilanları ve işveren ilanlarını da söylüyor', () => {
  const metin = FOOTER.replace(/\s+/g, ' ');
  assert.ok(metin.includes("Türkiye'den ve yurt dışından staj ilanları tek listede."));
  assert.ok(metin.includes("bir kısmını işverenler doğrudan StajımVar'da yayımlar."));
  assert.ok(!metin.includes('başvuru şirketin kendi sayfasında tamamlanır'));
});

/* 29 Aralık 2026, kullanıcının onayladığı düzen. */
test('altı sütun; adres tekrarı yok; mavi bağlantı sütunun sonunda; yasal satır ayrı', () => {
  assert.deepEqual(ALT_BILGI_SUTUNLARI.map((s) => s.title),
    ['Staj İlanları', 'Bölüme Göre Staj', 'Öğrenci Rehberi', 'Fırsatlar ve Araçlar', 'İşverenler İçin', 'StajımVar']);
  assert.equal(new Set(adresler).size, adresler.length);
  /* Tasarım değişirken hiçbir adres düşmedi: 60 iç sayfa (ana sayfa Footer.tsx'te). */
  assert.equal(adresler.length, 60);
  for (const s of ALT_BILGI_SUTUNLARI) {
    assert.deepEqual(s.links.flatMap((l, i) => (l.highlight ? [i] : [])), s.title === 'StajımVar' ? [] : [s.links.length - 1], s.title);
    /* Uzun etiket altı sütunda taşar. */
    for (const l of s.links) assert.ok(l.label.length <= 25, l.label);
  }
  assert.deepEqual(ALT_BILGI_YASAL.map((l) => l.href),
    ['/gizlilik', '/kvkk-aydinlatma-metni', '/cerez-politikasi', '/kullanim-kosullari', '/hesap-silme']);
});

test('ön render alt bilgisi aynı listeden; kenarlar üst menüyle aynı kapta', () => {
  assert.equal(ONRENDER_ALT_BILGI_BAGLANTILARI.length, 6);
  for (const [yol, ad] of ONRENDER_ALT_BILGI_BAGLANTILARI) {
    assert.ok(LISTE.includes(`{ label: "${ad}", href: "${yol}" }`), yol);
  }
  const kap = 'mx-auto px-4 sm:px-6 lg:px-8 xl:px-10`';
  assert.ok(FOOTER.includes(kap));
  assert.ok(oku('src/components/Header.tsx').includes(kap));
});
