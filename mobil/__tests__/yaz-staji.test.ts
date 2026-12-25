/** Yaz stajı ekranı: kurallar web işlevleriyle karşılaştırılıyor (Node'da Intl.DisplayNames var). Ağ yok. */
import { uygulamaHedefi } from '../src/veri/web-adresi';
import { yazIlanlari, yazSayilari, yazSecenekleri, yazSirala, yazSiralamalari, yazSuz, yazVerisiniOku, type YazIlani } from '../src/veri/yaz-staji';

const webListe = require('../../src/lib/seo/sehir-ilanlari.mjs');
const webSuzgec = require('../../src/lib/yaz-staji-suzgec.mjs');
const BUGUN = '2026-12-25';

const satir = (id: string, title: string, sirket: string, ek: Partial<YazIlani> = {}): YazIlani => ({
  id, title, city: 'İstanbul', il: 'İstanbul', country_code: 'TR', work_type: 'On-site', origin: 'manual', alan_idleri: ['a1'],
  posted_at: '2026-12-01', created_at: null, application_deadline: null, status: 'published', companies: { name: sirket, logo_url: null, verified: false }, ...ek,
});
const satirlar = [
  satir('1', '2027 Yaz Stajı A', 'Baykar', { application_deadline: '2027-02-01' }),
  satir('2', '2027 Yaz Stajı B', 'Baykar'),
  satir('3', 'Summer Intern', 'Stripe', { city: 'Dublin', il: null, country_code: 'IE', work_type: 'Hybrid', posted_at: '2026-12-10', alan_idleri: null }),
  satir('4', '2026 Yaz Stajı', 'Eski'),
  satir('5', '2027 Yaz Stajı A', 'Baykar', { application_deadline: '2027-03-01' }),
  satir('6', 'Kış stajı', 'X'),
  satir('7', 'Yaz Stajı', 'Kapalı', { application_deadline: '2026-01-01' }),
  satir('8', 'Yaz Stajyeri', 'Peak', { work_type: 'Remote', posted_at: null, alan_idleri: ['a2'] }),
];
const liste = yazIlanlari(satirlar, BUGUN);
const idler = (x: YazIlani[]) => x.map((i) => i.id);

test('liste, sayılar, seçenekler ve sıralama web ile aynı', () => {
  expect(idler(liste)).toEqual(idler(webListe.sehirIlanlari(satirlar, webListe.listeSecicisi('yaz-staji'), BUGUN)));
  expect(liste.length).toBe(4);
  const metin = webListe.listeMetni('yaz-staji', { liste, bugun: BUGUN });
  expect(yazSayilari(liste, metin.yil)).toEqual(metin.sayilar);
  const alanlar = [{ id: 'a1', ad: 'Bilişim' }, { id: 'a3', ad: 'Hukuk' }];
  expect(yazSecenekleri(liste, alanlar)).toEqual(webSuzgec.yazSecenekleri(liste, alanlar));
  expect(yazSiralamalari(liste)).toEqual(webSuzgec.siralamaSecenekleri(liste));
  for (const s of ['onerilen', 'yeni', 'basvuru'] as const) expect(idler(yazSirala(liste, s))).toEqual(idler(webSuzgec.yazIlanlariniSirala(liste, s)));
  for (const s of [{ calisma: ['belirtilmemis'], sehir: '', alan: '' }, { calisma: [], sehir: 'Dublin', alan: '' }, { calisma: [], sehir: '', alan: 'a2' }]) {
    expect(idler(yazSuz(liste, s))).toEqual(idler(webSuzgec.yazIlanlariniSuz(liste, s)));
  }
});

test('ilan sorgusu düşerse hata; alan adları düşerse liste yine gelir', async () => {
  const istemci = (ilanHatasi: boolean) => ({
    from: (t: string) => {
      const z = {
        select: () => z,
        eq: () => z,
        order: () => Promise.resolve({ data: null, error: { message: 'x' } }),
        then: (f: (x: unknown) => unknown) => f({ data: t === 'listings' ? satirlar : null, error: ilanHatasi ? { message: 'Network request failed' } : null }),
      };
      return z;
    },
  });
  await expect(yazVerisiniOku(istemci(true) as never)).rejects.toThrow('Network');
  expect((await yazVerisiniOku(istemci(false) as never)).alanlar).toEqual([]);
});

test('yaz stajı bannerı uygulama içinde açılıyor', () => {
  expect(uygulamaHedefi('/staj-ilanlari/yaz-staji')).toEqual({ tur: 'yigin', yol: '/yaz-staji' });
});
