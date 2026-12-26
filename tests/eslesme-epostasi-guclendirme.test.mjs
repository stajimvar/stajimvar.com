import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  abonelikTokeni,
  anlikDuzMetinKur,
  anlikGovdeKur,
  anlikKonuKur,
  cikisAdresi,
  govdeKur,
  konuKur,
  tarihYaz,
} from '../scripts/eslesme-epostasi.mjs';

/* EŞLEŞME E-POSTASINI GÜÇLENDİRME (20270314010000). */
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8');
const GOC = oku('supabase/migrations/20270314010000_eslesme_epostasi_guclendirme.sql').replace(/--[^\n]*/g, '');

test('kayıt anındaki izin rıza defterine metin sürümüyle yazılıyor', () => {
  assert.match(GOC, /check \(kaynak in \('ayarlar', 'abonelikten-cik', 'kayit'\)\)/);
  assert.match(GOC, /create or replace function public\.handle_new_user\(\)/);
  assert.match(GOC, /if izin and izin_metni ~ '\^\[0-9\]\{1,6\}\$' then/);
  assert.match(GOC, /values \(new\.id, true, 'kayit', izin_metni::integer\)/);
  // Rol kayıt formundan yükseltilemiyor.
  assert.match(GOC, /'student',\s*\n\s*case when consented/);
});

test('gece gönderim yok: iki kuyruk da saat dışında boş dönüyor', () => {
  assert.match(GOC, /extract\(hour from \(p_an at time zone 'Europe\/Istanbul'\)\) between 8 and 20/);
  const kuyruklar = GOC.match(/if not public\.eslesme_gonderim_saati_mi\(\) then\s*return;/g) ?? [];
  assert.equal(kuyruklar.length, 2);
});

test('günlük özet en çok 5 ilan, şirketin doğrudan açtığı ilan başta', () => {
  assert.match(GOC, /filter \(where kalem_turu = 'ilan' and sira <= 5\)/);
  assert.match(GOC, /order by z\.dogrudan desc, z\.uygun desc, z\.zaman desc, z\.baslik/);
  assert.match(GOC, /'sirket', sirket, 'staj', coalesce\(staj, false\)/);
});

test('anlık e-posta: yalnız şirketin açtığı ilan, kişi başına günde bir, özette tekrar yok', () => {
  assert.match(GOC, /l\.origin::text = 'employer_posted'/);
  assert.match(GOC, /eslesme_adaylari\(interval '24 hours'\)/);
  assert.match(GOC, /create table if not exists public\.eslesme_anlik_epostalari[\s\S]*?primary key \(student_id, gun\)/);
  assert.match(GOC, /insert into public\.eslesme_teslimleri \(student_id, kalem_turu, kalem_id, gun\)\s*select y\.student_id, 'ilan', y\.listing_id, bugun/);
  assert.match(GOC, /iptal_neden = 'ilan-yayinda-degil'/);
});

test('abonelikten çıkma bekleyen anlık e-postayı da iptal ediyor', () => {
  const kapat = GOC.slice(GOC.indexOf('function public.eslesme_epostasi_kapat_servis'));
  assert.match(kapat, /update public\.eslesme_anlik_epostalari\s*set iptal_neden = 'riza-geri-alindi'/);
});

test('anlık tablo istemciye kapalı, fonksiyonlar yalnız servis rolüne açık', () => {
  assert.match(GOC, /alter table public\.eslesme_anlik_epostalari enable row level security/);
  assert.match(GOC, /revoke all on public\.eslesme_anlik_epostalari from anon, authenticated/);
  for (const ad of [
    'eslesme_gonderim_saati_mi',
    'eslesme_epostalarini_hazirla',
    'eslesme_eposta_kuyruktan_al',
    'eslesme_epostasi_kapat_servis',
    'eslesme_anlik_hazirla',
    'eslesme_anlik_kuyruktan_al',
    'eslesme_anlik_isaretle',
  ]) {
    assert.match(GOC, new RegExp(`revoke all on function public\\.${ad}\\([^)]*\\) from public, anon, authenticated;`), ad);
    assert.match(GOC, new RegExp(`grant execute on function public\\.${ad}\\([^)]*\\) to service_role;`), ad);
  }
});

test('konu satırı şirket adıyla başlıyor', () => {
  const aselsan = { baslik: 'Yazılım\nstajyeri', sirket: 'Aselsan', staj: true };
  assert.equal(konuKur({ ilanlar: [aselsan], ilan_toplam: 1 }), 'Aselsan stajyer arıyor: Yazılım stajyeri');
  assert.equal(konuKur({ ilanlar: [{ ...aselsan, staj: false, baslik: 'Satış uzmanı' }], ilan_toplam: 1 }), 'Aselsan yeni bir ilan açtı: Satış uzmanı');
  assert.equal(konuKur({ ilanlar: [aselsan, {}], ilan_toplam: 5 }), 'Aselsan ve bölümüne uygun 4 ilan daha');
  assert.equal(konuKur({ ilanlar: [aselsan, {}], burslar: [{}], ilan_toplam: 5, burs_toplam: 2 }), 'Aselsan dahil 5 yeni ilan ve 2 yeni burs seni bekliyor');
  assert.equal(konuKur({ ilanlar: [aselsan], burslar: [{}], ilan_toplam: 1, burs_toplam: 2 }), 'Aselsan stajyer arıyor: Yazılım stajyeri (+2 yeni burs)');
  // Şirket adı yoksa eski konu.
  assert.equal(konuKur({ ilanlar: [{ baslik: 'A' }, {}], ilan_toplam: 2 }), 'Bölümüne uygun 2 yeni ilan');
});

test('özet gövdesi: ortak öğrenci çerçevesi, görselsiz, düğme, iletişim satırı', async () => {
  const token = await abonelikTokeni('00000000-0000-0000-0000-000000000001', 'sir', 0);
  const g = govdeKur({ ilanlar: [{ baslik: 'A', yol: '/ilan/a', sirket: 'Aselsan' }], ilan_toplam: 1 }, token);
  assert.ok(!/<img/i.test(g), 'görsel yok (Birincil sekmesi için)');
  assert.ok(!/gradient/i.test(g), 'gradyan yok');
  assert.ok(g.includes('bgcolor="#eef3fb"'));
  assert.ok(g.includes('Tüm ilanları gör'));
  assert.match(g, /href="https:\/\/stajimvar\.com\/ayarlar\/bildirimler"/);
  assert.ok(g.includes('iletisim@stajimvar.com'));
  assert.ok(g.includes(cikisAdresi(token)));
});

test('anlık e-posta: konu, gövde, düz metin', async () => {
  const token = await abonelikTokeni('00000000-0000-0000-0000-000000000001', 'sir', 0);
  const k = {
    ad: '<b>Ayşe</b>',
    bolum: 'Bilgisayar Mühendisliği',
    ilan: {
      baslik: '<img src=x>',
      sirket: 'Aselsan',
      yol: '//kotu.example',
      sehir: 'Ankara',
      son_basvuru: '2027-01-20',
      ucretli: true,
      staj: true,
    },
  };
  assert.equal(anlikKonuKur(k), '<b>Ayşe</b>, Aselsan stajyer arıyor: <img src=x>');
  assert.equal(anlikKonuKur({ ...k, ad: 'Ayşe' }), 'Ayşe, Aselsan stajyer arıyor: <img src=x>');
  assert.equal(konuKur({ ad: 'Ayşe', ilanlar: [{ baslik: 'A' }, {}], ilan_toplam: 2 }), 'Ayşe, bölümüne uygun 2 yeni ilan');
  assert.equal(anlikKonuKur({ ilan: { baslik: 'Stajyer' } }), 'Bölümüne uygun yeni ilan: Stajyer');
  const g = anlikGovdeKur(k, token);
  assert.ok(g.includes('Merhaba &lt;b&gt;Ayşe&lt;/b&gt;,'));
  assert.ok(g.includes('&lt;img src=x&gt;'));
  assert.ok(!g.includes('kotu.example'));
  assert.ok(g.includes('Aselsan, StajımVar&#39;da yeni bir staj ilanı açtı ve ilan Bilgisayar Mühendisliği bölümüyle eşleşiyor.'));
  assert.ok(g.includes('İlanı incele ve başvur'));
  assert.ok(g.includes('20 Ocak 2027'));
  assert.ok(g.includes('Ücretli'));
  assert.ok(g.includes(cikisAdresi(token)));
  const d = anlikDuzMetinKur(k, token);
  assert.ok(d.includes('Bu e-postaları kapatmak için: ' + cikisAdresi(token)));
  assert.ok(d.includes('İlanı incele ve başvur: https://stajimvar.com/'));
  assert.ok(d.startsWith('Merhaba <b>Ayşe</b>,'));
  assert.ok(d.includes('Ankara · Ücretli · Son başvuru 20 Ocak 2027'));
  assert.equal(tarihYaz('kötü'), '');
});

test('iş akışları: anlık e-posta üretim ortamında, elle çalıştırma kuru; ayrı gönderen', () => {
  const anlik = oku('.github/workflows/eslesme-anlik.yml');
  assert.match(anlik, /environment: production/);
  assert.match(anlik, /node scripts\/eslesme-epostasi\.mjs --anlik --kuru/);
  assert.match(anlik, /default: true/);
  assert.match(anlik, /ESLESME_FROM: \$\{\{ secrets\.ESLESME_FROM \}\}/);
  assert.match(oku('.github/workflows/eslesme-epostasi.yml'), /ESLESME_FROM: \$\{\{ secrets\.ESLESME_FROM \}\}/);
  assert.match(oku('scripts/eslesme-epostasi.mjs'), /process\.env\.ESLESME_FROM \|\| process\.env\.RESEND_FROM/);
});
