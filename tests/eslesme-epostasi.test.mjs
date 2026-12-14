import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  abonelikTokeni,
  cikisAdresi,
  duzMetinKur,
  govdeKur,
  guvenliBaglanti,
  konuKur,
} from '../scripts/eslesme-epostasi.mjs';

/* BÖLÜME UYGUN İLAN VE YENİ BURS E-POSTASI (20270305010000). */
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8');
const GOC = oku('supabase/migrations/20270305010000_eslesme_epostasi.sql').replace(/--[^\n]*/g, '');

test('yalnız izin veren ve e-postası doğrulanmış öğrenciye', () => {
  assert.match(GOC, /p\.role = 'student' and p\.marketing_consent/);
  assert.match(GOC, /email_confirmed_at is not null/);
});

test('günde en çok bir e-posta ve aynı kalem iki kez gitmiyor', () => {
  assert.match(GOC, /primary key \(student_id, gun\)/);
  assert.match(GOC, /primary key \(student_id, kalem_turu, kalem_id\)/);
  assert.match(GOC, /for update skip locked/);
});

test('rıza açılırken metin sürümü zorunlu ve kayda geçiyor', () => {
  assert.match(GOC, /riza-surumu-yok/);
  assert.match(GOC, /insert into public\.eposta_riza_kayitlari/);
  assert.match(GOC, /iptal_neden = 'riza-geri-alindi'/);
});

test('gönderim fonksiyonları yalnız servis rolüne açık', () => {
  for (const ad of ['eslesme_epostalarini_hazirla', 'eslesme_eposta_kuyruktan_al', 'eslesme_eposta_isaretle', 'eslesme_epostasi_kapat_servis', 'eslesme_adaylari']) {
    assert.match(GOC, new RegExp(`revoke all on function public\\.${ad}\\([^)]*\\) from public, anon, authenticated;`), ad);
    assert.match(GOC, new RegExp(`grant execute on function public\\.${ad}\\([^)]*\\) to service_role;`), ad);
  }
});

test('"sana uygun" yalnız şartları doğrulanmış bursta', () => {
  assert.match(GOC, /departments_verified_at is not null as bolum_dogru/);
  assert.match(GOC, /education_levels_verified_at is not null as seviye_dogru/);
});

test('konu satırı', () => {
  assert.equal(konuKur({ ilanlar: [{}, {}], burslar: [{}], ilan_toplam: 14, burs_toplam: 2 }), 'Bölümüne uygun 14 yeni ilan ve 2 yeni burs');
  assert.equal(konuKur({ ilanlar: [{ baslik: 'Yazılım\nstajyeri' }], ilan_toplam: 1 }), 'Bölümüne uygun yeni ilan: Yazılım stajyeri');
  assert.equal(konuKur({ burslar: [{ uygun: true }], burs_toplam: 1 }), 'Sana uygun yeni bir burs yayında');
  assert.equal(konuKur({ burslar: [{ uygun: false }, {}], burs_toplam: 2 }), '2 yeni burs ilanı');
});

test('gövde: metin kaçırılıyor, bağlantı yalnız site içi, çıkış bağlantısı var', async () => {
  const token = await abonelikTokeni('00000000-0000-0000-0000-000000000001', 'sir', 0);
  const g = govdeKur(
    {
      ad: '<b>Ali</b>',
      ilanlar: [{ baslik: '<img src=x>', alt: 'Şirket · İstanbul', yol: '//kotu.example' }],
      burslar: [{ baslik: 'Burs', yol: '/firsatlar/burs', uygun: true }],
      ilan_toplam: 3,
      burs_toplam: 1,
    },
    token,
  );
  assert.ok(g.includes('&lt;img src=x&gt;'));
  assert.ok(g.includes('&lt;b&gt;Ali&lt;/b&gt;'));
  assert.ok(!g.includes('kotu.example'));
  assert.ok(g.includes('Ve 2 ilan daha'));
  assert.ok(g.includes('Sana uygun'));
  assert.ok(g.includes('/api/eslesme-aboneligi?t='));
  assert.ok(duzMetinKur({ ilanlar: [{ baslik: 'A', yol: '/ilan/a' }] }, token).includes(cikisAdresi(token)));
  assert.equal(guvenliBaglanti('https://kotu.example'), 'https://stajimvar.com/');
});

test('çıkış token\'ı uç noktada doğrulanıyor; başka amacın token\'ı geçmiyor', async () => {
  const uc = oku('functions/api/eslesme-aboneligi.ts');
  assert.match(uc, /const AMAC = 'eslesme-eposta\.v1';/);
  assert.match(uc, /eslesme_epostasi_kapat_servis/);
  assert.match(uc, /onRequestPost/);
  // GET kapatmıyor: posta tarayıcılarının önden açması abonelikten çıkarmasın.
  const get = uc.slice(uc.indexOf('onRequestGet'), uc.indexOf('onRequestPost'));
  assert.doesNotMatch(get, /kapat_servis/);
  const token = await abonelikTokeni('00000000-0000-0000-0000-000000000001', 'sir', Date.UTC(2027, 0, 1));
  assert.match(token, /^00000000-0000-0000-0000-000000000001\.\d+\.[A-Za-z0-9_-]+$/);
});

test('ayarlar: anahtar öğrenci bölümünde, varsayılan kapalı', () => {
  assert.match(oku('src/App.tsx'), /<EslesmeEpostasiAnahtari \/>/);
  const bilesen = oku('src/components/EslesmeEpostasiAnahtari.tsx');
  assert.match(bilesen, /checked=\{acik \?\? false\}/);
  assert.match(bilesen, /eslesme_epostasi_ayarla/);
});

test('iş akışı: üretim ortamı, elle çalıştırma varsayılan kuru', () => {
  const is = oku('.github/workflows/eslesme-epostasi.yml');
  assert.match(is, /environment: production/);
  assert.match(is, /node scripts\/eslesme-epostasi\.mjs --kuru/);
  assert.match(is, /default: true/);
});

test('yalnız İstanbul saatiyle 08.00-21.00 arasında gönderiliyor', async () => {
  const { gonderimSaatiMi } = await import('../scripts/eslesme-epostasi.mjs');
  // İstanbul UTC+3
  assert.equal(gonderimSaatiMi(new Date('2026-12-13T21:28:00Z')), false); // 00.28
  assert.equal(gonderimSaatiMi(new Date('2026-12-12T22:04:00Z')), false); // 01.04
  assert.equal(gonderimSaatiMi(new Date('2026-12-12T04:59:00Z')), false); // 07.59
  assert.equal(gonderimSaatiMi(new Date('2026-12-12T05:00:00Z')), true); // 08.00
  assert.equal(gonderimSaatiMi(new Date('2026-12-12T05:54:00Z')), true); // 08.54
  assert.equal(gonderimSaatiMi(new Date('2026-12-12T17:59:00Z')), true); // 20.59
  assert.equal(gonderimSaatiMi(new Date('2026-12-12T18:00:00Z')), false); // 21.00
  const betik = oku('scripts/eslesme-epostasi.mjs');
  assert.ok(betik.indexOf('gonderimSaatiMi()') < betik.indexOf("rpc('eslesme_epostalarini_hazirla'"));
});
