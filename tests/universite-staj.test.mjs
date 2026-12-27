/*
  ÜNİVERSİTE STAJ REHBERLERİ (27 Aralık 2026) — /universite-staj

  Kilitler: her bilgi okulun kendi .edu.tr adresine dayanıyor, yönergesi
  doğrulanamayan okul (Kocaeli) listede yok, kariyer merkezi kartlarının
  küçük tablosu veriyle aynı, ön render metni bileşenin başlıklarını taşıyor.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  UNIVERSITE_STAJ_YOLU,
  universiteStajYolu,
  universiteSlugCoz,
  universiteHtml,
  universiteListesiHtml,
  universiteBasligi,
  universiteOzeti,
  ayniSehirdekiler,
  bulunmaEki,
  sehirIlanYolu,
  sehirGruplari,
  tarihYazisi,
  BOLUM_BASLIKLARI,
} from '../src/lib/universite-staj.mjs';

const VERI = JSON.parse(fs.readFileSync(new URL('../src/data/universite-stajlari.json', import.meta.url), 'utf8'));
const L = VERI.universiteler;

function adresler(o, cikti = []) {
  if (Array.isArray(o)) o.forEach((x) => adresler(x, cikti));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) (k === 'url' ? cikti.push(v) : adresler(v, cikti));
  return cikti;
}

test('19 okul, slug tekil ve adres kalıbına uygun; Kocaeli yok', () => {
  assert.equal(L.length, 19);
  const sluglar = L.map((u) => u.slug);
  assert.equal(new Set(sluglar).size, sluglar.length);
  for (const s of sluglar) assert.match(s, /^[a-z0-9-]+$/);
  assert.ok(!sluglar.includes('kocaeli-universitesi'));
});

test('her adres https ve okulun .edu.tr alan adında', () => {
  for (const u of L) {
    const liste = adresler(u);
    assert.ok(liste.length > 0, u.slug);
    for (const a of liste) {
      const h = new URL(a);
      assert.equal(h.protocol, 'https:', `${u.slug}: ${a}`);
      assert.ok(h.hostname.endsWith('.edu.tr'), `${u.slug}: ${a}`);
    }
  }
});

test('her okulda zorunlu alanlar dolu; kapsam ile yönerge tutarlı', () => {
  for (const u of L) {
    assert.ok(u.universite && u.kisaAd && u.sehir, u.slug);
    assert.match(u.kontrol, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(u.fakulteler.length >= 1, u.slug);
    assert.ok(u.surec.length >= 3, u.slug);
    assert.ok(u.kaynaklar.length >= 1, u.slug);
    assert.ok(['universite', 'fakulte', 'bolum'].includes(u.yonergeKapsami), u.slug);
    if (u.yonergeKapsami === 'bolum') assert.equal(u.yonerge, undefined, u.slug);
    else assert.ok(u.yonerge?.url, u.slug);
  }
});

test('yayımlanan metinde süresi geçmiş ya da çelişen dönem notu yok', () => {
  const metin = JSON.stringify(L);
  assert.ok(!metin.includes('Ulusal Staj Programı 2027 son başvuru'));
  assert.ok(!/bulunamadı/.test(L.map((u) => (u.notlar || []).join(' ')).join(' ')));
});

test('kariyer merkezi kartlarının tablosu veriyle aynı okulları taşıyor', () => {
  const ts = fs.readFileSync(new URL('../src/data/universiteStajSluglari.ts', import.meta.url), 'utf8');
  const tablo = Object.fromEntries([...ts.matchAll(/^\s*'([^']+)': '([a-z0-9-]+)',$/gm)].map((m) => [m[1], m[2]]));
  assert.deepEqual(tablo, Object.fromEntries(L.map((u) => [u.universite, u.slug])));
});

test('adres çözümü ve yollar', () => {
  assert.equal(universiteStajYolu('istanbul-teknik-universitesi'), '/universite-staj/istanbul-teknik-universitesi');
  assert.equal(universiteSlugCoz('/universite-staj/ege-universitesi'), 'ege-universitesi');
  assert.equal(universiteSlugCoz('/universite-staj'), null);
  assert.equal(universiteSlugCoz('/universite-staj/a/b'), null);
});

test('Türkçe ek, tarih ve şehir sırası', () => {
  assert.equal(bulunmaEki('İstanbul'), "İstanbul'daki");
  assert.equal(bulunmaEki('İzmir'), "İzmir'deki");
  assert.equal(bulunmaEki('Eskişehir'), "Eskişehir'deki");
  assert.equal(tarihYazisi('2026-12-27'), '27 Aralık 2026');
  const sehirler = sehirGruplari(L).map(([s]) => s);
  assert.deepEqual(sehirler.slice(0, 3), ['İstanbul', 'Ankara', 'İzmir']);
  assert.equal(sehirler.length, new Set(sehirler).size);
});

test('şehir sayfası olan okul kendi şehrine, olmayan genel listeye bağlanıyor', () => {
  const itu = L.find((u) => u.slug === 'istanbul-teknik-universitesi');
  const ktu = L.find((u) => u.slug === 'karadeniz-teknik-universitesi');
  assert.equal(sehirIlanYolu(itu), '/staj-ilanlari/istanbul');
  assert.equal(sehirIlanYolu(ktu), '/staj-ilanlari');
});

test('ön render metni başlıkları, kaynakları ve komşu okulları taşıyor', () => {
  const itu = L.find((u) => u.slug === 'istanbul-teknik-universitesi');
  const html = universiteHtml(itu, { ayniSehir: ayniSehirdekiler(itu, L), kariyerMerkezi: null });
  for (const b of [BOLUM_BASLIKLARI.yonerge, BOLUM_BASLIKLARI.fakulteler, BOLUM_BASLIKLARI.surec, BOLUM_BASLIKLARI.kaynaklar]) {
    assert.ok(html.includes(`<h2>${b}</h2>`), b);
  }
  for (const k of itu.kaynaklar) assert.ok(html.includes(k.url.replace(/&/g, '&amp;')), k.url);
  assert.ok(html.includes('/universite-staj/bogazici-universitesi'));
  assert.ok(!html.includes('/universite-staj/istanbul-teknik-universitesi"'));
  assert.ok(html.includes("İstanbul'daki diğer üniversiteler"));
  assert.ok(!html.includes('Kariyer merkezi:'));
  assert.ok(universiteHtml(itu, { kariyerMerkezi: 'https://ornek.edu.tr/' }).includes('Kariyer merkezi:'));
});

test('liste sayfası her okula bağlanıyor; başlık ve özet kısa adı ve tam adı taşıyor', () => {
  const html = universiteListesiHtml(L);
  for (const u of L) assert.ok(html.includes(`href="${universiteStajYolu(u.slug)}"`), u.slug);
  const odtu = L.find((u) => u.slug === 'orta-dogu-teknik-universitesi');
  assert.ok(universiteBasligi(odtu).startsWith('ODTÜ staj rehberi'));
  assert.ok(universiteOzeti(odtu).includes('Orta Doğu Teknik Üniversitesi'));
  assert.equal(UNIVERSITE_STAJ_YOLU, '/universite-staj');
});
