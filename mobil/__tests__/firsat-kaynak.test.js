/**
 * Fırsatlar kaynak denetimi (mobil B6-2). Düz JS: tip denetimine Node
 * tipleri eklemeden dosya okunuyor (bildirim-kaynak.test.js ile aynı neden).
 */
const { readFileSync } = require('fs');
const { join } = require('path');

jest.mock('expo-secure-store', () => ({}));

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
/* Yorumlar atılıyor: kural yorumlarda adı geçen yasak sözcükleri anlatabiliyor. */
const kod = (yol) => oku(yol).replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '');

const DOSYALAR = [
  'src/veri/firsat.ts',
  'app/firsatlar/index.tsx',
  'app/firsatlar/[kategori].tsx',
  'app/firsat/[id].tsx',
  'app/kaydedilen-firsatlar.tsx',
  'src/bilesenler/FirsatKarti.tsx',
  'src/bilesenler/FirsatSuzgecPaneli.tsx',
];

test('opportunities tablosuna yazma yok; yalnız saved_opportunities insert/delete', () => {
  const veri = kod('src/veri/firsat.ts');
  expect(veri).not.toMatch(/\.(update|upsert)\(/);
  const yazmalar = [...veri.matchAll(/from\('(\w+)'\)\s*\.(insert|delete)\(/g)].map((m) => m[1]);
  expect(yazmalar.length).toBeGreaterThan(0);
  expect(new Set(yazmalar)).toEqual(new Set(['saved_opportunities']));
  for (const yol of DOSYALAR.slice(1)) {
    expect([yol, /\.from\(|\.(insert|update|upsert|delete)\(/.test(kod(yol))]).toEqual([yol, false]);
  }
});

test('vakıf ve etkinlik kategorisi yok, başvuru kontrol listesi yok', () => {
  for (const yol of [...DOSYALAR, 'app/(sekmeler)/index.tsx']) {
    const k = kod(yol);
    expect([yol, /vak[iı]f/i.test(k)]).toEqual([yol, false]);
    expect([yol, /career_day|career_fair/.test(k)]).toEqual([yol, false]);
    expect([yol, /opportunity_application_progress/.test(k)]).toEqual([yol, false]);
  }
});

test('yatay kaydırma ya da çip satırı yok', () => {
  for (const yol of DOSYALAR) {
    const k = kod(yol);
    expect([yol, /horizontal/.test(k)]).toEqual([yol, false]);
    expect([yol, /\bChip|\bcip/i.test(k)]).toEqual([yol, false]);
  }
});

/* 25 Aralık 2026 (web telefon görünümü): giriş kategori kutucuklarında; içinde kayıt olmayan kutucuk çizilmiyor. */
test('ana sayfa: Burslar ve Tüm Fırsatlar kutucukları /firsatlar adresine gidiyor', () => {
  const k = kod('src/bilesenler/anasayfa/Bolumler.tsx');
  expect(k).toMatch(/etiket: 'Burslar', var: var_\('burslar'\)[^\n]*webAdresineGit\('\/firsatlar\?kategori=burslar'\)/);
  expect(k).toMatch(/etiket: 'Tüm Fırsatlar', var: Boolean\(firsatlar\?\.length\)[^\n]*webAdresineGit\('\/firsatlar'\)/);
  expect(k).toMatch(/kutular\.filter\(\(k\) => k\.var\)/);
});

/* 25 Aralık 2026 (web telefon görünümü): kategori ayrı ekran değil, Fırsatlar'ın süzgeci. */
test('Fırsatlar: kategori yalnız kutucuklarda, arama ve sıralama panelde tekrar yok, eski adres yönleniyor', () => {
  const k = kod('app/firsatlar/index.tsx');
  expect(k.match(/degis\(\{ kategori:/g)).toHaveLength(1);
  const panel = kod('src/bilesenler/FirsatSuzgecPaneli.tsx');
  expect(panel).not.toMatch(/siralama|Fırsat ara|kategori:/);
  expect(panel).toMatch(/s\.kategori === 'burslar' \?/);
  expect(kod('app/firsatlar/[kategori].tsx')).toMatch(/<Redirect href=\{\{ pathname: '\/firsatlar', params: \{ kategori:/);
});

/*
  Profil v2: satır başlıkları görseldeki gibi büyük harfle ("Kaydedilen
  Fırsatlar") ve satıra simge ile açıklama eklendi; kalıp yalnız metin ve
  hedefi arıyor, sıra kuralı aynı.
  Profil v3: satırlar Hesap ve Ayarlar'a taşındı. Kaydedilen ilanlar
  "Kaydedilenler" ara ekranının içinde; fırsatlar görseldeki adıyla
  "Fırsatlarım", hedef aynı (/kaydedilen-firsatlar). Sıra kuralı aynı
  anlamda: kayıtlı ilanlara giden satırın hemen altında. Tam sıra
  hesap-ayarlar-kaynak.test.js'te.
*/
test('Hesap ve Ayarlar\'da Fırsatlarım (kaydedilen fırsatlar) Kaydedilenler satırının altında', () => {
  const k = kod('app/hesap-ayarlar.tsx');
  const ilan = k.indexOf('<AyarSatiri metin="Kaydedilenler" hedef="/kaydedilenler-menu"');
  const firsat = k.indexOf('<AyarSatiri metin="Fırsatlarım" hedef="/kaydedilen-firsatlar"');
  expect(ilan).toBeGreaterThan(-1);
  expect(firsat).toBeGreaterThan(ilan);
  expect(kod('app/kaydedilenler-menu.tsx')).toMatch(/<AyarSatiri metin="Kaydedilen İlanlar" hedef="\/kaydedilenler"/);
});

test('fırsat ekranları sunucu hatasında kendi cümlesini gösterir', () => {
  expect(oku('app/firsatlar/index.tsx')).toMatch(/sunucuMetni="Fırsatlar şu an yüklenemedi\."/);
  expect(oku('app/kaydedilen-firsatlar.tsx')).toMatch(/sunucuMetni="Fırsatlar şu an yüklenemedi\."/);
});

/*
  HERMES: Intl.DisplayNames yokken fırsat modülleri yükleniyor ve kullanılan
  fonksiyonlar (tutar NumberFormat, gün DateTimeFormat) çalışıyor.
*/
test('DisplayNames yokken ortak fırsat fonksiyonları çalışıyor', () => {
  const asil = Intl.DisplayNames;
  delete Intl.DisplayNames;
  try {
    jest.isolateModules(() => {
      const o = require('../src/ortak/ortak');
      const f = {
        title: 'B',
        status: 'published',
        applicationDeadline: '2026-12-15',
        applicationUrl: 'https://kurum.org.tr/basvuru',
        sourceUrl: 'https://kurum.org.tr',
        amountStatus: 'kesin',
        amountVerifiedAt: '2026-12-01',
        amountMin: 7000,
        paymentPeriod: 'monthly',
      };
      const simdi = new Date('2026-12-13T09:00:00Z');
      expect(o.opportunityAmount(f).kartSatiri).toBe('Aylık 7.000 TL');
      expect(o.deadlineLabel(f, simdi)).toBe('2 gün kaldı');
      expect(o.firsatDurumu(f.status, f.applicationDeadline, simdi)).toBe('closing_soon');
      expect(o.opportunityCta(f, simdi)).toMatchObject({ adres: 'https://kurum.org.tr/basvuru', etiket: 'Başvur' });
      expect(o.opportunityCta({ applicationUrl: 'javascript:alert(1)', sourceUrl: 'http://x.org' }, simdi)).toBeNull();
      expect(o.aciklamaBloklari('## Şartlar\n- Bir\n- İki').map((b) => b.tur)).toEqual(['baslik', 'liste']);
      expect(o.firsatSirala([{ title: 'b' }, { title: 'a' }], { ogrenci: null, mod: '' }).map((x) => x.title)).toEqual(['a', 'b']);
    });
  } finally {
    Intl.DisplayNames = asil;
  }
});

test('doğrulanmamış tutar ve uygunluk için yedek cümle yok', () => {
  for (const yol of DOSYALAR.slice(1)) {
    const k = oku(yol);
    expect([yol, k.includes('Tutar doğrulanamadı')]).toEqual([yol, false]);
    expect([yol, k.includes('Koşullar resmî kaynakta belirtiliyor')]).toEqual([yol, false]);
    expect([yol, /opportunityAmount\(/.test(kod(yol))]).toEqual([yol, false]);
  }
});
