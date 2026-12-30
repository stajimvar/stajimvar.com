import { UYE_GIRISI_ACIK, YENI_UYELIK_ACIK } from '../src/lib/acik-site.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

/*
  ANA SAYFA "PROFİLİNİ TAMAMLA" KARTI (21 Aralık 2026, kullanıcı kararı)

  Kart yalnız profil eksikken çiziliyor. %100'de tebrik, boş kutu ya da
  boş `order-2` sarmalayıcısı kalmıyor: telefonda tek sütunda, geniş
  ekranda aside'ın lg:gap-3 aralığında boş bir öğe yine boşluk açardı.
  Fotoğraf durumu okunmadan (null) kart çizilmiyor — `false` saymak %100
  profile kartı bir an gösterip kaldırıyordu.

  Kaynakta düzenli ifade aramak yerine gerçek bileşen
  `renderToStaticMarkup` ile çiziliyor; kalıp
  tests/rehber-hizli-cevap-baglantisi.test.mjs ile aynı (mutlak yol,
  bağımlılıklar dışarıda).
*/

const KOK = path.resolve(import.meta.dirname, '..');

async function ciziciyiKur() {
  const giris = path.join(KOK, 'node_modules', '.cache', 'anasayfa-profil-karti-giris.tsx');
  const cikti = path.join(KOK, 'node_modules', '.cache', 'anasayfa-profil-karti-giris.mjs');
  fs.mkdirSync(path.dirname(giris), { recursive: true });
  const kaynak = (goreli) => JSON.stringify(path.join(KOK, goreli).replace(/\\/g, '/'));
  fs.writeFileSync(
    giris,
    [
      "import React from 'react';",
      "import { renderToStaticMarkup } from 'react-dom/server';",
      `import { KarsilamaKutusu } from ${kaynak('src/components/anasayfa/AnaSayfaVitrini.tsx')};`,
      'const bos = () => {};',
      'export const ciz = (ogrenci, fotografVar) =>',
      '  renderToStaticMarkup(React.createElement(KarsilamaKutusu, {',
      '    ogrenci, fotografVar, tik: () => bos, onGirisYap: bos, onKayitOl: bos,',
      '  }));',
      '',
    ].join('\n')
  );
  const esbuild = await import('esbuild');
  await (esbuild.build || esbuild.default.build)({
    entryPoints: [giris],
    outfile: cikti,
    bundle: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    logLevel: 'silent',
    packages: 'external',
    /*
      Vitrin modülü sorgu katmanını (lib/supabase) içe aktarıyor; o modül
      yüklenirken ortam değişkeni yoksa fırlatıyor. Çizimde hiçbir istek
      atılmıyor — adres yalnız modülün yüklenebilmesi için, erişilmez bir yerel uç.
    */
    define: {
      'import.meta.env': JSON.stringify({
        VITE_SUPABASE_URL: 'http://127.0.0.1:9',
        VITE_SUPABASE_ANON_KEY: 'test',
      }),
    },
  });
  return import(url.pathToFileURL(cikti).href + `?t=${Date.now()}`);
}

/* cv-hazirlik'in sekiz zorunlu adımının hepsi dolu (fotoğraf ayrıca). */
const TAM = {
  fullName: 'Ayşe Kaya',
  city: 'İstanbul',
  phone: '05550000000',
  email: 'ayse@example.com',
  bio: 'Merhaba',
  university: 'Boğaziçi Üniversitesi',
  department: 'Bilgisayar Mühendisliği',
  educationLevel: 'Lisans',
  educationStartYear: 2024,
  educationOngoing: true,
  languages: [{ language: 'İngilizce', level: 'B2' }],
};

const { ciz } = await ciziciyiKur();

test('profil eksikken kart görünür: yüzde, açıklama ve "Profilini Gör" (/cv)', () => {
  const html = ciz({ ...TAM, bio: '' }, true);
  assert.match(html, /Profilini Tamamla<\/h2>/);
  assert.match(html, /Profilin yüzde 88 dolu/);
  assert.match(html, /Daha fazla fırsat için profilini eksiksiz doldur\./);
  assert.match(html, /<a href="\/cv"[^>]*>Profilini Gör/);
  /* Telefonda öne çıkan ilanların altı (order-5). */
  assert.match(html, /class="order-5 min-w-0 lg:order-none"/);
  /* Onay işareti kalktı: kart %100'de zaten çizilmiyor. */
  assert.doesNotMatch(html, /tamamlandı/);
});

test('tek satır: halka → ayraç → metin → yuvarlak düğme; süs çizimi yok', () => {
  const html = ciz({ ...TAM, bio: '' }, true);
  const halka = html.indexOf('Profilin yüzde');
  const ayrac = html.indexOf('h-10 w-px');
  const baslik = html.indexOf('Profilini Tamamla');
  const dugme = html.indexOf('href="/cv"');
  assert.ok(halka > -1 && halka < ayrac && ayrac < baslik && baslik < dugme, `${halka} ${ayrac} ${baslik} ${dugme}`);
  assert.match(html, /<section class="flex items-center/);
  assert.match(html, /rounded-full bg-blue-600/);
  assert.doesNotMatch(html, /<picture|profil-tamam/);
});

test('%100 profilde hiçbir şey çizilmez: kart, tebrik, sarmalayıcı yok', () => {
  assert.equal(ciz(TAM, true), '');
});

test('bilgi silinip oran düşerse kart geri gelir (kalıcı kapatma yok)', () => {
  assert.equal(ciz(TAM, true), '');
  assert.match(ciz({ ...TAM, phone: '' }, true), /Profilini Gör/);
  assert.match(ciz(TAM, false), /Profilin yüzde 88 dolu/);
});

test('fotoğraf durumu okunmadan (null) kart çizilmez — yanıp sönme yok', () => {
  assert.equal(ciz(TAM, null), '');
  assert.equal(ciz({ ...TAM, bio: '' }, null), '');
});

test('misafirde "StajımVar\'a hoş geldin" kutusu aynen kalır', () => {
  for (const foto of [true, false, null]) {
    const html = ciz(null, foto);
    assert.match(html, /StajımVar&#x27;a hoş geldin|StajımVar'a hoş geldin/);
    /* Yeni üyelik kapalıyken kayıt düğmesi yok (lib/acik-site). */
    assert.equal(/>Kayıt Ol</.test(html), YENI_UYELIK_ACIK);
    assert.equal(/>Giriş Yap</.test(html), UYE_GIRISI_ACIK);
    assert.match(html, /class="order-5 min-w-0 lg:order-none"/);
    assert.doesNotMatch(html, /Profilini Tamamla/);
  }
});

test('vitrine giden fotografVar: yol okunmadan ve eski avatarUrl yokken null', () => {
  const app = fs.readFileSync(path.join(KOK, 'src/App.tsx'), 'utf8');
  assert.ok(
    app.includes(
      'fotografVar={sosyalAvatarYolu === undefined && !activeStudent?.avatarUrl ? null : Boolean(sosyalAvatarYolu || activeStudent?.avatarUrl)}'
    )
  );
  /* Vitrinin dışındaki yüzeyler eski davranışta. */
  assert.ok(app.includes('fotografVar={sosyalAvatarYolu === undefined || Boolean(sosyalAvatarYolu || activeStudent?.avatarUrl)}'));
});
