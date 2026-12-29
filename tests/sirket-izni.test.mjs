import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { disaridanGorunenler } from '../src/lib/disaridan-gorunum.mjs';
import { SIRKETE_ACIK_GORUNURLUK_NOTU } from '../src/lib/kulup-kurallari.mjs';

/* Paylaşımlarım başvurduğum ve kaydettiğim şirketlere açık (28 Aralık 2026). */

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const kod = (p) => oku(p).replace(/\/\*[\s\S]*?\*\//g, ' ');
const izin = kod('src/lib/useSirketIzni.ts');
const ayar = kod('src/components/SirketIzniAyari.tsx');
const dis = kod('src/components/sosyal/DisaridanProfil.tsx');
const goc = oku('supabase/migrations/20270416010000_paylasimlar_sirketlere_acik.sql');

test('önizleme: şirket sunucunun izin verdiği kitleleri görüyor, izin kapalıysa hiçbirini', () => {
  const l = ['profil', 'baglantilarim', 'alan-toplulugum', 'kulup', 'resmi', 'yeni'].map((kitle) => ({ kitle }));
  const gor = (h) => disaridanGorunenler(l, 'sirket', h).map((p) => p.kitle);
  const sunucu = [...goc.match(/p\.kitle in \(([^)]+)\)/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(gor({ sirketeAcik: true, resmiMi: true }).sort(), sunucu.sort());
  assert.deepEqual(gor({}), []);
  assert.deepEqual(disaridanGorunenler([{ kitle: 'profil', arsivAni: 'x' }], 'sirket', { sirketeAcik: true }), []);
  /* Şirket izni öteki bakışları değiştirmiyor. */
  assert.deepEqual(disaridanGorunenler(l, 'diger', { sirketeAcik: true }), []);
});

test('izin satırla: insert ve kendi satırını silme; upsert/update yok, okuma hatası "kapalı" değil', () => {
  assert.match(izin, /\.insert\(\{ profile_id: id \}\)/);
  assert.match(izin, /\.delete\(\)\.eq\('profile_id', id\)/);
  assert.doesNotMatch(izin, /upsert|\.update\(/);
  assert.match(izin, /\.catch\(\(\) => !iptal && setIzin\(null\)\)/);
});

test('ayar: anahtar, not ve hata cümlesi; yalnız öğrencide', () => {
  assert.match(ayar, /Başvurduğum ve kaydettiğim şirketler paylaşımlarımı görsün/);
  assert.match(ayar, /Kulüp paylaşımların görünmez\. Şirkete kaydettiğin bildirilmez\./);
  assert.match(ayar, /role="switch"/);
  assert.match(ayar, /disabled=\{islemde \|\| typeof izin !== 'boolean'\}/);
  assert.match(kod('src/components/ProfilBasligi.tsx'), /satir\?\.ogrenciMi\s*\? \[\{ anahtar: 'sirket-izni'/);
  assert.match(kod('src/components/sosyal/SosyalProfilSayfasi.tsx'), /ogrenciMi: Boolean\(profil && !profil\.resmiMi && !profil\.sirketId\)/);
});

test('paylaşım notu izin açıkken şirketleri söylüyor, kulüpte söylemiyor', () => {
  assert.equal(SIRKETE_ACIK_GORUNURLUK_NOTU, 'Alanındakiler, bağlantıların, başvurduğun ve kaydettiğin şirketler görür.');
  for (const f of ['YaziPaylasimKutusu', 'PaylasimOlustur']) {
    assert.match(kod(`src/components/sosyal/${f}.tsx`), /!kulupId && sirketIzni === true \? SIRKETE_ACIK_GORUNURLUK_NOTU/, f);
  }
});

test('genel izin açıkken başvuru başına kutu ve anahtar yerine tek satır', () => {
  for (const f of ['ApplyDialog', 'ApplicationsTrackerView']) {
    assert.match(kod(`src/components/${f}.tsx`), /sirketIzni === true [?&]+ \(\s*<p[^>]*>\s*Paylaşımların bu şirkete açık\. Ayarlar'dan değiştirebilirsin\./, f);
  }
  assert.match(kod('src/components/ApplyDialog.tsx'), /paylasimKutusu && \(sirketIzni === false \|\| sirketIzni === null\) && \(\s*<label/);
});

test('"Başkası gibi gör": üçüncü bakış var, resmî ve şirket hesabında yok; kapalıysa Ayarlar', () => {
  assert.match(dis, /!veri\.profil\.resmiMi && !veri\.profil\.sirketId \? \[\{ id: 'sirket' as const, etiket: 'Başvurduğum şirket' \}\]/);
  assert.match(dis, /onClick=\{onAyarlar\}[\s\S]*?Ayarlar'dan aç/);
  assert.match(kod('src/components/StudentProfileView.tsx'), /onAyarlar=\{\(\) => donupYap\('ayarlar'\)\}\s*solSutun/);
});

test('gizlilik metni eski kitle seçimini anlatmıyor', () => {
  const yasal = oku('src/components/LegalPage.tsx');
  assert.doesNotMatch(yasal, /isterseniz alan topluluğunuza görünür/);
  assert.match(yasal, /bu ayar başlangıçta\s+kapalıdır/);
  assert.match(yasal, /gizlilik: '28 Aralık 2026'/);
});
