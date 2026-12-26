/**
 * İLANLAR ARAMASI (14 Aralık 2026): birleşik aramayla aynı üç düzeltme.
 * Eşleştirici tekrar etmiyor, düşen sayfa yeniden deneniyor ve sonuçlar
 * kademeli, temizle sonrası yeni metin aranıyor, ?q= hâlâ çalışıyor.
 * Sahte istemci; ağ yok. Ekran denetimi kaynak metinden (render yok).
 */
import { aramaKutusu, denemeliSayfa, ilanEslestirici, katliIlan, SAYFA_YENIDEN_DENEME, webKatla } from '../src/veri/birlesik-arama';
import { aramaSonuclari, ilanListesi, ilanOzeti, type KatalogSayfasi, type ListeDurumu } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const ilan = (id: string, title: string, sirket = 'Şirket', city = 'Ankara') => ilanOzeti({ id, title, city, companies: { name: sirket } } as never);
const sayfa = (ilanlar: ReturnType<typeof ilan>[], sonraki: string | null): KatalogSayfasi => ({
  ilanlar,
  toplam: 3,
  sirketToplam: 1,
  sehirToplam: 1,
  ulkeler: [],
  dahaVar: sonraki !== null,
  imlec: sonraki ? { value: sonraki, id: sonraki } : null,
  anlik: 'snap',
});

describe('denemeliSayfa', () => {
  test('düşen sayfa bir kez yeniden denenir; ikinci hata yükselir', async () => {
    expect(SAYFA_YENIDEN_DENEME).toBe(1);
    let n = 0;
    await expect(denemeliSayfa(() => (++n === 1 ? Promise.reject(new Error('Network request failed')) : Promise.resolve('tamam')))).resolves.toBe('tamam');
    expect(n).toBe(2);
    const hep = jest.fn(() => Promise.reject(new Error('Network request failed')));
    await expect(denemeliSayfa(hep)).rejects.toThrow(/Network/);
    expect(hep).toHaveBeenCalledTimes(2);
  });

  test('zaman aşımı sayfa başına: her deneme kendi süresini alır', async () => {
    jest.useFakeTimers();
    try {
      const takilan = jest.fn(() => new Promise<never>(() => undefined));
      const is = denemeliSayfa(takilan, 1000);
      const sonuc = is.catch((e: Error) => e);
      await jest.advanceTimersByTimeAsync(999);
      expect(takilan).toHaveBeenCalledTimes(1);
      await jest.advanceTimersByTimeAsync(1);
      expect(takilan).toHaveBeenCalledTimes(2);
      await jest.advanceTimersByTimeAsync(1000);
      expect(((await sonuc) as Error).message).toBe('zaman-asimi');
    } finally {
      jest.useRealTimers();
    }
  });
});

test('İlanlar listesi + denemeliSayfa: tek düşüş görünmez; kalıcı düşüşte eldeki sonuçlar kalır ve kaldığı yerden sürer', async () => {
  const s1 = sayfa([ilan('1', 'Yazılım Stajyeri'), ilan('2', 'Pazarlama')], 'c1');
  const s2 = sayfa([ilan('3', 'Yazılım Geliştirici')], null);
  let ikinciDeneme = 0;
  let kalici = true;
  const ham = jest.fn((s: { imlec: unknown }) => {
    if (!s.imlec) return Promise.resolve(s1);
    ikinciDeneme++;
    if (kalici || ikinciDeneme === 1) return Promise.reject(new Error('Network request failed'));
    return Promise.resolve(s2);
  });
  const durumlar: ListeDurumu[] = [];
  const liste = ilanListesi((s) => denemeliSayfa(() => ham(s)), (d) => durumlar.push(d));
  await liste.kapsam('all');
  const eslestir = ilanEslestirici();
  const gorunen = () => {
    const d = liste.durum();
    return d.durum === 'veri' ? eslestir(d.ilanlar, 'yazilim').map((i) => i.id) : [];
  };
  /* Kademeli: ilk sayfa gelir gelmez eşleşen görünür. */
  expect(gorunen()).toEqual(['1']);
  await liste.tumunuYukle();
  /* Sayfa 2 iki denemede de düştü: ekHata, eldeki sonuç kaldı. */
  expect(ikinciDeneme).toBe(2);
  const d = liste.durum();
  expect(d.durum === 'veri' && d.ekHata).toBe('baglanti');
  expect(gorunen()).toEqual(['1']);
  /* Tekrar dene: kaldığı imleçten; ilk sayfa yeniden çekilmez. */
  kalici = false;
  ikinciDeneme = 0;
  const ilkSayfaIstegi = ham.mock.calls.filter(([s]) => !s.imlec).length;
  await liste.tumunuYukle();
  expect(ham.mock.calls.filter(([s]) => !s.imlec).length).toBe(ilkSayfaIstegi);
  /* Bu kez ilk deneme düştü, yeniden deneme geçti: hata görünmedi. */
  expect(ikinciDeneme).toBe(2);
  const son = liste.durum();
  expect(son.durum === 'veri' && son.ekHata).toBe(null);
  expect(gorunen()).toEqual(['1', '3']);
});

test('eşleştirici: web kuralıyla aynı sonuç (Türkçe katlamalı); bir ilan bir sorgu için bir kez değerlendiriliyor', () => {
  const ilanlar = [ilan('1', 'Yazılım Stajyeri'), ilan('2', 'Muhasebe', 'İŞ BANKASI', 'İstanbul'), ilan('3', 'Satış', 'Şirket', 'Izmir')];
  for (const q of ['YAZILIM', 'is bankasi', 'izmir', 'istanbul', 'x']) {
    expect([q, ilanEslestirici()(ilanlar, q).map((i) => i.id)]).toEqual([q, aramaSonuclari(ilanlar, q).map((i) => i.id)]);
  }
  let okuma = 0;
  const sayan = ilanlar.map((i) => {
    const a = { ...(i.aranabilir as object) } as { title: string };
    const t = a.title;
    Object.defineProperty(a, 'title', { get: () => (okuma++, t), enumerable: true });
    return { ...i, aranabilir: a };
  });
  const e = ilanEslestirici();
  e(sayan, 'yazilim');
  const ilk = okuma;
  e(sayan, 'yazilim');
  e(sayan, 'yazilim');
  expect(okuma).toBe(ilk);
});

describe('İlanlar kutusu (aramaKutusu, 250 ms, tek harf)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('tek harfle arar (eskisi gibi); temizle → yeni metin gecikmeden sonra aranır', () => {
    const k = aramaKutusu(() => undefined, 250, 1);
    k.yaz('a');
    jest.advanceTimersByTime(250);
    expect(k.durum().sorgu).toBe('a');
    k.yaz('yazilim');
    k.temizle();
    expect(k.durum()).toEqual({ metin: '', sorgu: '', anahtar: 1 });
    jest.advanceTimersByTime(1000);
    expect(k.durum().sorgu).toBe('');
    k.yaz('cern');
    jest.advanceTimersByTime(249);
    expect(k.durum().sorgu).toBe('');
    jest.advanceTimersByTime(1);
    expect(k.durum()).toEqual({ metin: 'cern', sorgu: 'cern', anahtar: 1 });
  });

  test('?q= (disaridan): kutu yeniden kurulur, sorgu beklemeden uygulanır; boş q aramayı kaldırır', () => {
    const k = aramaKutusu(() => undefined, 250, 1);
    k.disaridan(' Türk Telekom ');
    expect(k.durum()).toEqual({ metin: ' Türk Telekom ', sorgu: 'Türk Telekom', anahtar: 1 });
    k.yaz('Türk Telekom x');
    k.disaridan('');
    jest.advanceTimersByTime(1000);
    expect(k.durum()).toEqual({ metin: '', sorgu: '', anahtar: 2 });
  });
});

/* ─────────────── Ekran (kaynak metinden) ─────────────── */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };
const kod = (yol: string) => readFileSync(join(__dirname, yol), 'utf8').replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '');

test('ekran: denetçi, eşleştirici ve denemeli sayfa bağlı; bölge, sayfalama ve sıralama aynı yükleyiciden', () => {
  const k = kod('../app/(sekmeler)/ilanlar.tsx');
  expect(k).toMatch(/ilanListesi\(\(s\) => denemeliSayfa\(\(\) => katalogSayfasi\(supabaseAl\(\), s, SAYFA_SURESI_MS\)\), setDurum, kapsami\(gelenBolge\)\)/);
  expect(k).toMatch(/aramaKutusu\(setKutu, ARAMA_GECIKMESI_MS, EN_AZ_HARF, BOSALTMA_ERTELEMESI_MS\)/);
  expect(k).toMatch(/import \{ aramaKutusu, BOSALTMA_ERTELEMESI_MS,/);
  expect(kod('../src/veri/birlesik-arama.ts')).toMatch(/export const BOSALTMA_ERTELEMESI_MS = 1500;/);
  expect(k).toMatch(/const ARAMA_GECIKMESI_MS = 250;/);
  expect(k).toMatch(/const EN_AZ_HARF = 1;/);
  expect(k).toMatch(/aramaVar \? eslestir\(yuklenen, aranan\) : yuklenen/);
  expect(k).not.toMatch(/aramaSonuclari\(/);
  /* Bölge hapları, tumunuYukle ve kaldığı yerden "Tekrar dene" yerinde. */
  for (const p of ['onBolge={bolgeSec}', 'liste.tumunuYukle()', '(tumuGerek ? liste.tumunuYukle() : liste.dahaFazla())']) {
    expect([p, k.includes(p)]).toEqual([p, true]);
  }
});

test('ekran: kutu kontrolsüz ve anahtarla yeniden kuruluyor; × denetçiye bağlı, 44 dp; clear() ve value yok', () => {
  const k = kod('../app/(sekmeler)/ilanlar.tsx');
  const girdi = k.slice(k.indexOf('<TextInput'), k.indexOf('/>', k.indexOf('<TextInput')));
  expect(girdi).toMatch(/key=\{kutu\.anahtar\}/);
  expect(girdi).toMatch(/ref=\{aramaRef\}/);
  /* defaultValue yalnız yeniden kurulma anının metni; her tuşta değişmiyor (yerel `text` prop'u olarak gidiyor). */
  expect(girdi).toMatch(/defaultValue=\{ilkMetin\}/);
  expect(k).toMatch(/const ilkMetin = useMemo\(\(\) => metin, \[kutu\.anahtar\]\);/);
  expect(girdi).toMatch(/onChangeText=\{denetci\.yaz\}/);
  expect(girdi).not.toMatch(/\bvalue=/);
  expect(k).not.toMatch(/\.clear\(\)|setMetin/);
  expect(k).toMatch(/accessibilityLabel="Aramayı temizle" onPress=\{temizle\}/);
  expect(k).toMatch(/odakAnahtari\.current = denetci\.durum\(\)\.anahtar \+ 1;\s*denetci\.temizle\(\);/);
  expect(k).toMatch(/temizle: \{ width: 44, height: 44,/);
});

test('ekran: kutu liste başlığında ama bütün durumlar tek FlatList; durum değişince yeniden kurulmaz', () => {
  const k = kod('../app/(sekmeler)/ilanlar.tsx');
  expect(k.match(/<FlatList/g)).toHaveLength(1);
  expect(k.match(/<TextInput/g)).toHaveLength(1);
  const ust = k.slice(k.indexOf('const ust = ('), k.indexOf('const satirCiz'));
  expect(ust).toMatch(/<TextInput/);
  /* Başlık öğe olarak veriliyor: işlev verilseydi her çizimde yeni bileşen türü sayılıp kutu yeniden bağlanırdı. */
  expect(k).toMatch(/ListHeaderComponent=\{ust\}/);
  /* Ekranın tek dönüşü FlatList; yükleme ve hata için ayrı dal yok. */
  const ekran = k.slice(k.indexOf('export default function'), k.indexOf('function Ayrac'));
  expect(ekran.match(/^  return \(/gm)).toHaveLength(1);
  expect(ekran).toMatch(/ListEmptyComponent=\{bos\}/);
});

describe('İlanlar: temizle → yeni metin → liste süzülür; odak', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('yazilim → × → cern: 250 ms sonra görünen liste cern ile süzülü; görünen metin ve sorgu eşleşir', () => {
    const ilanlar = [ilan('1', 'Yazılım Stajyeri'), ilan('2', 'Fizik Stajı', 'CERN', 'Cenevre'), ilan('3', 'Pazarlama')];
    const eslestir = ilanEslestirici();
    /* Ekrandaki gorunen ile aynı ifade. */
    const gorunen = (sorgu: string) => (sorgu.length > 0 ? eslestir(ilanlar, sorgu) : ilanlar).map((i) => i.id);
    const ilkMetinler: string[] = [];
    let onceki = -1;
    const k = aramaKutusu((d) => {
      if (d.anahtar !== onceki) ilkMetinler.push(d.metin);
      onceki = d.anahtar;
    }, 250, 1);
    for (const m of ['y', 'yazilim']) k.yaz(m);
    jest.advanceTimersByTime(250);
    expect(gorunen(k.durum().sorgu)).toEqual(['1']);
    k.temizle();
    expect(gorunen(k.durum().sorgu)).toEqual(['1', '2', '3']);
    for (const m of ['c', 'ce', 'cer', 'cern']) k.yaz(m);
    jest.advanceTimersByTime(250);
    expect(k.durum()).toEqual({ metin: 'cern', sorgu: 'cern', anahtar: 1 });
    expect(gorunen(k.durum().sorgu)).toEqual(['2']);
    /* Anahtar yalnız × ile değişti (ilk kayıt anahtar 0'ın ilk bildirimi, ikincisi × sonrası boş metin); yazarken kutu yeniden kurulmadı. */
    expect(ilkMetinler).toEqual(['y', '']);
  });

  test('× sonrası odak: yalnız × ile kurulan kutu autoFocus alır (+150 ms yedek); ?q= ile kurulan almaz', () => {
    const k = kod('../app/(sekmeler)/ilanlar.tsx');
    expect(k).toMatch(/autoFocus=\{kutu\.anahtar === odakAnahtari\.current\}/);
    expect(k).toMatch(/useEffect\(\(\) => \{\s*if \(kutu\.anahtar !== odakAnahtari\.current\) return;\s*const t = setTimeout\(\(\) => aramaRef\.current\?\.focus\(\), 150\);\s*return \(\) => clearTimeout\(t\);\s*\}, \[kutu\.anahtar\]\);/);
    /* disaridan (?q=) odak anahtarını değiştirmiyor; yalnız temizle değiştiriyor. */
    expect((k.match(/odakAnahtari\.current = /g) ?? []).length).toBe(1);
    /* Ref yeni (anahtarlı) kutuya bağlı. */
    const girdi = k.slice(k.indexOf('<TextInput'), k.indexOf('/>', k.indexOf('<TextInput')));
    expect(girdi).toMatch(/key=\{kutu\.anahtar\}\s*ref=\{aramaRef\}/);
  });
});

/*
  ÖNCEDEN KATLANMIŞ EŞLEŞME (cihaz ölçümü: ikinci sorgu ~20 sn geç
  uygulandı; sıcak yol sorgu başına yerel ayarlı katlama). Canlı
  katalog dökümünde (439 ilan, 104 sorgu) web kuralıyla 0 fark ve sorgu
  döngüsünde 0 toLocaleLowerCase ölçüldü; burada aynı denetim yapay
  438 ilanlık kümede kalıcı.
*/
describe('önceden katlanmış eşleşme', () => {
  const sirketler = ['Procter & Gamble', 'Türkiye İş Bankası', 'Türk Hava Yolları', 'ASELSAN', 'Koç Holding', 'Peak', 'Anayasa Mahkemesi', 'Işık Yazılım A.Ş.', 'CERN', 'Garanti BBVA'];
  const basliklar = ['Yazılım Stajyeri', 'UI/UX Tasarım Stajı', 'Yapay Zeka Mühendisi', 'İnsan Kaynakları Stajyeri', 'Motor Teknolojileri - Proje', 'Finans Intern', 'Data Analyst Trainee', 'Pazarlama Uzmanı'];
  const sehirler = ['İstanbul', 'Istanbul', 'Ankara', 'İzmir', 'Cenevre', '', 'Turkey - Istanbul'];
  const kume = Array.from({ length: 438 }, (_, n) =>
    ilanOzeti({
      id: `i${n}`,
      title: basliklar[n % basliklar.length],
      city: sehirler[n % sehirler.length],
      required_skills: n % 3 === 0 ? ['Python', 'React'] : [],
      companies: { name: sirketler[n % sirketler.length] },
    } as never),
  );
  const SORGULAR = [
    'yazilim', 'YAZILIM', 'İstanbul', 'ISTANBUL', 'p&g', 'p & g', 'pg', 'thy', 'turkish airlines', 'is bankasi', 'aselsan staj', 'ui ux',
    'yapay zeka', 'motor teknolojileri proje', 'peak games', 'aym', 'python', 'insan kaynaklari', 'ışık', 'cern cenevre', 'staj', 'a', 'ğ',
  ];

  test('web kuralıyla (aramaSonuclari) aynı sonuç: 23 sorgu', () => {
    for (const q of SORGULAR) {
      expect([q, ilanEslestirici()(kume, q).map((i) => i.id)]).toEqual([q, aramaSonuclari(kume, q).map((i) => i.id)]);
    }
  });

  test('webKatla web katla ile aynı (trim, İ/I, î dahil); sorgu başına toLocaleLowerCase 0', () => {
    for (const [girdi, beklenen] of [['  İSTANBUL ', 'istanbul'], ['IŞIK', 'isik'], ['Hâkim', 'hakim'], ['Îstanbul', 'istanbul'], ['ÇĞÖŞÜ', 'cgosu'], [42, '']] as const) {
      expect(webKatla(girdi)).toBe(beklenen);
    }
    kume.forEach(katliIlan);
    const asil = String.prototype.toLocaleLowerCase;
    let sayac = 0;
    String.prototype.toLocaleLowerCase = function (this: string, ...a: unknown[]) {
      sayac++;
      return asil.apply(this, a as []);
    } as typeof asil;
    try {
      for (const q of SORGULAR) ilanEslestirici()(kume, q);
    } finally {
      String.prototype.toLocaleLowerCase = asil;
    }
    expect(sayac).toBe(0);
  });

  test('katlama ilan kaydı başına bir kez (önbellek); yeni kayıt nesnesi yeniden katlanır', () => {
    const a = katliIlan(kume[0]);
    expect(katliIlan(kume[0])).toBe(a);
    const yeni = ilanOzeti({ id: 'i0', title: 'Başka', companies: { name: 'X' } } as never);
    expect(katliIlan(yeni)).not.toBe(a);
    expect(katliIlan(yeni).baslik).toBe('baska');
  });
});

/*
  × SONRASI ERTELENEN BOŞALMA (cihaz ölçümü: × anında tam listeye dönüş
  çizimi yeni kutunun bağlanmasını geciktirdi, ilk harfler kayboldu).
*/
describe('İlanlar: × sonrası ertelenen boşalma', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('× kutuyu hemen boşaltır ama sorgu 1500 ms boyunca eski kalır; sonra boşalır (tam liste)', () => {
    const k = aramaKutusu(() => undefined, 250, 1, 1500);
    k.yaz('yazilim');
    jest.advanceTimersByTime(250);
    k.temizle();
    expect(k.durum()).toEqual({ metin: '', sorgu: 'yazilim', anahtar: 1 });
    jest.advanceTimersByTime(1499);
    expect(k.durum().sorgu).toBe('yazilim');
    jest.advanceTimersByTime(1);
    expect(k.durum()).toEqual({ metin: '', sorgu: '', anahtar: 1 });
  });

  test('× sonrası hemen yazılan metin doğrudan sorgu olur; tam listeye hiç dönülmez', () => {
    const sorgular: string[] = [];
    const k = aramaKutusu((d) => sorgular.push(d.sorgu), 250, 1, 1500);
    k.yaz('yazilim');
    jest.advanceTimersByTime(250);
    k.temizle();
    jest.advanceTimersByTime(300); /* ölçümdeki gibi kısa bir bekleme */
    for (const m of ['s', 'st', 'sta', 'staj']) k.yaz(m);
    jest.advanceTimersByTime(250);
    expect(k.durum()).toEqual({ metin: 'staj', sorgu: 'staj', anahtar: 1 });
    jest.advanceTimersByTime(5000);
    expect(k.durum().sorgu).toBe('staj');
    /* Ertelenen boşalma iptal oldu: sorgu "yazilim" olduktan sonra hiçbir an '' olmadı. */
    expect(sorgular.slice(sorgular.indexOf('yazilim'))).not.toContain('');
  });

  test('ertelenen boşalma yeni yazımla, Ara tuşuyla ve ?q= ile iptal olur; birleşik arama (erteleme 0) hemen boşalır', () => {
    const k = aramaKutusu(() => undefined, 250, 1, 1500);
    k.yaz('a');
    jest.advanceTimersByTime(250);
    k.temizle();
    k.gonder('cern');
    jest.advanceTimersByTime(5000);
    expect(k.durum().sorgu).toBe('cern');
    k.temizle();
    k.disaridan('Ankara');
    jest.advanceTimersByTime(5000);
    expect(k.durum().sorgu).toBe('Ankara');

    const b = aramaKutusu(() => undefined, 300, 2);
    b.yaz('yazilim');
    jest.advanceTimersByTime(300);
    b.temizle();
    expect(b.durum()).toEqual({ metin: '', sorgu: '', anahtar: 1 });
  });
});

test('ekran: liste satırı memo, sabit renderItem/keyExtractor, küçük pencere (Topluluk deseni)', () => {
  const k = kod('../app/(sekmeler)/ilanlar.tsx');
  expect(k).toMatch(/const IlanSatiri = memo\(function IlanSatiri/);
  expect(k).toMatch(/renderItem=\{satirCiz\}/);
  expect(k).toMatch(/keyExtractor=\{anahtarCikar\}/);
  expect(k).toMatch(/initialNumToRender=\{6\}/);
  expect(k).toMatch(/windowSize=\{5\}/);
  expect(k).toMatch(/removeClippedSubviews=\{Platform\.OS === 'android'\}/);
});
