import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const KOK = path.resolve(import.meta.dirname, '..');
const GOC = readFileSync(path.join(KOK, 'supabase/migrations/20270403010000_yeni_ilan_logolari_25_aralik.sql'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

test('12 kurum: yalnız boş logo yazılıyor ve her dosya yayında', () => {
  const satirlar = GOC.split(/;\s*/).filter((s) => s.trim());
  assert.equal(satirlar.length, 12);
  for (const s of satirlar) {
    const [, dosya] = s.match(/^\s*update public\.companies set logo_url = 'https:\/\/stajimvar\.com\/isveren-logolari\/([a-z0-9-]+\.png)'\s+where slug = '[a-z0-9-]+' and nullif\(btrim\(logo_url\), ''\) is null$/) ?? [];
    assert.ok(dosya, s);
    assert.ok(existsSync(path.join(KOK, 'public', 'isveren-logolari', dosya)), dosya);
  }
});
