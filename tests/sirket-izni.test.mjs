import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { disaridanGorunenler } from '../src/lib/disaridan-gorunum.mjs';
import { FOTOGRAF_SIRKET_NOTU, KULUP_GORUNURLUK_NOTU, YAZI_GORUNURLUK_NOTU } from '../src/lib/kulup-kurallari.mjs';

/* Şirket yalnız fotoğrafları görür; ayar yok (29 Aralık 2026, göç 20270419010000). */

const adres = (p) => new URL(`../${p}`, import.meta.url);
const oku = (p) => readFileSync(adres(p), 'utf8').replace(/\r\n/g, '\n');
const kod = (p) => oku(p).replace(/\/\*[\s\S]*?\*\//g, ' ');
const goc = oku('supabase/migrations/20270419010000_sirkete_yalniz_fotograf.sql');

test('önizleme sunucunun kuralı: profil kitlesi, yalnız fotoğraflı, metinsiz', () => {
  assert.match(goc, /and p\.kitle = 'profil'/);
  assert.match(goc, /'aciklama', null/);
  const l = ['profil', 'baglantilarim', 'alan-toplulugum', 'kulup', 'resmi', 'yeni'].map((kitle) => ({ kitle, gorselSayisi: 1, aciklama: 'yazı' }));
  assert.deepEqual(disaridanGorunenler(l, 'sirket', { resmiMi: true }), [{ kitle: 'profil', gorselSayisi: 1, aciklama: null, tur: null }]);
  assert.deepEqual(disaridanGorunenler([{ kitle: 'profil', gorselSayisi: 0 }, { kitle: 'profil', gorselSayisi: 2, arsivAni: 'x' }], 'sirket'), []);
  /* Öteki bakışlar metni koruyor. */
  assert.equal(disaridanGorunenler(l, 'alan')[0].aciklama, 'yazı');
});

test('ayar ve izin okuması kaldırıldı', () => {
  for (const y of ['src/lib/useSirketIzni.ts', 'src/components/SirketIzniAyari.tsx']) assert.ok(!existsSync(adres(y)), y);
  for (const y of ['ApplyDialog', 'ApplicationsTrackerView', 'ProfilBasligi', 'sosyal/DisaridanProfil', 'sosyal/PaylasimOlustur', 'sosyal/YaziPaylasimKutusu']) {
    assert.doesNotMatch(kod(`src/components/${y}.tsx`), /[sS]irketIzni|paylasim_sirket_izinleri/, y);
  }
});

test('kimin göreceği: yazı, fotoğraf ve kulüp ayrı cümle', () => {
  assert.equal(YAZI_GORUNURLUK_NOTU, 'Alanındakiler ve bağlantıların görür. Şirketler görmez.');
  assert.equal(FOTOGRAF_SIRKET_NOTU, "Fotoğraflarını, StajımVar'dan başvurduğun ve kaydettiğin şirketler de görebilir. Yazdıklarını göremezler.");
  assert.equal(KULUP_GORUNURLUK_NOTU, 'Yalnız kulüp üyeleri görür.');
  assert.match(kod('src/components/sosyal/YaziPaylasimKutusu.tsx'), /kulupId \? KULUP_GORUNURLUK_NOTU : YAZI_GORUNURLUK_NOTU/);
  const dis = kod('src/components/sosyal/DisaridanProfil.tsx');
  assert.match(dis, /profil paylaşımlarındaki fotoğrafları görebilir\. Yazdıklarını ve kulüp paylaşımlarını göremezler\./);
  assert.match(dis, /!veri\.profil\.resmiMi && !veri\.profil\.sirketId \? \[\{ id: 'sirket' as const, etiket: 'Başvurduğum şirket', kisa: 'Şirket' \}\]/);
});

test('eski paylaşımı açarken fotoğraflıysa şirketler de söyleniyor', () => {
  assert.match(kod('src/components/sosyal/AlanaAc.tsx'), /fotografli && ' Fotoğraflarını, başvurduğun ve kaydettiğin şirketler de görebilir\.'/);
  for (const y of ['AkisKarti', 'PaylasimGovdesi']) assert.match(kod(`src/components/sosyal/${y}.tsx`), /<AlanaAc [^\n]*fotografli=\{paylasim\.gorselSayisi > 0\}/, y);
});

test('gizlilik metni yeni kuralı anlatıyor', () => {
  const yasal = oku('src/components/LegalPage.tsx').replace(/\s+/g, ' ');
  assert.doesNotMatch(yasal, /bu ayar başlangıçta/);
  assert.match(yasal, /doğrulanmış şirketler de görebilir; yazdıklarınızı göremezler\./);
  assert.match(yasal, /gizlilik: '30 Aralık 2026'/);
});

test('ilk paylaşım afişi: yalnız öğrenci oturumu, tek satırlık okuma, düğme gerçek', () => {
  assert.match(oku('src/App.tsx'), /ogrenciOturumu=\{session\?\.role === 'student' && session\.kayitNiyeti !== 'isveren' && uyelikOkundu && !sirketUyesi \? session\.userId : null\}/);
  const s = oku('src/lib/queries/sosyal.ts');
  const f = s.slice(s.indexOf('export async function profilPaylasimiVarMi'), s.indexOf('Bir kullanıcının paylaşımları.'));
  for (const p of [".select('id')", ".neq('kitle', 'kulup')", '.limit(1)']) assert.ok(f.includes(p), p);
  const slayt = kod('src/components/anasayfa/OkuldaYaptiklarinSlayti.tsx');
  assert.match(slayt, /inert=\{!gorunur\}/);
  assert.match(slayt, /<button[\s\S]*?min-h-11[\s\S]*?Yaptığını paylaş/);
  const olustur = kod('src/components/sosyal/PaylasimOlustur.tsx');
  assert.match(olustur, /okulIsi \? 'Okulda ne yaptın\?' : 'Fotoğraf paylaş'/);
  assert.match(olustur, /'Hangi ders, ne yaptın, nasıl yaptın\?'/);
});
