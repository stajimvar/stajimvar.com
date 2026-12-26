/**
 * PROFİL SAYFASI FİKSTÜRÜNÜN SAHTE SUNUCUSU.
 *
 * Supabase istemcisi `fetch`i kurulurken yakalıyor; bu modül o yüzden
 * girişte HERKESTEN ÖNCE içe aktarılıyor. Gerçek sunucuya istek gitmiyor:
 * tanınmayan her tablo ve RPC boş liste dönüyor. Üretim paketine girmiyor.
 */
const sorgu = new URLSearchParams(window.location.search);
export const UZUN = sorgu.get('uzun') === '1';
export const BOS = sorgu.get('bos') === '1';
export const BEN = '00000000-0000-4000-8000-000000000001';
export const ONUN = '00000000-0000-4000-8000-000000000002';
const ALAN = 'Tekstil, Moda ve Hazır Giyim';

const profil = (id: string) => ({
  profile_id: id,
  username: id === BEN ? (UZUN ? 'abdurrahman_denizhan_karacaoglu' : 'denizyilmazkaraca') : 'ornekogrenci',
  sector_id: 's1',
  department_id: 'd1',
  gorunen_ad: UZUN ? 'Abdurrahman Denizhan Karacaoğlu Yıldırım' : 'Deniz Yılmaz Karaca',
  biyografi: BOS ? null : id === BEN ? null : 'Üretim süreçlerine ve moda endüstrisine ilgi duyuyorum.',
  sinif_etiketi: BOS ? null : '2. Sınıf',
  sehir: BOS ? null : 'İstanbul',
  yayinda_mi: true,
  resmi_mi: false,
  sirket_id: null,
  avatar_path: BOS ? null : 'ornek/avatar.webp',
  kapak_path: sorgu.get('kapak') === '1' ? 'ornek/kapak.webp' : null,
  created_at: '2026-08-10T10:00:00Z',
  sectors: { ad: ALAN },
  departments: BOS ? null : { ad: 'Giyim Üretim Teknolojisi' },
  companies: null,
});

const paylasim = (id: string, metin: string, gorselli: boolean) => ({
  id,
  aciklama: metin,
  tur: null,
  kitle: 'baglantilarim',
  created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
  archived_at: null,
  post_media: gorselli ? [{ sira: 1, storage_path: `ornek/${id}.webp`, alt: null, genislik: null, yukseklik: null }] : [],
});

const json = (veri: unknown) =>
  new Response(JSON.stringify(veri), { status: 200, headers: { 'content-type': 'application/json' } });

const gercekFetch = window.fetch.bind(window);
window.fetch = async (girdi, ayar) => {
  const adres = new URL(girdi instanceof Request ? girdi.url : String(girdi), window.location.href);
  const yol = adres.pathname;
  if (yol.startsWith('/storage/v1/')) return gercekFetch('/kampus-gorselleri/kampus-384.webp');
  if (yol.startsWith('/rest/v1/rpc/')) {
    const ad = yol.split('/').pop();
    if (ad === 'sosyal_sayaclar') return json([BOS ? { paylasim: 0, baglanti: 0, takipci: 0, takip: 0 } : { paylasim: 7, baglanti: 3, takipci: 0, takip: 1 }]);
    if (ad === 'sosyal_topluluklar') return json(BOS ? [] : [{ sector_id: 's1', slug: 'tekstil', ad: ALAN, uygun_mu: true, uye_miyim: true, uye_sayisi: null }]);
    if (ad === 'baglanti_durumu') return json([{ durum: sorgu.get('baglanti') ?? 'yok', ben_mi_gonderdim: false, yeniden_deneme_ani: null }]);
    if (ad === 'baglanti_engeli') return json('yok');
    if (ad === 'sosyal_okullari') return json([{ profile_id: ONUN, okul: 'Mimar Sinan Güzel Sanatlar Üniversitesi' }]);
    return json([]);
  }
  if (yol.startsWith('/rest/v1/')) {
    const tablo = yol.split('/').pop();
    if (tablo === 'social_profiles') {
      const id = adres.search.includes(ONUN) || adres.search.includes('ornekogrenci') ? ONUN : BEN;
      return json([profil(id)]);
    }
    if (tablo === 'posts') return json(BOS ? [] : [paylasim('p1', 'Buraya alışmaya çalışıyorum.', false), paylasim('p2', 'Atölyeden.', true)]);
    if (tablo === 'kurucu_uyeler') return json(BOS || sorgu.get('rozet') === '0' ? [] : [{ sira: 1, sectors: { ad: ALAN } }]);
    return json([]);
  }
  if (yol.startsWith('/auth/v1/')) return json({});
  return gercekFetch(girdi, ayar);
};
