import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kacis, rozetKodu, rozetSlugu, rozetSvg } from '../src/lib/isveren-rozeti.mjs';
import { kisalt, stajyerIzleri } from '../src/lib/stajyerlerimiz.mjs';

test('rozet adresi: yalnız <slug>.svg', () => {
  assert.equal(rozetSlugu('modmere-238ba4.svg'), 'modmere-238ba4');
  assert.equal(rozetSlugu('stajimvar.svg'), 'stajimvar');
  assert.equal(rozetSlugu('modmere-238ba4'), null, 'uzantısız');
  assert.equal(rozetSlugu('Modmere.svg'), null, 'büyük harf');
  assert.equal(rozetSlugu('a--b.svg'), null, 'çift tire');
  assert.equal(rozetSlugu('a/b.svg'), null);
  assert.equal(rozetSlugu('%27.svg'), null);
  assert.equal(rozetSlugu('.svg'), null);
  assert.equal(rozetSlugu(undefined), null);
  assert.equal(rozetSlugu(`${'a'.repeat(121)}.svg`), null, 'çok uzun');
});

test('rozet SVG: şirket adı kaçışlı, betik yok', () => {
  const svg = rozetSvg('A&B <script>alert(1)</script> "Ltd"');
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(!svg.includes('<script'));
  assert.ok(svg.includes('A&amp;B &lt;script&gt;'));
  assert.ok(svg.includes('Doğrulanmış işveren'));
  assert.ok(!/href=|on[a-z]+=/.test(svg), 'bağlantı ya da olay özniteliği yok');
});

test('gömme kodu: şirket sayfasına bağlantı ve rozet görseli', () => {
  const kod = rozetKodu({ slug: 'modmere-238ba4', ad: 'Modmere "X"' });
  assert.ok(kod.includes('href="https://stajimvar.com/sirket/modmere-238ba4"'));
  assert.ok(kod.includes('src="https://stajimvar.com/rozet/modmere-238ba4.svg"'));
  assert.ok(kod.includes('alt="Modmere &quot;X&quot;: StajımVar&#39;da doğrulanmış işveren"'));
  assert.ok(kod.includes('rel="noopener"'));
  assert.equal(kacis(`<'&">`), '&lt;&#39;&amp;&quot;&gt;');
});

test('kenar işlevi yalnız anonim anahtarla okuyor ve doğrulamayı soruyor', () => {
  const kaynak = readFileSync(new URL('../functions/rozet/[ad].ts', import.meta.url), 'utf8');
  assert.ok(!kaynak.includes('SERVICE_ROLE'), 'servis anahtarı yok');
  assert.ok(kaynak.includes('select=name,verified'));
  assert.ok(kaynak.includes("satir.verified !== true"));
});

const d = (o) => ({ id: o.id, iliski: 'eski_stajyer', pozisyon: null, yil: null, puan: 4, baslik: 'Güzel bir staj', metin: 'x'.repeat(40), surec: null, tarih: '2026-12-01', ...o });

test('stajyer izleri: mülakat deneyimi yok, şu anki stajyer önce, sonra yıl', () => {
  const s = stajyerIzleri([
    d({ id: 'm', iliski: 'mulakat' }),
    d({ id: 'e1', yil: 2024 }),
    d({ id: 'e2', yil: 2026, pozisyon: ' Tasarım stajyeri ' }),
    d({ id: 's', iliski: 'stajyer', yil: 2025 }),
  ]);
  assert.equal(s.toplam, 3);
  assert.deepEqual(s.izler.map((i) => i.id), ['s', 'e2', 'e1']);
  assert.equal(s.izler[1].pozisyon, 'Tasarım stajyeri');
  assert.equal(s.izler[0].durum, 'Şu an stajyer');
  assert.equal(s.izler[2].pozisyon, null);
});

test('stajyer izleri: boş ve bozuk girdi', () => {
  assert.deepEqual(stajyerIzleri([]), { toplam: 0, izler: [] });
  assert.deepEqual(stajyerIzleri(null), { toplam: 0, izler: [] });
  assert.equal(stajyerIzleri([d({ id: 'a', baslik: '  ' })]).toplam, 0);
});

test('stajyer izleri: en çok dört, toplam hepsini sayıyor', () => {
  const s = stajyerIzleri(Array.from({ length: 6 }, (_, i) => d({ id: String(i) })));
  assert.equal(s.toplam, 6);
  assert.equal(s.izler.length, 4);
});

test('kısaltma kelime ortasında kesmiyor', () => {
  const metin = 'Staj boyunca ürün ekibiyle kullanıcı araştırması yaptım ve tasarım sistemine katkı verdim. '.repeat(3);
  const k = kisalt(metin, 80);
  assert.ok(k.endsWith('…'));
  assert.ok(k.length <= 81);
  assert.ok(metin.startsWith(k.slice(0, -1)));
  assert.equal(kisalt('kısa metin'), 'kısa metin');
});
