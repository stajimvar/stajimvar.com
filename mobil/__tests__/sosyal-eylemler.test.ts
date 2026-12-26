/**
 * Yeni sosyal eylemler (25 Aralık 2026): yorum yaz/sil, bağlantı, mesaj.
 * Neyi koruyor: hızlı iki dokunuş tek istek; hata web'in cümlesiyle çıkar
 * ve kilit açılır (yeniden denenebilir); kural sunucudan okunur.
 * Sahte istemci; ağ yok, canlı Supabase'e istek yok.
 */
import {
  baglantiDurumu,
  baglantiEngeli,
  baglantiGorunumu,
  baglantiKaldir,
  baglantiYanitla,
  baglantiYenidenBaslat,
  baglantiYenidenGonder,
  ENGEL_CUMLELERI,
  mesajEtiketi,
  type BaglantiBilgisi,
} from '../src/veri/baglanti';
import { begeniHaberiniIsle, etkilesimDinle, etkilesimDuyur } from '../src/veri/etkilesim-yayini';
import { ortakKuluplerGetir } from '../src/veri/kisi';
import { baglantiKur } from '../src/veri/kisi-onerileri';
import { mesajGonder, sohbetKimligiGetir } from '../src/veri/mesaj';
import { kilitliCalistir } from '../src/veri/tek-islem';
import { paylasimYorumlariGetir, yorumBegeniDegistir, yorumSayilariGetir, yorumSil, yorumSirasi, yorumYaz, type PaylasimYorumu } from '../src/veri/yorum';

jest.mock('expo-secure-store', () => ({}));

declare const __dirname: string;
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
const { join } = require('path') as { join: (...p: string[]) => string };
const oku = (yol: string) => readFileSync(join(__dirname, '..', yol), 'utf8');

const BEN = '11111111-1111-1111-1111-111111111111';
const HEDEF = '22222222-2222-2222-2222-222222222222';

type Sonuc = { data?: unknown; error?: unknown };
/* Her çağrı kaydedilir; yanıt bir sonraki turda gelir (gerçek ağdaki gibi iki dokunuş üst üste binsin). */
function sahte(yanit: (ad: string, sira: number) => Sonuc = () => ({ data: null, error: null })) {
  const cagrilar: { ad: string; adimlar: [string, unknown[]][] }[] = [];
  const sayac: Record<string, number> = {};
  const coz = (ad: string) => {
    sayac[ad] = (sayac[ad] ?? 0) + 1;
    const r = { data: null, error: null, ...yanit(ad, sayac[ad]) };
    return new Promise((c) => setTimeout(() => c(r), 0));
  };
  const istemci = {
    from: (ad: string) => {
      const kayit = { ad, adimlar: [] as [string, unknown[]][] };
      cagrilar.push(kayit);
      const sonuc = coz(ad);
      const z: any = { then: (a: any, b: any) => sonuc.then(a, b) };
      for (const y of ['select', 'eq', 'or', 'insert', 'update', 'delete', 'order']) {
        z[y] = (...arg: unknown[]) => {
          kayit.adimlar.push([y, arg]);
          return z;
        };
      }
      return z;
    },
    rpc: (ad: string, arg: unknown) => {
      cagrilar.push({ ad: `rpc:${ad}`, adimlar: [['arg', [arg]]] });
      return coz(ad);
    },
  };
  return { istemci: istemci as never, cagrilar };
}

const mesajSatiri = { id: 'm1', sohbet_id: 's1', gonderen: BEN, metin: 'Merhaba', created_at: '2026-12-25T10:00:00Z' };

/* Ekranların kullandığı kalıp: kilitliCalistir(kilit, () => veri işlevi). */
const EYLEMLER: { ad: string; tablo: string; calis: (i: never) => Promise<unknown>; basari: unknown; hata: string }[] = [
  { ad: 'yorum yaz', tablo: 'post_comments', calis: (i) => yorumYaz('p1', 'Tebrikler', null, i), basari: null, hata: 'Yorum gönderilemedi. Bağlantını kontrol edip yeniden dene.' },
  { ad: 'yorum sil', tablo: 'post_comments', calis: (i) => yorumSil('y1', i), basari: null, hata: 'Yorum silinemedi. Bağlantını kontrol edip yeniden dene.' },
  { ad: 'bağlantı kur', tablo: 'connections', calis: (i) => baglantiKur(BEN, HEDEF, i), basari: null, hata: 'İstek gönderilemedi. Bağlantını kontrol edip yeniden dene.' },
  { ad: 'mesaj', tablo: 'mesaj_gonder', calis: (i) => mesajGonder(HEDEF, 'Merhaba', i), basari: mesajSatiri, hata: 'Mesaj gönderilemedi. Bağlantını kontrol edip yeniden dene.' },
];

test.each(EYLEMLER)('$ad: iki hızlı dokunuş tek istek', async ({ calis, basari }) => {
  const { istemci, cagrilar } = sahte(() => ({ data: basari }));
  const kilit = { current: false };
  const is = async () => void (await calis(istemci));
  const sonuclar = await Promise.all([kilitliCalistir(kilit, is), kilitliCalistir(kilit, is)]);
  expect(sonuclar).toEqual([true, false]);
  expect(cagrilar).toHaveLength(1);
  expect(kilit.current).toBe(false);
});

test.each(EYLEMLER)('$ad: hata cümlesi çıkar, kilit açılır, ikinci deneme gider', async ({ calis, basari, hata }) => {
  const { istemci, cagrilar } = sahte((_ad, sira) => (sira === 1 ? { error: { message: 'boom' } } : { data: basari }));
  const kilit = { current: false };
  const is = async () => void (await calis(istemci));
  await expect(kilitliCalistir(kilit, is)).rejects.toThrow(hata);
  expect(kilit.current).toBe(false);
  await expect(kilitliCalistir(kilit, is)).resolves.toBe(true);
  expect(cagrilar).toHaveLength(2);
});

test('ekranlar kilidi gerçekten kullanıyor ve metni başarıdan önce silmiyor', () => {
  const yorum = oku('src/bilesenler/Yorumlar.tsx');
  expect(yorum).toMatch(/kilitliCalistir\(kilit, async[\s\S]*?await yorumYaz\([^)]*\);\s*yaz\(''\);/);
  expect(yorum).toMatch(/kilitliCalistir\(silKilidi/);
  expect(yorum).toMatch(/\{y\.silebilir \? \(/);
  expect(oku('src/bilesenler/KisiEylemleri.tsx')).toMatch(/kilitliCalistir\(kilit, async[\s\S]*?await is\(\);\s*await oku\(\);/);
  expect(oku('app/sohbet/yeni.tsx')).toMatch(/kilitliCalistir\(kilit, async[\s\S]*?await mesajGonder\(/);
  expect(oku('app/sohbet/[id].tsx')).toMatch(/gonderKilidi\.current \|\|[\s\S]*?gonderKilidi\.current = true;[\s\S]*?finally \{\s*gonderKilidi\.current = false;/);
});

/* ------------------------------------------------------------ yorum */

test('yorum: boş, uzun ve uygunsuz metin sunucuya gitmez; sunucu kodları web cümlesi', async () => {
  const { istemci, cagrilar } = sahte();
  await expect(yorumYaz('p', '   ', null, istemci)).rejects.toThrow('Yorum boş olamaz.');
  await expect(yorumYaz('p', 'a'.repeat(501), null, istemci)).rejects.toThrow('Yorum en çok 500 karakter olabilir.');
  await expect(yorumYaz('p', 'siktir', null, istemci)).rejects.toThrow('Yorumunda uygunsuz bir ifade var. Düzeltip yeniden gönder.');
  await expect(mesajGonder(HEDEF, 'siktir', istemci)).rejects.toThrow('Mesajında uygunsuz bir ifade var. Düzeltip yeniden gönder.');
  expect(cagrilar).toHaveLength(0);
  for (const [error, cumle] of [
    [{ message: 'yanit-tek-seviye' }, 'Yanıta yanıt verilemiyor; üstteki yoruma yaz.'],
    [{ message: 'yorum-uygunsuz' }, 'Yorumunda uygunsuz bir ifade var. Düzeltip yeniden gönder.'],
    [{ code: '42501', message: 'rls' }, 'Bu paylaşıma yorum yapılamıyor.'],
  ] as const) {
    await expect(yorumYaz('p', 'Selam', null, sahte(() => ({ error })).istemci)).rejects.toThrow(cumle);
  }
});

test('yorum yazımı yalnız izinli sütunlarla, kırpılmış; beğeni 23505 sessiz; sayılar tek RPC', async () => {
  const { istemci, cagrilar } = sahte();
  await yorumYaz('p1', '  Selam  ', 'u1', istemci);
  expect(cagrilar[0]).toEqual({ ad: 'post_comments', adimlar: [['insert', [{ post_id: 'p1', parent_id: 'u1', metin: 'Selam' }]]] });
  await expect(yorumBegeniDegistir('y1', true, sahte(() => ({ error: { code: '23505' } })).istemci)).resolves.toBeUndefined();
  const s = sahte(() => ({ data: [{ post_id: 'a', adet: 3 }] }));
  const sayilar = await yorumSayilariGetir(['a', 'b'], s.istemci);
  expect([...sayilar]).toEqual([['a', 3]]);
  expect(s.cagrilar).toHaveLength(1);
});

test('yorum listesi: çeviri, yanıt üst yorumun hemen altında', async () => {
  const satir = (id: string, parent_id: string | null) => ({ id, parent_id, author_id: 'a', metin: id, created_at: 'x', begendim: true, silebilir: id === '1' });
  const l = await paylasimYorumlariGetir('p', sahte(() => ({ data: [satir('1', null), satir('2', null), satir('3', '1')] })).istemci);
  expect(l[0]).toMatchObject({ ustId: null, begeniAdedi: 0, begendim: true, silebilir: true, kullaniciAdi: null });
  expect(yorumSirasi(l as PaylasimYorumu[]).map((y) => y.id)).toEqual(['1', '3', '2']);
});

/* --------------------------------------------------------- bağlantı */

const b = (durum: BaglantiBilgisi['durum'], benMiGonderdim: boolean | null = null, yenidenDenemeAni: string | null = null): BaglantiBilgisi => ({ durum, benMiGonderdim, yenidenDenemeAni });

test('bağlantı görünümü: web tablosu', () => {
  const simdi = Date.parse('2026-12-25T00:00:00Z');
  expect(baglantiGorunumu(b('yok'), 'yok')).toEqual({ tur: 'kur', yol: 'yeni' });
  /* Sebep bilinmiyorsa ya da engel/gorunmez ise düğme çizilir, karar sunucuda. */
  expect(baglantiGorunumu(b('yok'), null)).toEqual({ tur: 'kur', yol: 'yeni' });
  expect(baglantiGorunumu(b('yok'), 'farkli-alan')).toMatchObject({ tur: 'cumle', profileGit: false });
  expect(baglantiGorunumu(b('yok'), 'alanim-yok')).toMatchObject({ tur: 'cumle', profileGit: true });
  expect(baglantiGorunumu(b('bekliyor', true), 'farkli-alan')).toEqual({ tur: 'gonderildi' });
  expect(baglantiGorunumu(b('bekliyor', false), 'yok')).toEqual({ tur: 'gelen' });
  expect(baglantiGorunumu(b('kabul', false), 'farkli-alan')).toEqual({ tur: 'bagli' });
  expect(baglantiGorunumu(b('red', false), 'yok')).toEqual({ tur: 'kur', yol: 'yeniden-baslat' });
  expect(baglantiGorunumu(b('red', true, '2026-12-20T00:00:00Z'), 'yok', simdi)).toEqual({ tur: 'kur', yol: 'yeniden-gonder' });
  const bekle = baglantiGorunumu(b('red', true, '2027-01-08T12:00:00Z'), 'yok', simdi);
  expect(bekle).toMatchObject({ tur: 'bekle', metin: expect.stringMatching(/^Bağlantı kur · 8 Oca/) });
});

test('kural cümleleri web ile aynı; mesaj etiketi duruma göre', () => {
  const web = readFileSync(join(__dirname, '..', '..', 'src/components/sosyal/BaglantiDugmesi.tsx'), 'utf8').replace(/\s+/g, ' ');
  for (const c of Object.values(ENGEL_CUMLELERI)) expect(web).toContain(c);
  expect(mesajEtiketi(b('kabul'), false)).toBe('Mesaj gönder');
  expect(mesajEtiketi(b('yok'), false)).toBe('Mesaj isteği gönder');
  expect(mesajEtiketi(undefined, true)).toBe('Mesaj');
});

test('bağlantı okuma ve yazma: boş satır başarı sayılmaz; kimlik doğrulanmadan süzgeç kurulmaz', async () => {
  expect(await baglantiDurumu(HEDEF, sahte(() => ({ data: [] })).istemci)).toBeNull();
  expect(await baglantiEngeli(HEDEF, sahte(() => ({ data: 'yeni-kod' })).istemci)).toBeNull();
  expect(await baglantiEngeli(HEDEF, sahte(() => ({ data: 'farkli-alan' })).istemci)).toBe('farkli-alan');
  const bos = () => sahte(() => ({ data: [] })).istemci;
  await expect(baglantiYanitla(BEN, HEDEF, 'kabul', bos())).rejects.toThrow('İstek yanıtlanamadı; kayıt değişmedi.');
  await expect(baglantiKaldir(BEN, HEDEF, bos())).rejects.toThrow('Bağlantı kaldırılamadı; kayıt değişmedi.');
  await expect(baglantiYenidenGonder(BEN, HEDEF, bos())).rejects.toThrow('İstek yeniden gönderilemedi; kayıt değişmedi.');
  const izin = () => sahte(() => ({ error: { code: '42501' } })).istemci;
  await expect(baglantiYenidenGonder(BEN, HEDEF, izin())).rejects.toThrow('Yeniden göndermek için bekleme süresi dolmamış.');
  await expect(baglantiYenidenBaslat(HEDEF, izin())).rejects.toThrow('Bu kullanıcıya istek gönderilemiyor.');
  await expect(baglantiKur(BEN, HEDEF, izin())).rejects.toThrow('Bu kullanıcıya istek gönderilemiyor.');
  const s = sahte();
  await expect(baglantiKaldir('x),and(1', HEDEF, s.istemci)).rejects.toThrow('Geçersiz kimlik.');
  expect(s.cagrilar).toHaveLength(0);
});

test('mesaj: sohbet kimliği sunucudan; engel ve kapalı profil web cümlesi', async () => {
  expect(await sohbetKimligiGetir(HEDEF, sahte(() => ({ data: 's1' })).istemci)).toBe('s1');
  expect(await sohbetKimligiGetir(HEDEF, sahte().istemci)).toBeNull();
  await expect(mesajGonder(HEDEF, 'Selam', sahte(() => ({ error: { message: 'engel' } })).istemci)).rejects.toThrow('Bu kişiyle mesajlaşamazsın.');
  await expect(mesajGonder(HEDEF, 'Selam', sahte(() => ({ error: { message: 'profil-gorunmuyor' } })).istemci)).rejects.toThrow('Bu profil şu anda mesaj almıyor.');
});

/* --------------------------------------------- ortak kulüp, ekran haberi */

test('ortak kulüpler: yalnız üyelik satırı gelenler; okunamazsa boş liste değil hata', async () => {
  const kulup = (sector_id: string, ad: string) => ({ sector_id, slug: ad, ad });
  const yanit = (uyelik: Sonuc) => (ad: string): Sonuc =>
    ad === 'sosyal_topluluklar' ? { data: [kulup('1', 'a'), kulup('2', 'b')] } : ad === 'kurucu_uyeler' ? { data: [{ sectors: { ad: 'b' } }] } : uyelik;
  expect(await ortakKuluplerGetir(HEDEF, sahte(yanit({ data: [{ sector_id: '2' }] })).istemci)).toEqual([{ sektorId: '2', slug: 'b', ad: 'b', kurucuMu: true }]);
  await expect(ortakKuluplerGetir(HEDEF, sahte(yanit({ error: { message: 'x' } })).istemci)).rejects.toThrow(/Ortak kulüpler alınamadı/);
});

test('ayrıntıdaki beğeni öteki ekranın haritasına işlenir; okunmamış kartta sayı uydurulmaz', () => {
  const m = new Map([['a', { begendimMi: false, adet: 2 }]]);
  expect(begeniHaberiniIsle(m, 'a', true).get('a')).toEqual({ begendimMi: true, adet: 3 });
  expect(begeniHaberiniIsle(m, 'a', false)).toBe(m);
  expect(begeniHaberiniIsle(m, 'yok', true)).toBe(m);
  const gelen: string[] = [];
  const birak = etkilesimDinle((h) => gelen.push(h.postId));
  etkilesimDuyur({ postId: 'a', kayitli: true });
  birak();
  etkilesimDuyur({ postId: 'b', kayitli: true });
  expect(gelen).toEqual(['a']);
  /* Haber yalnız sunucu kabul edince: istek beklenmeden duyurulmuyor. */
  const kart = oku('src/bilesenler/PaylasimKarti.tsx');
  expect(kart).toMatch(/await \(onceki\.begendimMi \? begeniyiKaldir[^;]*;\s*etkilesimDuyur\(/);
  expect(kart).toMatch(/await \(onceki \? kaydiKaldir[^;]*;\s*etkilesimDuyur\(/);
});

test('web metinleri: Soru & Cevap, Tümünü gör, Görselde ne var?', () => {
  expect(oku('app/(sekmeler)/topluluk.tsx')).toMatch(/'soru' \? 'Soru & Cevap'/);
  expect(oku('src/bilesenler/OneriSeridi.tsx')).toMatch(/webAdresineGit\('\/agim\/kesfet'\)/);
  expect(oku('app/paylasim-olustur.tsx')).toMatch(/Görselde ne var\?/);
  expect(oku('src/veri/topluluk.ts')).toMatch(/alt: g\.alt\?\.trim\(\) \|\| null/);
});
