/*
  KAMPÜS ELÇİLERİ (28 Aralık 2026) — /kampus-elcisi

  Kilitler: kod biçimi (karışan harf yok), ?elci= yakalama ve 30 gün,
  ön render metni bileşenle aynı kaynaktan, göçte sayma kuralları ve
  yetki sınırları, rotalar.
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ELCI_YOLU,
  ELCI_BOLUMLERI,
  elciKoduTemizle,
  elciKoduYakala,
  bekleyenElciKodu,
  elciKoduBitti,
  elciBaglantisi,
  elciHtml,
} from '../src/lib/kampus-elcisi.mjs';

const oku = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const depo = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

test('kod biçimi: 6 karakter, I O 0 1 yok, küçük harf büyütülüyor', () => {
  assert.equal(elciKoduTemizle(' ab3kq9 '), 'AB3KQ9');
  for (const k of ['AB0KQ9', 'ABIKQ9', 'ABOKQ9', 'AB1KQ9', 'ABC', 'ABCDEFG', '', null]) assert.equal(elciKoduTemizle(k), null);
  assert.equal(elciBaglantisi('AB3KQ9'), 'https://stajimvar.com/?elci=AB3KQ9');
});

test('yakalama: adresten saklanıyor, 30 gün sonra siliniyor', () => {
  const d = depo();
  const t0 = Date.parse('2026-12-28T00:00:00Z');
  assert.equal(elciKoduYakala('?utm=x&elci=ab3kq9', d, t0), 'AB3KQ9');
  assert.equal(bekleyenElciKodu(d, t0 + 29 * 86400000), 'AB3KQ9');
  assert.equal(bekleyenElciKodu(d, t0 + 31 * 86400000), null);
  assert.equal(bekleyenElciKodu(d, t0), null, 'süresi dolan silindi');
  assert.equal(elciKoduYakala('?elci=<script>', d, t0), null);
  assert.equal(elciKoduBitti('kaydedildi'), true);
  assert.equal(elciKoduBitti(undefined), false);
});

test('ön render metni bileşenle aynı kaynaktan; form yalnız istemcide', () => {
  const h = elciHtml();
  for (const b of ELCI_BOLUMLERI) assert.ok(h.includes(b.baslik.replace('’', '’')), b.baslik);
  assert.doesNotMatch(h, /<form/);
  const r = oku('scripts/onrender.mjs');
  assert.match(r, /\[ELCI_YOLU, ELCI_BASLIGI, ELCI_OZETI, ELCI_H1\]/);
  assert.match(r, /\[ELCI_YOLU\]: elciHtml\(\)/);
  assert.match(oku('src/components/KampusElcisi.tsx'), /ELCI_BOLUMLERI\.map/);
});

test('göç: sayma kuralları ve yetki sınırları', () => {
  const g = oku('supabase/migrations/20270409010000_kampus_elcileri.sql');
  assert.match(g, /status = 'kabul'/);
  assert.match(g, /if basvuru\.user_id = uid then\s+return 'kendi'/);
  assert.match(g, /interval '14 days'/);
  assert.match(g, /davet_edilen uuid primary key/);
  assert.match(g, /revoke update, delete on public\.kampus_elci_basvurulari from authenticated/);
  assert.match(g, /revoke all on public\.kampus_elci_davetleri from anon, authenticated/);
  assert.match(g, /and status = 'bekliyor'\s+and davet_kodu is null/);
  for (const f of ['kampus_elci_basvurusunu_karara_bagla', 'kampus_elci_listesi']) {
    const govde = g.slice(g.indexOf(`function public.${f}`));
    assert.match(govde.slice(0, 1200), /if not public\.is_admin\(\) then/, f);
  }
  assert.match(g, /'\^\[A-HJ-NP-Z2-9\]\{6\}\$'/);
  assert.match(g, /ABCDEFGHJKLMNPQRSTUVWXYZ23456789/);
});

test('rotalar ve bağlantılar', () => {
  const a = oku('src/App.tsx');
  assert.match(a, /temizYol === ELCI_YOLU/);
  assert.match(a, /temizYol === '\/yonetim\/kampus-elcileri'/);
  assert.match(a, /elciKoduYakala\(window\.location\.search/);
  assert.equal(ELCI_YOLU, '/kampus-elcisi');
  assert.match(oku('src/lib/alt-bilgi-baglantilari.mjs'), /href: "\/kampus-elcisi"/);
  assert.match(oku('src/components/yonetim/YonetimPaneli.tsx'), /kampuselci: `\$\{YOL_ONEKI\}\/kampus-elcileri`/);
});
