import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/*
  HESAP SİLME SAYFASI (13 Aralık 2026)

  Google Play, hesap açılan uygulamalardan giriş yapmadan açılabilen bir
  "hesap silme isteği" adresi istiyor. /hesap-silme öteki yasal sayfalarla
  aynı kabukta: rota haritasında, alt bilgide, kurumsal gezintide, reklamsız
  ve ön render başlık listesinde. Ön render bir yasal adresin başlığını
  bulamazsa derlemeyi DURDURUYOR; o yüzden rota ile başlık birlikte var
  olmalı. Site haritası ön renderın yazdığı adreslerden üretildiği için
  başlığı olan yasal sayfa haritaya kendiliğinden giriyor.

  Metin yalnız bugünkü davranışı anlatıyor; kaynaklar hesap-sil işlevi,
  hesap-silme.ts ve HesapSilmePenceresi. Burada kaynakla metin arasındaki
  bağ denetleniyor: davranış değişirse test düşsün.
*/
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8');

test('/hesap-silme yasal sayfalar gibi her yere bağlı', () => {
  assert.match(oku('src/lib/yasal-rotalar.ts'), /'\/hesap-silme': 'hesap-silme'/);
  assert.match(oku('src/lib/alt-bilgi-baglantilari.mjs'), /\{ label: "Hesap silme", href: "\/hesap-silme" \}/);
  assert.match(oku('src/components/kurumsal/KurumsalKabuk.tsx'), /slug: 'hesap-silme', ad: 'Hesap silme', yol: '\/hesap-silme'/);
});

test('/hesap-silme reklamsız', async () => {
  assert.match(oku('src/lib/reklam-kapisi.mjs'), /'\/hesap-silme',/);
  const { reklamGosterilebilir } = await import('../src/lib/reklam-kapisi.mjs');
  assert.equal(reklamGosterilebilir('/hesap-silme', true), false);
});

test('ön render başlığı tanımlı (yoksa derleme durur, harita da eksik kalır)', () => {
  assert.match(oku('scripts/onrender.mjs'), /'\/hesap-silme': \[\s*'Hesap silme \| StajımVar'/);
});

test('metin gerçek davranışı anlatıyor', () => {
  const s = oku('src/components/LegalPage.tsx');
  const bas = s.indexOf("{slug === 'hesap-silme' && (");
  assert.ok(bas > 0, 'hesap-silme gövdesi yok');
  const metin = s.slice(bas, s.indexOf("{slug === 'gizlilik' && ("));

  assert.match(s, /'hesap-silme': 'Hesap silme'/);
  assert.match(s, /'hesap-silme': UYE_GIRISI_ACIK\s*\? 'StajımVar hesabını web sitesinden ya da mobil uygulamadan kendin silebilirsin\.'/);

  // Üye girişi kapalıyken adımlar yerine e-posta yolu (30 Aralık 2026).
  assert.match(metin, /!UYE_GIRISI_ACIK \?[\s\S]{0,400}iletisim@stajimvar\.com/);

  // Web adımı: düğme adları arayüzdekiyle aynı.
  const pencere = oku('src/components/HesapSilmePenceresi.tsx');
  assert.match(pencere, /'Hesabımı kalıcı olarak sil'/);
  assert.match(metin, /Hesabımı kalıcı olarak sil/);
  assert.match(oku('src/components/ProfilDuzenleme.tsx'), /Hesabını sil\s*<\/button>/);
  assert.match(oku('src/sirket/SirketProfili.tsx'), /E-posta tercihleri[\s\S]*Hesabını sil\s*<\/button>/);
  assert.match(metin, /Profili düzenle/);
  assert.match(metin, /E-posta tercihleri/);
  assert.match(metin, /Hesabını sil/);

  // Onay sözcüğü sunucunun beklediğiyle aynı.
  assert.match(oku('supabase/functions/hesap-sil/index.ts'), /const ONAY = 'SİL'/);
  assert.match(metin, /<strong>SİL<\/strong>/);

  // Mobil adım.
  assert.match(metin, /<strong>Profil<\/strong>/);
  assert.match(metin, /<strong>Hesap ve Ayarlar<\/strong>/);
  assert.match(metin, /<strong>Hesabımı Sil<\/strong>/);
  assert.match(oku('mobil/app/hesap-ayarlar.tsx'), /metin="Hesabımı Sil" hedef="\/hesap-sil"/);

  // Silinenler ve kalanlar işlevle aynı.
  assert.match(metin, /CV kopyaları/);
  assert.match(metin, /paylaşım görsellerin/);
  assert.match(metin, /mesajların/);
  const dosyalar = oku('supabase/migrations/20270114010000_hesap_silme.sql');
  assert.match(dosyalar, /o\.bucket_id <> 'event-covers'/);
  assert.match(dosyalar, /o\.bucket_id = 'logos'/);
  assert.match(metin, /şirket logosu/);
  assert.match(metin, /kapak görselleri/);

  // Silme sonrası e-posta ve 409 kapıları.
  const islev = oku('supabase/functions/hesap-sil/index.ts');
  assert.match(islev, /subject: 'StajımVar hesabın silindi'/);
  assert.match(metin, /StajımVar hesabın\s+silindi/);
  assert.match(islev, /kod: 'yonetici' \}, 409/);
  assert.match(islev, /kod: 'son-sahip'/);
  assert.match(metin, /tek sahibiysen/);
  assert.match(metin, /Yönetici hesapları<\/strong> bu yoldan silinemez/);

  // Giriş yapamayan: Gizlilik'teki adres, yeni adres yok.
  assert.match(metin, /Giriş yapamıyorsan/);
  const adresler = new Set(metin.match(/[a-z0-9.]+@stajimvar\.com/g));
  assert.deepEqual([...adresler], ['iletisim@stajimvar.com']);
});

test('uydurma yok: saklama süresi ya da yasal saklama iddiası yazılmadı', () => {
  const s = oku('src/components/LegalPage.tsx');
  const bas = s.indexOf("{slug === 'hesap-silme' && (");
  const metin = s.slice(bas, s.indexOf("{slug === 'gizlilik' && ("));
  assert.doesNotMatch(metin, /\d+\s*gün/);
  assert.doesNotMatch(metin, /yasal saklama|saklama yükümlülüğü/i);
});
