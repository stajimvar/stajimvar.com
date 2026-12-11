/**
 * Parçalı SecureStore oturum deposu (mobil B2a). Sahte depo bellekte;
 * gecikme ve hata enjeksiyonu ile yarım yazma ve eşzamanlılık sınanıyor.
 */
import {
  EN_COK_PARCA,
  PARCA_BAYT,
  parcala,
  parcaliDepoOlustur,
  utf8Bayt,
  type GuvenliDepo,
} from '../src/veri/oturum-deposu';

jest.mock('expo-secure-store', () => ({}));

const ANAHTAR = 'sb-gdumgdgwlfnohkaucfow-auth-token';

function sahteDepo(secenek: { gecikme?: boolean; hataAdimi?: (tur: string, anahtar: string, sira: number) => boolean } = {}) {
  const veri = new Map<string, string>();
  let sira = 0;
  const bekle = () => (secenek.gecikme ? new Promise((r) => setTimeout(r, Math.random() * 5)) : Promise.resolve());
  const depo: GuvenliDepo = {
    async getItemAsync(k) {
      await bekle();
      if (secenek.hataAdimi?.('get', k, ++sira)) throw new Error('okuma');
      return veri.has(k) ? (veri.get(k) as string) : null;
    },
    async setItemAsync(k, v) {
      await bekle();
      if (secenek.hataAdimi?.('set', k, ++sira)) throw new Error('yazma');
      veri.set(k, v);
    },
    async deleteItemAsync(k) {
      await bekle();
      veri.delete(k);
    },
  };
  return { depo, veri };
}

/** Supabase oturumuna benzer, Türkçe ve emoji içeren ~4 KB değer. */
function oturum(boy = 4000, etiket = 'A'): string {
  const ad = 'Şükrü Çağlayan Öztürk ığüşöç 🎓';
  let govde = `{"etiket":"${etiket}","user":{"full_name":"${ad}"},"pad":"`;
  while (utf8Bayt(govde) < boy) govde += 'ıx🎓';
  return `${govde}"}`;
}

test('parçalama: her parça ≤ 1800 bayt, çok baytlı karakter bölünmüyor', () => {
  const deger = oturum(6000);
  const parcalar = parcala(deger);
  expect(parcalar.join('')).toBe(deger);
  for (const p of parcalar) {
    expect(utf8Bayt(p)).toBeLessThanOrEqual(PARCA_BAYT);
    expect(p.isWellFormed?.() ?? !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(p)).toBe(true);
  }
  expect(parcala('')).toEqual(['']);
});

test('yaz-oku-sil: 4 KB oturum geri birleşiyor, silince hiçbir anahtar kalmıyor', async () => {
  const { depo, veri } = sahteDepo();
  const d = parcaliDepoOlustur(depo);
  const deger = oturum(4000);
  await d.setItem(ANAHTAR, deger);
  expect(await d.getItem(ANAHTAR)).toBe(deger);
  expect([...veri.keys()].every((k) => /^[\w.-]+$/.test(k))).toBe(true);
  expect(veri.size).toBe(1 + parcala(deger).length);
  await d.removeItem(ANAHTAR);
  expect(veri.size).toBe(0);
  expect(await d.getItem(ANAHTAR)).toBeNull();
});

test('üzerine yazma: eski neslin parçaları siliniyor', async () => {
  const { depo, veri } = sahteDepo();
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(5000, 'eski'));
  await d.setItem(ANAHTAR, oturum(2000, 'yeni'));
  expect(await d.getItem(ANAHTAR)).toBe(oturum(2000, 'yeni'));
  expect(veri.size).toBe(1 + parcala(oturum(2000, 'yeni')).length);
});

test('üst sınır: 16 parçayı aşan değer reddediliyor, eski oturum bozulmuyor', async () => {
  const { depo } = sahteDepo();
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(3000, 'saglam'));
  await expect(d.setItem(ANAHTAR, 'x'.repeat(PARCA_BAYT * EN_COK_PARCA + 1))).rejects.toThrow('çok büyük');
  expect(await d.getItem(ANAHTAR)).toBe(oturum(3000, 'saglam'));
});

test('yarım yazma: parça yazarken hata → eski oturum duruyor, yarım nesil temizleniyor', async () => {
  let yeniYazma = 0;
  const { depo, veri } = sahteDepo({
    hataAdimi: (tur, k) => tur === 'set' && k.includes('.') && veri.has(ANAHTAR) && ++yeniYazma === 2,
  });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(3000, 'eski'));
  const onceki = new Set(veri.keys());
  await expect(d.setItem(ANAHTAR, oturum(4000, 'yeni'))).rejects.toThrow('yazılamadı');
  expect(await d.getItem(ANAHTAR)).toBe(oturum(3000, 'eski'));
  expect(new Set(veri.keys())).toEqual(onceki);
});

test('yarım yazma: künye yazılamazsa eski oturum duruyor', async () => {
  let kunyeYazma = 0;
  const { depo, veri } = sahteDepo({ hataAdimi: (tur, k) => tur === 'set' && k === ANAHTAR && ++kunyeYazma === 2 });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(3000, 'eski'));
  const onceki = new Set(veri.keys());
  await expect(d.setItem(ANAHTAR, oturum(3500, 'yeni'))).rejects.toThrow('yazılamadı');
  expect(await d.getItem(ANAHTAR)).toBe(oturum(3000, 'eski'));
  expect(new Set(veri.keys())).toEqual(onceki);
});

test('bozuk kayıt: eksik parça ya da bozuk künye → null ve temizlik', async () => {
  const { depo, veri } = sahteDepo();
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(4000));
  const bir = [...veri.keys()].find((k) => k.endsWith('.1')) as string;
  veri.delete(bir);
  expect(await d.getItem(ANAHTAR)).toBeNull();
  expect(veri.size).toBe(0);

  veri.set(ANAHTAR, '{bozuk');
  expect(await d.getItem(ANAHTAR)).toBeNull();
  expect(veri.has(ANAHTAR)).toBe(false);
  veri.set(ANAHTAR, JSON.stringify({ s: 1, nesil: '../x', adet: 2 }));
  expect(await d.getItem(ANAHTAR)).toBeNull();
});

test('geçici okuma hatası: null dönüyor ama HİÇBİR ŞEY silinmiyor, sonra oturum geri geliyor', async () => {
  let arizali = false;
  const { depo, veri } = sahteDepo({ hataAdimi: (tur) => arizali && tur === 'get' });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(4000, 'saglam'));
  const onceki = new Map(veri);
  arizali = true; /* künye okuması da parça okuması da hata veriyor */
  await expect(d.getItem(ANAHTAR)).resolves.toBeNull();
  expect(veri).toEqual(onceki);
  arizali = false;
  expect(await d.getItem(ANAHTAR)).toBe(oturum(4000, 'saglam'));
});

test('yalnız parça okuması hata verirse de kayıt silinmiyor', async () => {
  let arizali = false;
  const { depo, veri } = sahteDepo({ hataAdimi: (tur, k) => arizali && tur === 'get' && k.endsWith('.1') });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(4000));
  const onceki = new Map(veri);
  arizali = true;
  await expect(d.getItem(ANAHTAR)).resolves.toBeNull();
  expect(veri).toEqual(onceki);
});

test('künye okunamazken yeni giriş yazılabiliyor; ardından doğru oturum dönüyor', async () => {
  let arizali = false;
  const { depo } = sahteDepo({ hataAdimi: (tur, k) => arizali && tur === 'get' && k === ANAHTAR });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(3000, 'eski'));
  arizali = true;
  await d.setItem(ANAHTAR, oturum(3000, 'yeni'));
  arizali = false;
  expect(await d.getItem(ANAHTAR)).toBe(oturum(3000, 'yeni'));
});

test('tam 16 parça kabul ediliyor, 17 reddediliyor', async () => {
  const { depo } = sahteDepo();
  const d = parcaliDepoOlustur(depo);
  const tam = 'x'.repeat(PARCA_BAYT * EN_COK_PARCA);
  expect(parcala(tam)).toHaveLength(EN_COK_PARCA);
  await d.setItem(ANAHTAR, tam);
  expect(await d.getItem(ANAHTAR)).toBe(tam);
  await expect(d.setItem(ANAHTAR, `${tam}x`)).rejects.toThrow('çok büyük');
});

test('çıkış: künye silmesi bir kez yeniden deneniyor, oturum gerçekten kalkıyor', async () => {
  const { depo, veri } = sahteDepo();
  let kunyeHatasi = 1;
  const d = parcaliDepoOlustur({
    ...depo,
    deleteItemAsync: async (k) => {
      if (k === ANAHTAR && kunyeHatasi-- > 0) throw new Error('gecici');
      return depo.deleteItemAsync(k);
    },
  });
  await d.setItem(ANAHTAR, oturum(2000));
  await expect(d.removeItem(ANAHTAR)).resolves.toBeUndefined();
  expect(veri.size).toBe(0);
  expect(await d.getItem(ANAHTAR)).toBeNull();
});

test('çıkış: künye hiç silinemezse hata veriyor (sessizce "çıkıldı" denmiyor)', async () => {
  const { depo } = sahteDepo();
  const d = parcaliDepoOlustur({
    ...depo,
    deleteItemAsync: async (k) => {
      if (k === ANAHTAR) throw new Error('kalici');
      return depo.deleteItemAsync(k);
    },
  });
  await d.setItem(ANAHTAR, oturum(2000));
  await expect(d.removeItem(ANAHTAR)).rejects.toThrow('silinemedi');
});

test('parça silme hatası çıkışı düşürmüyor; künye kalkınca oturum yok', async () => {
  const { depo, veri } = sahteDepo();
  const d = parcaliDepoOlustur({
    ...depo,
    deleteItemAsync: async (k) => {
      if (k !== ANAHTAR) throw new Error('parca');
      return depo.deleteItemAsync(k);
    },
  });
  await d.setItem(ANAHTAR, oturum(4000));
  await expect(d.removeItem(ANAHTAR)).resolves.toBeUndefined();
  expect(veri.has(ANAHTAR)).toBe(false);
  expect(await d.getItem(ANAHTAR)).toBeNull();
});

test('eşzamanlılık: yenileme yazmaları ve çıkış sırayla; son işlem kazanıyor, artık yok', async () => {
  const { depo, veri } = sahteDepo({ gecikme: true });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(3000, 'ilk'));
  /* Otomatik yenileme iki kez yazıyor, kullanıcı aynı anda çıkış yapıyor. */
  const isler = [
    d.setItem(ANAHTAR, oturum(4500, 'yenileme1')),
    d.getItem(ANAHTAR),
    d.setItem(ANAHTAR, oturum(3500, 'yenileme2')),
    d.removeItem(ANAHTAR),
  ];
  const sonuc = await Promise.all(isler);
  expect(sonuc[1]).toBe(oturum(4500, 'yenileme1'));
  expect(veri.size).toBe(0);
  expect(await d.getItem(ANAHTAR)).toBeNull();

  /* Çıkıştan sonra gelen giriş: tek ve bütün bir oturum. */
  await Promise.all([d.setItem(ANAHTAR, oturum(2500, 'a')), d.setItem(ANAHTAR, oturum(4000, 'b'))]);
  expect(await d.getItem(ANAHTAR)).toBe(oturum(4000, 'b'));
  expect(veri.size).toBe(1 + parcala(oturum(4000, 'b')).length);
});

test('okuma yazmanın ortasına girmiyor: karışık parça hiç dönmüyor', async () => {
  const { depo } = sahteDepo({ gecikme: true });
  const d = parcaliDepoOlustur(depo);
  await d.setItem(ANAHTAR, oturum(4000, 'eski'));
  const okumalar = await Promise.all([
    d.getItem(ANAHTAR),
    d.setItem(ANAHTAR, oturum(4000, 'yeni')).then(() => 'yazildi'),
    d.getItem(ANAHTAR),
  ]);
  expect(okumalar).toEqual([oturum(4000, 'eski'), 'yazildi', oturum(4000, 'yeni')]);
});

test('geçersiz anahtar reddediliyor', async () => {
  const d = parcaliDepoOlustur(sahteDepo().depo);
  await expect(d.setItem('a/b', 'x')).rejects.toThrow('geçersiz anahtar');
  await expect(d.getItem('')).rejects.toThrow('geçersiz anahtar');
});
