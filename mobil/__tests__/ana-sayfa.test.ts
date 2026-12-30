/**
 * Ana Sayfa (25 Aralık 2026, web telefon görünümü): katalog tek istek, sayılar
 * sunucudan; bölüm sırası web AnaSayfaVitrini'yle aynı; ek sorguların süzgeci;
 * web adreslerinin uygulamadaki karşılığı; sekme çubuğu ve başlıklar.
 * Sahte istemci; ağ yok. Ekran denetimi kaynak metinden (render yok).
 */
import { UYE_GIRISI_ACIK } from '../src/ortak/ortak';
import { ANASAYFA_PANOSU } from '../src/ortak/ortak';
import { anaSayfaOzeti, anaSayfaVerisi, onayliSirketler, populerIlanlar, sonBasvuruIlanlari, tembelYukleyici, type TembelDurum } from '../src/veri/ana-sayfa';
import { basvuruKayitlari } from '../src/veri/basvurular';
import { ilanOzeti, type KatalogSayfasi } from '../src/veri/katalog';
import { kayitliKimlikler } from '../src/veri/kayitli';
import { uygulamaHedefi } from '../src/veri/web-adresi';

jest.mock('expo-secure-store', () => ({}));

const satir = (i: number) => ({ id: `id-${i}`, title: `Deneme İlanı ${i}`, companies: { name: `Şirket ${i}` } });
const sayfa = (ek: Partial<KatalogSayfasi> = {}): KatalogSayfasi => ({
  ilanlar: [ilanOzeti(satir(1))],
  toplam: 30, sirketToplam: 10, sehirToplam: 3, ulkeler: [{ code: 'TR', count: 20 }, { code: 'DE', count: 7 }, { code: 'remote', count: 2 }, { code: 'SG', count: 3 }],
  dahaVar: false, imlec: null, anlik: 'snap',
  ...ek,
});

/* Zincirin her halkasını kaydeden sahte sorgu; sonunda verilen yanıta çözülür. */
function sahte(yanit: unknown) {
  const cagri: unknown[][] = [];
  const zincir: any = new Proxy({}, {
    get: (_, ad: string) => (ad === 'then' ? (coz: (v: unknown) => void) => coz(yanit) : (...a: unknown[]) => (cagri.push([ad, ...a]), zincir)),
  });
  return { istemci: { from: (t: string) => (cagri.push(['from', t]), zincir) } as never, cagri };
}

test('özet: toplam sunucudan; Yurt Dışı TR ve uzaktan dışındaki ülkelerin toplamı', () => {
  expect(anaSayfaOzeti(sayfa())).toMatchObject({ toplam: 30, yurtDisi: 10 });
  expect(anaSayfaOzeti(sayfa({ ulkeler: [{ code: 'TR', count: 20 }] })).yurtDisi).toBe(0);
});

test('veri: katalog için bir RPC isteği, kapsam all; düşerse hata yükselir', async () => {
  const rpc = jest.fn().mockResolvedValue({
    data: { listings: [satir(1)], facets: { countries: [] }, total: 432, companyTotal: 129, cityTotal: 9, verifiedTotal: 0, hasMore: false, nextCursor: null, snapshot: '2026-12-12T00:00:00Z' },
    error: null,
  });
  expect((await anaSayfaVerisi({ rpc } as never)).toplam).toBe(432);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc.mock.calls[0][1]).toMatchObject({ p_country: 'all', p_cursor_id: null, p_snapshot: null });
  const dusen = jest.fn().mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
  await expect(anaSayfaVerisi({ rpc: dusen } as never)).rejects.toThrow(/Network request failed/);
});

test('Popüler ve Son Başvuru: web sorgularının süzgeci, 6 ilan; hata yükselir', async () => {
  const p = sahte({ data: [satir(1)], error: null });
  expect((await populerIlanlar(p.istemci)).map((i) => i.id)).toEqual(['id-1']);
  expect(p.cagri).toEqual(expect.arrayContaining([['eq', 'status', 'published'], ['gt', 'applicants_count', 0], ['order', 'applicants_count', { ascending: false }], ['limit', 6]]));
  const b = sahte({ data: [], error: null });
  await sonBasvuruIlanlari(b.istemci);
  expect(b.cagri).toEqual(expect.arrayContaining([['gte', 'application_deadline', expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)], ['order', 'application_deadline', { ascending: true }]]));
  await expect(populerIlanlar(sahte({ data: null, error: { message: 'x' } }).istemci)).rejects.toThrow('x');
});

test('tembel sekme: istenmeden okunmaz, ikinci dokunuş istek açmaz, hatadan sonra yalnız "tekrar" okur', async () => {
  const getir = jest.fn<Promise<number[]>, []>().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce([1]).mockRejectedValueOnce(new Error('y'));
  const yazilan: Array<TembelDurum<number[]>> = [];
  const t = tembelYukleyici(getir, (d) => yazilan.push(d));
  await t.yenile();
  expect(getir).toHaveBeenCalledTimes(0);
  await Promise.all([t.iste(), t.iste()]);
  await t.iste();
  expect(getir).toHaveBeenCalledTimes(1);
  expect(yazilan.map((d) => d?.durum)).toEqual(['yukleniyor', 'hata']);
  await t.tekrar();
  await t.iste();
  expect(getir).toHaveBeenCalledTimes(2);
  /* Yenileme düşerse eldeki liste kalıyor. */
  await t.yenile();
  expect(getir).toHaveBeenCalledTimes(3);
  expect(yazilan.at(-1)).toEqual({ durum: 'veri', veri: [1] });
});

test('ana sayfa: açılış yüklemesi Popüler ve Son Başvuru sorgusunu çağırmıyor', () => {
  const k = ANA();
  expect(parca(k, 'const yukle = useCallback(', 'useEffect(() => {')).not.toMatch(/populerIlanlar|sonBasvuruIlanlari|\.iste\(/);
  expect(k.match(/\.iste\(\)/g)).toHaveLength(2);
});

test('onaylı şirketler: yalnız verified, bir kez okunur; düşen istek bellekte kalmaz', async () => {
  expect((await onayliSirketler(sahte({ data: null, error: { message: 'x' } }).istemci)).size).toBe(0);
  const s = sahte({ data: [{ id: 's1' }], error: null });
  expect([...(await onayliSirketler(s.istemci))]).toEqual(['s1']);
  await onayliSirketler(s.istemci);
  expect(s.cagri).toEqual([['from', 'companies'], ['select', 'id'], ['eq', 'verified', true]]);
});

test('kayıt ve başvuru durumu: yalnız kendi satırları, tek sorgu', async () => {
  const k = sahte({ data: [{ listing_id: 'b' }], error: null });
  expect([...(await kayitliKimlikler('k1', k.istemci))]).toEqual(['b']);
  expect(k.cagri).toEqual([['from', 'saved_listings'], ['select', 'listing_id'], ['eq', 'user_id', 'k1']]);
  const b = sahte({ data: [{ listing_id: 'i1', student_id: 'k1', status: 'withdrawn' }], error: null });
  expect(await basvuruKayitlari('k1', b.istemci)).toEqual([{ listingId: 'i1', studentId: 'k1', status: 'withdrawn' }]);
  expect(b.cagri[2]).toEqual(['eq', 'student_id', 'k1']);
});

test('web adresleri: karşılığı olan ekran, olmayan stajimvar.com; panodaki her adres çözülür', () => {
  expect(uygulamaHedefi('/staj-ilanlari')).toEqual({ tur: 'ilanlar' });
  expect(uygulamaHedefi('/agim')).toEqual({ tur: 'sekme', yol: '/topluluk' });
  expect(uygulamaHedefi('/topluluklar')).toEqual({ tur: 'yigin', yol: '/topluluklar' });
  expect(uygulamaHedefi('/topluluklar/saglik-ilac')).toEqual({ tur: 'yigin', yol: '/kulup/saglik-ilac' });
  expect(uygulamaHedefi('/rehber')).toEqual({ tur: 'sekme', yol: '/rehber' });
  expect(uygulamaHedefi('/rehber/staj-mulakati')).toEqual({ tur: 'yigin', yol: '/rehber/staj-mulakati' });
  expect(uygulamaHedefi('/firsatlar?kategori=yarismalar')).toEqual({ tur: 'yigin', yol: '/firsatlar?kategori=yarismalar' });
  expect(uygulamaHedefi('/firsatlar/kimlik-1')).toEqual({ tur: 'yigin', yol: '/firsat/kimlik-1' });
  expect(uygulamaHedefi('/ilan/kimlik-2')).toEqual({ tur: 'yigin', yol: '/ilan/kimlik-2' });
  expect(uygulamaHedefi('/staj-ilanlari/yaz-staji')).toEqual({ tur: 'yigin', yol: '/yaz-staji' });
  expect(uygulamaHedefi('/burslar')).toEqual({ tur: 'yigin', yol: '/firsatlar?kategori=burslar' });
  expect(uygulamaHedefi('/')).toEqual({ tur: 'ilanlar' });
  /* Kulüp ve topluluk afişleri üye girişi kapalıyken yok (src/lib/acik-site). */
  expect(ANASAYFA_PANOSU.map((b) => uygulamaHedefi(b.href).tur)).toEqual(
    UYE_GIRISI_ACIK ? ['ilanlar', 'yigin', 'sekme', 'yigin', 'sekme'] : ['ilanlar', 'yigin', 'sekme'],
  );
});

/* Düz okuma: tip denetimine Node tipleri eklemeden (kaynak-denetimi.test.js ile aynı yol). */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };
const kaynak = (yol: string) => readFileSync(join(__dirname, yol), 'utf8');
/* Yorumlar atılıyor: gerekçe yorumunda yasak sözcük geçebiliyor. */
const kod = (yol: string) => kaynak(yol).replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '');
const parca = (k: string, bas: string, son: string) => k.slice(k.indexOf(bas), k.indexOf(son));
const ANA = () => kod('../app/(sekmeler)/index.tsx');
const BOLUM = () => kod('../src/bilesenler/anasayfa/Bolumler.tsx');

test('bölüm sırası web telefon ana sayfasıyla aynı', () => {
  const govde = ANA().slice(ANA().indexOf('<ScrollView'));
  const sira = ['<Pano', '<AramaKutusu', '<Kategoriler', '<OneCikanIlanlar', '<HosGeldin', '<Bannerlar', '<KariyeriniGelistir', '<Duyurular', '<KariyerTakvimi'].map((p) => govde.indexOf(p));
  expect(sira.every((i) => i > -1)).toBe(true);
  expect([...sira].sort((a, b) => a - b)).toEqual(sira);
  expect(govde).toMatch(/oturum\.durum === 'misafir' \? <HosGeldin \/> : ilerleme && !ilerleme\.tamam \? <ProfilKarti/);
});

test('bölüm metinleri ve kategori kutucukları web kaynağında da birebir var', () => {
  const web = kaynak('../../src/components/anasayfa/AnaSayfaVitrini.tsx');
  const k = BOLUM();
  for (const metin of [
    'Staj, burs veya şirket ara', "StajımVar'a hoş geldin", 'Ücretsiz hesap aç; bölümüne ve şehrine uyan ilanları ve yeni bursları sana önce gösterelim.',
    'Kayıt Ol', 'Giriş Yap', 'Profilini Tamamla', 'Daha fazla fırsat için profilini eksiksiz doldur.', 'Profilini Gör', 'Kariyerini Geliştir',
    'Staj, CV, mülakat ve kariyer planlaması için rehber içerikler.', 'Tüm Rehberleri Gör', 'Duyurular', 'Kariyer Takvimi', 'Tümünü Gör',
    'Staj İlanları', 'Yurt Dışı', 'Burslar', 'Programlar', 'Yarışmalar', 'Tüm Fırsatlar',
  ]) {
    expect([metin, k.includes(metin), web.includes(metin)]).toEqual([metin, true, true]);
  }
  const sluglar = [...k.matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
  expect(sluglar).toHaveLength(6);
  for (const s of sluglar) expect([s, web.includes(`/rehber/${s}`)]).toEqual([s, true]);
  expect([...kod('../src/bilesenler/anasayfa/OneCikanIlanlar.tsx').matchAll(/etiket: '([^']+)', ilanlar/g)].map((m) => m[1])).toEqual(['Senin İçin', 'Yeni İlanlar', 'Popüler', 'Son Başvuru']);
});

test('çalışmayan süzgeç simgesi yok; Gündem ve Etkinlikler hâlâ açılabiliyor', () => {
  const k = BOLUM();
  expect(k).not.toMatch(/sliders|options-outline|ad="filter"/);
  expect(parca(k, 'export function AramaKutusu', 'export function Kategoriler')).toMatch(/router\.push\('\/arama'\)/);
  expect(k).toMatch(/router\.push\('\/gundem'\)/);
  expect(k).toMatch(/router\.push\('\/etkinlikler'\)/);
});

test('etiket, uyum, başvuru eşiği ve banner kuralları ortak modülden; burada sayı ya da kopya kural yok', () => {
  const kart = kod('../src/bilesenler/anasayfa/VitrinKarti.tsx');
  for (const f of ['gosterilecekBasvuru', 'ilanEtiketleri', 'sonBasvuruDurumu']) expect([f, kart.includes(`${f}(`)]).toEqual([f, true]);
  const liste = kod('../src/bilesenler/anasayfa/OneCikanIlanlar.tsx');
  for (const f of ['basvurulduMu', 'gosterilecekUyum', 'seninIcinSec']) expect([f, liste.includes(`${f}(`)]).toEqual([f, true]);
  for (const f of ['anaSayfaBannerlari', 'anaSayfaDuyurulari', 'kariyerTakvimi']) expect([f, ANA().includes(`${f}({`)]).toEqual([f, true]);
});

test('kaydet: misafir girişe, bilinmeyen durumda simge yok, düşen istekte geri alınır', () => {
  const k = kod('../src/bilesenler/ilan-durumu.ts');
  expect(k).toMatch(/if \(!kullaniciId\) \{\s*giriseGit\(\);/);
  expect(k).toMatch(/catch \{\s*yaz\(kayitliydi\);/);
  expect(kod('../src/bilesenler/KaydetDugmesi.tsx')).toMatch(/if \(durum === 'bilinmiyor'\) return null;/);
});

test('pano: hareketi azalt ve ekran okuyucuda dönmüyor, odak dışında duruyor', () => {
  const k = kod('../src/bilesenler/anasayfa/Pano.tsx');
  expect(k).toMatch(/isReduceMotionEnabled\(\), AccessibilityInfo\.isScreenReaderEnabled\(\)/);
  expect(k).toMatch(/if \(sabit \|\| tutuluyor \|\| !odakta\) return;/);
  expect(k).toContain('ANASAYFA_PANO_ARALIGI');
});

/* SEKME ÇUBUĞU VE BAŞLIK: webin telefon alt menüsüyle aynı ad ve sıra (25 Aralık 2026, kullanıcı kararı). */
test('sekmeler: Ana Sayfa, İlanlar, Topluluk, Rehber, Profil; mesajlar Topluluk başlığında rozetiyle', () => {
  const d = kod('../app/(sekmeler)/_layout.tsx');
  expect([...d.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1])).toEqual(['index', 'ilanlar', 'topluluk', 'rehber', 'profil']);
  expect([...d.matchAll(/title: '([^']+)'/g)].map((m) => m[1])).toEqual(['Ana Sayfa', 'İlanlar', 'Topluluk', 'Rehber', 'Profil']);
  expect([...d.matchAll(/tabBarIcon: simge\('([^']+)'\)/g)].map((m) => m[1])).toEqual(['home', 'briefcase', 'users', 'book-open', 'user']);
  const topluluk = parca(d, 'name="topluluk"', 'name="rehber"');
  expect(topluluk).toMatch(/headerLeft: kullaniciId \? \(\) => <MesajDugmesi rozet=\{mesajRozeti\} \/> : undefined/);
  expect(topluluk).toMatch(/tabBarBadge: mesajRozeti \?\? undefined/);
  expect(parca(d, 'function MesajDugmesi(', 'function useMesajRozeti')).toMatch(/router\.navigate\('\/mesajlar'\)/);
  expect(parca(d, 'name="profil"', '</Tabs>')).toMatch(/headerRight: kullaniciId \? ProfilMenusu : undefined/);
  /* Misafirde zil yerine giriş. */
  expect(parca(d, 'function BaslikSag(', 'function MesajDugmesi(')).toMatch(/if \(kullaniciId\) return <Zil[\s\S]*accessibilityLabel="Giriş yap"/);
});

test('İlanlar: odak=arama ve q okunuyor; bölge parametresi; aramayla geliş bütün katalogda', () => {
  const ilanlar = kaynak('../app/(sekmeler)/ilanlar.tsx');
  expect(ilanlar).toMatch(/useLocalSearchParams<\{ bolge\?: string; odak\?: string; q\?: string; an\?: string \}>/);
  expect(ilanlar).toMatch(/parametre\.odak === 'arama'/);
  expect(ilanlar).toMatch(/if \(typeof parametre\.q === 'string'\) denetci\.disaridan\(parametre\.q\);\s*\}, \[parametre\.q, parametre\.an, denetci\]\);/);
  const git = kaynak('../src/bilesenler/yonlendirme.ts');
  expect(git).toMatch(/bolge: secenek\.bolge \?\? \(secenek\.q \? 'tumu' : 'turkiye'\)/);
  expect(git).toMatch(/an: String\(Date\.now\(\)\)/);
});
