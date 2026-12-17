/**
 * Gündem (ana sayfa v2): web Kampüsüm'ün `kampusum` RPC'si, misafirde
 * istek yok, durumlar web panelinin ayrımıyla aynı, http/https dışı adres
 * listeye girmiyor. Sahte istemci; ağ yok.
 */
import { gundemCoz, gundemOku, tarihKutusu, duyuruZamani } from '../src/veri/gundem';
import { hataTuru, ZamanAsimi } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const kaynak = { son_kontrol_at: '2026-12-14T06:00:00Z', son_basari_at: '2026-12-14T06:00:00Z' };
const yanit = (ek: Record<string, unknown> = {}) => ({
  bugun: '2026-12-14',
  ogrenci_okulu: 'Deneme Üniversitesi',
  universite: { id: 'u', ad: 'Deneme Üniversitesi', alan_adi: 'deneme.edu.tr', yemekhane_sayfasi: null, duyurular_sayfasi: 'https://deneme.edu.tr/duyurular' },
  menu: null,
  menu_kaynagi: null,
  duyurular: [
    { baslik: 'Birinci duyuru', tarih: '2026-12-13', url: 'https://deneme.edu.tr/d/1' },
    { baslik: 'İkinci duyuru', tarih: '2026-12-10', url: 'https://deneme.edu.tr/d/2' },
  ],
  duyuru_kaynagi: kaynak,
  ...ek,
});

test('misafir: RPC çağrılmaz, null döner', async () => {
  const rpc = jest.fn();
  expect(await gundemOku(null, { rpc } as never)).toBeNull();
  expect(rpc).not.toHaveBeenCalled();
});

test('giriş: yalnız kampusum RPC, argümansız (okulu sunucu çözer); tabloya doğrudan okuma yok', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: yanit(), error: null });
  const from = jest.fn();
  const g = await gundemOku('kullanici-1', { rpc, from } as never);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc).toHaveBeenCalledWith('kampusum', {});
  expect(from).not.toHaveBeenCalled();
  expect(g).toEqual({
    durum: 'veri',
    universite: 'Deneme Üniversitesi',
    duyurular: [
      { baslik: 'Birinci duyuru', tarih: '2026-12-13', adres: 'https://deneme.edu.tr/d/1' },
      { baslik: 'İkinci duyuru', tarih: '2026-12-10', adres: 'https://deneme.edu.tr/d/2' },
    ],
    tumuAdresi: 'https://deneme.edu.tr/duyurular',
    kaynakOkundu: true,
  });
});

test('durumlar: okul yok, okul kataloğu yok, duyuru kaynağı yok birbirinden ayrı', () => {
  expect(gundemCoz(yanit({ ogrenci_okulu: null }))).toEqual({ durum: 'okul-yok' });
  expect(gundemCoz(yanit({ ogrenci_okulu: '   ' }))).toEqual({ durum: 'okul-yok' });
  expect(gundemCoz(yanit({ universite: null }))).toEqual({ durum: 'kaynak-yok', okul: 'Deneme Üniversitesi' });
  expect(gundemCoz(yanit({ duyuru_kaynagi: null }))).toEqual({ durum: 'kaynak-yok', okul: 'Deneme Üniversitesi' });
});

test('boş liste: kaynak okunduysa "son 30 günde yok", hiç okunmadıysa ayrı durum', () => {
  expect(gundemCoz(yanit({ duyurular: [] }))).toMatchObject({ durum: 'veri', duyurular: [], kaynakOkundu: true });
  expect(gundemCoz(yanit({ duyurular: [], duyuru_kaynagi: { son_kontrol_at: 'x', son_basari_at: null } }))).toMatchObject({ durum: 'veri', kaynakOkundu: false });
});

test('güvenli dış adres: yalnız http/https; javascript: ve boş adresli duyuru listeye girmez', () => {
  const g = gundemCoz(
    yanit({
      duyurular: [
        { baslik: 'Kötü', tarih: '2026-12-13', url: 'javascript:alert(1)' },
        { baslik: 'Boş', tarih: '2026-12-13', url: '' },
        { baslik: 'Düz', tarih: '2026-12-13', url: 'http://deneme.edu.tr/d/3' },
        { baslik: '', tarih: '2026-12-13', url: 'https://deneme.edu.tr/d/4' },
      ],
      universite: { ad: 'Deneme Üniversitesi', duyurular_sayfasi: 'data:text/html,x' },
    }),
  );
  expect(g.durum === 'veri' && g.duyurular.map((d) => d.baslik)).toEqual(['Düz']);
  expect(g.durum === 'veri' && g.tumuAdresi).toBeNull();
});

test('hata: sunucu hatası ve oturumu tanımayan NULL fırlatılır (boş "kaynak yok" diye gösterilmez)', async () => {
  const dusen = jest.fn().mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
  const hata = await gundemOku('k', { rpc: dusen } as never).catch((e) => e);
  expect(hataTuru(hata)).toBe('baglanti');
  const bos = jest.fn().mockResolvedValue({ data: null, error: null });
  const hata2 = await gundemOku('k', { rpc: bos } as never).catch((e) => e);
  expect(hataTuru(hata2)).toBe('sunucu');
});

test('zaman aşımı: yanıt gelmezse ZamanAsimi', async () => {
  const asili = jest.fn(() => new Promise(() => undefined));
  await expect(gundemOku('k', { rpc: asili } as never, 5)).rejects.toBeInstanceOf(ZamanAsimi);
});

test('tarih kutusu ve göreli zaman: veriden; okunamayan tarih kutu çizmez', () => {
  expect(tarihKutusu('2026-09-27')).toEqual({ gun: '27', ay: 'Eyl' });
  expect(tarihKutusu('2025-01-03')).toEqual({ gun: '3', ay: 'Oca' });
  expect(tarihKutusu('tarih değil')).toBeNull();
  const simdi = new Date('2026-12-14T09:00:00Z');
  expect(duyuruZamani('2026-12-14', simdi)).toBe('Bugün');
  expect(duyuruZamani('2026-12-13', simdi)).toBe('Dün');
  expect(duyuruZamani('2026-12-11', simdi)).toBe('3 gün önce');
  expect(duyuruZamani('2026-11-28', simdi)).toBe('28 Kas');
});

/* Düz okuma: tip denetimine Node tipleri eklemeden (ana-sayfa.test.ts ile aynı yol). */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };

test('kaynak: universite_duyurulari tablosuna doğrudan okuma yok; ekranlar misafir cümlesini taşıyor', () => {
  const veri = readFileSync(join(__dirname, '../src/veri/gundem.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(veri).not.toMatch(/\.from\(/);
  expect(veri).toMatch(/\.rpc\('kampusum', \{\}\)/);
  for (const yol of ['../app/gundem.tsx', '../app/(sekmeler)/index.tsx']) {
    const k = readFileSync(join(__dirname, yol), 'utf8');
    expect([yol, k.includes('Giriş yaptığında üniversitenin resmî duyuruları burada görünür.')]).toEqual([yol, true]);
  }
  expect(readFileSync(join(__dirname, '../app/gundem.tsx'), 'utf8')).toMatch(/BASLIK\('Gündem'\)/);
});

/*
  ŞİRKET HESABI (cihazda ölçüldü, 14 Aralık 2026): role='company' hesabın
  öğrenci profili yok, RPC ogrenci_okulu=null veriyor ve 'okul-yok' dalı
  ona "üniversiteni ekle" diyordu. Şirkette ayrı cümle; öğrenci, yönetici
  ve rolü okunamayan hesap eski cümleyi korur (karar rol + veriye göre).
*/
test('okul yok: şirket hesabına ayrı cümle, diğer rollerde öğrenci cümlesi korunuyor', () => {
  const SIRKET = 'Gündem, öğrenci hesaplarında üniversitenin resmî duyurularını gösterir.';
  const ana = readFileSync(join(__dirname, '../app/(sekmeler)/index.tsx'), 'utf8');
  const ozet = ana.slice(ana.indexOf('function GundemOzeti('), ana.indexOf('function GundemSeridi('));
  const okulYok = ozet.slice(ozet.indexOf("g.durum === 'okul-yok' ?"), ozet.indexOf("g.durum === 'kaynak-yok' ?"));
  expect(okulYok).toMatch(/oturum\.rol === 'company' \? \(/);
  expect(okulYok.indexOf(SIRKET)).toBeGreaterThan(okulYok.indexOf("oturum.rol === 'company'"));
  expect(okulYok.indexOf('Profiline üniversiteni eklediğinde okulunun resmî duyuruları burada görünür.')).toBeGreaterThan(okulYok.indexOf(SIRKET));
  /* Yalnız şirket ayrılıyor: yönetici ya da öğrenci rolü bu dalda adıyla anılmıyor. */
  expect(okulYok).not.toMatch(/'admin'|'student'/);

  const ekran = readFileSync(join(__dirname, '../app/gundem.tsx'), 'utf8');
  expect(ekran).toMatch(/if \(gundem\.durum === 'okul-yok' && rol === 'company'\) \{\s*return <Text[^>]*>Gündem, öğrenci hesaplarında üniversitenin resmî duyurularını gösterir\.<\/Text>;/);
  expect(ekran).toContain('Profilinde üniversite yazmıyor. Eklediğinde okulunun resmî duyuruları burada görünür.');
  expect(ekran).toMatch(/const ogrenci = rol === 'student';/);
  expect(ekran).toMatch(/\{ogrenci \? \(\s*<Pressable accessibilityRole="button" onPress=\{\(\) => router\.push\('\/profil\/temel-bilgiler'\)\}/);
});
