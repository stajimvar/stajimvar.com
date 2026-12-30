/**
 * AÇIK SİTE AYARLARI (30 Aralık 2026) — lib/acik-site.mjs
 *
 * Üyeliksiz ve başvuru almayan model: dış bağlantı kayıt istemiyor, site içi
 * başvuru kapalı, üyelik penceresinde form yerine durum yazısı. Yönetici girebiliyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIS_BASVURU_UYELIK_ISTER, SITE_ICI_BASVURU_ACIK, UYE_GIRISI_ACIK, UYELIK_YENILENIYOR, YENI_UYELIK_ACIK } from '../src/lib/acik-site.mjs';
import { basvuruKapanisNedeni, basvuruKarari, basvuruyaAcikMi } from '../src/lib/basvuru-devam.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const bugun = '2026-12-30';

test('dört ayar da kapalı', () => {
  assert.deepEqual([YENI_UYELIK_ACIK, UYE_GIRISI_ACIK, DIS_BASVURU_UYELIK_ISTER, SITE_ICI_BASVURU_ACIK], [false, false, false, false]);
});

test('site içi ilan başvuru almıyor, dış ilan etkilenmiyor', () => {
  assert.equal(basvuruyaAcikMi({ applicationMethod: 'internal' }, bugun), false);
  assert.equal(basvuruKapanisNedeni({ applicationMethod: 'internal' }, bugun), 'kapali');
  assert.equal(basvuruyaAcikMi({ applicationMethod: 'external' }, bugun), true);
  const karar = basvuruKarari({
    oturumVar: true, rol: 'student', profil: 'hazir', basvurularHazir: true, zatenBasvurdu: false,
    ilan: 'bulundu', platformIci: true, acik: basvuruyaAcikMi({ applicationMethod: 'internal' }, bugun),
  });
  assert.equal(karar.tur, 'kapali');
});

test('dış bağlantı kapısı her yerde ayara bağlı', () => {
  assert.match(oku('src/ui/DisBaglanti.tsx'), /if \(DIS_BASVURU_UYELIK_ISTER && girisGerekli && onGirisGerekli\)/);
  assert.match(oku('src/components/ListingPage.tsx'), /const girisGerekli = DIS_BASVURU_UYELIK_ISTER && misafir;/);
  assert.match(oku('src/components/sirket-profili/SirketKariyerSayfasi.tsx'), /if \(DIS_BASVURU_UYELIK_ISTER && !oturumVar && onGirisGerekli\)/);
});

test('üye giremiyor, açık oturum kapanıyor; yönetici /yonetim adresinden giriyor', () => {
  const app = oku('src/App.tsx');
  assert.match(app, /if \(user && !UYE_GIRISI_ACIK && user\.role !== 'admin'\) \{\s*oturumuYaz\(null\);\s*setSessionReady\(true\);\s*void signOut\(\)/);
  assert.match(app, /onOpenLogin=\{AUTH_ENABLED && UYE_GIRISI_ACIK \? handleOpenLogin : undefined\}/);
  assert.match(oku('src/components/AuthModal.tsx'), /!UYE_GIRISI_ACIK && !yonetimde/);
  assert.match(app, /Yönetici girişi[\s\S]{0,500}\{girisModali\}/);
  assert.match(oku('mobil/app/giris.tsx'), /if \(!UYE_GIRISI_ACIK\)/);
});

test('kayıt yerine durum yazısı; tarih sözü yok', () => {
  const pencere = oku('src/components/AuthModal.tsx');
  assert.match(pencere, /mode === 'register' \? !YENI_UYELIK_ACIK/);
  assert.match(oku('mobil/app/kayit.tsx'), /if \(!YENI_UYELIK_ACIK\)/);
  assert.doesNotMatch(JSON.stringify(UYELIK_YENILENIYOR), /yakında/i);
});

test('"Başvurdum" işareti ve Topluluk menüsü üye girişi kapalıyken yok', () => {
  assert.match(oku('src/components/ListingPage.tsx'), /const isaretGizli = !UYE_GIRISI_ACIK && yol\.anaEylem !== 'platform-ici';/);
  assert.match(oku('mobil/app/ilan/[id].tsx'), /const isaretSatiri = UYE_GIRISI_ACIK && takipli/);
  const baslik = oku('src/components/Header.tsx');
  assert.match(baslik, /\{UYE_GIRISI_ACIK && <a\s+id="nav-tab-network"/);
  assert.match(baslik, /\{UYE_GIRISI_ACIK && <a\s+href="\/baglantilar"\s+aria-label="Topluluk"/);
});
