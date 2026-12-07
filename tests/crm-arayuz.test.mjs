import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
  ASAMALAR, IYS_DURUMLARI, UYGUNLUK, csvAyristir, iceAktarmaSatirlari, kisileriSuz, sirketleriSuz, sutunuEsle,
} from '../src/lib/crm.mjs';

/*
  CRM ARAYÜZÜ (20270221010000): içe aktarma ayrıştırması, süzgeçler,
  sunucu kodlarıyla etiketlerin örtüşmesi ve hukuki uyum dilinin
  korunması (garanti iddiası yok, gönderim yok, "yakında" yok).
*/

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
/* Yorumlar gerekçeyi anlatırken yasaklı sözcükleri anabiliyor; denetim koda. */
const kod = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const GOC = oku('supabase/migrations/20270221010000_crm_cekirdek_uyum.sql');
const CRM_EKRANLARI = readdirSync(new URL('../src/components/yonetim/', import.meta.url))
  .filter((f) => f.startsWith('Crm'))
  .map((f) => [f, kod(oku(`src/components/yonetim/${f}`))]);

test('CSV: Türkçe Excel ayracı, tırnak, BOM ve CRLF', () => {
  const t = csvAyristir('﻿Şirket adı;Web sitesi;Notlar\r\n"Ak; Yapı";akyapi.com;"Dedi ki ""merhaba"""\r\n\r\nBeta;beta.com.tr;\r\n');
  assert.deepEqual(t, [
    ['Şirket adı', 'Web sitesi', 'Notlar'],
    ['Ak; Yapı', 'akyapi.com', 'Dedi ki "merhaba"'],
    ['Beta', 'beta.com.tr', ''],
  ]);
  assert.deepEqual(csvAyristir('a,b\n1,"x\ny"'), [['a', 'b'], ['1', 'x\ny']]);
  assert.deepEqual(csvAyristir('   '), []);
});

test('sütun adları Türkçe ve İngilizce eşleşiyor; tanınmayan sütun ayrı listeleniyor', () => {
  assert.equal(sutunuEsle('Şirket Adı'), 'company_name');
  assert.equal(sutunuEsle('E-posta'), 'email');
  assert.equal(sutunuEsle('İK E-posta'), 'hr_email');
  assert.equal(sutunuEsle('ŞEHİR'), 'city');
  assert.equal(sutunuEsle('hr_email'), 'hr_email');
  assert.equal(sutunuEsle('Ciro'), null);
  const r = iceAktarmaSatirlari('company_name,website,Ciro\nAcme, acme.com ,5\n');
  assert.deepEqual(r.satirlar, [{ company_name: 'Acme', website: 'acme.com' }]);
  assert.deepEqual(r.eslesmeyen, ['Ciro']);
});

test('etiketler sunucudaki kodlarla örtüşüyor', () => {
  for (const [k] of ASAMALAR) assert.match(GOC, new RegExp(`'${k}'`), `aşama ${k} sunucuda olmalı`);
  assert.equal(ASAMALAR.length, 13);
  for (const [k] of IYS_DURUMLARI) assert.match(GOC, new RegExp(`'${k}'`));
  for (const k of Object.keys(UYGUNLUK)) assert.match(GOC, new RegExp(`'${k}'`), `uygunluk ${k} sunucuda olmalı`);
});

test('şirket ve kişi süzgeçleri', () => {
  const liste = [
    { ad: 'Örnek Lojistik', alanAdi: 'orneklojistik.com', asama: 'yeni', sektor: 'Lojistik', sehir: 'İzmir', arsiv: false, uygunluk: { durum: 'adres_yok' }, platform: null },
    { ad: 'Üye Yazılım', alanAdi: 'uye.com', asama: 'ilan_yayinladi', sektor: 'Yazılım', sehir: 'Ankara', arsiv: false, uygunluk: { durum: 'hukuki_kontrol_bekliyor' }, platform: { uyelik: '2026-01-01', aktifIlan: 2 } },
    { ad: 'Eski', alanAdi: null, asama: 'yeni', arsiv: true, uygunluk: { durum: 'adres_yok' }, platform: null },
  ];
  assert.deepEqual(sirketleriSuz(liste, {}).map((x) => x.ad), ['Örnek Lojistik', 'Üye Yazılım']);
  assert.deepEqual(sirketleriSuz(liste, { arsiv: true }).map((x) => x.ad), ['Eski']);
  assert.deepEqual(sirketleriSuz(liste, { arama: 'ornek' }).map((x) => x.ad), ['Örnek Lojistik']);
  assert.deepEqual(sirketleriSuz(liste, { arama: 'IZMIR' }).map((x) => x.ad), ['Örnek Lojistik']);
  assert.deepEqual(sirketleriSuz(liste, { platform: 'ilanli' }).map((x) => x.ad), ['Üye Yazılım']);
  assert.deepEqual(sirketleriSuz(liste, { platform: 'yok' }).map((x) => x.ad), ['Örnek Lojistik']);
  assert.deepEqual(sirketleriSuz(liste, { uygunluk: 'hukuki_kontrol_bekliyor' }).map((x) => x.ad), ['Üye Yazılım']);
  const kisiler = [
    { ad: 'Ayşe', sirket: 'A', eposta: 'a@a.com', epostaTuru: 'kisisel_is', uygunluk: { durum: 'onay_gerekli' } },
    { ad: 'Kariyer', sirket: 'B', eposta: 'kariyer@b.com', epostaTuru: 'kurumsal_genel', uygunluk: { durum: 'iys_bekliyor' } },
  ];
  assert.deepEqual(kisileriSuz(kisiler, { tur: 'kurumsal_genel' }).map((k) => k.ad), ['Kariyer']);
  assert.deepEqual(kisileriSuz(kisiler, { arama: 'ayse' }).map((k) => k.ad), ['Ayşe']);
});

test('CRM ekranları: garanti iddiası yok, e-posta gönderimi yok, "yakında" yok', () => {
  assert.ok(CRM_EKRANLARI.length >= 7, 'CRM ekranları okunabilmeli');
  const hepsi = CRM_EKRANLARI.map(([, s]) => s).join('\n');
  assert.match(oku('src/components/yonetim/CrmOrtak.tsx'), /garanti etmez/);
  assert.match(oku('src/components/yonetim/CrmOrtak.tsx'), /İYS ile bağlantı yoktur/);
  for (const [f, s] of CRM_EKRANLARI) {
    assert.doesNotMatch(s, /yakında/i, `${f}: "yakında" yazılmamalı`);
    assert.doesNotMatch(s, /api\.resend|resend\.com|gmail\.googleapis|eposta-tetik|functions\.invoke/i, `${f}: gönderim çağrısı olmamalı`);
    assert.doesNotMatch(s, /(yasal(ar)?|hukuken) uygun(dur)?\b|KVKK uyumlu/i, `${f}: uygunluk iddiası olmamalı`);
  }
  /* Genel bakışta ölçülmeyen e-posta sayıları yok. */
  assert.doesNotMatch(kod(oku('src/components/yonetim/CrmGenelBakisSayfasi.tsx')), /açılma oranı|tıklanma|gönderilen e-posta/i);
  assert.match(hepsi, /kapalı/);
});

test('CRM menüsü ve yolları bağlı; şirket detayı panelde açılıyor', () => {
  const kabuk = oku('src/components/yonetim/YonetimKabuk.tsx');
  const panel = oku('src/components/yonetim/YonetimPaneli.tsx');
  const app = oku('src/App.tsx');
  for (const k of ['crm', 'crmsirketler', 'crmkisiler', 'crmgorevler', 'crmaktar', 'crmuyum']) {
    assert.match(kabuk, new RegExp(`kimlik: '${k}'[^}]*grup: 'crm'`));
    assert.ok(panel.includes(`etkin === '${k}'`));
    assert.ok(app.includes(`'/yonetim/${k}'`));
  }
  assert.match(kabuk, /crm: 'Şirket Yönetimi \(CRM\)'/);
  assert.ok(app.includes(String.raw`yonetim\/crmsirketler\/[0-9a-f-]{36}(\/veri)?$/i.test(temizYol)`));
});

test('yoldanKimlik: /yonetim/crm ile /yonetim/crmsirketler karışmıyor', async () => {
  const panel = oku('src/components/yonetim/YonetimPaneli.tsx');
  /* Eşleşme "tam yol ya da yol + /" kuralıyla: önek tek başına yetmiyor. */
  assert.match(panel, /temiz === y \|\| temiz\.startsWith\(`\$\{y\}\/`\)/);
});
