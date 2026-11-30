import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { metindekiBolumler, bolumEslesmesi, bolumeGoreAyir, bolumSlugu, BOLUM_SLUGLARI, BOLUM_YOK } from '../src/lib/ilan-bolumu.mjs';
import { ilSecenekleri, aramaFormuHtml, IL_YOK_CUMLESI } from '../src/lib/anasayfa-arama.mjs';
import { aramaParametreleri, aramaSonucu, aramaSonucuHtml, kartListesiniDegistir } from '../src/lib/seo/kenar-arama.mjs';

/*
  BÖLÜM VE İLANI OLMAYAN İL (30 Kasım 2026)

  Ölçüldü: açık 147 Türkiye ilanının hiçbirinde bölüm alanı dolu değil;
  öğrenci bölümünü seçince eşleşme çıkmıyordu. Şehir kutusu yalnız ilanı
  olan 10 ili gösteriyordu; Konya seçilemiyordu. Sunucunun bastığı liste
  süzgeci okumuyordu (her aramada önce BCG).
*/

const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const BUGUN = '2026-11-30';
const etiketler = { konum: (i) => i.il || i.city || '', calisma: () => null };

test('bölüm yalnız metinde yazıyorsa bağlanıyor; genel kelime bağlam istiyor', () => {
  assert.deepEqual(metindekiBolumler({ title: 'Stajyer', description: 'Makine Mühendisliği öğrencileri başvurabilir.' }), ['makine-muhendisligi']);
  assert.deepEqual(metindekiBolumler({ title: 'Mechanical Engineering Intern' }), ['makine-muhendisligi']);
  assert.deepEqual(
    metindekiBolumler({ description: 'Endüstri Mühendisliği, İşletme veya İktisat bölümlerinde okuyan öğrenciler.' }).sort(),
    ['endustri-muhendisligi', 'iktisat', 'isletme'],
  );
  /* Bağlamsız genel kelime bölüm değil: "işletme" burada şirket. */
  assert.deepEqual(metindekiBolumler({ description: 'Ailevi bir işletmeyiz ve büyüyoruz.' }), []);
  /* Başlıktan alan tahmini bölüm sayılmıyor. */
  assert.deepEqual(metindekiBolumler({ title: 'Software Intern' }), []);
  /* İç mimarlık mimarlık sayılmıyor. */
  assert.deepEqual(metindekiBolumler({ description: 'İç Mimarlık bölümü öğrencileri' }), ['ic-mimarlik']);
  assert.equal(bolumSlugu('Makine Mühendisliği'), 'makine-muhendisligi');
});

test('sözlük sitedeki 42 bölümün hepsini tanıyor', () => {
  const sluglar = [...oku('src/data/bolumler.ts').matchAll(/^\s+slug: '([^']+)'/gm)].map((m) => m[1]);
  assert.ok(sluglar.length >= 42, String(sluglar.length));
  for (const s of sluglar) assert.ok(BOLUM_SLUGLARI.includes(s), s);
});

test('bölüm süzgeci: yazanlar önce, "bölüm kaynakta yok" sonra, başka bölümü yazan dışarıda', () => {
  const ilanlar = [
    { id: 1, title: 'Intern, Türkiye' },
    { id: 2, title: 'Stajyer', description: 'Makine Mühendisliği bölümü' },
    { id: 3, title: 'Stajyer', description: 'Bilgisayar Mühendisliği bölümü' },
    { id: 4, title: 'Üretim Stajyeri' },
  ];
  assert.equal(bolumEslesmesi(ilanlar[0], ['makine-muhendisligi']), 'yok');
  assert.equal(bolumEslesmesi(ilanlar[2], ['makine-muhendisligi']), 'baska');
  const { eslesen, bolumsuz } = bolumeGoreAyir(ilanlar, ['makine-muhendisligi']);
  assert.deepEqual([...eslesen, ...bolumsuz].map((x) => x.id), [2, 1, 4]);
  assert.equal(BOLUM_YOK, 'Bölüm kaynakta yok');
  /* Liste aynı kuralı uyguluyor ve ara başlığı basıyor. */
  const liste = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(liste, /bolumeGoreAyir\(siralanmis, acikBolumler/);
  assert.match(liste, /data-bolum-yok/);
});

test('81 il seçilebiliyor; ilanı olmayanlar ayrı grupta', () => {
  const { ilanli, ilansiz } = ilSecenekleri([{ il: 'İstanbul', adet: 117 }, { il: 'Ankara', adet: 6 }]);
  assert.equal(ilanli.length + ilansiz.length, 81);
  assert.ok(ilansiz.includes('Konya'));
  const html = aramaFormuHtml({ sayacMetni: null, bolumler: [], iller: [{ il: 'Ankara', adet: 6 }], donemler: [] });
  assert.match(html, /<optgroup label="İlanı olmayan iller">.*<option value="Konya">Konya<\/option>/);
  assert.match(oku('src/components/MatchedInternshipsView.tsx'), /<optgroup label="İlanı olmayan iller">/);
  assert.match(oku('src/components/AnaSayfaArama.tsx'), /<optgroup label="İlanı olmayan iller">/);
});

test('ilanı olmayan il: "Bu ilde kariyer sayfasında açık ilan yok.", kariyer merkezi ve hazır mektup', () => {
  assert.equal(IL_YOK_CUMLESI, 'Bu ilde kariyer sayfasında açık ilan yok.');
  const p = aramaParametreleri('?city=Konya');
  const html = aramaSonucuHtml({
    ilanlar: [{ id: 1, title: 'Intern', city: 'İstanbul', country_code: 'TR' }],
    parametre: p,
    etiketler,
    merkezler: (il) => (il === 'Konya' ? [{ universite: 'Selçuk Üniversitesi', url: 'https://kariyer.selcuk.edu.tr' }] : []),
    bugun: BUGUN,
  });
  assert.match(html, /Bu ilde kariyer sayfasında açık ilan yok\./);
  assert.match(html, /Selçuk Üniversitesi/);
  assert.match(html, /\/rehber\/staj-basvuru-epostasi/);
  /* React tarafı da aynı cümle ve blok. */
  const sonucYok = oku('src/components/SonucYok.tsx');
  assert.match(sonucYok, /\{IL_YOK_CUMLESI\}/);
  assert.match(sonucYok, /Hazır başvuru mektubunu aç/);
});

test('sunucunun bastığı liste süzülüyor: Ankara + makine, BCG ilk değil', () => {
  const ilanlar = [
    { id: 'bcg', title: 'Intern, Türkiye', city: 'İstanbul', country_code: 'TR', posted_at: '2026-11-29', companies: { name: 'Boston Consulting Group' } },
    { id: 'a1', title: 'Üretim Stajyeri', city: 'Ankara', country_code: 'TR', posted_at: '2026-11-28', companies: { name: 'X' } },
    { id: 'a2', title: 'Stajyer', description: 'Makine Mühendisliği öğrencileri', city: 'Çankaya', country_code: 'TR', posted_at: '2026-11-01', companies: { name: 'Y' } },
    { id: 'a3', title: 'Stajyer', description: 'Hukuk Fakültesi öğrencisi', city: 'Ankara', country_code: 'TR', posted_at: '2026-11-27' },
    { id: 'eski', title: 'Stajyer', city: 'Ankara', country_code: 'TR', application_deadline: '2026-01-01' },
  ];
  const p = aramaParametreleri('?city=Ankara&bolum=makine-muhendisligi');
  const { liste, bolumsuzBaslangici } = aramaSonucu(ilanlar, p, BUGUN);
  assert.deepEqual(liste.map((x) => x.id), ['a2', 'a1']);
  assert.equal(bolumsuzBaslangici, 1);
  const html = aramaSonucuHtml({ ilanlar, parametre: p, etiketler, merkezler: () => [], bugun: BUGUN });
  assert.match(html, /data-bolum-yok/);
  assert.doesNotMatch(html, /Boston Consulting Group/);
  /* Statik kart listesi değiştiriliyor; parametresiz adres dokunulmuyor. */
  assert.equal(kartListesiniDegistir('a<ul class="sv-kartlar"><li>x</li></ul>b', 'Y'), 'aYb');
  assert.equal(aramaParametreleri(''), null);
  const ara = oku('functions/_middleware.ts');
  assert.match(ara, /istekYolu === '\/staj-ilanlari' && aramaParametreleri\(istekAdresi\.search\)/);
});

test('bölüm sayfası: metninde bölümü açıkça yazan ilan listeye giriyor ve başa geliyor', async () => {
  const m = await import('../src/lib/bolum-ilanlari.mjs');
  const sektorler = [{ id: 's1', slug: m.bolumIlanAlani('makine-muhendisligi'), ad: 'Makine' }];
  const uzun = ' ' + Array.from({ length: 30 }, () => 'Ekipte üretim planlama kalite kontrol süreç iyileştirme çalışmaları').join(' ') + '.';
  const r = m.bolumIlanlari({
    bolumSlug: 'makine-muhendisligi',
    sektorler,
    simdi: Date.parse('2026-11-30'),
    ilanlar: [
      { id: 'a', title: 'Satış Stajyeri', description: 'İşletme bölümü öğrencileri.' + uzun, country_code: 'TR', alan_idleri: [] },
      { id: 'b', title: 'Stajyer', description: 'Makine Mühendisliği öğrencileri başvurabilir.' + uzun, country_code: 'DE', alan_idleri: [] },
    ],
  });
  assert.deepEqual(r.ilanlar.map((x) => x.id), ['b']);
});
