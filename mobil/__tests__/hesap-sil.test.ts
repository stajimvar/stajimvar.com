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

/* hesap: getUser'ın gördüğü durum. 'var' varsayılan; 'silinmis' yerel Supabase'te ölçülen 403 user_not_found; 'ulasilamaz' fırlatır. */
function istemci(sonuc: { data?: unknown; error?: unknown } | Error, hesap: 'var' | 'silinmis' | 'ulasilamaz' = 'var') {
  const invoke = sonuc instanceof Error ? jest.fn().mockRejectedValue(sonuc) : jest.fn().mockResolvedValue({ data: null, error: null, ...sonuc });
  const signOut = jest.fn().mockResolvedValue({ error: null });
  const getUser =
    hesap === 'ulasilamaz'
      ? jest.fn().mockRejectedValue(new Error('Network request failed'))
      : jest.fn().mockResolvedValue(
          hesap === 'var'
            ? { data: { user: { id: 'u1' } }, error: null }
            : { data: { user: null }, error: { name: 'AuthApiError', code: 'user_not_found', status: 403 } },
        );
  return { invoke, signOut, getUser, i: { functions: { invoke }, auth: { signOut, getUser } } as never };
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

test('dosyalara dokunulmadan düşen sunucu hataları: "hiçbir şey değişmedi"; oturum kapanmaz', async () => {
  for (const kod of ['onay-yok', 'kontrol-hatasi', 'dosya-listesi']) {
    const c = istemci({ error: httpHatasi({ kod }) });
    const s = await hesabimiSil(c.i);
    expect([kod, s]).toEqual([kod, { ok: false, kod: 'hata' }]);
    expect(silmeHataMetni(s as never)).toMatch(/^Hesabın silinemedi; hiçbir şey değişmedi\./);
    expect(c.signOut).not.toHaveBeenCalled();
    expect(c.getUser).not.toHaveBeenCalled();
  }
});

test('kısmi silme (dosyalar silindikten sonra hata) ve belirsiz yanıt: "değişmedi" denmez; hesap duruyorsa oturum kapanmaz', async () => {
  const durumlar = [
    istemci({ error: httpHatasi({ kod: 'dosya-silinemedi' }) }),
    istemci({ error: httpHatasi({ kod: 'hazirlik-hatasi' }) }),
    istemci({ error: httpHatasi({ kod: 'silinemedi' }) }),
    istemci({ error: { name: 'FunctionsHttpError', context: { json: () => Promise.reject(new Error('x')) } } }),
    istemci({ data: { ok: false } }),
  ];
  for (const c of durumlar) {
    const s = await hesabimiSil(c.i);
    expect(s).toEqual({ ok: false, kod: 'kismi' });
    const metin = silmeHataMetni(s as never);
    expect(metin).not.toMatch(/değişmedi/);
    expect(metin).toMatch(/^Hesabın silinemedi, ama yüklediğin bazı dosyalar .* silinmiş olabilir\./);
    expect(c.getUser).toHaveBeenCalledTimes(1);
    expect(c.signOut).not.toHaveBeenCalled();
  }
});

test('silme sunucuda tamamlanmış, yanıt ulaşmamış: hesap yoksa başarı ve yerel oturum kapanır', async () => {
  const durumlar = [
    /* Bağlantı yanıt gelmeden koptu. */
    istemci(new Error('Network request failed'), 'silinmis'),
    istemci({ error: { name: 'FunctionsFetchError', context: new Error('Network request failed') } }, 'silinmis'),
    /* Yeniden deneme: sunucu silinmiş kullanıcıya 401 oturum-yok döner. */
    istemci({ error: httpHatasi({ kod: 'oturum-yok' }) }, 'silinmis'),
    /* Ağ geçidi zaman aşımı: gövdede kod yok. */
    istemci({ error: { name: 'FunctionsHttpError', context: { json: () => Promise.reject(new Error('504')) } } }, 'silinmis'),
  ];
  for (const c of durumlar) {
    expect(await hesabimiSil(c.i)).toEqual({ ok: true, eposta: false });
    expect(c.signOut).toHaveBeenCalledWith({ scope: 'local' });
  }
});

test('hesabın durumu öğrenilemezse sonuç değişmez, oturum kapanmaz', async () => {
  const c = istemci(new Error('Network request failed'), 'ulasilamaz');
  expect(await hesabimiSil(c.i)).toEqual({ ok: false, kod: 'ag' });
  expect(c.signOut).not.toHaveBeenCalled();
  const baska = istemci({ error: httpHatasi({ kod: 'oturum-yok' }) });
  baska.getUser.mockResolvedValue({ data: { user: null }, error: { name: 'AuthApiError', code: 'bad_jwt', status: 403 } });
  expect(await hesabimiSil(baska.i)).toEqual({ ok: false, kod: 'oturum-yok' });
  expect(baska.signOut).not.toHaveBeenCalled();
});

test('409 kapıları hesabın durumunu sormaz', async () => {
  for (const g of [{ kod: 'son-sahip', sirketler: [] }, { kod: 'yonetici' }]) {
    const c = istemci({ error: httpHatasi(g) }, 'silinmis');
    expect((await hesabimiSil(c.i)).ok).toBe(false);
    expect(c.getUser).not.toHaveBeenCalled();
    expect(c.signOut).not.toHaveBeenCalled();
  }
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
  /* Profil v3: Çıkış ve Hesabımı Sil, Profil'den Hesap ve Ayarlar ekranına taşındı. */
  const ayarlar = readFileSync(join(__dirname, '../app/hesap-ayarlar.tsx'), 'utf8');

  test('ekran: çağrı yalnız Alert onayından; düğme "SİL" + okudum kutusu olmadan kapalı', () => {
    expect(ekran.match(/hesabimiSil\(/g)).toHaveLength(1);
    expect(ekran).toMatch(/const hazir = okudum && onayYazildiMi\(onayYazisi\) && !siliniyor;/);
    expect(ekran).toMatch(/disabled=\{!hazir\}/);
    expect(ekran).toMatch(/if \(!hazir\) return;\s*Alert\.alert\(/);
    expect(ekran).toMatch(/onPress: \(\) => void sil\(\)/);
    expect(ekran).toMatch(/router\.replace\('\/hosgeldin'\)/);
    expect(ekran).toMatch(/'Hesabın silindi'/);
  });

  /*
    Profil v2: düğme metni görseldeki gibi "Çıkış Yap" oldu; kural aynı —
    Hesabımı sil, Çıkış Yap'ın altında. Metin bulunamazsa indexOf -1 döner
    ve karşılaştırma boşa geçerdi; bu yüzden önce varlığı denetleniyor.
    Profil v3: iki satır Hesap ve Ayarlar'ın son grubunda (görseldeki
    "Hesabımı Sil"); kural aynı yerde değil aynı anlamda denetleniyor —
    /hesap-sil'e gider ve Çıkış Yap'tan sonra gelir.
  */
  test('Hesap ve Ayarlar: Hesabımı Sil /hesap-sil ekranına, Çıkış Yap\'ın altında', () => {
    expect(ayarlar).toMatch(/<AyarSatiri metin="Hesabımı Sil" hedef="\/hesap-sil"/);
    expect(ayarlar.indexOf('metin="Çıkış Yap"')).toBeGreaterThan(-1);
    expect(ayarlar.indexOf('metin="Hesabımı Sil"')).toBeGreaterThan(ayarlar.indexOf('metin="Çıkış Yap"'));
  });
});
