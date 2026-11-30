import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOLUM_ADLARI } from '../src/data/bolum-adlari.mjs';

/*
  HAFİF BÖLÜM LİSTESİ (30 Kasım 2026): ana sayfa formu bölüm metinlerini
  (`bolumler.ts`, ~190 KB) ana pakete sokmasın diye ayrı liste. İki liste
  ayrışırsa formdaki bölüm sayfadaki bölümle eşleşmez.
*/
test('bolum-adlari.mjs, bolumler.ts ile birebir aynı (slug ve ad)', () => {
  const kaynak = fs.readFileSync('src/data/bolumler.ts', 'utf8');
  const ciftler = [...kaynak.matchAll(/^\s+slug: '([^']+)',\s*\n\s+ad: '([^']+)'/gm)].map((m) => [m[1], m[2]]);
  assert.ok(ciftler.length >= 42);
  assert.deepEqual(BOLUM_ADLARI, ciftler);
});

test('ana pakete giren bileşenler ağır veriyi statik içe aktarmıyor', () => {
  const app = fs.readFileSync('src/App.tsx', 'utf8');
  assert.doesNotMatch(app, /^import \{ SirketAgim \} from/m);
  assert.match(app, /const SirketAgim = React\.lazy\(/);
  assert.doesNotMatch(fs.readFileSync('src/components/AnaSayfaArama.tsx', 'utf8'), /from '\.\.\/data\/bolumler'/);
});
