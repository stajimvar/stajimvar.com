/**
 * Oturum açık kalsın (26 Aralık 2026): çıkış yalnız kişinin çıkışıyla.
 * GERÇEK supabase-js/auth-js istemcisi; ağ sahte, depo bellekte. Canlıya istek yok.
 */
import { createClient } from '@supabase/supabase-js';
import { cikisYap } from '../src/veri/hesap';
import { oturumAgi } from '../src/veri/oturum-agi';
import { parcaliDepoOlustur, type GuvenliDepo } from '../src/veri/oturum-deposu';
import { kayitliOturumCoz, oturumIzleyicisi } from '../src/veri/oturum-izleyici';

jest.mock('expo-secure-store', () => ({}));

const ANAHTAR = 'sb-sahte-auth-token';
const GENEL = 'sb_publishable_sahte';
const json = (g: unknown, status = 200) => new Response(JSON.stringify(g), { status, headers: { 'content-type': 'application/json' } });
const kullanici = { id: 'u1', email: 'ada@test.local', aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01' };
const oturum = (dakika: number, ek = '') => ({
  access_token: `erisim${ek}`, refresh_token: `yenile${ek}`, token_type: 'bearer', expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + dakika * 60, user: kullanici,
});

type Ag = 'yok' | 'var' | 'iptal' | 'sinir';
type Izleyici = ReturnType<typeof oturumIzleyicisi>;
const acik: { i: Izleyici; dur: () => Promise<void> }[] = [];

async function kur(kayit: unknown, ag: Ag, okunamaz = false, silinemez = false) {
  const veri = new Map<string, string>();
  const durum = { ag, okunamaz, silinemez, istekler: [] as string[] };
  const guvenli: GuvenliDepo = {
    getItemAsync: async (k) => {
      if (durum.okunamaz) throw new Error('kilitli');
      return veri.get(k) ?? null;
    },
    setItemAsync: async (k, v) => void veri.set(k, v),
    deleteItemAsync: async (k) => {
      if (durum.silinemez) throw new Error('silinemez');
      veri.delete(k);
    },
  };
  const depo = parcaliDepoOlustur(guvenli);
  if (kayit) {
    durum.okunamaz = false;
    await depo.setItem(ANAHTAR, JSON.stringify(kayit));
    durum.okunamaz = okunamaz;
  }
  const sahteAg = (async (g: string | URL | Request, a?: RequestInit) => {
    const adres = String(g);
    durum.istekler.push(`${new URL(adres).pathname} ${new Headers(a?.headers).get('Authorization')}`);
    if (durum.ag === 'yok') throw new TypeError('Network request failed');
    if (adres.includes('/token?')) {
      if (durum.ag === 'iptal') return json({ code: 'refresh_token_not_found', message: 'Invalid Refresh Token' }, 400);
      if (durum.ag === 'sinir') return json({ code: 'over_request_rate_limit', message: 'x' }, 429);
      return json(oturum(60, '2'));
    }
    if (adres.includes('/rest/v1/profiles')) return json([{ role: 'student', full_name: 'Ada' }]);
    return json([]);
  }) as typeof fetch;
  const istemci = createClient('https://sahte.supabase.co', GENEL, {
    auth: { storage: depo, storageKey: ANAHTAR, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    global: { fetch: oturumAgi(GENEL, sahteAg) },
    db: { retry: false } as never,
  });
  const kayitliOku = async () => kayitliOturumCoz(await depo.oku(ANAHTAR));
  const i = oturumIzleyicisi(istemci, kayitliOku);
  acik.push({ i, dur: () => istemci.auth.stopAutoRefresh() });
  return { i, istemci, depo, durum, kayitliOku };
}

const gecsin = (ms: number) => jest.advanceTimersByTimeAsync(ms);
const GIRIS = { durum: 'giris', kullaniciId: 'u1', eposta: 'ada@test.local' };

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(async () => {
  for (const a of acik.splice(0)) {
    a.i.birak();
    await a.dur();
  }
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('süresi dolmuş + ağ yok: oturum silinmiyor, en geç 2,5 sn sonra girişli; bağlantı gelince düzeliyor', async () => {
  const { i, depo, durum } = await kur(oturum(-60), 'yok');
  await gecsin(2600);
  expect(i.al()).toEqual({ ...GIRIS, ad: '', rol: null });
  await gecsin(120_000);
  expect(i.al()).toEqual({ ...GIRIS, ad: '', rol: null });
  expect(await depo.getItem(ANAHTAR)).toContain('yenile');
  durum.ag = 'var';
  await gecsin(120_000);
  expect(i.al()).toEqual({ ...GIRIS, ad: 'Ada', rol: 'student' });
  expect(await depo.getItem(ANAHTAR)).toContain('yenile2');
});

test('belirteç geçerli + ağ yok: girişli; profil bilgisi bağlantı gelince okunuyor', async () => {
  const { i, durum } = await kur(oturum(50), 'yok');
  await gecsin(3000);
  expect(i.al()).toEqual({ ...GIRIS, ad: '', rol: null });
  durum.ag = 'var';
  await gecsin(20_000);
  expect(i.al()).toEqual({ ...GIRIS, ad: 'Ada', rol: 'student' });
  /* Sonra kopan bağlantı bilinen rolü silmiyor. */
  durum.ag = 'yok';
  i.oneGeldi();
  await gecsin(20_000);
  expect(i.al()).toEqual({ ...GIRIS, ad: 'Ada', rol: 'student' });
});

test('yenilemede 429: çıkış sayılmıyor', async () => {
  const { i, depo } = await kur(oturum(-60), 'sinir');
  await gecsin(60_000);
  expect(i.al()).toMatchObject(GIRIS);
  expect(await depo.getItem(ANAHTAR)).not.toBeNull();
});

test('sunucunun iptal ettiği oturum ve boş depo: misafir', async () => {
  const { i, depo } = await kur(oturum(-60), 'iptal');
  await gecsin(1000);
  expect(i.al()).toEqual({ durum: 'misafir' });
  expect(await depo.getItem(ANAHTAR)).toBeNull();
  const bos = await kur(null, 'yok');
  await gecsin(1000);
  expect(bos.i.al()).toEqual({ durum: 'misafir' });
});

test('depo geçici okunamıyor: yeniden deneniyor; kalıcıysa yükleniyor sonsuz sürmüyor ama kayıt silinmiyor', async () => {
  const { i, durum } = await kur(oturum(50), 'var', true);
  await gecsin(500);
  expect(i.al()).toEqual({ durum: 'yukleniyor' });
  durum.okunamaz = false;
  await gecsin(4000);
  expect(i.al()).toEqual({ ...GIRIS, ad: 'Ada', rol: 'student' });

  const k = await kur(oturum(50), 'var', true);
  await gecsin(15_000);
  expect(k.i.al()).toEqual({ durum: 'misafir' });
  k.durum.okunamaz = false;
  k.i.oneGeldi();
  await gecsin(1000);
  expect(k.i.al()).toMatchObject(GIRIS);
});

test.each([['geçerli', 50], ['süresi dolmuş', -60]])('çevrimdışı çıkış (%s belirteç): cihazdan çıkılıyor, hata yok', async (_ad, dakika) => {
  const { i, istemci, depo, kayitliOku } = await kur(oturum(dakika), 'yok');
  await gecsin(40_000);
  const cikis = cikisYap(istemci, kayitliOku);
  await gecsin(40_000);
  await expect(cikis).resolves.toBeUndefined();
  expect(i.al()).toEqual({ durum: 'misafir' });
  expect(await depo.getItem(ANAHTAR)).toBeNull();
});

test('depo silinemezse "çıkıldı" denmiyor', async () => {
  const { istemci, durum, kayitliOku, i } = await kur(oturum(50), 'var');
  await gecsin(100);
  durum.silinemez = true;
  const cikis = cikisYap(istemci, kayitliOku);
  const bekle = expect(cikis).rejects.toThrow('Bir sorun oluştu');
  await gecsin(1000);
  await bekle;
  expect(i.al()).toMatchObject(GIRIS);
});

test('çıkış yalnız bu cihaz: sunucuya scope=local gidiyor', async () => {
  const { istemci, kayitliOku } = await kur(oturum(50), 'var');
  await gecsin(100);
  const signOut = jest.spyOn(istemci.auth, 'signOut');
  await cikisYap(istemci, kayitliOku);
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
});

test('girişliyken belirteçsiz kişisel istek misafir gibi gitmiyor; herkese açık içerik gidiyor', async () => {
  const { istemci, durum } = await kur(oturum(-60), 'sinir');
  await gecsin(40_000);
  durum.istekler.length = 0;
  const kisisel = istemci.from('applications').select('id').then((x) => x);
  const acikIcerik = istemci.from('listings').select('id').then((x) => x);
  await gecsin(40_000);
  expect((await kisisel).error?.message).toMatch(/Network request failed/);
  expect((await acikIcerik).data).toEqual([]);
  expect(durum.istekler.filter((x) => x.startsWith('/rest'))).toEqual([`/rest/v1/listings Bearer ${GENEL}`]);
});
