/**
 * Hesabımı sil (mobil Y1). Sahte istemci; ağ yok, canlı Supabase'e istek
 * yok. Kural: web'le aynı çağrı ({ onay: 'SİL' }), başarıda yerel oturum
 * kapanır, hata cümleleri web'inkiler; ekran "SİL" onayı olmadan çağırmaz.
 */
import { hesabimiSil, onayYazildiMi, silinecekler, silmeHataMetni } from '../src/veri/hesap-silme';

jest.mock('expo-secure-store', () => ({}));

/* Node tipleri tsconfig'te yok (öteki kaynak denetimleri bu yüzden .js); burada iki satırlık bildirim yetiyor. */
declare const require: (m: string) => any;
declare const __dirname: string;
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
const { join } = require('path') as { join: (...p: string[]) => string };

function istemci(sonuc: { data?: unknown; error?: unknown } | Error) {
  const invoke = sonuc instanceof Error ? jest.fn().mockRejectedValue(sonuc) : jest.fn().mockResolvedValue({ data: null, error: null, ...sonuc });
  const signOut = jest.fn().mockResolvedValue({ error: null });
  return { invoke, signOut, i: { functions: { invoke }, auth: { signOut } } as never };
}
const httpHatasi = (govde: unknown) => ({ name: 'FunctionsHttpError', context: { json: () => Promise.resolve(govde) } });

test('çağrı: hesap-sil işlevi, gövde yalnız { onay: "SİL" }; başarıda yerel oturum kapanır', async () => {
  const { invoke, signOut, i } = istemci({ data: { ok: true, eposta: true } });
  expect(await hesabimiSil(i)).toEqual({ ok: true, eposta: true });
  expect(invoke).toHaveBeenCalledWith('hesap-sil', { body: { onay: 'SİL' } });
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
});

test('409 son sahip: şirket adlarıyla web cümlesi; oturum kapanmaz', async () => {
  const { signOut, i } = istemci({ error: httpHatasi({ kod: 'son-sahip', sirketler: ['Modmere', 'Ogulsize'] }) });
  const s = await hesabimiSil(i);
  expect(s).toEqual({ ok: false, kod: 'son-sahip', sirketler: ['Modmere', 'Ogulsize'] });
  expect(silmeHataMetni(s as never)).toBe(
    'Modmere, Ogulsize tek sahibi sensin. Hesabını silmeden önce şirket yönetimini ekipten birine devret ya da iletisim@stajimvar.com adresine yaz.',
  );
  expect(signOut).not.toHaveBeenCalled();
});

test('409 yönetici ve 401 oturum yok: web cümleleri', async () => {
  const y = await hesabimiSil(istemci({ error: httpHatasi({ kod: 'yonetici' }) }).i);
  expect(silmeHataMetni(y as never)).toBe('Yönetici hesabı buradan silinemez.');
  const o = await hesabimiSil(istemci({ error: httpHatasi({ kod: 'oturum-yok' }) }).i);
  expect(silmeHataMetni(o as never)).toBe('Oturumun düşmüş. Yeniden giriş yapıp tekrar dene.');
});

test('ağ hatası (FunctionsFetchError ya da fırlatılan hata): bağlantı cümlesi, "değişmedi" denmez', async () => {
  for (const c of [istemci({ error: { name: 'FunctionsFetchError', context: new Error('Network request failed') } }), istemci(new Error('Network request failed'))]) {
    const s = await hesabimiSil(c.i);
    expect(s).toEqual({ ok: false, kod: 'ag' });
    expect(silmeHataMetni(s as never)).toBe('Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip yeniden dene.');
    expect(c.signOut).not.toHaveBeenCalled();
  }
});

test('okunamayan gövde ve ok:false yanıt genel hata; oturum kapanmaz', async () => {
  const bozuk = istemci({ error: { name: 'FunctionsHttpError', context: { json: () => Promise.reject(new Error('x')) } } });
  const s = await hesabimiSil(bozuk.i);
  expect(silmeHataMetni(s as never)).toMatch(/^Hesabın silinemedi; hiçbir şey değişmedi\./);
  const yarim = istemci({ data: { ok: false } });
  expect(await hesabimiSil(yarim.i)).toEqual({ ok: false, kod: 'hata' });
  expect(yarim.signOut).not.toHaveBeenCalled();
});

test('onay yazısı: Türkçe büyütme, boşluk kırpılır; "SIL" tutmaz', () => {
  for (const y of ['SİL', 'sil', ' Sil ', 'sİl']) expect([y, onayYazildiMi(y)]).toEqual([y, true]);
  for (const y of ['', 'SIL', 'sıl', 'SİLL', 'evet']) expect([y, onayYazildiMi(y)]).toEqual([y, false]);
});

test('silinecekler listesi web penceresiyle aynı', () => {
  const web = readFileSync(join(__dirname, '../../src/components/HesapSilmePenceresi.tsx'), 'utf8');
  for (const m of [...silinecekler('ogrenci'), ...silinecekler('sirket')]) expect([m, web.includes(`'${m}'`)]).toEqual([m, true]);
});

describe('kaynak denetimi', () => {
  const ekran = readFileSync(join(__dirname, '../app/hesap-sil.tsx'), 'utf8');
  const profil = readFileSync(join(__dirname, '../app/(sekmeler)/profil.tsx'), 'utf8');

  test('ekran: çağrı yalnız Alert onayından; düğme "SİL" + okudum kutusu olmadan kapalı', () => {
    expect(ekran.match(/hesabimiSil\(/g)).toHaveLength(1);
    expect(ekran).toMatch(/const hazir = okudum && onayYazildiMi\(onayYazisi\) && !siliniyor;/);
    expect(ekran).toMatch(/disabled=\{!hazir\}/);
    expect(ekran).toMatch(/if \(!hazir\) return;\s*Alert\.alert\(/);
    expect(ekran).toMatch(/onPress: \(\) => void sil\(\)/);
    expect(ekran).toMatch(/router\.replace\('\/hosgeldin'\)/);
    expect(ekran).toMatch(/'Hesabın silindi'/);
  });

  test('profil sekmesi: Hesabımı sil bağlantısı /hesap-sil ekranına, Çıkış yap\'ın altında', () => {
    expect(profil).toMatch(/router\.push\('\/hesap-sil'\)/);
    expect(profil.indexOf('>Hesabımı sil<')).toBeGreaterThan(profil.indexOf('>Çıkış yap<'));
  });
});
