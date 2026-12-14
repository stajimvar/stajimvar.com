/**
 * Birleşik arama (ana sayfa v3): gecikme, en az 2 harf, Türkçe katlama,
 * bölüm eşleşmeleri ve sınırı, kaynakların birbirinden bağımsızlığı,
 * "sonuç bulunamadı" kuralı, fırsat sorgusu ve ekranın rotaları.
 * Sahte istemci; ağ yok. Ekran denetimi kaynak metinden (render yok).
 */
import {
  ARAMA_GECIKMESI_MS,
  aramaTerimi,
  aramaYeterli,
  aramaZamanlayici,
  BOLUM_SINIRI,
  etkinlikEslesmeleri,
  firsatEslesmeleri,
  hizliKatla,
  ilanEslestirici,
  KATALOG_OMRU_MS,
  katalogKaynagi,
  kaynakYukleyici,
  SAYFA_SURESI_MS,
  sehirEslesmeleri,
  sirketEslesmeleri,
  sonucYokMu,
  aramaKutusu,
  type AramaKutusuDurumu,
  type KaynakDurumu,
} from '../src/veri/birlesik-arama';
import { etkinlige } from '../src/veri/etkinlik';
import { aramaIcinFirsatlar } from '../src/veri/firsat';
import { aramaSonuclari, BILINMEYEN_SIRKET, ilanOzeti } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const ilan = (id: string, title: string, sirket: string | null, city: string, il?: string) =>
  ilanOzeti({ id, title, city, il, companies: sirket ? { name: sirket } : null } as never);

describe('gecikme ve en az harf', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('yazma durunca 300 ms sonra tek bildirim; araya giren harf zamanlayıcıyı yeniler', () => {
    expect(ARAMA_GECIKMESI_MS).toBe(300);
    const bildir = jest.fn();
    const z = aramaZamanlayici(bildir);
    z.yaz('ist');
    jest.advanceTimersByTime(299);
    z.yaz('ista');
    jest.advanceTimersByTime(299);
    expect(bildir).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(bildir).toHaveBeenCalledTimes(1);
    expect(bildir).toHaveBeenLastCalledWith('ista');
  });

  test('2 harften kısa giriş beklemeden boş sorgu; bekleyen arama iptal olur', () => {
    const bildir = jest.fn();
    const z = aramaZamanlayici(bildir);
    z.yaz('ank');
    z.yaz('a');
    expect(bildir).toHaveBeenLastCalledWith('');
    jest.advanceTimersByTime(1000);
    expect(bildir).toHaveBeenCalledTimes(1);
    z.yaz('   ');
    expect(bildir).toHaveBeenLastCalledWith('');
  });

  test('hemen (klavyedeki Ara) beklemeden bildirir; iptal bekleyeni düşürür', () => {
    const bildir = jest.fn();
    const z = aramaZamanlayici(bildir);
    z.yaz('burs');
    z.hemen(' burs ');
    expect(bildir).toHaveBeenLastCalledWith('burs');
    jest.advanceTimersByTime(1000);
    expect(bildir).toHaveBeenCalledTimes(1);
    z.yaz('kyk');
    z.iptal();
    jest.advanceTimersByTime(1000);
    expect(bildir).toHaveBeenCalledTimes(1);
  });

  test('en az harf ve Türkçe katlama web rehber aramasıyla aynı', () => {
    expect(aramaYeterli('a')).toBe(false);
    expect(aramaYeterli(' ab ')).toBe(true);
    expect(aramaTerimi('İSTANBUL')).toBe('istanbul');
    expect(aramaTerimi('Öğrenci Işığı')).toBe('ogrenci isigi');
  });
});

test('şirketler: katalogdan, katlamalı eşleşme, tekil, ilan sayısına göre; Bilinmeyen Şirket yok', () => {
  const ilanlar = [
    ilan('1', 'Staj', 'Türk Telekom', 'Ankara'),
    ilan('2', 'Staj 2', 'Türk Telekom', 'İstanbul'),
    ilan('3', 'Staj 3', 'Türkcell Ödeme', 'İzmir'),
    ilan('4', 'Staj 4', null, 'Ankara'),
  ];
  expect(ilanlar[3].sirket).toBe(BILINMEYEN_SIRKET);
  expect(sirketEslesmeleri(ilanlar, 'turk').map((s) => s.ad)).toEqual(['Türk Telekom', 'Türkcell Ödeme']);
  expect(sirketEslesmeleri(ilanlar, 'ODEME').map((s) => s.ad)).toEqual(['Türkcell Ödeme']);
  expect(sirketEslesmeleri(ilanlar, 'bilinmeyen')).toEqual([]);
  expect(sirketEslesmeleri(ilanlar, 't')).toEqual([]);
});

test('şehirler: normalize il varsa o, yoksa ham şehir; tekil ve sayıya göre', () => {
  const ilanlar = [
    ilan('1', 'A', 'X', 'Atasehir Istanbul', 'İstanbul'),
    ilan('2', 'B', 'X', 'Turkey - Istanbul', 'İstanbul'),
    ilan('3', 'C', 'X', 'İstanbul (Hibrit)', 'İstanbul'),
    ilan('4', 'D', 'X', 'Istanbul Bay', undefined),
    ilan('5', 'E', 'X', '', undefined),
  ];
  expect(sehirEslesmeleri(ilanlar, 'istan')).toEqual(['İstanbul', 'Istanbul Bay']);
  expect(sehirEslesmeleri(ilanlar, 'ankara')).toEqual([]);
});

test('ilanlar: İlanlar sekmesinin web kuralı (aramaSonuclari) kullanılıyor', () => {
  const ilanlar = [ilan('1', 'Yazılım Stajyeri', 'Örnek A.Ş.', 'Ankara'), ilan('2', 'Pazarlama', 'Başka', 'İzmir')];
  expect(aramaSonuclari(ilanlar, 'yazilim').map((i) => i.id)).toEqual(['1']);
  expect(aramaSonuclari(ilanlar, 'izmir').map((i) => i.id)).toEqual(['2']);
});

test('fırsatlar başlık ya da kurumda, etkinlikler başlıkta eşleşir', () => {
  const firsatlar = [
    { id: 'f1', title: 'Lisans Bursu', organizationName: 'Örnek Eğitim Kurumu', organizationLogoUrl: null },
    { id: 'f2', title: 'Girişim Yarışması', organizationName: 'Teknopark', organizationLogoUrl: null },
  ];
  expect(firsatEslesmeleri(firsatlar, 'egitim').map((f) => f.id)).toEqual(['f1']);
  expect(firsatEslesmeleri(firsatlar, 'YARIŞ').map((f) => f.id)).toEqual(['f2']);
  const etkinlikler = [etkinlige({ id: 'e1', title: 'Kariyer Günü', organizer: 'Bursa Kulübü' }), etkinlige({ id: 'e2', title: 'Atölye' })];
  expect(etkinlikEslesmeleri(etkinlikler, 'kariyer').map((e) => e.id)).toEqual(['e1']);
  /* Etkinlikte yalnız başlık aranıyor. */
  expect(etkinlikEslesmeleri(etkinlikler, 'bursa')).toEqual([]);
});

test('bölüm sınırı 3–5 arası', () => {
  expect(BOLUM_SINIRI).toBeGreaterThanOrEqual(3);
  expect(BOLUM_SINIRI).toBeLessThanOrEqual(5);
});

test('kaynak yükleyici: bir kez okur, sürerken ikinci istek yok; hata önbelleğe girmez, kaynaklar bağımsız', async () => {
  let dusur = true;
  const getirA = jest.fn(() => (dusur ? Promise.reject(new Error('Network request failed')) : Promise.resolve(['a'])));
  const getirB = jest.fn(() => Promise.resolve(['b']));
  const durumA: KaynakDurumu<string[]>[] = [];
  const durumB: KaynakDurumu<string[]>[] = [];
  const a = kaynakYukleyici(getirA, (d) => durumA.push(d));
  const b = kaynakYukleyici(getirB, (d) => durumB.push(d));
  a.yukle();
  a.yukle();
  b.yukle();
  await Promise.resolve();
  await Promise.resolve();
  expect(getirA).toHaveBeenCalledTimes(1);
  expect(a.durum().durum).toBe('hata');
  /* A düştü, B yine geldi. */
  expect(b.durum()).toEqual({ durum: 'veri', veri: ['b'] });
  /* Tekrar dene: hata önbelleğe alınmadı. */
  dusur = false;
  a.yukle();
  await Promise.resolve();
  await Promise.resolve();
  expect(getirA).toHaveBeenCalledTimes(2);
  expect(a.durum()).toEqual({ durum: 'veri', veri: ['a'] });
  /* Okunmuş kaynak yeniden istenmez (harf yazdıkça yalnız süzme). */
  a.yukle();
  b.yukle();
  expect(getirA).toHaveBeenCalledTimes(2);
  expect(getirB).toHaveBeenCalledTimes(1);
  expect(durumB.map((d) => d.durum)).toEqual(['yukleniyor', 'veri']);
});

test('sonuç yok yalnız her kaynak tamken ve tüm bölümler boşken', () => {
  expect(sonucYokMu(true, [0, 0, 0, 0, 0, 0])).toBe(true);
  expect(sonucYokMu(false, [0, 0, 0, 0, 0, 0])).toBe(false);
  expect(sonucYokMu(true, [0, 0, 1, 0, 0, 0])).toBe(false);
});

test('fırsat sorgusu: tek istek, opportunities, yayında ve açık; yalnız satır alanları', async () => {
  const cagri: unknown[][] = [];
  const zincir: any = {};
  for (const ad of ['select', 'eq', 'or']) zincir[ad] = (...a: unknown[]) => (cagri.push([ad, ...a]), zincir);
  zincir.order = (...a: unknown[]) => (
    cagri.push(['order', ...a]),
    Promise.resolve({ data: [{ id: 'f1', title: 'Burs', organization_name: 'Kurum', organization_logo_url: null }], error: null })
  );
  const from = jest.fn(() => zincir);
  const sonuc = await aramaIcinFirsatlar({ from } as never, '2026-12-14');
  expect(from).toHaveBeenCalledTimes(1);
  expect(from).toHaveBeenCalledWith('opportunities');
  expect(cagri).toEqual([
    ['select', 'id, title, organization_name, organization_logo_url'],
    ['eq', 'status', 'published'],
    ['or', 'application_deadline.is.null,application_deadline.gte.2026-12-14'],
    ['order', 'application_deadline', { ascending: true, nullsFirst: false }],
  ]);
  expect(sonuc).toEqual([{ id: 'f1', title: 'Burs', organizationName: 'Kurum', organizationLogoUrl: null }]);
});

/* ─────────────── Ekran (kaynak metinden) ─────────────── */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync, existsSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string; existsSync: (yol: string) => boolean };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };
const kod = (yol: string) => readFileSync(join(__dirname, yol), 'utf8').replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '');

test('ekran: rota yerinde, giriş otomatik odaklı, gecikmeli zamanlayıcı ve aynı yer tutucu', () => {
  expect(existsSync(join(__dirname, '..', 'app', 'arama.tsx'))).toBe(true);
  const k = kod('../app/arama.tsx');
  expect(k).toMatch(/autoFocus/);
  /* × sonrası boşalma İlanlar sekmesiyle aynı sabitle ertelenir; gecikme 300 ms, en az 2 harf aynen. */
  expect(k).toMatch(/const denetci = useMemo\(\(\) => aramaKutusu\(setKutu, ARAMA_GECIKMESI_MS, EN_AZ_HARF, BOSALTMA_ERTELEMESI_MS\), \[\]\);/);
  expect(k).toMatch(/placeholder=\{ARAMA_YER_TUTUCU\}/);
  expect(k).toMatch(/onSubmitEditing=\{\(e\) => denetci\.gonder\(e\.nativeEvent\.text\)\}/);
  /* Boş girişte son aramalar yok; yalnız yönlendirme. */
  expect(k).not.toMatch(/son aramalar|sonAramalar|AsyncStorage|SecureStore/i);
  expect(k).toContain('En az 2 harf yaz.');
});

test('ekran: her bölüm kendi kaynağından, sınırla; rotalar ve "Tümünü gör"', () => {
  const k = kod('../app/arama.tsx');
  for (const baslik of ['İlanlar', 'Şirketler', 'Şehirler', 'Burslar ve Fırsatlar', 'Etkinlikler', 'Rehber']) {
    expect([baslik, k.includes(`baslik="${baslik}"`)]).toEqual([baslik, true]);
  }
  const sira = ['baslik="İlanlar"', 'baslik="Şirketler"', 'baslik="Şehirler"', 'baslik="Burslar ve Fırsatlar"', 'baslik="Etkinlikler"', 'baslik="Rehber"'].map((p) => k.indexOf(p));
  expect([...sira].sort((a, b) => a - b)).toEqual(sira);
  for (const p of [
    'kaynakYukleyici(() => aramaIcinFirsatlar(), setFirsat)',
    'kaynakYukleyici(() => yayindakiEtkinlikler(), setEtkinlik)',
    'kaynakYukleyici(() => rehberleriOku(), setRehber)',
    'eslestir(yuklenenIlanlar, sorgu)',
    'sirketEslesmeleri(yuklenenIlanlar, sorgu)',
    'sehirEslesmeleri(yuklenenIlanlar, sorgu)',
    'rehberAra(rehber.veri, sorgu)',
    "ilanlar.slice(0, BOLUM_SINIRI)",
    "router.push({ pathname: '/ilan/[id]', params: { id: i.id } })",
    "router.push({ pathname: '/firsat/[id]', params: { id: f.id } })",
    "router.push({ pathname: '/etkinlik/[id]', params: { id: e.id } })",
    "router.push({ pathname: '/rehber/[slug]', params: { slug: r.slug } })",
    'tumu={() => ilanlaraGit({ q: sorgu })}',
    'onPress={() => ilanlaraGit({ q: sr.ad })}',
    'onPress={() => ilanlaraGit({ q: ad })}',
  ]) {
    expect([p, k.includes(p)]).toEqual([p, true]);
  }
  /* Eşleşmesi olmayan bölüm çizilmez (etkinlik bugün 0). */
  expect(k).toMatch(/if \(adet === 0\) return null;/);
  /* Yeni tablo/RPC yok: ekran doğrudan sorgu atmıyor. */
  expect(k).not.toMatch(/\.from\(|\.rpc\(/);
  const veri = kod('../src/veri/birlesik-arama.ts');
  expect(veri).not.toMatch(/\.from\(|\.rpc\(|supabaseAl/);
});

test('ekran: bir kaynak düşerse yalnız kendi hata satırı; sonuç yok cümlesi yalnız her kaynak tamken', () => {
  const k = kod('../app/arama.tsx');
  /* Katalogdan hiç ilan gelmeden düştüyse tam satır (ilan, şirket, şehir birlikte). */
  expect(k).toMatch(/katalog\.durum === 'yarim' && katalog\.ilanlar\.length === 0 \? \(\s*<HataSatiri metin=\{hataMetni\('İlanlar, şirketler ve şehirler', katalog\.tur\)\} onTekrar=\{katalogYukle\} \/>/);
  expect(k).toMatch(/firsat\.durum === 'hata' \? <HataSatiri[^>]*onTekrar=\{\(\) => firsatY\.yukle\(\)\} \/> : null/);
  expect(k).toMatch(/etkinlik\.durum === 'hata' \? <HataSatiri[^>]*onTekrar=\{\(\) => etkinlikY\.yukle\(\)\} \/> : null/);
  expect(k).toMatch(/rehber\.durum === 'hata' \? <HataSatiri[^>]*onTekrar=\{\(\) => rehberY\.yukle\(\)\} \/> : null/);
  expect(k).toMatch(/const kaynaklarTamam = katalogTamam && firsat\.durum === 'veri' && etkinlik\.durum === 'veri' && rehber\.durum === 'veri';/);
  expect(k).toMatch(/sonucYokMu\(kaynaklarTamam, \[ilanlar\.length, sirketler\.length, sehirler\.length, firsatlar\.length, etkinlikler\.length, rehberler\.length\]\)/);
  expect(k).toContain('“{sorgu}” için sonuç bulunamadı.');
});

/* ─────────────── Cihaz düzeltmesi (14 Aralık 2026) ─────────────── */

test('hizliKatla web sadelestir ile aynı sonucu veriyor (yerel ayarsız)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { sadelestir } = require('../src/ortak/ortak') as { sadelestir: (s: string) => string };
  for (const m of [
    'İSTANBUL', 'Istanbul', 'ISPARTA', 'ıspanak', 'Işık Üniversitesi', 'ÇAĞDAŞ ŞİRKET', 'Öğrenci Bursu', 'Türk Hava Yolları',
    'Procter & Gamble', 'KOÇ HOLDİNG', 'Hâkim', 'yazılım', 'YAZILIM STAJYERİ', 'Atasehir Istanbul', 'Turkey - Istanbul', 'Genève', 'ÜMRANİYE',
  ]) {
    expect([m, hizliKatla(m)]).toEqual([m, sadelestir(m)]);
  }
});

test('ilan eşleştirici: aramaSonuclari ile aynı sonuç; her ilan bir sorgu için bir kez değerlendiriliyor', () => {
  const ilanlar = [ilan('1', 'Yazılım Stajyeri', 'A', 'Ankara'), ilan('2', 'Pazarlama', 'Yazılım Evi', 'İzmir'), ilan('3', 'Muhasebe', 'C', 'Bursa')];
  const eslestir = ilanEslestirici();
  expect(eslestir(ilanlar, 'yazilim').map((i) => i.id)).toEqual(aramaSonuclari(ilanlar, 'yazilim').map((i) => i.id));
  /* Sayaç: aramaEslesiyorMu kaydın başlığını okur; ikinci çağrıda okunmamalı. */
  let okuma = 0;
  const sayanlar = ilanlar.map((i) => {
    const a = { ...(i.aranabilir as object) } as { title: string };
    const baslik = a.title;
    Object.defineProperty(a, 'title', { get: () => (okuma++, baslik), enumerable: true });
    return { ...i, aranabilir: a };
  });
  const e2 = ilanEslestirici();
  e2(sayanlar.slice(0, 2), 'yazilim');
  const ilk = okuma;
  expect(ilk).toBeGreaterThan(0);
  /* Yeni sayfa: yalnız yeni ilan değerlendirilir, eskiler önbellekten. */
  const sonuc = e2(sayanlar, 'yazilim');
  expect(sonuc.map((i) => i.id)).toEqual(['1', '2']);
  const ikinci = okuma - ilk;
  expect(ikinci).toBeGreaterThan(0);
  expect(ikinci).toBeLessThan(ilk);
  const once = okuma;
  e2(sayanlar, 'yazilim');
  expect(okuma).toBe(once);
  /* Sorgu değişince sonuç yeniden hesaplanır ama ilan metni yeniden katlanmaz (önceden katlanmış önbellek; cihaz ölçümü sonrası). */
  expect(e2(sayanlar, 'muhasebe').map((i) => i.id)).toEqual(['3']);
  expect(okuma).toBe(once);
});

const sayfaVer = (idler: string[], sonraki: string | null) => ({
  ilanlar: idler.map((id) => ilan(id, `İlan ${id}`, 'Şirket', 'Ankara')),
  toplam: 0, sirketToplam: 0, sehirToplam: 0, ulkeler: [],
  dahaVar: sonraki !== null,
  imlec: sonraki ? { value: sonraki, id: sonraki } : null,
  anlik: 'snap-1',
});

describe('katalog kaynağı', () => {
  const nefes = () => Promise.resolve();

  test('kademeli: her sayfa gelince abone eldeki ilanları görür; sonuncuda tamam', async () => {
    const sayfalar = [sayfaVer(['a', 'b'], 'c1'), sayfaVer(['c'], 'c2'), sayfaVer(['d'], null)];
    const istekler: unknown[] = [];
    const getir = jest.fn((s: unknown) => (istekler.push(s), Promise.resolve(sayfalar[istekler.length - 1])));
    const k = katalogKaynagi(getir as never, { nefes });
    const gorulen: string[] = [];
    k.abone((d) => gorulen.push(`${d.durum}:${d.ilanlar.map((i) => i.id).join('')}`));
    await k.yukle();
    expect(gorulen).toEqual(['bekliyor:', 'yukleniyor:', 'yukleniyor:ab', 'yukleniyor:abc', 'tamam:abcd']);
    /* İmleç ve anlık görüntü zincir boyunca: ilk sayfa boş, sonrakiler ilk sayfanın anlık görüntüsüyle. */
    expect(istekler).toEqual([
      { imlec: null, anlik: null, sure: SAYFA_SURESI_MS },
      { imlec: { value: 'c1', id: 'c1' }, anlik: 'snap-1', sure: SAYFA_SURESI_MS },
      { imlec: { value: 'c2', id: 'c2' }, anlik: 'snap-1', sure: SAYFA_SURESI_MS },
    ]);
  });

  test('sayfa başına zaman aşımı: takılan sayfa bir kez yeniden denenir, sonra yarım; eldeki ilanlar kalır ve kaldığı yerden sürer', async () => {
    jest.useFakeTimers();
    try {
      let n = 0;
      const getir = jest.fn(() => {
        n++;
        if (n === 1) return Promise.resolve(sayfaVer(['a', 'b'], 'c1'));
        if (n <= 3) return new Promise<never>(() => undefined); /* ikinci sayfa iki kez takılıyor */
        return Promise.resolve(sayfaVer(['c'], null));
      });
      const k = katalogKaynagi(getir as never, { nefes, sayfaSuresi: 1000 });
      k.yukle();
      await jest.advanceTimersByTimeAsync(0);
      expect(k.durum()).toMatchObject({ durum: 'yukleniyor' });
      expect(k.durum().ilanlar.map((i) => i.id)).toEqual(['a', 'b']);
      /* Zincirin toplam süresi değil, sayfanın kendi süresi: 999 ms'de hâlâ ilk deneme. */
      await jest.advanceTimersByTimeAsync(999);
      expect(getir).toHaveBeenCalledTimes(2);
      await jest.advanceTimersByTimeAsync(1);
      expect(getir).toHaveBeenCalledTimes(3); /* bir yeniden deneme */
      await jest.advanceTimersByTimeAsync(1000);
      expect(k.durum()).toMatchObject({ durum: 'yarim', tur: 'zaman-asimi' });
      expect(k.durum().ilanlar.map((i) => i.id)).toEqual(['a', 'b']);
      expect(getir).toHaveBeenCalledTimes(3);
      /* Tekrar dene: aynı imleç ve anlık görüntüyle sürer, ilk sayfa yeniden çekilmez. */
      const p = k.yukle();
      await jest.advanceTimersByTimeAsync(0);
      await p;
      expect(getir).toHaveBeenCalledTimes(4);
      expect(getir).toHaveBeenLastCalledWith({ imlec: { value: 'c1', id: 'c1' }, anlik: 'snap-1', sure: 1000 });
      expect(k.durum()).toMatchObject({ durum: 'tamam' });
      expect(k.durum().ilanlar.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    } finally {
      jest.useRealTimers();
    }
  });

  test('ilk sayfa iki kez düşerse yarım ve ilan yok (ekran tam hata satırı gösterir); tek hata yeniden denemeyle geçer', async () => {
    const hep = jest.fn(() => Promise.reject(new Error('Network request failed')));
    const k = katalogKaynagi(hep as never, { nefes });
    await k.yukle();
    expect(hep).toHaveBeenCalledTimes(2);
    expect(k.durum()).toEqual({ durum: 'yarim', ilanlar: [], tur: 'baglanti' });

    let n = 0;
    const bir = jest.fn(() => (++n === 1 ? Promise.reject(new Error('Network request failed')) : Promise.resolve(sayfaVer(['a'], null))));
    const k2 = katalogKaynagi(bir as never, { nefes });
    await k2.yukle();
    expect(bir).toHaveBeenCalledTimes(2);
    expect(k2.durum().durum).toBe('tamam');
  });

  test('oturum belleği: süren okuma paylaşılır, tam katalog 5 dk yeniden çekilmez, sonra baştan okunur', async () => {
    expect(KATALOG_OMRU_MS).toBe(5 * 60 * 1000);
    let saat = 0;
    const getir = jest.fn(() => Promise.resolve(sayfaVer(['a'], null)));
    const k = katalogKaynagi(getir as never, { nefes, simdi: () => saat });
    const p1 = k.yukle();
    const p2 = k.yukle();
    expect(p1).toBe(p2);
    await p1;
    expect(getir).toHaveBeenCalledTimes(1);
    saat = KATALOG_OMRU_MS;
    await k.yukle();
    expect(getir).toHaveBeenCalledTimes(1);
    saat = KATALOG_OMRU_MS + 1;
    await k.yukle();
    expect(getir).toHaveBeenCalledTimes(2);
    expect(k.durum().durum).toBe('tamam');
  });
});

test('ekran: kutu kontrolsüz, × onu anahtarla yeniden kurar; clear() yok; 44 dp dokunma alanı', () => {
  const k = kod('../app/arama.tsx');
  const girdi = k.slice(k.indexOf('<TextInput'), k.indexOf('/>', k.indexOf('<TextInput')));
  expect(girdi).toMatch(/key=\{kutu\.anahtar\}/);
  expect(girdi).toMatch(/onChangeText=\{denetci\.yaz\}/);
  /* Kontrolsüz: JS metni kutuya geri yazmıyor. */
  expect(girdi).not.toMatch(/\bvalue=/);
  expect(k).not.toMatch(/\.clear\(\)/);
  expect(k).toMatch(/accessibilityLabel="Aramayı temizle" onPress=\{denetci\.temizle\}/);
  expect(k).toMatch(/temizle: \{ width: 44, height: 44,/);
  /* Yeniden kurulan kutu da odak alır. */
  expect(k).toMatch(/girdi\.current\?\.focus\(\), 150\);\s*return \(\) => clearTimeout\(t\);\s*\}, \[kutu\.anahtar\]\);/);
});

describe('arama kutusu denetçisi (temizle sonrası)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('temizle → yeni metin → gecikme sonrası arama tetiklenir; sorgu her zaman son metin', () => {
    const durumlar: AramaKutusuDurumu[] = [];
    const k = aramaKutusu((d) => durumlar.push(d));
    for (const m of ['y', 'ya', 'yazilim']) k.yaz(m);
    jest.advanceTimersByTime(300);
    expect(k.durum()).toEqual({ metin: 'yazilim', sorgu: 'yazilim', anahtar: 0 });
    k.temizle();
    expect(k.durum()).toEqual({ metin: '', sorgu: '', anahtar: 1 });
    for (const m of ['c', 'ce', 'cer', 'cern']) k.yaz(m);
    expect(k.durum().sorgu).toBe('');
    jest.advanceTimersByTime(299);
    expect(k.durum().sorgu).toBe('');
    jest.advanceTimersByTime(1);
    expect(k.durum()).toEqual({ metin: 'cern', sorgu: 'cern', anahtar: 1 });
  });

  test('temizle → aynı metni yeniden yazmak aramayı yeniden tetikler', () => {
    const k = aramaKutusu(() => undefined);
    k.yaz('cern');
    jest.advanceTimersByTime(300);
    k.temizle();
    k.yaz('cern');
    jest.advanceTimersByTime(300);
    expect(k.durum()).toEqual({ metin: 'cern', sorgu: 'cern', anahtar: 1 });
  });

  test('temizle bekleyen gecikmeli aramayı iptal eder (eski metin sonradan geri gelmez); Ara tuşu beklemez', () => {
    const k = aramaKutusu(() => undefined);
    k.yaz('yazilim');
    k.temizle();
    jest.advanceTimersByTime(1000);
    expect(k.durum()).toEqual({ metin: '', sorgu: '', anahtar: 1 });
    k.gonder('cern');
    expect(k.durum().sorgu).toBe('cern');
    k.temizle();
    k.temizle();
    expect(k.durum().anahtar).toBe(3);
  });
});

test('ekran: kademeli katalog satırları; ortak kaynak oturum boyu tek', () => {
  const k = kod('../app/arama.tsx');
  expect(k).toMatch(/ortakKatalog \?\?= katalogKaynagi\(/);
  expect(k).toMatch(/katalogSayfasi\(supabaseAl\(\), \{ kapsam: 'all', imlec, anlik \}, sure\)/);
  expect(k).toMatch(/useEffect\(\(\) => kaynak\.abone\(setKatalog\), \[kaynak\]\)/);
  expect(k).toContain('Diğer ilanlar yükleniyor…');
  expect(k).toMatch(/katalog\.durum === 'yarim' && katalog\.ilanlar\.length > 0 \? \(\s*<HataSatiri metin="İlanların bir kısmı yüklenemedi\." onTekrar=\{katalogYukle\} kucuk \/>/);
  /* Fırsat, etkinlik ve rehber katalogu beklemiyor: "Aranıyor…" katalogu yalnız hiç ilan gelmemişken sayar. */
  expect(k).toMatch(/const araniyor = digerleriSuruyor \|\| \(katalogSuruyor && katalog\.ilanlar\.length === 0\);/);
  expect(k).toMatch(/const eslestir = useMemo\(ilanEslestirici, \[\]\);/);
  /* Yerel ayarlı katlama ekranda ve arama veri modülünde yok. */
  expect(kod('../src/veri/birlesik-arama.ts')).not.toMatch(/toLocaleLowerCase|sadelestir\(/);
});

/* Cihaz ölçümü: × → 1 sn → "staj" yerine "aj" düştü; bölümlerin boşalması artık erteleniyor. */
describe('birleşik arama: × sonrası ertelenen boşalma (ekrandaki ayarlarla)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const a = require('../src/veri/birlesik-arama') as typeof import('../src/veri/birlesik-arama');
  const kur = () => a.aramaKutusu(() => undefined, a.ARAMA_GECIKMESI_MS, a.EN_AZ_HARF, a.BOSALTMA_ERTELEMESI_MS);

  test('× kutuyu hemen boşaltır; sorgu 1500 ms sonra boşalır', () => {
    expect(a.BOSALTMA_ERTELEMESI_MS).toBe(1500);
    const k = kur();
    k.yaz('yazilim');
    jest.advanceTimersByTime(300);
    k.temizle();
    expect(k.durum()).toEqual({ metin: '', sorgu: 'yazilim', anahtar: 1 });
    jest.advanceTimersByTime(1499);
    expect(k.durum().sorgu).toBe('yazilim');
    jest.advanceTimersByTime(1);
    expect(k.durum()).toEqual({ metin: '', sorgu: '', anahtar: 1 });
  });

  test('araya giren yazım doğrudan uygulanır; boşalma hiç olmaz', () => {
    const sorgular: string[] = [];
    const k = a.aramaKutusu((d) => sorgular.push(d.sorgu), a.ARAMA_GECIKMESI_MS, a.EN_AZ_HARF, a.BOSALTMA_ERTELEMESI_MS);
    k.yaz('yazilim');
    jest.advanceTimersByTime(300);
    k.temizle();
    jest.advanceTimersByTime(1000);
    for (const m of ['s', 'st', 'sta', 'staj']) k.yaz(m);
    jest.advanceTimersByTime(300);
    expect(k.durum()).toEqual({ metin: 'staj', sorgu: 'staj', anahtar: 1 });
    jest.advanceTimersByTime(5000);
    expect(k.durum().sorgu).toBe('staj');
    expect(sorgular.slice(sorgular.indexOf('yazilim'))).not.toContain('');
  });

  test('× sonrası tek harf (en az 2 altında) bekleyen boşalmayı öne çekmez; silinip boş kalırsa boşalma süresinde olur', () => {
    const k = kur();
    k.yaz('yazilim');
    jest.advanceTimersByTime(300);
    k.temizle();
    k.yaz('s');
    expect(k.durum()).toEqual({ metin: 's', sorgu: 'yazilim', anahtar: 1 });
    k.yaz('');
    jest.advanceTimersByTime(1499);
    expect(k.durum().sorgu).toBe('yazilim');
    jest.advanceTimersByTime(1);
    expect(k.durum().sorgu).toBe('');
    /* Boşalma bittikten sonra kısa metin eskisi gibi hemen boşaltır (değişmeyen davranış). */
    k.yaz('cern');
    jest.advanceTimersByTime(300);
    k.yaz('c');
    expect(k.durum().sorgu).toBe('');
  });
});
