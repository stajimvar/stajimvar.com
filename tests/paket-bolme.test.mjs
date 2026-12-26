import test from 'node:test';
import assert from 'node:assert/strict';
import { parcaHaritasi, kutuphaneParcasi } from '../src/lib/paket-bolme.mjs';

/*
  PAKET BÖLME (19 Aralık 2026): giriş dosyasının statik bağımlılıkları
  "cekirdek"e, dinamik içe aktarma yapanlar ve onlara ulaşanlar girişte,
  kütüphaneler kendi parçasında. Çekirdek girişi içe aktarmamalı (döngü).
*/
const grafik = {
  '/k/index.html': { importedIds: ['/k/src/main.tsx'], dynamicallyImportedIds: [] },
  '/k/src/main.tsx': { importedIds: ['/k/src/App.tsx', '/k/node_modules/react-dom/index.js'], dynamicallyImportedIds: [] },
  '/k/src/App.tsx': { importedIds: ['/k/src/lib/a.ts', '/k/node_modules/react/index.js', '/k/node_modules/lucide-react/dist/esm/lucide-react.js'], dynamicallyImportedIds: ['/k/src/components/Tembel.tsx'] },
  '/k/src/lib/a.ts': { importedIds: ['/k/src/lib/b.ts', '/k/node_modules/@supabase/supabase-js/index.js'], dynamicallyImportedIds: [] },
  '/k/src/lib/b.ts': { importedIds: [], dynamicallyImportedIds: [] },
  '/k/src/lib/konfeti.ts': { importedIds: [], dynamicallyImportedIds: ['/k/node_modules/canvas-confetti/index.js'] },
  '/k/node_modules/react/index.js': { importedIds: ['\0commonjsHelpers.js'], dynamicallyImportedIds: [] },
  '/k/node_modules/react-dom/index.js': { importedIds: ['/k/node_modules/react/index.js', '/k/node_modules/scheduler/index.js'], dynamicallyImportedIds: [] },
  '/k/node_modules/scheduler/index.js': { importedIds: [], dynamicallyImportedIds: [] },
  '\0commonjsHelpers.js': { importedIds: [], dynamicallyImportedIds: [] },
  '/k/node_modules/@supabase/supabase-js/index.js': { importedIds: ['/k/node_modules/tslib/tslib.js', '\0commonjsHelpers.js'], dynamicallyImportedIds: [] },
  '/k/node_modules/tslib/tslib.js': { importedIds: [], dynamicallyImportedIds: [] },
  '/k/node_modules/lucide-react/dist/esm/lucide-react.js': { importedIds: ['/k/node_modules/lucide-react/dist/esm/icons/x.js'], dynamicallyImportedIds: [] },
  '/k/node_modules/lucide-react/dist/esm/icons/x.js': { importedIds: ['/k/node_modules/react/index.js'], dynamicallyImportedIds: [] },
};
const bilgi = (id) => grafik[id] ?? null;

test('statik bağımlılık çekirdekte, dinamik içe aktaran girişte, kütüphaneler kendi parçasında', () => {
  const h = parcaHaritasi('/k/index.html', bilgi);
  assert.equal(h.get('/k/src/lib/a.ts'), 'cekirdek');
  assert.equal(h.get('/k/src/lib/b.ts'), 'cekirdek');
  assert.equal(h.get('/k/src/App.tsx'), undefined, 'React.lazy taşıyan App girişte kalmalı');
  assert.equal(h.get('/k/src/main.tsx'), undefined, 'App’e ulaşan main girişte kalmalı');
  assert.equal(h.get('/k/node_modules/react/index.js'), 'react');
  assert.equal(h.get('/k/node_modules/scheduler/index.js'), 'react');
  assert.equal(h.get('\0commonjsHelpers.js'), 'react', 'react’in yardımcısı react’le gitmeli (döngü olmasın)');
  assert.equal(h.get('/k/node_modules/@supabase/supabase-js/index.js'), 'supabase');
  assert.equal(h.get('/k/node_modules/tslib/tslib.js'), 'supabase');
  assert.equal(h.get('/k/node_modules/lucide-react/dist/esm/icons/x.js'), 'ikonlar');
});

test('çekirdek hiçbir zaman girişte kalan bir modülü içe aktarmıyor', () => {
  const h = parcaHaritasi('/k/index.html', bilgi);
  for (const [id, parca] of h) {
    if (parca !== 'cekirdek') continue;
    for (const i of grafik[id].importedIds) {
      assert.notEqual(h.get(i), undefined, `${id} → ${i} girişte kalıyor`);
    }
  }
});

test('kütüphane eşleştirmesi', () => {
  assert.equal(kutuphaneParcasi('/x/node_modules/react-dom/client.js'), 'react');
  assert.equal(kutuphaneParcasi('C:\\x\\node_modules\\@supabase\\auth-js\\a.js'), 'supabase');
  assert.equal(kutuphaneParcasi('/x/src/App.tsx'), null);
});
