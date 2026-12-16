import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sayaclariDuzenle, sayacSatiri, rehberSayilari, ilSayisi } from '../src/lib/site-sayaclari.mjs';
import { sirketBasinaSinirla, sirketBasinaYay } from '../src/lib/anasayfa-arama.mjs';
import { kararSeridi, KAYNAKTA_YOK } from '../src/lib/karar-seridi.mjs';
import { kaynaktakiDonem, acikDonem, donemBitisi, DONEM_YOK } from '../src/lib/staj-turu.mjs';
import { resolveListingCountry } from '../src/lib/global-preferences.mjs';
import { stajIlanlariBasligi } from '../src/lib/seo/staj-ilanlari-basligi.mjs';
import { kesikBaslik } from '../src/lib/staj-raporu.mjs';

/*
  YAYINDAKİ SAYILAR TEK KAYNAKTAN (30 Kasım 2026)

  Canlıda /staj-ilanlari "Türkiye 147, İstanbul 111", /staj-raporu
  "Türkiye 148, İstanbul 51" diyordu. Bu dosya işin "bitti" ölçütlerini
  kilitliyor; konum kuralı ve SQL tarafı tests/konum-cozumleme.test.mjs'te.
*/

const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const ON = oku('scripts/onrender.mjs');

test('İstanbul sayısı: rapor ve /staj-ilanlari şehir dökümü aynı sayaçtan', () => {
  /* Rapor ve /staj-ilanlari dökümü ön render'da aynı `ilanSayaclari` nesnesinden. */
  assert.match(ON, /const r = stajRaporu\(ilanSayaclari\);/);
  assert.match(ON, /ilanSayaclari\.iller\.slice\(0, 12\)\.map\(\(x\) => \(\{ ad: x\.il, adet: x\.adet \}\)\)/);
  /* Ham metinden şehir etiketi (Besiktas, FABRIKA...) artık döküme girmiyor. */
  assert.doesNotMatch(ON, /const ad = konumEtiketi\(ham\);\s*sehirSayaci\.set/);
  /* Tarayıcıdaki rapor da aynı RPC. */
  assert.match(oku('src/components/StajRaporu.tsx'), /sayaclariGetir\(supabase\)/);
  /* Katalog (liste) ili `il` sütunundan sayıyor; tetikleyici aynı kuralla yazıyor. */
  const goc = oku('supabase/migrations/20270130010000_konum_cozumleme.sql');
  assert.match(goc, /before insert or update of city, country_code on public\.listings/);
  const s = sayaclariDuzenle({ iller: [{ il: 'İstanbul', adet: 111 }] });
  assert.equal(ilSayisi(s, 'İstanbul'), 111);
});

test('ana sayfa: sayaç satırı ilk kartlardan önce; süzgeçler panelde, ayrı form yok', () => {
  assert.equal(
    sayacSatiri(sayaclariDuzenle({ turkiye: 147, kontrolEdilenTurkiye: 140, sonKontrolTurkiye: '2026-11-30T05:00:00Z' })),
    '147 açık Türkiye ilanı · 140 bağlantı kontrol edildi · son kontrol 30 Kasım 2026',
  );
  assert.equal(sayacSatiri(sayaclariDuzenle(null)), null);
  /* Ön render: satır kartlardan önce; form yok (30 Kasım 2026, kullanıcı isteği). */
  const sayacYeri = ON.indexOf('<p class="sv-sayac" data-sayac>');
  assert.ok(sayacYeri > 0 && sayacYeri < ON.indexOf('ilanKartlari +', sayacYeri));
  assert.doesNotMatch(ON, /<form class="sv-arama"/);
  /* Panel: bölüm, gönüllü ve dönem (şehir ve zorunlu zaten vardı). */
  const liste = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(liste, /<FiltreBlogu baslik="Bölüm" ikon=\{<BookOpen \/>\}/);
  assert.match(liste, /etiket="Gönüllü staja uygun"/);
  assert.match(liste, /<FiltreBlogu baslik="Dönem" ikon=\{<Calendar \/>\}/);
  assert.doesNotMatch(oku('src/components/AnaSayfaArama.tsx'), /<form/);
  /* Panel görünürken kalan sayfalar isteniyor: dönem ve staj türü yalnız ilk sayfadan sayılmasın. */
  assert.match(liste, /const panelGorunur = filtreAcik \|\| genisEkran;/);
  assert.match(liste, /!siralamaTumu && !panelGorunur &&/);
  assert.match(liste, /hasMoreCountriesPage \? 'Dönemler yükleniyor…' : DONEM_YOK/);
});

test('varsayılan liste Türkiye; yurt dışı ayrı görünüm; başlık yılsız', () => {
  assert.equal(resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: [], locale: 'de-DE', cloudflareCountry: 'DE' }), 'TR');
  assert.match(ON, /const TOHUM_ULKESI = 'TR';/);
  assert.equal(stajIlanlariBasligi(), 'Güncel staj ilanları — Stajyer iş ilanları | StajımVar');
});

test('ana sayfa: her şirketin ilk 2 ilanı önce, kalanlar sonraki turda; hiçbir ilan atılmıyor', () => {
  const ilanlar = [
    { id: 1, company_id: 'a' }, { id: 2, company_id: 'a' }, { id: 3, company_id: 'b' },
    { id: 4, company_id: 'a' }, { id: 5, companyName: 'C' }, { id: 6, companyName: 'c' }, { id: 7, companyName: 'C' },
  ];
  assert.deepEqual(sirketBasinaSinirla(ilanlar).map((x) => x.id), [1, 2, 3, 5, 6]);
  const yayilmis = sirketBasinaYay(ilanlar).map((x) => x.id);
  assert.deepEqual(yayilmis, [1, 2, 3, 5, 6, 4, 7]);
  /* İlk tur ön render'ın kartlarıyla aynı. */
  assert.deepEqual(yayilmis.slice(0, 5), sirketBasinaSinirla(ilanlar).map((x) => x.id));
  /* Ön render ilk kartları, React bütün listeyi aynı kurala göre diziyor. */
  assert.match(ON, /sirketBasinaSinirla\(tohumIlanlari\.length \? tohumIlanlari : ilanlar\)/);
  assert.match(oku('src/components/MatchedInternshipsView.tsx'), /sirketBasinaYay\(filteredListings, sirketBasinaEnFazla/);
  assert.match(oku('src/App.tsx'), /sirketBasinaEnFazla=\{stajIlanlariAdresi \? undefined : ANASAYFA_SIRKET_BASINA_KART\}/);
});

test('karar şeridi: yalnız ilanda açık yazan; boş alan "kaynakta yok", varsayılan doldurulmuyor', () => {
  const bos = kararSeridi({ city: 'FABRIKA', country_code: 'TR', work_type: 'On-site', origin: 'scraped', is_paid: null });
  assert.deepEqual(bos.map((x) => x.etiket), ['Son başvuru', 'Şehir', 'Çalışma şekli', 'Dil', 'Ücret']);
  assert.ok(bos.every((x) => x.yok && x.deger === KAYNAKTA_YOK), JSON.stringify(bos));

  const dolu = kararSeridi({
    application_deadline: '2027-01-15', city: 'Besiktas, Istanbul Turkey', country_code: 'TR',
    work_type: 'Hybrid', original_language: 'en', is_paid: true, stipend_text: 'Asgari ücret',
  });
  assert.deepEqual(dolu.map((x) => x.deger), ['15 Ocak 2027', 'Beşiktaş, İstanbul', 'Hibrit', 'İngilizce', 'Asgari ücret']);
  /* Şirketin kendi formunda seçtiği "İş yerinde" açık beyan. */
  assert.equal(kararSeridi({ work_type: 'On-site', origin: 'employer_posted' })[2].deger, 'İş yerinde');
  /* İstemci biçimi (camelCase) aynı sonucu veriyor. */
  assert.equal(kararSeridi({ applicationDeadline: '2027-01-15', stipend: { isPaid: false } })[4].deger, 'Ücretsiz');
  /* Başvurmadan önce kutusu yerinde. */
  assert.match(oku('src/lib/seo/ilan-sayfasi.mjs'), /basvurmadanOnce\(ilan, simdi\)/);
});

test('dönem yalnız kaynakta açıkça yazıyorsa; "All Year" hiçbir zaman; geçmiş dönem açık sayılmıyor', () => {
  assert.equal(kaynaktakiDonem({ term: 'All Year', origin: 'scraped' }), null);
  /* Şirket formu dönem sormuyor, 'All Year'ı kendiliğinden yazıyor (lib/ilan-formu). */
  assert.equal(kaynaktakiDonem({ term: 'All Year', origin: 'employer_posted' }), null);
  assert.equal(kaynaktakiDonem({ term: 'Summer 2026', origin: 'scraped' }), 'Yaz 2026');
  assert.equal(donemBitisi('Summer 2026'), '2026-09-30');
  assert.equal(donemBitisi('Long-term 2026'), '2026-12-31');
  const bugun = '2026-11-30';
  assert.equal(acikDonem({ term: 'Summer 2026' }, bugun), null);
  assert.equal(acikDonem({ term: 'Summer 2026', application_deadline: '2026-12-15' }, bugun), 'Yaz 2026');
  assert.equal(acikDonem({ term: 'Summer 2026', application_deadline: '2026-11-01' }, bugun), null);
  assert.equal(acikDonem({ term: 'Long-term 2026' }, bugun), 'Uzun dönem 2026');
  assert.equal(acikDonem({ term: 'All Year', origin: 'employer_posted' }, bugun), null);
  assert.equal(acikDonem({ term: 'Summer 2027' }, bugun), 'Summer 2027');
  /* Rapor kesik il listesini adıyla yazıyor. */
  assert.equal(kesikBaslik('İller', 8, 10, 'il'), 'İller (ilk 8 il, toplam 10 il)');
  assert.equal(kesikBaslik('İller', 8, 8, 'il'), 'İller');
});

test('sıralama aracı: başlıkta ve ilk cümlede 2025; "yakında" vaadi yok', () => {
  const arac = oku('src/components/Araclar.tsx');
  assert.match(arac, /Sıralama tahmini: \{YKS_KAYNAK\.yil\} ÖSYM dağılımı/);
  assert.match(arac, /Bu hesap \{YKS_KAYNAK\.yil\} dağılımıdır/);
  assert.match(oku('src/data/yks2025.ts'), /yil: 2025/);
  assert.match(ON, /'YKS sıralama tahmini \(2025 dağılımı\) \| StajımVar'/);
  assert.match(oku('src/lib/seo/arac-metinleri.mjs'), /p\('Bu hesap 2025 dağılımıdır:/);
  for (const d of ['src/components/Araclar.tsx', 'src/lib/seo/arac-metinleri.mjs']) {
    assert.doesNotMatch(oku(d), /güncellenecek|yakında/i, d);
  }
});

test('rehber sayısı tek fonksiyondan; Hakkımızda, kariyer merkezleri ve /rehber aynı sayı', () => {
  assert.deepEqual(
    rehberSayilari([{ kategori: 'ogrenci' }, { kategori: 'ogrenci' }, { kategori: 'isveren' }]),
    { ogrenci: 2, isveren: 1, toplam: 3 },
  );
  assert.match(oku('src/data/rehberler.tsx'), /export const REHBER_SAYILARI = rehberSayilari\(REHBERLER\);/);
  const kurumsal = oku('src/components/CorporatePages.tsx');
  assert.doesNotMatch(kurumsal, /REHBERLER\.length/);
  assert.equal((kurumsal.match(/REHBER_SAYILARI\.ogrenci/g) || []).length, 3);
  assert.match(oku('src/components/GuidePages.tsx'), /\{REHBER_SAYILARI\.ogrenci\} yazı/);
});
