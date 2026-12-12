/**
 * İlan ayrıntısı (mobil B3c): katalog satırı belleği, doğrudan bağlantıda tek
 * ilan okuması ve başvuru düğmesi metni (web'in basvuruYolu kuralı).
 * Sahte istemci; ağ yok, yazma yok.
 */
import { basvuruYolu, toInternshipListing } from '../src/ortak/ortak';
import { bellektekiSatir, hataTuru, katalogSayfasi, tekIlanSatiri } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const satir = (id: string, ek: Record<string, unknown> = {}) => ({ id, title: `İlan ${id}`, companies: { name: 'Örnek', logo_url: null }, ...ek });

test('katalogdan gelen satırlar kimliğe göre bellekte; ayrıntı ekranı yeni istek atmaz', async () => {
  const rpc = jest.fn().mockResolvedValue({
    data: { listings: [satir('a1'), satir('a2')], facets: { countries: [] }, total: 2, companyTotal: 1, cityTotal: 0, verifiedTotal: 0, hasMore: false, snapshot: 's' },
    error: null,
  });
  await katalogSayfasi({ rpc } as never);
  expect(bellektekiSatir('a2')).toMatchObject({ id: 'a2', title: 'İlan a2' });
  expect(bellektekiSatir('yok')).toBeNull();
});

function sorguIstemcisi(sonuc: { data: unknown; error: unknown }) {
  type Zincir = { select: jest.Mock; eq: jest.Mock; maybeSingle: jest.Mock };
  const zincir: Zincir = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn(() => Promise.resolve(sonuc)) };
  zincir.select.mockReturnValue(zincir);
  zincir.eq.mockReturnValue(zincir);
  return { istemci: { from: jest.fn(() => zincir) } as never, zincir };
}

test('doğrudan bağlantı: yalnız yayındaki ilan, kimlikle okunur ve belleğe alınır', async () => {
  const { istemci, zincir } = sorguIstemcisi({ data: satir('b1', { duration: '3 ay' }), error: null });
  const sonuc = await tekIlanSatiri(istemci, 'b1');
  expect(sonuc).toMatchObject({ id: 'b1', duration: '3 ay' });
  expect(zincir.eq.mock.calls).toEqual([['status', 'published'], ['id', 'b1']]);
  expect(String((zincir.select.mock.calls[0] as unknown[])[0])).toContain('companies ( name, logo_url )');
  expect(bellektekiSatir('b1')).toMatchObject({ id: 'b1' });
});

test('doğrudan bağlantı: ilan yoksa null, hata türü kullanıcıya ham metin vermez', async () => {
  expect(await tekIlanSatiri(sorguIstemcisi({ data: null, error: null }).istemci, 'c1')).toBeNull();
  const hata = await tekIlanSatiri(sorguIstemcisi({ data: null, error: { message: 'TypeError: Network request failed' } }).istemci, 'c2').catch(hataTuru);
  expect(hata).toBe('baglanti');
});

test('başvuru düğmesi metni web kuralından: dış bağlantı → şirket sayfası, iç başvuru → StajımVar', () => {
  const dis = toInternshipListing(satir('d1', { application_method: 'external', apply_url: 'https://kariyer.ornek.com/ilan/1' }) as never);
  const ic = toInternshipListing(satir('d2', { application_method: 'internal' }) as never);
  expect(basvuruYolu(dis)).toMatchObject({ anaEylem: 'resmi-site', anaEtiket: 'Şirket sayfasında başvur' });
  expect(basvuruYolu(ic)).toMatchObject({ anaEylem: 'platform-ici', anaEtiket: 'StajımVar ile Başvur' });
});

test('eksik alanlar dönüştürücüde boş kalır, uydurma değer yok', () => {
  /* Katalog satırında bu alanlar boşken null geliyor. */
  const ilan = toInternshipListing(satir('e1', { is_paid: null, mandatory_staj_accepted: null, duration: null, description: null }) as never);
  expect(ilan.duration).toBe('');
  expect(ilan.description).toBe('');
  expect(ilan.stipend.isPaid).toBeNull();
  expect(ilan.mandatoryStajAccepted).toBeNull();
});
