/**
 * İlan kartı alanları, liste durumu (sayfalama/kapsam) ve Ana Sayfa özeti.
 * Sahte istemci; ağ yok. Kural: alan boşsa etiket yok, sayı uydurulmaz.
 */
import { anaSayfaOzeti, anaSayfaVerisi } from '../src/veri/ana-sayfa';
import {
  calismaSekli, konumEtiketi, logoAdresi, sayiMetni, sonBasvuruEtiketi, tipEtiketi, trGunu, yayinEtiketi,
} from '../src/veri/ilan-bicimi';
import { aramaSonuclari, ilanListesi, ilanOzeti, katalogSayfasi, type KatalogSayfasi, type ListeDurumu } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

/* 12 Aralık 2026 10:00 Türkiye (07:00 UTC) */
const SIMDI = new Date('2026-12-12T07:00:00Z');

test('logo: https olduğu gibi, kökten göreli yol site adresiyle, SVG ve http yedeğe düşer', () => {
  expect(logoAdresi('https://x.supabase.co/storage/v1/object/public/logos/a.png?v=1')).toBe('https://x.supabase.co/storage/v1/object/public/logos/a.png?v=1');
  expect(logoAdresi('/isveren-logolari/anayasa-mahkemesi.png')).toBe('https://stajimvar.com/isveren-logolari/anayasa-mahkemesi.png');
  expect(logoAdresi('https://a.com/logo.svg')).toBeNull();
  expect(logoAdresi('http://a.com/l.png')).toBeNull();
  expect(logoAdresi('//a.com/l.png')).toBeNull();
  expect(logoAdresi('')).toBeNull();
  expect(logoAdresi(null)).toBeNull();
});

test('konum: Türkiye’de il (yoksa şehir), yurt dışında ülke adı; kirli şehir metni yazılmaz', () => {
  expect(konumEtiketi({ country_code: 'TR', il: 'İstanbul', city: 'Atasehir Istanbul' })).toBe('İstanbul');
  expect(konumEtiketi({ country_code: 'TR', il: null, city: 'Ankara' })).toBe('Ankara');
  expect(konumEtiketi({ country_code: 'SG', city: 'OCBC Singapore' })).toBe('Singapur');
  expect(konumEtiketi({ country_code: 'XX', city: 'Bir yer' })).toBe('XX');
  expect(konumEtiketi({ country_code: null, city: null })).toBe('');
});

test('çalışma şekli yalnız ayırt ediciyse; tür etiketi yalnız sınıflandırılmışsa', () => {
  expect(calismaSekli({ work_type: 'On-site' })).toBeNull();
  expect(calismaSekli({ work_type: 'Hybrid' })).toBe('Hibrit');
  expect(calismaSekli({ work_type: 'Remote' })).toBe('Uzaktan');
  expect(calismaSekli({ work_type: 'On-site', uzaktan: true })).toBe('Uzaktan');
  expect(tipEtiketi('staj')).toBe('Staj');
  expect(tipEtiketi('uzun_donem')).toBe('Uzun dönem staj');
  expect(tipEtiketi('siniflandirilmadi')).toBeNull();
  expect(tipEtiketi(null)).toBeNull();
});

test('tarih: Postgres mikro saniyeli damga okunuyor, Türkiye günü (UTC+3)', () => {
  expect(trGunu('2026-12-11 22:30:00.123456+00')).toBe(trGunu('2026-12-12'));
  expect(trGunu('2026-12-11T20:59:59Z')).toBe(trGunu('2026-12-11'));
  expect(trGunu('bozuk')).toBeNull();
});

test('yayın etiketi: bugün, dün, gün önce, 7 günden eskiyse tarih', () => {
  expect(yayinEtiketi('2026-12-12T01:00:00Z', SIMDI)).toBe('Bugün');
  expect(yayinEtiketi('2026-12-11 00:22:29.775504+00', SIMDI)).toBe('Dün');
  expect(yayinEtiketi('2026-12-09T12:00:00Z', SIMDI)).toBe('3 gün önce');
  expect(yayinEtiketi('2026-11-28T12:00:00Z', SIMDI)).toBe('28 Kas');
  expect(yayinEtiketi('2025-11-28T12:00:00Z', SIMDI)).toBe('28 Kas 2025');
  expect(yayinEtiketi(null, SIMDI)).toBeNull();
});

test('son başvuru: geçmiş gösterilmez, 7 gün içi yakın, sonrası tarih', () => {
  expect(sonBasvuruEtiketi('2026-12-11', SIMDI)).toBeNull();
  expect(sonBasvuruEtiketi('2026-12-12', SIMDI)).toEqual({ metin: 'Son gün bugün', yakin: true });
  expect(sonBasvuruEtiketi('2026-12-15', SIMDI)).toEqual({ metin: 'Son 3 gün', yakin: true });
  expect(sonBasvuruEtiketi('2027-01-20', SIMDI)).toEqual({ metin: 'Son başvuru 20 Oca 2027', yakin: false });
  expect(sonBasvuruEtiketi(null, SIMDI)).toBeNull();
});

test('sayı binlik ayırıcıyla', () => {
  expect(sayiMetni(432)).toBe('432');
  expect(sayiMetni(12345)).toBe('12.345');
});

test('ilan özeti gerçek alanlardan; ücret yalnız is_paid=true ise', () => {
  const o = ilanOzeti({
    id: 'a', title: 'Yazılım Stajyeri', city: 'İstanbul', il: 'İstanbul', country_code: 'TR',
    work_type: 'Hybrid', is_paid: true, application_deadline: '2026-12-20', posted_at: '2026-12-10T08:00:00Z',
    ilan_tipi: 'staj', companies: { name: 'Örnek A.Ş.', logo_url: '/isveren-logolari/ornek.png' },
  });
  expect(o).toEqual({
    id: 'a', baslik: 'Yazılım Stajyeri', sirket: 'Örnek A.Ş.', sehir: 'İstanbul',
    logo: 'https://stajimvar.com/isveren-logolari/ornek.png', konum: 'İstanbul', calisma: 'Hibrit',
    ucretli: true, sonBasvuru: '2026-12-20', yayin: '2026-12-10T08:00:00Z', yayinDogrulandi: true, tip: 'Staj',
    aranabilir: expect.any(Object),
  });
  const eklenme = ilanOzeti({ id: 'e', title: 'T', posted_at: null, created_at: '2026-12-01T00:00:00Z' });
  expect(eklenme).toMatchObject({ yayin: '2026-12-01T00:00:00Z', yayinDogrulandi: false });
  expect(ilanOzeti({ id: 'b', title: 'T', is_paid: null }).ucretli).toBe(false);
  expect(ilanOzeti({ id: 'c', title: 'T', is_paid: false }).ucretli).toBe(false);
});

/* ───────── katalog sayfası: RPC parametreleri ───────── */

const satir = (i: number) => ({ id: `id-${i}`, title: `İlan ${i}`, companies: { name: `Ş${i}` } });
const yanit = (ilk: number, adet: number, dahaVar: boolean, ek: Record<string, unknown> = {}) => ({
  listings: Array.from({ length: adet }, (_, i) => satir(ilk + i)),
  facets: { countries: [{ code: 'TR', count: 278 }, { code: 'DE', count: 64 }] },
  total: 432, companyTotal: 129, cityTotal: 9, verifiedTotal: 0,
  hasMore: dahaVar,
  nextCursor: dahaVar ? { value: '2026-12-01T00:00:00Z', id: `id-${ilk + adet - 1}` } : null,
  snapshot: '2026-12-12T00:00:00Z',
  ...ek,
});

test('katalog sayfası: kapsam, imleç ve anlık görüntü RPC’ye gidiyor; sayılar sunucudan', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: yanit(1, 24, true), error: null });
  const sayfa = await katalogSayfasi({ rpc } as never, { kapsam: 'remote', imlec: { value: 'v', id: 'i' }, anlik: 's' });
  expect(rpc).toHaveBeenCalledWith('get_published_listings_catalog_v3', {
    p_country: 'remote', p_cursor_posted_at: 'v', p_cursor_id: 'i', p_snapshot: 's', p_tip: null,
  });
  expect(sayfa).toMatchObject({ toplam: 432, sirketToplam: 129, sehirToplam: 9, dahaVar: true, anlik: '2026-12-12T00:00:00Z' });
  expect(sayfa.imlec).toEqual({ value: '2026-12-01T00:00:00Z', id: 'id-24' });
  expect(sayfa.ilanlar).toHaveLength(24);
});

/* ───────── liste durumu ───────── */

const sayfaVerisi = (ilk: number, adet: number, dahaVar: boolean): KatalogSayfasi => ({
  ilanlar: Array.from({ length: adet }, (_, i) => ilanOzeti(satir(ilk + i))),
  toplam: 30, sirketToplam: 10, sehirToplam: 3, ulkeler: [],
  dahaVar, imlec: dahaVar ? { value: 'v', id: `id-${ilk + adet - 1}` } : null, anlik: 'snap',
});

function kur(getir: jest.Mock) {
  const durumlar: ListeDurumu[] = [];
  const liste = ilanListesi(getir, (d) => durumlar.push(d));
  return { liste, durumlar, son: () => durumlar[durumlar.length - 1] };
}

test('liste: ilk sayfa, sonra imleç + anlık görüntüyle ikinci sayfa eklenir, yinelenen kimlik eklenmez', async () => {
  const getir = jest.fn()
    .mockResolvedValueOnce(sayfaVerisi(1, 24, true))
    .mockResolvedValueOnce(sayfaVerisi(24, 7, false)); /* id-24 yineleniyor */
  const { liste, son } = kur(getir);
  await liste.kapsam('all');
  await liste.dahaFazla();
  expect(getir.mock.calls[1][0]).toEqual({ kapsam: 'all', imlec: { value: 'v', id: 'id-24' }, anlik: 'snap' });
  const d = son();
  expect(d.durum === 'veri' && d.ilanlar.map((i) => i.id)).toHaveLength(30);
  expect(d.durum === 'veri' && d.sayfa.dahaVar).toBe(false);
  await liste.dahaFazla(); /* son sayfa: yeni istek yok */
  expect(getir).toHaveBeenCalledTimes(2);
});

test('liste: eş zamanlı "daha fazla" tek istek; hata listeyi silmez, tekrar dene çalışır', async () => {
  let bitir: (v: KatalogSayfasi) => void = () => undefined;
  const getir = jest.fn()
    .mockResolvedValueOnce(sayfaVerisi(1, 24, true))
    .mockReturnValueOnce(new Promise((c) => { bitir = c; }))
    .mockRejectedValueOnce(new Error('TypeError: Network request failed'))
    .mockResolvedValueOnce(sayfaVerisi(25, 6, false));
  const { liste, son } = kur(getir);
  await liste.kapsam('all');
  const a = liste.dahaFazla();
  liste.dahaFazla();
  expect(getir).toHaveBeenCalledTimes(2);
  bitir({ ...sayfaVerisi(25, 0, true), imlec: { value: 'v', id: 'id-24' } });
  await a;
  await liste.dahaFazla();
  const hatali = son();
  expect(hatali.durum === 'veri' && hatali.ekHata).toBe('baglanti');
  expect(hatali.durum === 'veri' && hatali.ilanlar).toHaveLength(24);
  await liste.dahaFazla();
  const d = son();
  expect(d.durum === 'veri' && d.ilanlar).toHaveLength(30);
  expect(d.durum === 'veri' && d.ekHata).toBeNull();
});

test('liste: kapsam değişince eski kapsamın geç yanıtı yeni listeyi ezmez', async () => {
  let eski: (v: KatalogSayfasi) => void = () => undefined;
  const getir = jest.fn()
    .mockReturnValueOnce(new Promise((c) => { eski = c; }))
    .mockResolvedValueOnce(sayfaVerisi(100, 3, false));
  const { liste, son } = kur(getir);
  const ilk = liste.kapsam('all');
  await liste.kapsam('TR');
  eski(sayfaVerisi(1, 24, true));
  await ilk;
  const d = son();
  expect(d.kapsam).toBe('TR');
  expect(d.durum === 'veri' && d.ilanlar.map((i) => i.id)).toEqual(['id-100', 'id-101', 'id-102']);
  expect(getir.mock.calls[1][0]).toEqual({ kapsam: 'TR', imlec: null, anlik: null });
});

test('liste: yenileme hatası eldeki listeyi korur; ilk yükleme hatası hata durumuna geçer', async () => {
  const getir = jest.fn()
    .mockRejectedValueOnce(new Error('permission denied'))
    .mockResolvedValueOnce(sayfaVerisi(1, 5, false))
    .mockRejectedValueOnce(new Error('TypeError: Network request failed'));
  const { liste, son } = kur(getir);
  await liste.kapsam('all');
  expect(son()).toEqual({ durum: 'hata', kapsam: 'all', tur: 'sunucu' });
  await liste.kapsam('all');
  await liste.yenile();
  const d = son();
  expect(d.durum).toBe('veri');
  expect(d.durum === 'veri' && d.ilanlar).toHaveLength(5);
  expect(d.durum === 'veri' && d.yenileniyor).toBe(false);
});

/* ───────── Ana Sayfa ───────── */

test('ana sayfa: sayılar sunucudan, Türkiye ülke dağılımından, uzaktan ikinci istekten; ilk 5 ilan', async () => {
  const rpc = jest.fn((_ad: string, p: { p_country: string }) =>
    Promise.resolve({ data: p.p_country === 'remote' ? yanit(1, 18, false, { total: 18 }) : yanit(1, 24, true), error: null }));
  const v = await anaSayfaVerisi({ rpc } as never);
  expect(v).toMatchObject({ toplam: 432, sirketToplam: 129, sehirToplam: 9, turkiye: 278, uzaktan: 18 });
  expect(v.yeniler.map((i) => i.id)).toEqual(['id-1', 'id-2', 'id-3', 'id-4', 'id-5']);
  expect(rpc).toHaveBeenCalledTimes(2);
});

test('ana sayfa: uzaktan isteği düşerse kutu yok (null), Türkiye dağılımda yoksa null; uydurma yok', async () => {
  const rpc = jest.fn((_ad: string, p: { p_country: string }) =>
    p.p_country === 'remote'
      ? Promise.resolve({ data: null, error: { message: 'boom' } })
      : Promise.resolve({ data: yanit(1, 3, false, { facets: { countries: [] } }), error: null }));
  const v = await anaSayfaVerisi({ rpc } as never);
  expect(v.uzaktan).toBeNull();
  expect(v.turkiye).toBeNull();
  expect(v.yeniler).toHaveLength(3);
  expect(anaSayfaOzeti(sayfaVerisi(1, 0, false), null).yeniler).toEqual([]);
});

test('ana sayfa: ana katalog düşerse hata yükselir (ekran hata durumuna geçer)', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
  await expect(anaSayfaVerisi({ rpc } as never)).rejects.toThrow(/Network request failed/);
});

/* ───────── Arama (mobil B3b): tüm katalog, web kuralları ───────── */

const aramaSatiri = (id: string, title: string, sirket: string, city = '') =>
  ilanOzeti({ id, title, city, country_code: 'TR', companies: { name: sirket } });

test('arama: Türkçe İ/ı katlama, şirket takma adı, sonuç yok, boş sorgu', () => {
  const ilanlar = [
    aramaSatiri('a', 'Işık Tasarım Stajyeri', 'Örnek', 'İstanbul'),
    aramaSatiri('b', 'Kabin Hizmetleri Stajı', 'Türk Hava Yolları', 'Ankara'),
  ];
  expect(aramaSonuclari(ilanlar, 'isik').map((i) => i.id)).toEqual(['a']);
  expect(aramaSonuclari(ilanlar, 'ISTANBUL').map((i) => i.id)).toEqual(['a']);
  expect(aramaSonuclari(ilanlar, 'THY').map((i) => i.id)).toEqual(['b']);
  expect(aramaSonuclari(ilanlar, 'thy staj').map((i) => i.id)).toEqual(['b']);
  expect(aramaSonuclari(ilanlar, 'pazarlama')).toEqual([]);
  expect(aramaSonuclari(ilanlar, '   ')).toBe(ilanlar);
});

function sayfalar(toplamSayfa: number, bul: (sayfa: number) => KatalogSayfasi['ilanlar']) {
  let suren = 0;
  let enFazla = 0;
  const getir = jest.fn(async (s: { imlec: { id: string } | null; anlik: string | null }) => {
    suren += 1;
    enFazla = Math.max(enFazla, suren);
    await Promise.resolve();
    suren -= 1;
    const no = s.imlec ? Number(s.imlec.id) + 1 : 1;
    const dahaVar = no < toplamSayfa;
    return { ...sayfaVerisi(0, 0, dahaVar), ilanlar: bul(no), imlec: dahaVar ? { value: 'v', id: String(no) } : null };
  });
  return { getir, enFazla: () => enFazla };
}

test('arama: kalan sayfalar aynı anlık görüntüyle sırayla yüklenir, 3. sayfadaki ilan bulunur, aynı anda tek istek', async () => {
  const { getir, enFazla } = sayfalar(3, (no) => [aramaSatiri(`s${no}`, no === 3 ? 'Veri Bilimi Stajyeri' : `Diğer ${no}`, 'X')]);
  const { liste, son } = kur(getir as never);
  await liste.kapsam('all');
  const a = liste.tumunuYukle();
  const b = liste.tumunuYukle();
  liste.dahaFazla();
  expect(b).toBe(a);
  await a;
  const d = son();
  expect(d.durum === 'veri' && d.sayfa.dahaVar).toBe(false);
  expect(getir).toHaveBeenCalledTimes(3);
  expect(getir.mock.calls.slice(1).map((c) => c[0].anlik)).toEqual(['snap', 'snap']);
  expect(enFazla()).toBe(1);
  expect(d.durum === 'veri' && aramaSonuclari(d.ilanlar, 'veri bilimi').map((i) => i.id)).toEqual(['s3']);
});

test('arama: ağ hatasında yükleme durur, liste korunur; tekrar dene kaldığı yerden sürer', async () => {
  let dusur = true;
  const { getir } = sayfalar(3, (no) => {
    if (no === 2 && dusur) {
      dusur = false;
      throw new Error('TypeError: Network request failed');
    }
    return [aramaSatiri(`s${no}`, `İlan ${no}`, 'X')];
  });
  const { liste, son } = kur(getir as never);
  await liste.kapsam('all');
  await liste.tumunuYukle();
  const hatali = son();
  expect(hatali.durum === 'veri' && hatali.ekHata).toBe('baglanti');
  expect(hatali.durum === 'veri' && hatali.ilanlar.map((i) => i.id)).toEqual(['s1']);
  await liste.tumunuYukle();
  const d = son();
  expect(d.durum === 'veri' && d.ilanlar.map((i) => i.id)).toEqual(['s1', 's2', 's3']);
  expect(d.durum === 'veri' && d.ekHata).toBeNull();
});

test('arama: kapsam değişince eski kapsamın yüklemesi durur, geç yanıtı yeni listeye karışmaz', async () => {
  let eskiyiBitir: (v: KatalogSayfasi) => void = () => undefined;
  const getir = jest.fn()
    .mockResolvedValueOnce({ ...sayfaVerisi(1, 1, true), imlec: { value: 'v', id: 'id-1' } })
    .mockReturnValueOnce(new Promise((c) => { eskiyiBitir = c; }))
    .mockResolvedValueOnce({ ...sayfaVerisi(50, 1, true), imlec: { value: 'v', id: 'id-50' } })
    .mockResolvedValueOnce(sayfaVerisi(60, 1, false));
  const { liste, son } = kur(getir);
  await liste.kapsam('all');
  const eski = liste.tumunuYukle();
  await liste.kapsam('TR');
  const yeni = liste.tumunuYukle();
  expect(yeni).not.toBe(eski);
  eskiyiBitir(sayfaVerisi(2, 5, false));
  await Promise.all([eski, yeni]);
  const d = son();
  expect(d.kapsam).toBe('TR');
  expect(d.durum === 'veri' && d.ilanlar.map((i) => i.id)).toEqual(['id-50', 'id-60']);
  expect(getir).toHaveBeenCalledTimes(4);
});
