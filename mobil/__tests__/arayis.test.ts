/**
 * İş/staj arayışı (Profil v3). Sahte istemci; ağ yok.
 * Kural (web'in ArayisKartlari / arayisiGuncelle'si): yalnız iki boolean
 * ve yalnız kendi satırı yazılır, damga istemciden gitmez; başarısızlıkta
 * ESKİ durum korunur ve web'in cümlesi döner (iyimser çevirme yok);
 * rıza metni web'le birebir.
 */
import {
  arayisDurumu,
  arayisGuncelligi,
  arayisiCevir,
  arayisiGuncelle,
  arayisiOnayla,
  arayisSonrasi,
  arayisYamasi,
  gunAyYil,
  PAYLASILAN,
  type ArayisDurumu,
} from '../src/veri/arayis';

/* Node tipleri eklenmeden (hesap-sil.test.ts ile aynı kalıp). */
declare const require: (m: string) => any;
declare const __dirname: string;
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
const { join } = require('path') as { join: (...p: string[]) => string };

jest.mock('expo-secure-store', () => ({}));

function istemci(yanit: { error: unknown } = { error: null }) {
  const z = { update: jest.fn(), eq: jest.fn(() => Promise.resolve(yanit)) };
  z.update.mockReturnValue(z);
  return { z, from: jest.fn(() => z) };
}

const KAPALI: ArayisDurumu = {
  stajArayan: false,
  isArayan: false,
  stajOnayAt: null,
  isOnayAt: null,
  stajOtomatikPasifAt: '2026-11-01T10:00:00Z',
  isOtomatikPasifAt: null,
  stajTercihleri: [],
  isTercihleri: [],
};

test('okuma: tam profilden; varsayılan kapalı; tercih özetleri web\'in stajOzeti/isOzeti\'si', () => {
  const d = arayisDurumu({
    stajArayan: true,
    stajOnayAt: '2026-12-01T00:00:00Z',
    stajTuru: 'zorunlu',
    stajBaslangic: '2027-06-15',
    stajSuresi: '20',
    stajCalismaSekli: ['Remote'],
    isTuru: ['part_time'],
  } as never);
  expect(d).toMatchObject({ stajArayan: true, isArayan: false, stajOnayAt: '2026-12-01T00:00:00Z', isOnayAt: null });
  expect(d.stajTercihleri).toEqual(['Zorunlu staj', 'Başlangıç: 15.06.2027', 'Süre: 20 iş günü', 'Uzaktan']);
  expect(d.isTercihleri).toEqual(['Part-time']);
});

test('yama yalnız çevrilen anahtarı değiştirir', () => {
  expect(arayisYamasi({ stajArayan: false, isArayan: true }, 'staj')).toEqual({ stajArayan: true, isArayan: true });
  expect(arayisYamasi({ stajArayan: false, isArayan: true }, 'is')).toEqual({ stajArayan: false, isArayan: false });
});

test('yazma: student_profiles, yalnız is_arayan/staj_arayan, yalnız kendi satırı; damga gönderilmez', async () => {
  const i = istemci();
  await arayisiGuncelle('u1', { stajArayan: true, isArayan: false }, i as never);
  expect(i.from).toHaveBeenCalledWith('student_profiles');
  expect(i.z.update).toHaveBeenCalledWith({ staj_arayan: true, is_arayan: false });
  expect(i.z.eq).toHaveBeenCalledWith('id', 'u1');
  const bos = istemci();
  await arayisiGuncelle('u1', {}, bos as never);
  expect(bos.from).not.toHaveBeenCalled();
});

test('çevirme başarılı: açmak onaydır (yerel damga), otomatik kapanma notu düşer', async () => {
  const i = istemci();
  const r = await arayisiCevir('u1', KAPALI, 'staj', i as never, () => '2026-12-14T08:00:00Z');
  expect(r.hata).toBeNull();
  expect(r.durum).toMatchObject({ stajArayan: true, isArayan: false, stajOnayAt: '2026-12-14T08:00:00Z', stajOtomatikPasifAt: null });
  /* Kapatmak onayı siler. */
  expect(arayisSonrasi(r.durum, 'staj', 'x')).toMatchObject({ stajArayan: false, stajOnayAt: null });
});

test('çevirme başarısız: ESKİ durum aynen kalır, web\'in hata cümlesi döner', async () => {
  const i = istemci({ error: { message: 'permission denied' } });
  const r = await arayisiCevir('u1', KAPALI, 'staj', i as never);
  expect(r.durum).toBe(KAPALI);
  expect(r.hata).toBe('Kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
  const ag = { from: jest.fn(() => { throw new Error('ağ'); }) };
  expect((await arayisiCevir('u1', KAPALI, 'is', ag as never)).durum).toBe(KAPALI);
});

test('"Hâlâ arıyorum": arayisi_onayla RPC\'si, onay anı sunucudan; bozuk yanıt hata', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: { onay: '2026-12-14T08:00:00Z' }, error: null });
  expect(await arayisiOnayla('is', { rpc } as never)).toBe('2026-12-14T08:00:00Z');
  expect(rpc).toHaveBeenCalledWith('arayisi_onayla', { p_tur: 'is' });
  await expect(arayisiOnayla('is', { rpc: jest.fn().mockResolvedValue({ data: null, error: null }) } as never)).rejects.toThrow();
  await expect(arayisiOnayla('is', { rpc: jest.fn().mockResolvedValue({ data: null, error: { message: 'x' } }) } as never)).rejects.toThrow();
});

test('güncellik: web eşikleri (30. gün soru, son gün onay + 45)', () => {
  const onay = '2026-11-01T00:00:00Z';
  expect(arayisGuncelligi(false, onay).durum).toBe('kapali');
  expect(arayisGuncelligi(true, onay, Date.parse('2026-11-20T00:00:00Z')).durum).toBe('guncel');
  const g = arayisGuncelligi(true, onay, Date.parse('2026-12-02T00:00:00Z'));
  expect(g.durum).toBe('soru');
  expect(gunAyYil(g.sonGun)).toBe('16.12.2026');
  expect(gunAyYil(null)).toBe('');
});

test('rıza metni web\'in PAYLASILAN sabitiyle birebir', () => {
  const web = readFileSync(join(__dirname, '../../src/components/ArayisKartlari.tsx'), 'utf8');
  const blok = /const PAYLASILAN =([\s\S]*?);/.exec(web)?.[1] ?? '';
  const webMetni = [...blok.matchAll(/'([^']*)'/g)].map((m) => m[1]).join('');
  expect(webMetni.length).toBeGreaterThan(100);
  expect(PAYLASILAN).toBe(webMetni);
});
