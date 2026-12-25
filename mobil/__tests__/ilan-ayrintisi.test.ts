/**
 * İlan ayrıntısı (mobil B3c): katalog satırı belleği, doğrudan bağlantıda tek
 * ilan okuması ve başvuru düğmesi metni (web'in basvuruYolu kuralı).
 * Sahte istemci; ağ yok, yazma yok.
 */
import { basvuruYolu, toInternshipListing } from '../src/ortak/ortak';
import { basvurmadanOnce } from '../src/veri/basvurmadan-once';
import { aciklanmisCalisma, DIL_ADLARI, kararSeridi } from '../src/veri/karar-seridi';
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

/*
  AYRIŞMA BEKÇİSİ: bu iki kural Intl.DisplayNames yüzünden ortak kapıdan
  gelemiyor. Test Node'da koştuğu için web dosyası burada yüklenebiliyor.
*/
test('karar şeridi ve başvurmadan önce: web işlevleriyle aynı sonuç', () => {
  const web = require('../../src/lib/karar-seridi.mjs');
  const { basvurmadanOnce: webOnce } = require('../../src/lib/seo/ilan-sayfasi.mjs');
  const ornekler = [
    { city: 'İstanbul', country_code: 'TR', work_type: 'On-site', origin: 'manual', original_language: 'tr' },
    { city: 'Turkey - Istanbul', country_code: 'TR', work_type: 'On-site', origin: 'employer_posted', is_paid: true, stipend_text: '20.000 TL & yemek' },
    { city: 'Geneva', country_code: 'CH', work_type: 'Hybrid', original_language: 'en', is_paid: false, application_deadline: '2099-01-05' },
    { city: null, country_code: 'DE', work_type: 'Remote', original_language: 'de', is_paid: true },
    { city: null, country_code: null, work_type: null },
  ];
  for (const o of ornekler) {
    const ilan = toInternshipListing(satir('p', o) as never);
    expect(kararSeridi(ilan)).toEqual(web.kararSeridi(ilan));
    expect(aciklanmisCalisma(ilan)).toBe(web.aciklanmisCalisma(ilan));
    const son = kararSeridi(ilan).find((x) => x.etiket === 'Son başvuru' && !x.yok)?.deger ?? null;
    const mobil = basvurmadanOnce({ ulke: o.country_code, ucretli: o.is_paid ?? null, ucretMetni: o.stipend_text, sonBasvuru: son })
      .map((m) => `<li>${m.map((p) => { const t = p.metin.replace(/&/g, '&amp;'); return p.href ? `<a href="${p.href}">${t}</a>` : p.kalin ? `<strong>${t}</strong>` : t; }).join('')}</li>`)
      .join('');
    expect(webOnce(o)).toBe(`<h2>Başvurmadan önce</h2><ul class="sv-once">${mobil}</ul>`);
  }
  for (const [kod, ad] of Object.entries(DIL_ADLARI)) expect(web.kararSeridi({ originalLanguage: kod })[3].deger).toBe(ad);
});
