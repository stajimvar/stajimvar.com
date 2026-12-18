import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  ÖLÜ KAYNAK TEMİZLİĞİ (6 Aralık 2026): Kaynak Sağlığı'nda "hatalı" (25) ve
  "erişilemiyor" (19) görünen 44 kaynak yönetici onayıyla kapatıldı.
  Silinmedi: sources.json'da `enabled: false`, geçmiş tarama kayıtları duruyor.
  Aynı gün sonradan "hatalı" eşiğini geçen Atrya ve Lidl (Almanya) da
  yönetici onayıyla kapatıldı (46).
  17 Aralık 2026: ilanı kaynakta kalmayan P&G, Fugo Games, ALPLA, KLUUU ve
  WongDoody (Greenhouse panosu 404) yönetici onayıyla kapatıldı (51).
  19 Aralık 2026: astrazeneca-tr-jsonld yeniden açıldı — Workday 429'u
  yüzündendi, istekler artık site vekilinden gidiyor; üç ilan açık (50).
*/
const KAPALI = `dogrudan-airbus-fr adi-tr-official-jsonld astrazeneca-workday bayer-tr-jsonld dogrudan-dbs-bank-sg
diageo-workday hellmann-workday mastercard-tr-official-jsonld medtronic-tr-official-jsonld organon-global-official-jsonld
dogrudan-philips-nl puma-workday-de pwc-workday-tr dogrudan-roche-ch dogrudan-shell-nl signify-workday-tr dogrudan-thales-france-fr
dogrudan-unilever-uk-ireland-nl 2zero-join-de bat-official-jsonld dhl-official-jsonld dhl-jsonld-de ebay-jsonld-de fixfirst-join-de
goodjobgames-greenhouse gsk-official-jsonld hilti-official-jsonld hopneu-join-de hugoboss-jsonld-de get-incacom-join-de
inception-media-join-de klarablau-join-de lilly-official-jsonld melagence-join-de neckar-hub-join-de redbull-jsonld-de
roche-official-jsonld sanction-scanner-workable sap-jsonld-de sonypictures-jsonld-de ups-tr-official-jsonld veralto-official-jsonld
wegain-join-de atryaio-join-de lidl-jsonld-de
pg-official-jsonld fugo-games-official-jsonld alpla-tr-microdata kluuucom-join-de wongdoody-greenhouse-de`.split(/\s+/);

const kaynaklar = JSON.parse(readFileSync(new URL('../automation/sources.json', import.meta.url), 'utf8')).sources;

test('50 ölü kaynak kapalı ve silinmedi', () => {
  assert.equal(KAPALI.length, 50);
  const harita = new Map(kaynaklar.map((k) => [k.id, k]));
  for (const id of KAPALI) {
    assert.ok(harita.has(id), `${id} silinmemeli`);
    assert.equal(harita.get(id).enabled, false, id);
  }
});

test('kapatma yalnız bu 50 kaynakla sınırlı; kurucu şirket kaynağı yok', () => {
  const kapali = kaynaklar.filter((k) => k.enabled === false).map((k) => k.id).sort();
  assert.deepEqual(kapali, [...KAPALI].sort());
  for (const k of kaynaklar.filter((x) => x.enabled === false)) {
    assert.doesNotMatch(`${k.name} ${k.company_name ?? ''}`, /Modmere|Ogulsize|Modilce|StajımVar/i);
  }
});

test('kayıt defteri yeniden yazımı kapalı kaynağı açmıyor', () => {
  const py = readFileSync(new URL('../automation/dogrudan_sirketler.py', import.meta.url), 'utf8');
  assert.match(py, /get\("enabled"\) is False:\s*\n\s*yeni\["enabled"\] = False/);
});
