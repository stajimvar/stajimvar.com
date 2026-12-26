import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AuthClient } from '@supabase/supabase-js';

/*
  Siteden çıkmak telefon uygulamasındaki oturumu kapatmasın (26 Aralık 2026,
  kullanıcı kararı). auth.ts import.meta.env istediği için kaynak okunuyor;
  dayandığı kütüphane davranışı gerçek auth-js ile sınanıyor.
*/
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('çıkış yalnız bu cihaz; oturum duruyorsa "çıkış yapıldı" denmiyor', () => {
  const a = oku('src/lib/auth.ts');
  assert.match(a, /auth\.signOut\(\{ scope: 'local' \}\)/);
  assert.doesNotMatch(a, /auth\.signOut\(\)/);
  assert.match(a, /if \(data\.session \|\| okumaHatasi\) fail\(error\.message\);/);
  assert.match(oku('src/App.tsx'), /await signOut\(\);\s+\} catch \{[\s\S]{0,250}showToast\('Çıkış yapılamadı[^']*'\);\s+return;/);
});

test('gerçek auth-js: çevrimdışı yerel çıkış oturumu siliyor, sonraki okuma hatasız boş', async () => {
  const depo = new Map([
    ['k', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Math.floor(Date.now() / 1000) + 3000, user: { id: 'u' } })],
  ]);
  const auth = new AuthClient({
    url: 'https://sahte.supabase.co/auth/v1',
    storageKey: 'k',
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storage: { getItem: (k) => depo.get(k) ?? null, setItem: (k, v) => void depo.set(k, v), removeItem: (k) => void depo.delete(k) },
    fetch: async () => {
      throw new TypeError('fetch failed');
    },
  });
  const { error } = await auth.signOut({ scope: 'local' });
  assert.ok(error);
  assert.equal(depo.has('k'), false);
  const { data, error: okuma } = await auth.getSession();
  assert.deepEqual([data.session, okuma], [null, null]);
});
