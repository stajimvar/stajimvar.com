import React from 'react';
import { supabase } from '../lib/supabase';
import { YonetimPaneli, YonetimSarmal } from '../components/yonetim/YonetimPaneli';
import { AdminOpportunitiesView } from '../components/AdminOpportunitiesView';
import { AdminDiscoverView } from '../components/AdminDiscoverView';

/**
 * Yalnızca Vite development girişinden (`yonetim-test.html`) ulaşılan
 * yönetim paneli yüzeyi. Üretim paketine girmiyor (build yalnız
 * index.html'i alıyor) ve ağa çıkmıyor: Supabase istemcisinin `rpc` ve
 * `from` çağrıları aşağıdaki ÖRNEK yanıtlarla değiştiriliyor. Buradaki
 * sayılar gerçek değil; yalnız düzeni ve durumları gözle görmek için.
 */

const bugun = new Date();
const gunOnce = (n: number) => new Date(bugun.getTime() - n * 86400000);
const iso = (d: Date) => d.toISOString().slice(0, 10);

const gunler = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = gunOnce(n - 1 - i);
    const tekil = 40 + Math.round(30 * Math.sin(i / 2) + i * 3);
    return { tarih: iso(d), etiket: `${iso(d).slice(8, 10)}.${iso(d).slice(5, 7)}`, tekil, goruntuleme: tekil * 3 };
  });

const trafik = (donem: string) => {
  const g = donem === 'otuz' ? gunler(30) : donem === 'bugun' ? gunler(1) : gunler(7);
  const tekil = g.reduce((a, x) => a + x.tekil, 0);
  return {
    donem, tekil, goruntuleme: tekil * 3, bounce: 0.4, ortalamaOturum: 95, gunler: g,
    kaynaklar: [
      { ad: 'doğrudan', adet: Math.round(tekil * 0.42) },
      { ad: 'google.com', adet: Math.round(tekil * 0.31) },
      { ad: 'instagram.com', adet: Math.round(tekil * 0.12) },
      { ad: 'linkedin.com', adet: Math.round(tekil * 0.08) },
      { ad: 'bing.com', adet: Math.round(tekil * 0.04) },
      { ad: 'l.facebook.com', adet: Math.round(tekil * 0.03) },
    ],
    sehirler: [{ ad: 'İstanbul', adet: 120 }, { ad: 'Ankara', adet: 48 }, { ad: 'İzmir', adet: 31 }, { ad: 'Trabzon', adet: 12 }],
    cihazlar: [{ ad: 'telefon', adet: 160 }, { ad: 'masaüstü', adet: 70 }],
    sayfalar: [{ ad: '/', adet: 300 }, { ad: '/ilanlar', adet: 210 }, { ad: '/rehber/staj-sigortasi', adet: 95 }, { ad: '/burslar', adet: 60 }],
    huni: [{ ad: 'Ziyaret', adet: tekil }, { ad: 'İlan detayı', adet: Math.round(tekil * 0.4) }, { ad: 'Başvuru', adet: 9 }],
  };
};

const kaynak = (ad: string, durum: string, ek: Record<string, unknown> = {}) => ({
  kaynak_id: `${ad}-0000-0000-0000-000000000000`.slice(0, 36), slug: ad, ad, adapter: 'greenhouse', etkin: true,
  duraklatildi_at: null, duraklatma_notu: null, manuel_istendi_at: null, toplam: 100, basarili: 90, basarisiz: 10,
  kosu_24s: 24, basarili_24s: 24, kosu_7g: 168, basarili_7g: 160, ardisik: 0, son_kosu_at: bugun.toISOString(),
  son_durum: 'ok', son_basari_at: bugun.toISOString(), son_hata_at: null, son_hata: null, son_hata_sinifi: null,
  ortalama_sure_sn: 3.2, yeni_ilan: 2, yayinda_ilan: 4, kapanan_ilan: 1, sonraki_deneme_at: null, durum, durum_nedeni: null, ...ek,
});

const kaynaklar = [
  ...Array.from({ length: 12 }, (_, i) => kaynak(`ornek-saglikli-${i}`, 'saglikli')),
  kaynak('ornek-hatali', 'hatali', { ardisik: 9, yayinda_ilan: 3, son_hata_sinifi: 'bulunamadi' }),
  kaynak('ornek-erisilemiyor', 'erisilemiyor', { ardisik: 7, yayinda_ilan: 0 }),
  kaynak('ornek-uyarili', 'uyarili', { ardisik: 2, manuel_istendi_at: bugun.toISOString() }),
  kaynak('ornek-durdurulan', 'duraklatildi'),
];

const YANIT: Record<string, (a?: Record<string, unknown>) => unknown> = {
  yonetim_ozet: () => ({
    ogrenci: 412, profilDolu: 280, teklifeAcik: 96, rozet: 133, basvuru: 39, basvuruEkip: 4,
    ilanYayinToplam: 318, ilanNative: 7, ilanElle: 120, ilanTaranan: 191, taslakToplam: 5, taslakNative: 1, taslakTaranan: 4,
    sirket: 272, sahiplenmis: 3, bekleyenTalep: 2,
    sonTarama: { zaman: new Date(bugun.getTime() - 50 * 60000).toISOString(), durum: 'ok', bulunan: 1840 },
    sonKayitlar: Array.from({ length: 7 }, (_, i) => ({ tarih: iso(gunOnce(6 - i)), sayi: [3, 5, 2, 8, 4, 6, 9][i] })),
  }),
  yonetim_trafik: (a) => trafik(String(a?.p_donem ?? 'yedi')),
  yonetim_haftalik_olcum: () =>
    Array.from({ length: 8 }, (_, i) => ({
      hafta: iso(gunOnce(i * 7 + ((bugun.getDay() + 6) % 7))),
      yeniOgrenci: 20 + i * 2, basvuruDis: i % 3, basvuruKurucu: 3 + (i % 2), yonlendirme: 12 + ((i * 5) % 9), disIsverenIlan: i === 1 ? 1 : 0,
    })),
  yonetim_gunluk_olcum: (a) =>
    Array.from({ length: Number(a?.p_gun ?? 14) }, (_, i) => ({
      tarih: iso(gunOnce(i)), yeniOgrenci: [0, 2, 6, 4, 5, 5, 2][i % 7], basvuruDis: i === 4 ? 2 : 0, basvuruKurucu: [0, 2, 4, 2, 1, 0, 2][i % 7], yonlendirme: i % 5 === 0 ? 1 : 0, disIsverenIlan: 0,
    })),
  yonetim_huni: (a) => ({
    gun: Number(a?.p_gun ?? 7), olcumBaslangici: { dis_basvuru: iso(gunOnce(3)) },
    ogrenci: [
      { anahtar: 'kayit', kaynak: 'tablo', deger: 41, onceki: 33 },
      { anahtar: 'profil', kaynak: 'tablo', deger: 22, onceki: 20 },
      { anahtar: 'dis_basvuru', kaynak: 'olay', deger: 14, onceki: 0 },
    ],
    isveren: [{ anahtar: 'sirket_kaydi', kaynak: 'tablo', deger: 2, onceki: 1 }],
    toplam: { ogrenci: 412, cvHazir: 180, sahiplenilmisSirket: 3, yayindakiIsverenIlani: 7 },
  }),
  yonetim_canli: () => ({
    oturumlar: [{ kimlik: 'a', rol: 'student', ad: 'Örnek Öğrenci', sehir: 'İstanbul', yol: '/ilanlar', sayfaAdi: 'İlanlar', kaynak: 'google.com', cihaz: 'telefon', basladi: bugun.toISOString() }],
    olaylar: Array.from({ length: 6 }, (_, i) => ({
      tur: i % 2 ? 'sayfa' : 'girdi', an: new Date(bugun.getTime() - i * 240000).toISOString(), rol: i % 3 ? null : 'student',
      ad: i % 3 ? null : 'Örnek Öğrenci', sehir: 'İstanbul', sayfaAdi: ['/ilanlar', '/', '/burslar', '/rehber'][i % 4], kaynak: 'google.com', cihaz: 'telefon',
    })),
    bugunGiren: 64, bugunCikan: 59, sayfaBakisi: 211,
  }),
  yonetim_kaynak_sagligi: () => kaynaklar,
  yonetim_kaynak_detayi: () => ({
    kaynak: kaynaklar[12],
    kosular: Array.from({ length: 6 }, (_, i) => ({
      id: `k${i}`, baslangic: new Date(bugun.getTime() - i * 3600000).toISOString(), bitis: null, durum: i < 3 ? 'failed' : 'ok',
      sure_sn: 3 + i, bulunan: i < 3 ? 0 : 12, yeni: i < 3 ? 0 : 1, guncel: 0, hata: i < 3 ? 'HTTP 404' : null, sinif: i < 3 ? 'bulunamadi' : null,
    })),
    islemler: [{ islem: 'kaynak_tarama_iste', not: 'örnek not', tarih: gunOnce(1).toISOString() }],
  }),
  yonetim_kaynak_hatalari: () =>
    Array.from({ length: 5 }, (_, i) => ({ kaynakId: 'x', kaynak: `ornek-hatali-${i}`, tarih: gunOnce(i).toISOString(), sinif: 'bulunamadi', hata: 'HTTP 404 Not Found: https://ornek.invalid/kariyer' })),
  yonetim_ilanlar: () => ({
    toplam: 3, durumSayimlari: { published: 318, draft: 5, closed: 41 }, kaynakSayimlari: { manual: 120, scraped: 191, employer_posted: 7 },
    satirlar: [
      { id: 'i1', baslik: 'Örnek Yazılım Stajyeri', sirket: 'Örnek Şirket A', sehir: 'İstanbul', ulke: 'Türkiye', durum: 'published', kaynak: 'employer_posted', calisma: null, basvuruYolu: 'internal', adres: null, sonBasvuru: null, kaynakDurumu: null, olustu: bugun.toISOString() },
      { id: 'i2', baslik: 'Örnek Pazarlama Stajı (Yaz 2027)', sirket: 'Örnek Şirket B', sehir: 'Ankara', ulke: 'Türkiye', durum: 'published', kaynak: 'scraped', calisma: null, basvuruYolu: 'external', adres: 'https://ornek.invalid/ilan', sonBasvuru: null, kaynakDurumu: 'erisilemedi', olustu: bugun.toISOString() },
      { id: 'i3', baslik: 'Örnek Finans Stajyeri', sirket: 'Örnek Şirket C', sehir: null, ulke: 'Almanya', durum: 'draft', kaynak: 'manual', calisma: null, basvuruYolu: 'external', adres: 'https://ornek.invalid/2', sonBasvuru: null, kaynakDurumu: null, olustu: bugun.toISOString() },
    ],
  }),
  yonetim_ogrenciler: () => ({
    toplam: 2,
    satirlar: [
      { id: 'o1', ad: 'Örnek Öğrenci Bir', eposta: 'ornek1@example.invalid', okul: 'Örnek Üniversitesi', fakulte: null, bolum: 'Bilgisayar Mühendisliği', sinif: '3. Sınıf', sehir: 'İstanbul', teklifeAcik: true, basvuru: 2, sonGorulme: bugun.toISOString(), guncellendi: null },
      { id: 'o2', ad: null, eposta: 'ornek2@example.invalid', okul: null, fakulte: null, bolum: null, sinif: null, sehir: null, teklifeAcik: true, basvuru: 0, sonGorulme: null, guncellendi: null },
    ],
  }),
  yonetim_basvurular: () => ({
    toplam: 2, durumSayimlari: { submitted: 30, rejected: 6, offer_accepted: 3 },
    satirlar: [
      { id: 'b1', durum: 'submitted', ogrenci: 'Örnek Öğrenci Bir', ilan: 'Örnek Yazılım Stajyeri', sirket: 'Örnek Şirket A', basvurdu: bugun.toISOString(), durumDegisti: null, gorusme: null },
      { id: 'b2', durum: 'offer_accepted', ogrenci: 'Örnek Öğrenci İki', ilan: 'Örnek Tasarım Stajı', sirket: 'Örnek Şirket D', basvurdu: gunOnce(9).toISOString(), durumDegisti: null, gorusme: null },
    ],
  }),
  yonetim_sirketler: () => ({
    toplam: 2, sahiplenmisToplam: 3, sahipsizToplam: 269,
    satirlar: [
      { id: 's1', ad: 'Örnek Şirket A', sahiplenildi: gunOnce(20).toISOString(), yayinda: 4, taslak: 1 },
      { id: 's2', ad: 'Örnek Şirket B', sahiplenildi: null, yayinda: 12, taslak: 0 },
    ],
  }),
  yonetim_ilan_kalitesi: () => ({
    yayinda: 281, sorunlu: 4,
    kurallar: { son_tarih_gecti: 1, erisilemiyor: 1, ardisik_hata: 1, dogrulama_eski: 1, kisa_aciklama: 2, konumsuz: 1 },
    ilanlar: [
      { id: 'q1000000-0000-4000-8000-000000000001', baslik: 'Örnek Satış Stajı', sirket: 'Örnek Şirket A', kaynak: 'scraped', basvuruYolu: 'external', sonTarih: iso(gunOnce(3)), dogrulandi: gunOnce(2).toISOString(), kontrolEdildi: bugun.toISOString(), ardisik: 0, adres: 'https://ornek.invalid/1', sorunlar: ['son_tarih_gecti'] },
      { id: 'q1000000-0000-4000-8000-000000000002', baslik: 'Örnek Yazılım Stajyeri', sirket: 'Örnek Şirket B', kaynak: 'scraped', basvuruYolu: 'external', sonTarih: null, dogrulandi: gunOnce(20).toISOString(), kontrolEdildi: bugun.toISOString(), ardisik: 4, adres: 'https://ornek.invalid/2', sorunlar: ['erisilemiyor', 'ardisik_hata', 'dogrulama_eski'] },
      { id: 'q1000000-0000-4000-8000-000000000003', baslik: 'Örnek Tasarım Stajı', sirket: 'Örnek Şirket C', kaynak: 'manual', basvuruYolu: 'external', sonTarih: null, dogrulandi: bugun.toISOString(), kontrolEdildi: bugun.toISOString(), ardisik: 0, adres: 'https://ornek.invalid/3', sorunlar: ['kisa_aciklama', 'konumsuz'] },
      { id: 'q1000000-0000-4000-8000-000000000004', baslik: 'Örnek Şirket İlanı', sirket: 'Örnek Şirket D', kaynak: 'employer_posted', basvuruYolu: 'internal', sonTarih: null, dogrulandi: null, kontrolEdildi: null, ardisik: 0, adres: null, sorunlar: ['kisa_aciklama'] },
    ],
  }),
  yonetim_otomasyonlar: () => [
    { kimlik: 'kaynak_taramasi', ad: 'Kaynak taraması', aciklama: 'Şirket kariyer kaynaklarından ilan çekme (saatlik)', aralikSaat: 1, son: new Date(bugun.getTime() - 25 * 60000).toISOString(), kosu24s: 617, basarisiz24s: 113, islenen24s: 4, durum: 'zamaninda' },
    { kimlik: 'ilan_baglanti_kontrolu', ad: 'İlan bağlantı kontrolü', aciklama: 'Yayındaki ilanların başvuru bağlantısı (günlük)', aralikSaat: 24, son: gunOnce(2).toISOString(), kosu24s: null, basarisiz24s: null, islenen24s: 0, durum: 'gecikmis' },
    { kimlik: 'kampus_verisi', ad: 'Kampüs verisi', aciklama: 'Üniversite menüleri ve duyuruları (günde iki kez)', aralikSaat: 12, son: null, kosu24s: null, basarisiz24s: null, islenen24s: 0, durum: 'iz_yok' },
    { kimlik: 'ilan_kontrol_yeniden_dene', ad: 'İlan kontrolü yeniden deneme', aciklama: 'Kontrolü tamamlanamayan şirket ilanları (15 dakikada bir)', aralikSaat: 0.25, son: new Date(bugun.getTime() - 10 * 60000).toISOString(), kosu24s: 80, basarisiz24s: null, islenen24s: 0, durum: 'zamaninda' },
  ],
  yonetim_seo: (a) => {
    const n = Number(a?.p_gun ?? 30);
    const g = Array.from({ length: n }, (_, i) => ({ tarih: iso(gunOnce(n - 1 - i)), organik: 2 + ((i * 7) % 6), toplam: 30 + ((i * 11) % 20) }));
    return {
      gun: n, toplamOturum: g.reduce((x, y) => x + y.toplam, 0), organikOturum: g.reduce((x, y) => x + y.organik, 0), gunluk: g,
      motorlar: [{ ad: 'google.com', adet: 107 }, { ad: 'com.google.android.googlequicksearchbox', adet: 4 }, { ad: 'bing.com', adet: 3 }],
      girisSayfalari: [{ ad: '/rehber/staj-sigortasi', adet: 40 }, { ad: '/', adet: 30 }, { ad: '/ilanlar', adet: 18 }, { ad: '/burslar', adet: 9 }],
      rehber: { bakis: 420, organikGiris: 61 }, bildirim: { acik: 175, kapali: 61, hatali: 0, son: bugun.toISOString() },
    };
  },
  yonetim_guvenlik: () => ({
    tabloSayisi: 93, rlsKapali: [], politikasizRls: ['import_events', 'import_runs', 'yonetim_islem_kayitlari'],
    anonimYetkili: ['app_role()', 'is_admin()', 'sirket_deneyimleri_listele(p_sirket uuid)', 'takipci_sayisi(hedef uuid)'], yoneticiSayisi: 2,
    sonIslemler: [{ tarih: bugun.toISOString(), islem: 'kaynak_duraklat', hedefTur: 'kaynak', not: 'örnek not', yonetici: 'Örnek Yönetici' }],
  }),
  yonetim_veritabani: () => ({
    toplamBoyut: 98_000_000, sonGoc: '20270215010000',
    tablolar: [{ ad: 'import_events', satir: 93115, boyut: 50_683_904, rls: true }, { ad: 'listings', satir: 486, boyut: 3_350_528, rls: true }, { ad: 'companies', satir: 257, boyut: 360_448, rls: true }],
  }),
  /* CRM (20270221010000) — örnek kayıtlar yalnız bu geliştirme sayfasında. */
  crm_genel_bakis: () => ({
    toplam: 3, arsiv: 0, yeni30: 3, iletisimeGecilen: 1, olumlu: 0, gorusmede: 0, platformaKayitli: 1, ilanYayinlayan: 1,
    asamalar: { yeni: 1, ilk_eposta_gonderildi: 1, ilan_yayinladi: 1 },
    sektorler: [{ ad: 'Lojistik', adet: 1 }, { ad: 'Yazılım', adet: 1 }, { ad: 'Tekstil', adet: 1 }],
    aylik: Array.from({ length: 12 }, (_, i) => ({ ay: `2026-${String(i + 1).padStart(2, '0')}`, adet: i === 11 ? 3 : 0 })),
    haftalikEtkilesim: Array.from({ length: 8 }, (_, i) => ({ hafta: iso(gunOnce((7 - i) * 7)), adet: i === 7 ? 6 : 0 })),
    gorevler: { acik: 2, geciken: 1 },
    uyum: { toplamAlici: 4, kontrolleriTamam: 0, hukukiKontrolBekleyen: 2, iysBekleyen: 0, onayGereken: 1, kvkkEksik: 0, engelli: 1,
      retBildiren: 1, retIslenmemis: 0, retGeciken: 0, engelListesi: 1, kvkkAcik: 1, kvkkGeciken: 0, saklamaSuresiDolan: 0 },
    epostaModulu: false,
  }),
  crm_sirket_listesi: () => [
    { id: 'c0000000-0000-4000-8000-000000000001', ad: 'Örnek Lojistik A.Ş.', sektor: 'Lojistik', webSitesi: 'https://ornek-lojistik.invalid', alanAdi: 'ornek-lojistik.invalid',
      genelEposta: 'kariyer@ornek-lojistik.invalid', ikEposta: null, telefon: null, sehir: 'İzmir', linkedinUrl: null, buyukluk: null, calisanSayisi: null,
      aciklama: null, kaynak: 'StajımVar platformu', notlar: null, asama: 'yeni', aliciSinifi: 'dogrulanmadi', statuKaniti: null, iysDurumu: 'kontrol_yapilmadi',
      iysNotu: null, onayKaniti: null, arsiv: false, olusturuldu: gunOnce(3).toISOString(), guncellendi: gunOnce(1).toISOString(), kisiSayisi: 1, acikGorev: 1,
      uygunluk: { durum: 'hukuki_kontrol_bekliyor', nedenler: ['Hukuki statü doğrulanmadı', 'İYS kontrolü yapılmadı'] }, platform: null },
    { id: 'c0000000-0000-4000-8000-000000000002', ad: 'Örnek Yazılım Ltd.', sektor: 'Yazılım', webSitesi: 'https://ornek-yazilim.invalid', alanAdi: 'ornek-yazilim.invalid',
      genelEposta: null, ikEposta: null, telefon: null, sehir: 'Ankara', linkedinUrl: null, buyukluk: 'KOBİ', calisanSayisi: '50-200', aciklama: null,
      kaynak: 'StajımVar platformu', notlar: null, asama: 'ilan_yayinladi', aliciSinifi: 'tacir', statuKaniti: 'Ticaret sicil kaydı', iysDurumu: 'istisna_degerlendirildi',
      iysNotu: null, onayKaniti: null, arsiv: false, olusturuldu: gunOnce(2).toISOString(), guncellendi: gunOnce(0).toISOString(), kisiSayisi: 0, acikGorev: 0,
      uygunluk: { durum: 'adres_yok', nedenler: ['E-posta adresi yok'] },
      platform: { companyId: 'x', tahmini: false, ad: 'Örnek Yazılım', slug: 'ornek-yazilim', uyelik: gunOnce(40).toISOString(), sahiplenildi: gunOnce(40).toISOString(),
        toplamIlan: 4, aktifIlan: 2, kendiIlani: 3, sonIlan: gunOnce(5).toISOString() } },
    { id: 'c0000000-0000-4000-8000-000000000003', ad: 'Örnek Tekstil', sektor: 'Tekstil', webSitesi: null, alanAdi: null, genelEposta: 'info@ornek-tekstil.invalid',
      ikEposta: null, telefon: null, sehir: 'Bursa', linkedinUrl: null, buyukluk: null, calisanSayisi: null, aciklama: null, kaynak: 'İçe aktarma', notlar: null,
      asama: 'ilk_eposta_gonderildi', aliciSinifi: 'dogrulanmadi', statuKaniti: null, iysDurumu: 'ret_alindi', iysNotu: null, onayKaniti: null, arsiv: false,
      olusturuldu: gunOnce(1).toISOString(), guncellendi: gunOnce(0).toISOString(), kisiSayisi: 0, acikGorev: 1,
      uygunluk: { durum: 'engelli', nedenler: ['Engelleme listesinde, ret ya da itiraz var'] }, platform: null },
  ],
  crm_kisi_listesi: () => [
    { id: 'k1', sirketId: 'c0000000-0000-4000-8000-000000000001', sirket: 'Örnek Lojistik A.Ş.', ad: 'Örnek Kişi', pozisyon: 'İK Uzmanı',
      eposta: 'kisi@ornek-lojistik.invalid', epostaTuru: 'kisisel_is', telefon: null, linkedinUrl: null, veriKaynagi: 'Şirket web sitesi',
      hukukiDayanak: 'mesru_menfaat', aydinlatma: 'yapilmadi', aliciSinifi: 'dogrulanmadi', statuKaniti: null, iysDurumu: 'kontrol_yapilmadi', iysNotu: null,
      onayKaniti: null, itiraz: null, olusturuldu: gunOnce(1).toISOString(), guncellendi: gunOnce(1).toISOString(),
      uygunluk: { durum: 'hukuki_kontrol_bekliyor', nedenler: ['Hukuki statü doğrulanmadı', 'Önceden onay gerekli (kişi / gerçek kişi)', 'İYS kontrolü yapılmadı', 'KVKK aydınlatması yapılmadı'] } },
  ],
  crm_ice_aktar: (a) => {
    const s = (a?.p_satirlar as Record<string, string>[]) ?? [];
    return { uygulandi: Boolean(a?.p_uygula), eklenen: a?.p_uygula ? s.length : 0,
      satirlar: s.map((r, i) => ({ satir: i + 1, ad: r.company_name || null, alanAdi: r.website || null, durum: r.company_name ? (i === 1 ? 'mevcut' : 'yeni') : 'eksik', nedenler: r.company_name ? [] : ['Şirket adı yok'] })) };
  },
  /* CRM veri zenginleştirme (20270222010000) — örnek kayıtlar yalnız geliştirme sayfasında. */
  crm_veri_listesi: () => [
    { id: 'c0000000-0000-4000-8000-000000000001', ad: 'Örnek Lojistik A.Ş.', arsiv: false, dolu: 4, doluluk: 44, eksik: ['ik_eposta', 'telefon', 'linkedin_url', 'kariyer_sayfasi', 'iletisim_sayfasi'],
      durumlar: { web_sitesi: 'bulundu', genel_eposta: 'bulundu', sektor: 'dogrulandi', sehir: 'bulundu', telefon: 'arastiriliyor' }, dogrulanan: 1, sonKontrol: gunOnce(1).toISOString(),
      aktifIlan: 3, uye: false, turkiye: true, web: true, oncelik: 11 },
    { id: 'c0000000-0000-4000-8000-000000000002', ad: 'Örnek Yazılım Ltd.', arsiv: false, dolu: 3, doluluk: 33, eksik: ['genel_eposta', 'ik_eposta', 'telefon', 'linkedin_url', 'kariyer_sayfasi', 'iletisim_sayfasi'],
      durumlar: { web_sitesi: 'bulundu', sektor: 'bulundu', sehir: 'bulundu' }, dogrulanan: 0, sonKontrol: null, aktifIlan: 2, uye: true, turkiye: true, web: true, oncelik: 12 },
    { id: 'c0000000-0000-4000-8000-000000000003', ad: 'Örnek Tekstil', arsiv: false, dolu: 2, doluluk: 22, eksik: ['web_sitesi', 'ik_eposta', 'telefon', 'linkedin_url', 'sektor', 'kariyer_sayfasi', 'iletisim_sayfasi'],
      durumlar: { genel_eposta: 'bulundu', sehir: 'bulundu' }, dogrulanan: 0, sonKontrol: null, aktifIlan: 0, uye: false, turkiye: true, web: false, oncelik: 4 },
  ],
  crm_veri_sirket: () => [
    { alan: 'web_sitesi', mevcut: 'https://ornek-lojistik.invalid', kayit: { deger: 'https://ornek-lojistik.invalid', durum: 'bulundu', kaynakTuru: 'platform_aktarimi', kaynakUrl: null, kontrolAt: null, kontrolEden: null, notu: 'Zenginleştirme öncesi CRM kaydındaki değer', uygulandiAt: gunOnce(1).toISOString() }, oneriler: [] },
    { alan: 'genel_eposta', mevcut: 'kariyer@ornek-lojistik.invalid', kayit: { deger: 'iletisim@ornek-lojistik.invalid', durum: 'dogrulandi', kaynakTuru: 'sirket_sitesi', kaynakUrl: 'https://ornek-lojistik.invalid/iletisim', kontrolAt: gunOnce(0).toISOString(), kontrolEden: 'Örnek Yönetici', notu: null, uygulandiAt: null }, oneriler: [] },
    { alan: 'ik_eposta', mevcut: null, kayit: null, oneriler: [] },
    { alan: 'telefon', mevcut: null, kayit: { deger: null, durum: 'arastiriliyor', kaynakTuru: 'sirket_sitesi', kaynakUrl: null, kontrolAt: gunOnce(2).toISOString(), kontrolEden: 'Örnek Yönetici', notu: 'İletişim sayfasında yok', uygulandiAt: null }, oneriler: [] },
    { alan: 'linkedin_url', mevcut: null, kayit: null, oneriler: [] },
    { alan: 'sektor', mevcut: 'Lojistik', kayit: { deger: 'Lojistik', durum: 'dogrulandi', kaynakTuru: 'sirket_sitesi', kaynakUrl: 'https://ornek-lojistik.invalid/hakkimizda', kontrolAt: gunOnce(1).toISOString(), kontrolEden: 'Örnek Yönetici', notu: null, uygulandiAt: gunOnce(1).toISOString() }, oneriler: [] },
    { alan: 'sehir', mevcut: 'İzmir', kayit: { deger: 'İzmir', durum: 'bulundu', kaynakTuru: 'platform_aktarimi', kaynakUrl: null, kontrolAt: null, kontrolEden: null, notu: null, uygulandiAt: gunOnce(3).toISOString() }, oneriler: [{ deger: 'İzmir', kaynakUrl: null, adet: 2 }] },
    { alan: 'kariyer_sayfasi', mevcut: null, kayit: null, oneriler: [{ deger: 'https://kariyer.ornek-lojistik.invalid', kaynakUrl: 'https://kariyer.ornek-lojistik.invalid/ilan/1' }] },
    { alan: 'iletisim_sayfasi', mevcut: null, kayit: null, oneriler: [] },
  ],
  crm_veri_genel_bakis: () => ({
    toplamSirket: 3, eksikHucre: 18, son7: 4, son30: 6, takili: 0,
    alanlar: [['web_sitesi', 2, 0], ['genel_eposta', 2, 1], ['ik_eposta', 0, 0], ['telefon', 0, 0], ['linkedin_url', 0, 0], ['sektor', 2, 1], ['sehir', 3, 0], ['kariyer_sayfasi', 0, 0], ['iletisim_sayfasi', 0, 0]]
      .map(([alan, dolu, dogrulandi]) => ({ alan, dolu, dogrulandi })),
    durumlar: { bulundu: 7, dogrulandi: 2, arastiriliyor: 1 },
    kuyruk: [],
  }),
  crm_veri_toplu: (a) => {
    const s = (a?.p_satirlar as Record<string, string>[]) ?? [];
    const hucreler = s.flatMap((r, i) => Object.keys(r).filter((k) => ['web_sitesi', 'genel_eposta', 'ik_eposta', 'telefon', 'sehir'].includes(k)).map((alan, j) => ({
      satir: i + 1, alan, sirketId: 'x', eslesme: 'kimlik', sirket: 'Örnek Lojistik A.Ş.', mevcut: j === 0 ? 'eski@ornek.invalid' : null,
      yeni: r[alan], durum: 'bulundu', kaynakUrl: null, sonuc: j === 0 ? 'cakisma' : 'doldur', hata: null, uyari: null })));
    return { hucreler, onizleme: !a?.p_secim, uygulanan: 0, atlanan: 0 };
  },
  /* Gelişmiş analitik (20270223010000) — örnek yanıt yalnız geliştirme sayfasında. */
  yonetim_analitik: (a) => {
    const n = a?.p_donem === 'bugun' ? 12 : a?.p_donem === 'otuz' ? 30 : a?.p_donem === 'doksan' ? 90 : 7;
    const pencere = (k: number) => ({
      ziyaret: Math.round(40 * k), sayfaGoruntuleme: Math.round(110 * k), ilanGoruntuleme: Math.round(60 * k), ilanGorenZiyaret: Math.round(25 * k),
      basvuruTiklamasi: Math.round(9 * k), tiklayanZiyaret: Math.round(7 * k), yonlendirme: Math.round(6 * k), yonlendirilenZiyaret: Math.round(5 * k),
      siteIciBaslatan: Math.round(2 * k), siteIciBasvuru: Math.round(3 * k), ortalamaOturumSn: 240, hemenCikma: 0.58, sayfaBasina: 2.7,
    });
    return {
      donem: a?.p_donem ?? 'yedi', baslangic: gunOnce(n - 1).toISOString(), bitis: bugun.toISOString(), oncekiBaslangic: gunOnce(2 * n).toISOString(),
      olcumBaslangici: gunOnce(76).toISOString(), tiklamaOlcumBaslangici: gunOnce(1).toISOString(), botSuzgeciBaslangici: '2026-11-16',
      karsilastirma: n <= 30, simdi: pencere(n / 7), onceki: n <= 30 ? pencere(n / 8) : null, oncekiTiklamaGecerli: false,
      kaynaklar: [
        { grup: 'dogrudan', ziyaret: 120, ilanGoren: 60, tiklayan: 14, yonlendirilen: 12, alanlar: [{ ad: 'doğrudan', ziyaret: 110 }, { ad: 'accounts.google.com', ziyaret: 10 }] },
        { grup: 'google', ziyaret: 40, ilanGoren: 25, tiklayan: 6, yonlendirilen: 5, alanlar: [{ ad: 'google.com', ziyaret: 40 }] },
        { grup: 'chatgpt', ziyaret: 12, ilanGoren: 8, tiklayan: 3, yonlendirilen: 2, alanlar: [{ ad: 'chatgpt.com', ziyaret: 12 }] },
        { grup: 'instagram', ziyaret: 6, ilanGoren: 2, tiklayan: 0, yonlendirilen: 0, alanlar: [{ ad: 'l.instagram.com', ziyaret: 6 }] },
        { grup: 'eposta', ziyaret: 4, ilanGoren: 3, tiklayan: 1, yonlendirilen: 1, alanlar: [{ ad: 'com.google.android.gm', ziyaret: 4 }] },
      ],
      sehirler: [
        { ad: 'Istanbul', ziyaret: 110, ilanGoren: 60, tiklayan: 15, yonlendirilen: 12, birlesik: false },
        { ad: 'Ankara', ziyaret: 22, ilanGoren: 10, tiklayan: 3, yonlendirilen: 2, birlesik: false },
        { ad: 'İzmir', ziyaret: 12, ilanGoren: 6, tiklayan: 1, yonlendirilen: 1, birlesik: false },
        { ad: 'Bursa', ziyaret: 8, ilanGoren: 4, tiklayan: 1, yonlendirilen: 1, birlesik: false },
        { ad: 'Bilinmiyor', ziyaret: 6, ilanGoren: 1, tiklayan: 0, yonlendirilen: 0, birlesik: false },
        { ad: 'Diğer şehirler', ziyaret: 14, ilanGoren: 5, tiklayan: 1, yonlendirilen: 1, birlesik: true },
      ],
      ulkeler: [{ ad: 'Türkiye', ziyaret: 170 }, { ad: 'Yurt dışı', ziyaret: 6 }],
      ilanlar: Array.from({ length: 10 }, (_, i) => ({
        yol: `/ilan/ornek-ilan-${i}`, baslik: `Örnek ilan ${i + 1}`, sirket: `Örnek şirket ${i + 1}`, goruntuleme: 40 - i * 3, goren: 30 - i * 2,
        tiklama: Math.max(0, 8 - i), tiklayan: Math.max(0, 7 - i), yonlendirme: i % 2 ? Math.max(0, 6 - i) : 0, siteIciBasvuru: i % 2 ? 0 : 2,
        disBasvuru: i % 2 === 1,
      })),
      egilim: Array.from({ length: n }, (_, i) => ({ etiket: a?.p_donem === 'bugun' ? `${String(i).padStart(2, '0')}:00` : `${String(1 + i).padStart(2, '0')}.12`, ziyaret: 10 + ((i * 7) % 13), ilanGoruntuleme: 18 + ((i * 11) % 20) })),
    };
  },
  yonetim_onay_kuyrugu: () => ({
    ilanlar: [], sahiplenmeler: [], bolumler: [], dogrulamalar: [], kontrolBekleyenler: [], sonKararlar: [], degisiklikler: [],
    yenidenDenemeIsi: { sonCalisma: new Date(bugun.getTime() - 20 * 60000).toISOString(), gecikmisKontroller: 0 },
  }),
};

/* Zincirlenebilir sorgu taklidi: her yöntem kendini döndürüyor, beklenince boş liste. */
function sorgu(tablo: string) {
  const sonuc = tablo === 'notifications'
    ? {
        data: [
          { id: '1', type: 'yonetici_kaynak_sorunu', title: 'Kaynak sorunu: ornek-hatali', body: 'Art arda 9 başarısız tarama; yayında 3 ilan var.', target_url: '/yonetim/tarama', application_id: null, read_at: null, created_at: bugun.toISOString(), dedupe_key: null },
          { id: '2', type: 'genel', title: 'Örnek okunmuş bildirim', body: null, target_url: null, application_id: null, read_at: bugun.toISOString(), created_at: gunOnce(1).toISOString(), dedupe_key: null },
        ],
        error: null, count: 1,
      }
    : { data: [], error: null, count: 0 };
  const zincir: Record<string, unknown> = {};
  const vekil: unknown = new Proxy(zincir, {
    get(_, ad) {
      if (ad === 'then') return (coz: (v: unknown) => unknown) => Promise.resolve(sonuc).then(coz);
      return () => vekil;
    },
  });
  return vekil;
}

const istemci = supabase as unknown as {
  rpc: (ad: string, a?: Record<string, unknown>) => Promise<unknown>;
  from: (t: string) => unknown;
};
istemci.rpc = async (ad, a) => {
  await new Promise((r) => setTimeout(r, 250));
  const f = YANIT[ad];
  return f ? { data: f(a), error: null } : { data: [], error: null };
};
istemci.from = sorgu;

export const YonetimDevFixture: React.FC = () => {
  const [yol, setYol] = React.useState(() => new URLSearchParams(window.location.search).get('yol') || '/yonetim');
  const git = (y: string) => { setYol(y); window.scrollTo(0, 0); };
  return (
    <>
      {yol === '/yonetim/firsatlar' || yol === '/yonetim/kesfet' ? (
        <YonetimSarmal yol={yol} onNavigate={git}>
          {yol === '/yonetim/firsatlar' ? <AdminOpportunitiesView onNavigate={git} /> : <AdminDiscoverView onNavigate={git} />}
        </YonetimSarmal>
      ) : (
        <YonetimPaneli yol={yol} onNavigate={git} />
      )}
      <p className="pointer-events-none fixed bottom-2 right-2 z-[70] rounded bg-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-900">
        örnek veri · geliştirme
      </p>
    </>
  );
};
