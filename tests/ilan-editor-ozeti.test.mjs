import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

import {
  EDITOR_OZETI_NOTU,
  ILAN_REHBERLERI,
  bilgiKutusu,
  editorOzeti,
  editorOzetiHtml,
  ilanReklamUygun,
} from '../src/lib/ilan-editor-ozeti.mjs';
import { ILAN_SECIMI, OZET_SECIMI, ilanGorunurGovde, ilanJobPosting, ozetleriBagla } from '../src/lib/seo/ilan-sayfasi.mjs';

/*
  STAJIMVAR ÖZETİ, BİLGİ KUTUSU VE İLANDA REKLAM (21 Aralık 2026)

  Kullanıcı kararı: her ilana StajımVar'ın kendi özeti ve bilgi kutusu;
  şirket metni katlanıp kaynağa bağlanıyor; reklam yalnız özeti olan
  ilanda. Göç 20270331010000 PGlite'ta da çalıştırılıyor.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const OZET =
  'Baykar, İstanbul’daki tesislerinde 2027 yaz dönemi için insansız hava aracı üretim hattında çalışacak stajyer arıyor. ' +
  'Stajyer montaj, kablolama ve test süreçlerinde mühendislerin yanında görev alıyor.\n\n' +
  'İlan makine ve elektrik-elektronik bölümlerinden öğrencilere açık; ücret ve zorunlu staj kabulü ilanda yazmıyor.';

const satir = (ek = {}) => ({
  id: '11111111-2222-4333-8444-555555555555',
  title: 'Üretim Stajyeri',
  description: 'Şirketin kendi ilan metni. '.repeat(30),
  city: 'İstanbul',
  country_code: 'TR',
  application_method: 'external',
  apply_url: 'https://kariyer.ornek.invalid/ilan/1',
  source_url: 'https://kariyer.ornek.invalid/ilan/1',
  posted_at: '2026-12-11',
  responsibilities: [],
  required_skills: [],
  companies: { name: 'Örnek', slug: 'ornek' },
  ilan_ozetleri: {
    ozet: OZET,
    bolumler: ['makine-muhendisligi', 'olmayan-bolum', 'elektrik-elektronik-muhendisligi'],
    ucret: null,
    zorunlu_staj: null,
    son_basvuru: null,
    rehber: 'zorunlu-staj-rehberi',
  },
  ...ek,
});

const konum = (c) => c;

test('özet normalize: paragraflar, bilinen bölüm, rehber; bilinmeyen slug düşüyor', () => {
  const o = editorOzeti(satir());
  assert.equal(o.paragraflar.length, 2);
  assert.deepEqual(o.bolumler.map((b) => b.yol), ['/bolum/makine-muhendisligi', '/bolum/elektrik-elektronik-muhendisligi']);
  assert.deepEqual(o.rehber, { yol: '/rehber/zorunlu-staj-rehberi', ad: 'Zorunlu staj rehberi' });
  /* PostgREST eski biçimi: dizi. İstemci biçimi: editorOzeti. */
  assert.ok(editorOzeti({ ilan_ozetleri: [satir().ilan_ozetleri] }));
  assert.ok(editorOzeti({ editorOzeti: satir().ilan_ozetleri }));
});

test('özet yok ya da çok kısa: null (geçersiz özet ziyaretçiye zaten dönmüyor)', () => {
  assert.equal(editorOzeti(satir({ ilan_ozetleri: null })), null);
  assert.equal(editorOzeti(satir({ ilan_ozetleri: [] })), null);
  assert.equal(editorOzeti(satir({ ilan_ozetleri: { ozet: 'kısa' } })), null);
});

test('bilgi kutusu: yazmayan alan "ilanda yazmıyor", tahmin yok', () => {
  const k = bilgiKutusu(satir(), editorOzeti(satir()), { sehir: 'İstanbul' });
  const d = Object.fromEntries(k.map((x) => [x.etiket, x]));
  assert.equal(d['Son başvuru'].deger, 'ilanda yazmıyor');
  assert.equal(d['Şehir'].deger, 'İstanbul');
  assert.equal(d['Ücret'].deger, 'ilanda yazmıyor');
  assert.equal(d['Zorunlu staj'].deger, 'ilanda yazmıyor');
  assert.equal(d['Bölüm'].baglantilar.length, 2);
  assert.equal(d['İlgili rehber'].baglantilar[0].yol, '/rehber/zorunlu-staj-rehberi');
});

test('bilgi kutusu: ilanın kendi alanı önce, sonra editörün metinde okuduğu', () => {
  const ilan = satir({ application_deadline: '2027-01-15', is_paid: true });
  ilan.ilan_ozetleri = { ...ilan.ilan_ozetleri, son_basvuru: '2027-02-01', ucret: 'ucretsiz', zorunlu_staj: 'uygun' };
  const d = Object.fromEntries(bilgiKutusu(ilan, editorOzeti(ilan)).map((x) => [x.etiket, x.deger]));
  assert.equal(d['Son başvuru'], '15 Ocak 2027');
  assert.equal(d['Ücret'], 'Ücretli');
  assert.equal(d['Zorunlu staj'], 'Uygun (ilanda yazıyor)');
  const yalnizEditor = satir();
  yalnizEditor.ilan_ozetleri = { ...yalnizEditor.ilan_ozetleri, son_basvuru: '2027-02-01', rehber: null };
  const d2 = Object.fromEntries(bilgiKutusu(yalnizEditor, editorOzeti(yalnizEditor)).map((x) => [x.etiket, x.deger]));
  assert.equal(d2['Son başvuru'], '1 Şubat 2027');
  assert.equal('İlgili rehber' in d2, false, 'rehber yoksa satır yok');
});

test('ilk HTML: özet şirket metninin ÜSTÜNDE, şirket metni katlı ve kaynağa bağlı, metin kaçışlı', () => {
  const ilan = satir();
  ilan.ilan_ozetleri = { ...ilan.ilan_ozetleri, ozet: `${OZET} <script>alert(1)</script>` };
  const html = ilanGorunurGovde(ilan, konum, Date.parse('2026-12-21'));
  const ozetYeri = html.indexOf('StajımVar özeti');
  const sirketYeri = html.indexOf('Şirketin ilan metni');
  assert.ok(ozetYeri > 0 && sirketYeri > ozetYeri);
  assert.match(html, /<details><summary>Metnin tamamını göster<\/summary><p>Şirketin kendi ilan metni\./);
  assert.match(html, /kariyer\.ornek\.invalid adresindeki ilandan alındı/);
  assert.match(html, /<a href="https:\/\/kariyer\.ornek\.invalid\/ilan\/1" rel="nofollow noopener" target="_blank">Şirketin ilanını aç<\/a>/);
  assert.match(html, /<a href="\/bolum\/makine-muhendisligi">Makine Mühendisliği<\/a>/);
  assert.ok(html.includes(EDITOR_OZETI_NOTU));
  assert.doesNotMatch(html, /<script/i);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), 'özet metni kaçışlı yazılıyor');
  assert.doesNotMatch(html, /İlan özeti/, 'kalıp özet editör özetiyle birlikte çizilmiyor');
  /* Şirket metni silinmedi: JobPosting açıklaması sayfada duruyor. */
  assert.match(ilanJobPosting(ilan, konum, Date.parse('2026-12-21')).veri.description, /Şirketin kendi ilan metni/);
});

test('özeti olmayan ilan eskisi gibi: "İlan açıklaması", katlama yok', () => {
  const html = ilanGorunurGovde(satir({ ilan_ozetleri: null }), konum, Date.parse('2026-12-21'));
  assert.match(html, /<h2>İlan açıklaması<\/h2>/);
  assert.doesNotMatch(html, /StajımVar özeti|<details>/);
  assert.equal(editorOzetiHtml(satir(), null), '');
});

test('reklam kuralı: özet var + ince değil + süresi geçmemiş', () => {
  assert.equal(ilanReklamUygun(satir()), true);
  assert.equal(ilanReklamUygun(satir({ ilan_ozetleri: null })), false);
  assert.equal(ilanReklamUygun(satir(), { ince: true }), false);
  assert.equal(ilanReklamUygun(satir(), { suresiGecti: true }), false);
});

test('özet ilan sorgusuna gömülmüyor, ayrı ve zorunsuz okunuyor (kenar + ön render + istemci)', () => {
  assert.doesNotMatch(ILAN_SECIMI, /ilan_ozetleri/, 'gömülü okuma tablo yokken ilan sorgusunu 400 yapıyordu');
  assert.match(ILAN_SECIMI, /source_url/);
  assert.equal(OZET_SECIMI, 'listing_id,ozet,bolumler,ucret,zorunlu_staj,son_basvuru,rehber,yazildi_at');
  const kenar = oku('src/lib/seo/kenar-ilan.mjs');
  assert.match(kenar, /async function ozetGetir[\s\S]*?catch \{\s*return \[\];/);
  const onRender = oku('scripts/onrender.mjs');
  assert.match(onRender, /ozetleriBagla\(ilanlar, await ozetleriGetir\(\)\)/);
  assert.match(onRender, /async function ozetleriGetir[\s\S]*?catch \(hata\) \{[\s\S]*?return \[\];/);
  const istemci = oku('src/lib/queries/index.ts');
  assert.match(istemci, /\.from\('ilan_ozetleri' as never\)/);
  assert.match(istemci, /ilan_ozetleri: ozet\.error \? null/);
});

test('ozetleriBagla: eşleşen özeti bağlıyor, olmayana null', () => {
  const ilanlar = [{ id: 'a' }, { id: 'b' }];
  ozetleriBagla(ilanlar, [{ listing_id: 'a', ozet: 'x' }]);
  assert.equal(ilanlar[0].ilan_ozetleri.ozet, 'x');
  assert.equal(ilanlar[1].ilan_ozetleri, null);
  ozetleriBagla(ilanlar, null);
  assert.equal(ilanlar[0].ilan_ozetleri, null);
});

test('ilan sayfası reklamı yalnız ilanReklamUygun ile çiziyor', () => {
  const s = oku('src/components/ListingPage.tsx');
  assert.match(s, /\{reklamUygun && <GoogleAdBanner format="in-feed" \/>\}/);
  assert.match(s, /ilanReklamUygun\(listing,/);
  assert.equal((s.match(/<GoogleAdBanner/g) || []).length, 1);
});

test('rehber listesindeki her başlık rehberdeki başlıkla aynı', () => {
  const metin = [oku('src/data/rehberler.tsx'), ...readdirSync(new URL('../src/data/rehber-yazilari/', import.meta.url)).map((d) => oku(`src/data/rehber-yazilari/${d}`))].join('\n');
  for (const [slug, baslik] of ILAN_REHBERLERI) {
    const yer = metin.indexOf(`slug: '${slug}'`);
    assert.ok(yer >= 0, `${slug} rehberi var`);
    const parca = metin.slice(yer, yer + 6000);
    const b = parca.match(/baslik:\s*'((?:[^'\\]|\\.)*)'/);
    assert.equal(b?.[1].replace(/\\'/g, "'"), baslik, `${slug} başlığı`);
  }
});

/* --------------------------------------------------------------- göç */

let db;
const GOC = oku('supabase/migrations/20270331010000_ilan_ozetleri.sql');
const ILAN = '11111111-2222-4333-8444-555555555555';
const TASLAK = '22222222-2222-4333-8444-555555555555';

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    grant usage on schema public to anon, authenticated, service_role;
    create table public.listings (id uuid primary key, title text, description text, status text);
    alter table public.listings enable row level security;
    create policy "yayindaki" on public.listings for select to anon, authenticated using (status = 'published');
    grant select on public.listings to anon, authenticated;
    insert into public.listings values
      ('${ILAN}', 'Üretim Stajyeri', 'Metin bir', 'published'),
      ('${TASLAK}', 'Taslak', 'Metin iki', 'draft');
  `);
  await db.exec(GOC);
});

const imza = async (id) => (await db.query(`select public.ilan_ozet_imzasi(title, description) i from public.listings where id = $1`, [id])).rows[0].i;
const ozetYaz = async (id, kaynakImzasi) =>
  db.query(
    `insert into public.ilan_ozetleri (listing_id, ozet, bolumler, kaynak_imzasi) values ($1, $2, '{makine-muhendisligi}', $3)
     on conflict (listing_id) do update set ozet = excluded.ozet, kaynak_imzasi = excluded.kaynak_imzasi`,
    [id, OZET, kaynakImzasi],
  );
const anonOkur = async () => {
  await db.exec('set role anon');
  try {
    return (await db.query('select listing_id, ozet, rehber from public.ilan_ozetleri')).rows;
  } finally {
    await db.exec('reset role');
  }
};

test('göç: doğru imzayla yazılan özet geçerli ve ziyaretçi okuyor; taslak ilanınki okunmuyor', async () => {
  await ozetYaz(ILAN, await imza(ILAN));
  await ozetYaz(TASLAK, await imza(TASLAK));
  assert.deepEqual((await anonOkur()).map((r) => r.listing_id), [ILAN]);
});

test('göç: eski metnin imzasıyla yazılan özet daha yazılırken geçersiz', async () => {
  await ozetYaz(ILAN, 'f'.repeat(32));
  assert.deepEqual(await anonOkur(), []);
  await ozetYaz(ILAN, await imza(ILAN));
  assert.equal((await anonOkur()).length, 1);
});

test('göç: şirket metni değişince özet geçersiz; aynı metin yeniden yazılınca bozulmuyor', async () => {
  await db.query(`update public.listings set description = description where id = $1`, [ILAN]);
  assert.equal((await anonOkur()).length, 1, 'değişmeyen metin özeti düşürmüyor');
  await db.query(`update public.listings set description = 'Yeni metin' where id = $1`, [ILAN]);
  assert.deepEqual(await anonOkur(), []);
  const r = (await db.query('select gecersiz_at from public.ilan_ozetleri where listing_id = $1', [ILAN])).rows[0];
  assert.ok(r.gecersiz_at);
});

test('göç: ziyaretçi yazamıyor ve iç sütunları göremiyor', async () => {
  await db.exec('set role anon');
  try {
    await assert.rejects(db.query(`insert into public.ilan_ozetleri (listing_id, ozet, kaynak_imzasi) values ('${ILAN}', 'x', 'y')`));
    await assert.rejects(db.query('select kaynak_imzasi from public.ilan_ozetleri'));
  } finally {
    await db.exec('reset role');
  }
});

test('göç: kısıtlar — kısa özet, bilinmeyen ücret değeri reddediliyor', async () => {
  await assert.rejects(db.query(`insert into public.ilan_ozetleri (listing_id, ozet, kaynak_imzasi) values ('${TASLAK}', 'kısa', '${'a'.repeat(32)}')`));
  await assert.rejects(
    db.query(`update public.ilan_ozetleri set ucret = 'bilmem' where listing_id = $1`, [TASLAK]).then((r) => {
      if (r.affectedRows === 0) throw new Error('satır yok');
    }),
  );
});

test('ilanIcerikTarihi: ilan metni ya da özet, hangisi yeniyse', async () => {
  const { ilanIcerikTarihi } = await import('../src/lib/seo/ilan-sayfasi.mjs');
  assert.equal(ilanIcerikTarihi({ content_updated_at: '2026-10-08T10:00:00Z' }), '2026-10-08');
  assert.equal(ilanIcerikTarihi({ content_updated_at: '2026-10-08T10:00:00Z', ilan_ozetleri: { yazildi_at: '2026-12-22T01:00:00Z' } }), '2026-12-22');
  assert.equal(ilanIcerikTarihi({ content_updated_at: '2026-12-25T10:00:00Z' }, '2026-12-22T01:00:00Z'), '2026-12-25');
  assert.equal(ilanIcerikTarihi({}, null), null);
});
