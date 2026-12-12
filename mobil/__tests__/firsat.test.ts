/**
 * Fırsatlar ve Burslar (mobil B6-2): web'le aynı opportunities süzgeci ve
 * saved_opportunities kuralları. Sahte istemci; çağrılar kaydedilir.
 */
import { istanbulBugun } from '../src/ortak/ortak';
import {
  FIRSAT_KATEGORILERI,
  firsata,
  firsatAyrintisi,
  firsatKaydet,
  firsatKaydiniKaldir,
  firsatSayilari,
  kategoriBul,
  kategoriFirsatlari,
  kaydedilenFirsatlar,
  dogrulanmisTutar,
  dogrulanmisUygunluk,
  kayitliFirsatKimlikleri,
  sonBasvuruRozeti,
} from '../src/veri/firsat';

jest.mock('expo-secure-store', () => ({}));

function zincir(sonuc: unknown) {
  const z: Record<string, jest.Mock> = {};
  for (const ad of ['select', 'eq', 'in', 'or', 'order', 'insert', 'delete', 'update', 'upsert']) z[ad] = jest.fn(() => z);
  z.maybeSingle = jest.fn(() => Promise.resolve(sonuc));
  (z as unknown as { then: unknown }).then = (coz: (v: unknown) => unknown, red: (h: unknown) => unknown) => Promise.resolve(sonuc).then(coz, red);
  return z;
}

const ID = '11111111-2222-4333-8444-555555555555';
const satir = (ek: Record<string, unknown>) => ({
  id: ID,
  slug: 's',
  title: 'Burs',
  organization_name: 'Kurum',
  opportunity_type: 'scholarship',
  status: 'published',
  source_url: 'https://kurum.org.tr',
  ...ek,
});

test('kategoriler: beş kart, KYK ile diğer burslar ayrı; vakıf ve etkinlik yok', () => {
  expect(FIRSAT_KATEGORILERI.map((k) => k.kimlik)).toEqual(['kyk', 'diger-burslar', 'destek-genclik', 'yurt-disi', 'yarismalar']);
  expect(kategoriBul('kyk')?.turler).toEqual(['kyk']);
  expect([...(kategoriBul('diger-burslar')?.turler ?? [])].sort()).toEqual(['scholarship', 'student_support']);
  expect(kategoriBul('yurt-disi')?.turler).toEqual(['international']);
  const tum = FIRSAT_KATEGORILERI.flatMap((k) => [...k.turler]);
  expect(tum).not.toContain('career_day');
  expect(tum).not.toContain('career_fair');
  expect(new Set(tum).size).toBe(tum.length);
  expect(kategoriBul('vakif')).toBeNull();
});

test('istanbulBugun web bugunTR ile aynı günü veriyor (gece yarısı sınırı dahil)', () => {
  const bugunTR = (d: Date) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  for (const an of ['2026-12-12T20:59:59Z', '2026-12-12T21:00:00Z', '2026-01-01T00:30:00Z', '2026-06-30T23:59:00Z']) {
    expect(istanbulBugun(new Date(an))).toBe(bugunTR(new Date(an)));
  }
  expect(istanbulBugun(new Date('2026-12-12T21:00:00Z'))).toBe('2026-12-13');
});

test('sayılar: açık yayın süzgeci, tek sorgu, tanınmayan tür sayılmaz, sıfırlar korunur', async () => {
  const z = zincir({
    data: [
      { id: '1', opportunity_type: 'kyk' },
      { id: '2', opportunity_type: 'kyk' },
      { id: '3', opportunity_type: 'scholarship' },
      { id: '4', opportunity_type: 'student_support' },
      { id: '5', opportunity_type: 'international' },
      { id: '6', opportunity_type: 'career_fair' },
      { id: '7', opportunity_type: 'bilinmeyen' },
    ],
    error: null,
  });
  const from = jest.fn(() => z);
  const sayilar = await firsatSayilari({ from } as never, '2026-12-13');
  expect(from).toHaveBeenCalledTimes(1);
  expect(from).toHaveBeenCalledWith('opportunities');
  expect(z.eq).toHaveBeenCalledWith('status', 'published');
  expect(z.or).toHaveBeenCalledWith('application_deadline.is.null,application_deadline.gte.2026-12-13');
  expect(sayilar).toEqual({ kyk: 2, 'diger-burslar': 2, 'destek-genclik': 0, 'yurt-disi': 1, yarismalar: 0 });
});

test('kategori listesi: tür süzgeci + web filtreleri ve web sırası', async () => {
  const z = zincir({
    data: [
      satir({ id: 'a', title: 'Takvimsiz', application_deadline: null, published_at: null }),
      satir({ id: 'b', title: 'Geç', application_deadline: '2027-03-01' }),
      satir({ id: 'c', title: 'Yakın', application_deadline: '2026-12-20' }),
      satir({ id: 'd', title: 'Yeni', application_deadline: null, published_at: '2026-12-10T08:00:00+00:00' }),
    ],
    error: null,
  });
  const liste = await kategoriFirsatlari('diger-burslar', { from: () => z } as never, '2026-12-13');
  expect(z.eq).toHaveBeenCalledWith('status', 'published');
  expect(z.in).toHaveBeenCalledWith('opportunity_type', expect.arrayContaining(['scholarship', 'student_support']));
  expect((z.in.mock.calls[0] as unknown[][])[1]).not.toContain('kyk');
  expect(z.or).toHaveBeenCalledWith('application_deadline.is.null,application_deadline.gte.2026-12-13');
  expect(z.order).toHaveBeenCalledWith('application_deadline', { ascending: true, nullsFirst: false });
  /* firsatSirala varsayılanı: tarihi olanlar yakından uzağa, sonra yeni, sonra diğer. */
  expect(liste.map((f) => f.id)).toEqual(['c', 'b', 'd', 'a']);
});

test('dönüştürücü: web adları, sayılar, logo yedeği', () => {
  const f = firsata(
    satir({
      organization_logo_url: '/isveren-logolari/k.png',
      amount_min: '5000',
      amount_max: null,
      repayable: false,
      required_documents: ['Transkript', '', null],
      application_url: 'https://kurum.org.tr/basvuru',
    }),
  );
  expect(f.organizationLogoUrl).toBe('https://stajimvar.com/isveren-logolari/k.png');
  expect(f.amountMin).toBe(5000);
  expect(f.amountMax).toBeUndefined();
  expect(f.repayable).toBe(false);
  expect(f.requiredDocuments).toEqual(['Transkript']);
  expect(f.applicationUrl).toBe('https://kurum.org.tr/basvuru');
  expect(firsata(satir({ organization_logo_url: 'https://x.org/logo.svg' })).organizationLogoUrl).toBeNull();
});

test('ayrıntı: published|expired; yoksa ya da kimlik geçersizse null', async () => {
  const z = zincir({ data: satir({ status: 'expired' }), error: null });
  const f = await firsatAyrintisi(ID, { from: () => z } as never);
  expect(f?.status).toBe('expired');
  expect(z.eq).toHaveBeenCalledWith('id', ID);
  expect(z.in).toHaveBeenCalledWith('status', ['published', 'expired']);
  expect(await firsatAyrintisi(ID, { from: () => zincir({ data: null, error: null }) } as never)).toBeNull();
  const from = jest.fn();
  expect(await firsatAyrintisi('olmayan', { from } as never)).toBeNull();
  expect(from).not.toHaveBeenCalled();
});

test('kaydet: insert kendi satırı; 23505 yutulur, başka hata fırlatılır', async () => {
  const z = zincir({ error: null });
  const from = jest.fn(() => z);
  await firsatKaydet('u1', 'o1', { from } as never);
  expect(from).toHaveBeenCalledWith('saved_opportunities');
  expect(z.insert).toHaveBeenCalledWith({ user_id: 'u1', opportunity_id: 'o1' });
  await expect(firsatKaydet('u1', 'o1', { from: () => zincir({ error: { code: '23505', message: 'duplicate key' } }) } as never)).resolves.toBeUndefined();
  await expect(firsatKaydet('u1', 'o1', { from: () => zincir({ error: { code: '42501', message: 'TypeError: Network request failed' } }) } as never)).rejects.toThrow('Bağlantı kurulamadı');
});

test('kaldır ve kimlikler: yalnız kendi satırı', async () => {
  const z = zincir({ error: null });
  await firsatKaydiniKaldir('u1', 'o1', { from: jest.fn(() => z) } as never);
  expect(z.delete).toHaveBeenCalled();
  expect(z.eq.mock.calls).toEqual([['user_id', 'u1'], ['opportunity_id', 'o1']]);
  const k = zincir({ data: [{ opportunity_id: 'o1' }, { opportunity_id: 'o2' }], error: null });
  expect(await kayitliFirsatKimlikleri('u1', { from: () => k } as never)).toEqual(['o1', 'o2']);
  expect(k.eq).toHaveBeenCalledWith('user_id', 'u1');
});

test('kaydedilenler: son kaydedilen önce, kapanmış da gelir; kayıt yoksa fırsat sorgusu yok', async () => {
  const kayit = zincir({ data: [{ opportunity_id: 'b' }, { opportunity_id: 'a' }, { opportunity_id: 'silinmis' }], error: null });
  const firsat = zincir({ data: [satir({ id: 'a' }), satir({ id: 'b', status: 'expired' })], error: null });
  const from = jest.fn((t: string) => (t === 'saved_opportunities' ? kayit : firsat));
  const liste = await kaydedilenFirsatlar('u1', { from } as never);
  expect(liste.map((f) => f.id)).toEqual(['b', 'a']);
  expect(kayit.eq).toHaveBeenCalledWith('user_id', 'u1');
  expect(kayit.order).toHaveBeenCalledWith('created_at', { ascending: false });
  expect(firsat.in).toHaveBeenCalledWith('id', ['b', 'a', 'silinmis']);
  expect(firsat.in).toHaveBeenCalledWith('status', ['published', 'expired']);
  expect(sonBasvuruRozeti(liste[0])?.metin).toBe('Kapandı');

  const bosFrom = jest.fn(() => zincir({ data: [], error: null }));
  expect(await kaydedilenFirsatlar('u1', { from: bosFrom } as never)).toEqual([]);
  expect(bosFrom).toHaveBeenCalledTimes(1);
});

test('son başvuru rozeti: kapandı, yakın, uzak, tarihsiz', () => {
  const simdi = new Date('2026-12-13T09:00:00Z');
  const f = (ek: Record<string, unknown>) => firsata(satir(ek));
  expect(sonBasvuruRozeti(f({ application_deadline: '2026-12-10' }), simdi)).toEqual({ metin: 'Kapandı', yakin: false });
  expect(sonBasvuruRozeti(f({ application_deadline: '2026-12-13' }), simdi)).toEqual({ metin: 'Bugün son gün', yakin: true });
  expect(sonBasvuruRozeti(f({ application_deadline: '2026-12-15' }), simdi)).toEqual({ metin: '2 gün kaldı', yakin: true });
  expect(sonBasvuruRozeti(f({ application_deadline: '2026-12-30' }), simdi)).toEqual({ metin: '17 gün kaldı', yakin: false });
  expect(sonBasvuruRozeti(f({ application_deadline: '2027-03-01' }), simdi)?.metin).toBe('Son başvuru 1 Mar 2027');
  expect(sonBasvuruRozeti(f({ application_deadline: null }), simdi)).toBeNull();
});

test('hata: ham ileti çevrilip fırlatılır', async () => {
  await expect(firsatSayilari({ from: () => zincir({ data: null, error: { message: 'TypeError: Network request failed' } }) } as never)).rejects.toThrow(
    'Bağlantı kurulamadı',
  );
});

test('tutar yalnız doğrulanmışsa (durum kesin): kart kısa, ayrıntı tam satır; öteki durumlar null', () => {
  const f = (ek: Record<string, unknown>) => firsata(satir(ek));
  const kesin = f({ amount_status: 'kesin', amount_verified_at: '2026-12-01', amount_min: 7000, payment_period: 'monthly', amount_period_label: '2026-2027 dönemi' });
  expect(dogrulanmisTutar(kesin, 'kart')).toBe('Aylık 7.000 TL · 2026-2027 dönemi');
  expect(dogrulanmisTutar(kesin, 'ayrinti')).toBe('Aylık 7.000 TL · 2026-2027 dönemi');
  /* Damga yoksa rakam olsa da gösterilmez. */
  expect(dogrulanmisTutar(f({ amount_status: 'kesin', amount_min: 7000, payment_period: 'monthly' }), 'ayrinti')).toBeNull();
  for (const durum of ['belirtilmemis', 'aciklanacak', 'mali_destek', 'ucretsiz', 'belirsiz', null]) {
    const k = f({ amount_status: durum });
    expect([durum, dogrulanmisTutar(k, 'kart'), dogrulanmisTutar(k, 'ayrinti')]).toEqual([durum, null, null]);
  }
});

test('uygunluk yalnız metin dolu ve kayıt doğrulanmışsa', () => {
  const f = (ek: Record<string, unknown>) => firsata(satir(ek));
  expect(dogrulanmisUygunluk(f({ eligibility: ' Lisans öğrencileri ', verified_at: '2026-12-01T00:00:00+00:00' }))).toBe('Lisans öğrencileri');
  expect(dogrulanmisUygunluk(f({ eligibility: 'Lisans öğrencileri', verified_at: null }))).toBeNull();
  expect(dogrulanmisUygunluk(f({ eligibility: '  ', verified_at: '2026-12-01' }))).toBeNull();
  expect(dogrulanmisUygunluk(f({ eligibility: null, verified_at: '2026-12-01' }))).toBeNull();
  expect(f({ verified_at: '2026-12-01' }).verifiedAt).toBe('2026-12-01');
});
