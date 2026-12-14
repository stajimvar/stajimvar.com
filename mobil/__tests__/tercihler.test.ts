/**
 * Staj / iş tercihleri (mobil, 14 Aralık 2026). Sahte istemci; ağ yok.
 * Kural: web'in arayisTercihleriniKaydet'iyle aynı sütunlar ve aynı
 * temizlik, web formu gibi bir tarafın dört sütunu birlikte; yalnız kendi
 * satırı. Sözlük web modülünün kendisi ve göçteki kısıtlarla aynı.
 */
import {
  ayEtiketi,
  ayniAy,
  aySecenekleri,
  CALISMA_SEKLI_SECENEKLERI,
  cokluSecimCevir,
  isDegistiMi,
  isGovdesi,
  isTercihiOku,
  IS_TURU_SECENEKLERI,
  POZISYON_EN_UZUN,
  POZISYON_SINIRI,
  pozisyonCikar,
  pozisyonEkle,
  stajDegistiMi,
  stajGovdesi,
  stajTercihiOku,
  STAJ_SURESI_SECENEKLERI,
  STAJ_TURU_SECENEKLERI,
  tercihleriKaydet,
  type IsTercihi,
  type StajTercihi,
} from '../src/veri/tercihler';

/* Node tipleri eklenmeden (arayis.test.ts ile aynı kalıp). */
declare const require: (m: string) => any;
declare const __dirname: string;
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
const { join } = require('path') as { join: (...p: string[]) => string };

jest.mock('expo-secure-store', () => ({}));

const web = (yol: string) => readFileSync(join(__dirname, '../..', yol), 'utf8');

function istemci(yanit: { error: unknown } = { error: null }) {
  const z = { update: jest.fn(), eq: jest.fn(() => Promise.resolve(yanit)) };
  z.update.mockReturnValue(z);
  return { z, from: jest.fn(() => z) };
}

const BOS_STAJ: StajTercihi = { stajTuru: null, stajBaslangic: null, stajSuresi: null, stajCalismaSekli: [] };
const BOS_IS: IsTercihi = { isTuru: [], isPozisyonlari: [], isBaslangic: null, isCalismaSekli: [] };

test('okuma: tam profildeki (web toStudentProfile) alanlar; eksikse boş', () => {
  const p = {
    stajTuru: 'zorunlu',
    stajBaslangic: '2027-06-15',
    stajSuresi: '40',
    stajCalismaSekli: ['Remote', 'Hybrid'],
    isTuru: ['part_time'],
    isPozisyonlari: ['Veri Analisti'],
    isBaslangic: '2027-09-01',
    isCalismaSekli: ['On-site'],
  };
  expect(stajTercihiOku(p as never)).toEqual({ stajTuru: 'zorunlu', stajBaslangic: '2027-06-15', stajSuresi: '40', stajCalismaSekli: ['Remote', 'Hybrid'] });
  expect(isTercihiOku(p as never)).toEqual({ isTuru: ['part_time'], isPozisyonlari: ['Veri Analisti'], isBaslangic: '2027-09-01', isCalismaSekli: ['On-site'] });
  expect(stajTercihiOku({} as never)).toEqual(BOS_STAJ);
  expect(isTercihiOku({} as never)).toEqual(BOS_IS);
  /* Okunan dizi kopyalanıyor: formdaki değişiklik profil nesnesini bozmasın. */
  const k = isTercihiOku(p as never);
  k.isTuru.push('full_time');
  expect(p.isTuru).toEqual(['part_time']);
});

test('staj gövdesi: dört sütun birlikte; Fark etmez/Belirtilmedi → null; ay YYYY-AA-01', () => {
  const ay = aySecenekleri(new Date('2026-12-14T10:00:00Z'))[7].id;
  expect(ay).toBe('2027-07-01');
  expect(stajGovdesi({ stajTuru: null, stajBaslangic: ay, stajSuresi: null, stajCalismaSekli: [' Remote ', ''] })).toEqual({
    staj_turu: null,
    staj_baslangic: '2027-07-01',
    staj_suresi: null,
    staj_calisma_sekli: ['Remote'],
  });
  expect(stajGovdesi(BOS_STAJ)).toEqual({ staj_turu: null, staj_baslangic: null, staj_suresi: null, staj_calisma_sekli: [] });
  /* Boş metin tarih null olur (web'in `metin`'i). */
  expect(stajGovdesi({ ...BOS_STAJ, stajBaslangic: '  ' }).staj_baslangic).toBeNull();
});

test('iş gövdesi: diziler kırpılır, boşlar atılır, en çok 10 pozisyon', () => {
  const onBir = Array.from({ length: 11 }, (_, i) => `Pozisyon ${i + 1}`);
  const g = isGovdesi({ isTuru: ['full_time', ' '], isPozisyonlari: ['  ', ...onBir], isBaslangic: '2027-01-01', isCalismaSekli: [] });
  expect(Object.keys(g)).toEqual(['is_turu', 'is_pozisyonlari', 'is_baslangic', 'is_calisma_sekli']);
  expect(g.is_turu).toEqual(['full_time']);
  expect(g.is_pozisyonlari).toHaveLength(POZISYON_SINIRI);
  expect(g.is_pozisyonlari[0]).toBe('Pozisyon 1');
  expect(g.is_baslangic).toBe('2027-01-01');
});

test('sütun adları web\'in arayisTercihleriniKaydet gövdesiyle birebir; web formu da bir tarafı tümüyle gönderiyor', () => {
  const kaynak = web('src/lib/queries/index.ts');
  const govde = kaynak.slice(kaynak.indexOf('export async function arayisTercihleriniKaydet'), kaynak.indexOf('export async function arayisiOnayla'));
  const webSutunlari = [...govde.matchAll(/govde\.(\w+) =/g)].map((m) => m[1]).sort();
  const mobil = [...Object.keys(stajGovdesi(BOS_STAJ)), ...Object.keys(isGovdesi(BOS_IS))].sort();
  expect(webSutunlari).toHaveLength(8);
  expect(mobil).toEqual(webSutunlari);
  /* Web temizliği: dizi = trim + filter(Boolean); metin = trim ya da null. */
  expect(govde).toMatch(/\(v \?\? \[\]\)\.map\(\(x\) => x\.trim\(\)\)\.filter\(Boolean\)/);
  /* Web formu (TercihFormu.gonder) her tarafın dört alanını birlikte yolluyor. */
  const form = web('src/components/ArayisKartlari.tsx');
  const yama = form.slice(form.indexOf('const yama: ArayisTercihleri'), form.indexOf('await kaydet(yama)'));
  for (const ad of ['stajTuru', 'stajBaslangic', 'stajSuresi', 'stajCalismaSekli', 'isTuru', 'isPozisyonlari', 'isBaslangic', 'isCalismaSekli']) {
    expect([ad, yama.includes(`${ad}:`)]).toEqual([ad, true]);
  }
});

test('sözlük web modülüyle ve göçteki kısıtlarla aynı', () => {
  expect(STAJ_TURU_SECENEKLERI.map((x) => x.id)).toEqual(['zorunlu', 'gonullu']);
  expect(STAJ_SURESI_SECENEKLERI.map((x) => x.id)).toEqual(['20', '30', '40', '60', 'uzun']);
  expect(IS_TURU_SECENEKLERI.map((x) => x.id)).toEqual(['part_time', 'full_time']);
  expect(CALISMA_SEKLI_SECENEKLERI.map((x) => [x.id, x.etiket])).toEqual([
    ['On-site', 'Ofisten'],
    ['Hybrid', 'Hibrit'],
    ['Remote', 'Uzaktan'],
  ]);
  const goc = web('supabase/migrations/20270310010000_arayis_tercihleri_ve_davet.sql');
  const kisit = (ad: string) => {
    const m = new RegExp(`add constraint ${ad}\\s+check \\(([^;]*)\\);`).exec(goc);
    return [...(m?.[1] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]);
  };
  expect(kisit('staj_turu_gecerli')).toEqual(['zorunlu', 'gonullu']);
  expect(kisit('staj_suresi_gecerli')).toEqual(['20', '30', '40', '60', 'uzun']);
  expect(kisit('is_turu_gecerli')).toEqual(['part_time', 'full_time']);
  expect(kisit('staj_calisma_sekli_gecerli')).toEqual(['On-site', 'Hybrid', 'Remote']);
  expect(kisit('is_calisma_sekli_gecerli')).toEqual(['On-site', 'Hybrid', 'Remote']);
  /* Pozisyon kısıtı: ≤ 10 öğe, toplam ≤ 800 karakter; 10 × 80 sınırın içinde. */
  expect(goc).toMatch(/cardinality\(is_pozisyonlari\) <= 10/);
  expect(goc).toMatch(/array_to_string\(is_pozisyonlari, ''\)\), 0\) <= 800/);
  expect(POZISYON_SINIRI * POZISYON_EN_UZUN).toBeLessThanOrEqual(800);
});

test('yazma: student_profiles, yalnız kendi satırı, gövde aynen', async () => {
  const i = istemci();
  const g = stajGovdesi({ stajTuru: 'gonullu', stajBaslangic: '2027-07-01', stajSuresi: '20', stajCalismaSekli: ['Remote'] });
  await tercihleriKaydet('u1', g, i as never);
  expect(i.from).toHaveBeenCalledWith('student_profiles');
  expect(i.z.update).toHaveBeenCalledWith({ staj_turu: 'gonullu', staj_baslangic: '2027-07-01', staj_suresi: '20', staj_calisma_sekli: ['Remote'] });
  expect(i.z.eq).toHaveBeenCalledWith('id', 'u1');
  /* Damga ve anahtar sütunları gönderilmiyor. */
  expect(Object.keys(i.z.update.mock.calls[0][0]).some((k: string) => /_at$|arayan/.test(k))).toBe(false);
  await expect(tercihleriKaydet('u1', g, istemci({ error: { message: 'permission denied' } }) as never)).rejects.toThrow();
});

test('değişti mi: gövdeyle ölçülür; çoklu seçimde sıra değişikliği sayılmaz', () => {
  const ilk: StajTercihi = { ...BOS_STAJ, stajCalismaSekli: ['On-site', 'Remote'] };
  expect(stajDegistiMi(ilk, { ...ilk })).toBe(false);
  expect(stajDegistiMi(ilk, { ...ilk, stajCalismaSekli: ['Remote', 'On-site'] })).toBe(false);
  expect(stajDegistiMi(ilk, { ...ilk, stajTuru: 'zorunlu' })).toBe(true);
  expect(stajDegistiMi(ilk, { ...ilk, stajBaslangic: '2027-07-01' })).toBe(true);
  expect(isDegistiMi(BOS_IS, { ...BOS_IS, isPozisyonlari: ['Veri Analisti'] })).toBe(true);
  /* Yalnız boşluk farkı gövdeyi değiştirmez. */
  expect(isDegistiMi({ ...BOS_IS, isPozisyonlari: ['A'] }, { ...BOS_IS, isPozisyonlari: [' A '] })).toBe(false);
});

test('ay seçici: Türkçe ay adları, 18 ay, İstanbul\'a göre bugünkü aydan', () => {
  const liste = aySecenekleri(new Date('2026-12-14T10:00:00Z'));
  expect(liste).toHaveLength(18);
  expect(liste[0]).toEqual({ id: '2026-12-01', etiket: 'Aralık 2026' });
  expect(liste[1]).toEqual({ id: '2027-01-01', etiket: 'Ocak 2027' });
  expect(liste[17]).toEqual({ id: '2028-05-01', etiket: 'Mayıs 2028' });
  expect(liste.map((x) => x.etiket).slice(1, 13)).toEqual([
    'Ocak 2027', 'Şubat 2027', 'Mart 2027', 'Nisan 2027', 'Mayıs 2027', 'Haziran 2027',
    'Temmuz 2027', 'Ağustos 2027', 'Eylül 2027', 'Ekim 2027', 'Kasım 2027', 'Aralık 2027',
  ]);
  /* 31 Aralık 22:30 UTC İstanbul'da 1 Ocak 01:30: liste Ocak'tan başlar. */
  expect(aySecenekleri(new Date('2026-12-31T22:30:00Z'))[0].etiket).toBe('Ocak 2027');
  expect(liste.every((x) => /^\d{4}-\d{2}-01$/.test(x.id))).toBe(true);
});

test('ay etiketi: kayıtlı başka bir gün o ayın adıyla görünür; aynı ay eşleşir; geçersiz null', () => {
  expect(ayEtiketi('2027-07-01')).toBe('Temmuz 2027');
  expect(ayEtiketi('2027-06-15')).toBe('Haziran 2027');
  expect(ayEtiketi(null)).toBeNull();
  expect(ayEtiketi('2027-13-01')).toBeNull();
  expect(ayEtiketi('bozuk')).toBeNull();
  expect(ayniAy('2027-06-01', '2027-06-15')).toBe(true);
  expect(ayniAy('2027-06-01', '2027-07-01')).toBe(false);
  expect(ayniAy('2027-06-01', null)).toBe(false);
});

test('pozisyon ekleme: kırpılır; boş, aynısı ve 11. eklenmez', () => {
  expect(pozisyonEkle([], '   ')).toEqual({ liste: [], sorun: 'bos' });
  expect(pozisyonEkle([], '  Veri   Analisti ')).toEqual({ liste: ['Veri Analisti'], sorun: null });
  expect(pozisyonEkle(['Veri Analisti'], 'veri analisti').sorun).toBe('cift');
  /* Türkçe İ/ı: "İK Uzmanı" ile "ik uzmanı" aynı. */
  expect(pozisyonEkle(['İK Uzmanı'], 'ik uzmanı').sorun).toBe('cift');
  const dolu = Array.from({ length: POZISYON_SINIRI }, (_, i) => `P${i}`);
  expect(pozisyonEkle(dolu, 'Yeni')).toEqual({ liste: dolu, sorun: 'sinir' });
  expect(pozisyonEkle([], 'x'.repeat(200)).liste[0]).toHaveLength(POZISYON_EN_UZUN);
  expect(pozisyonCikar(['A', 'B', 'C'], 1)).toEqual(['A', 'C']);
});

test('çoklu seçim: aç/kapa, sözlük sırasıyla', () => {
  expect(cokluSecimCevir([], 'Remote', CALISMA_SEKLI_SECENEKLERI)).toEqual(['Remote']);
  expect(cokluSecimCevir(['Remote'], 'On-site', CALISMA_SEKLI_SECENEKLERI)).toEqual(['On-site', 'Remote']);
  expect(cokluSecimCevir(['On-site', 'Remote'], 'Remote', CALISMA_SEKLI_SECENEKLERI)).toEqual(['On-site']);
});
