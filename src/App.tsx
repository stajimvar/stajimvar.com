import { ayniKokenAdresi } from './lib/ayni-koken.mjs';
import { sekmeBasligi } from './lib/sekme-basligi.mjs';
import React, { useState, useRef, Suspense } from 'react';
import { cvVarMi, karsilamaGosterilsinMi, karsilamaIsaretle } from './lib/cv-hazirlik.mjs';
import { bildirimIcerigi } from './lib/bildirim-icerigi.mjs';
import { talepAnahtari } from './lib/bildirim-talep-logosu.mjs';
import { KISI_BILDIRIM_TURLERI, STAJIMVAR_LOGOSU, sistemBildirimiMi } from './lib/sistem-bildirimi.mjs';
import { bildirimKisisi } from './lib/bildirim-kisisi.mjs';
import {
  ADAY_FOTOGRAFLI_TURLER,
  OGRENCI_BASVURU_TURLERI,
  basvuruGorseli,
} from './lib/bildirim-basvurusu.mjs';
import { bildirimBasvurulariniGetir, talepBildirimGorselleri, type BildirimBasvurusu } from './lib/bildirim';
import { COGRAFYA, ilanCografyasi } from './lib/ilan-cografyasi.mjs';
import {
  baglantiDurumu,
  baglantilarimiGetir,
  bildirimIcerikleriniGetir,
  bildirimKisileriniGetir,
  baglantiYanitla,
  kendiSosyalProfiliGetir,
} from './lib/queries/sosyal';
import {
  fetchPublishedListings,
  fetchStudentProfile,
  ogrenciProfiliniAc,
  fetchStudentApplications,
  fetchListingByIdPrefix,
  basvuruyuGonder,
  withdrawApplication,
  respondToOffer,
  respondToInterview,
  fetchApplicationContact,
  iletisimPaylasimi,
  saveStudentProfile,
  fetchIsAdmin,
  fetchQuizzes,
} from './lib/queries';
import { adrestekiEpostaBaglantisi, adrestekiOAuthHatasi, oauthProfiliTamamla, onAuthChange, oturumGuncelMi, signOut, KVKK_VERSION, type AuthResult } from './lib/auth';
import {
  StudentProfile,
  InternshipListing,
  ApplicationRecord,
  SkillQuiz,
  MatchBreakdown,
  CompanyAccount,
} from './types';
import { AnaSayfaYedegi } from './components/anasayfa/AnaSayfaYedegi';
import { Header } from './components/Header';
import type { HesapMenusuEylemleri } from './components/HesapMenusu';
import { ODAK_HALKASI } from './lib/renk-token';
import { useGlobalListingPreferences } from './components/useGlobalListingPreferences';

import Footer from './components/Footer';
import { LEGAL_ROUTES } from './lib/yasal-rotalar';
import { niyetYaz, niyetOku, niyetSil } from './lib/basvuru-niyeti.mjs';
import { UYELIK_NOTLARI } from './lib/uyelik-notu.mjs';

/** Başvuruda ön eleme sorusu ve cevabı (20270105010000). */
type OnElemeCevabi = { soru: string; cevap: string };
import { STAJ_ILANLARI_METNI } from './lib/staj-ilanlari-metni.mjs';
import { CihazKayitlari } from './components/CihazKayitlari';
import { UYE_GIRISI_ACIK, YENI_UYELIK_ACIK, uyelikIsteyenYolMu } from './lib/acik-site.mjs';
import { UyelikYenileniyorSayfasi } from './components/UyelikYenileniyorSayfasi';
import { basvuruKarari, basvuruyaAcikMi } from './lib/basvuru-devam.mjs';
import { istanbulGunBaslangici } from './lib/kontrol-nabzi.mjs';
import { OgrenciProfiliOlustur } from './components/OgrenciProfiliOlustur';
import { temelBilgilerEksik } from './lib/ogrenci-temel-bilgileri.mjs';
import { MesajPenceresiKatmani } from './components/mesaj/MesajPenceresiKatmani';
import { mesajPenceresiAc, useMesajPenceresiBaglami } from './lib/mesaj-pencere-deposu';
import { CerezBandi, onRenderCerezBandiniKaldir } from './components/CerezBandi';
/*
  Yalnız TİP: `import type` derlemede siliniyor, yani bu satır
  `SosyalProfilSayfasi` parçasını ana pakete çekmiyor. Bileşenin kendisi
  aşağıda gecikmeli yükleniyor.
*/
import type { PortfolyoSatiri } from './components/sosyal/SosyalProfilSayfasi';
import {
  BildirimMerkezi,
  type BaglantiYanitSonucu,
  type IstekDurumu,
} from './components/BildirimMerkezi';
import { useBildirimler } from './lib/useBildirimler';

/*
  Panel yollari. Herkese acik sirket sayfasi (/sirket/<slug>) ile
  karismamalari icin acikca sayiliyorlar.
*/
/* "Başvur" profil ya da başvuru listesi gelene kadar bekletildiğinde. */
const MESAJ_PROFIL_YUKLENIYOR = 'Profilin yükleniyor…';
/*
  İlanın sunucudaki hâli OKUNAMADI (ağ hatası). "Artık başvuru kabul
  etmiyor" değil: ilan açık da olabilir, kapalı da; bilmediğimizi
  söylüyoruz ve kullanıcıyı düğmeye geri yolluyoruz.
*/
const MESAJ_ILAN_OKUNAMADI = 'İlanın güncel durumu okunamadı. Bağlantını kontrol edip Başvur düğmesine yeniden dokun.';

const SIRKET_PANEL_YOLLARI = ['/sirket/ilanlar', '/sirket/basvuranlar', '/sirket/adaylar', '/sirket/aday', '/sirket/profil', '/sirket/ilan', '/sirket/mesajlar'];
/*
  Fırsat listesinin adresleri — hepsi tek bileşen (OpportunitiesPage;
  gerekçesi çizildiği yerde). Burada da sayılıyor, çünkü şirket
  kabuğunun yönlendirme etkisi çizimden önce koşuyor ve aynı kümeyi
  soruyor; iki liste ayrı düşmesin.
*/
const FIRSAT_LISTE_YOLLARI = new Set([
  '/firsatlar',
  '/burslar',
  '/kyk',
  '/yurtdisi-firsatlari',
  '/yarismalar',
  '/firsat-takvimi',
  '/bana-uygun',
  '/kaydedilen-firsatlar',
]);
import { tembel } from './lib/tembel';
import { gecikmeli, parcayiGetir } from './lib/gecikmeli';
import { beklemeyeAl } from './lib/parca-bekle.mjs';
import { SayfaBekleme } from './lib/parca-hatasi';
import { useGenisEkran } from './components/sosyal/useGenisEkran';
import { oturumIziVar } from './lib/ertelenen-istemci.mjs';
import { ANASAYFA_SIRKET_BASINA_KART } from './lib/anasayfa-arama.mjs';
import { basvuruSonucMesaji, basvuruYolu } from './lib/basvuru-yolu.mjs';
import { basvuruKopyasi } from './lib/basvuru-kopyasi.mjs';
import { ayrilmaOnayi } from './lib/kaydedilmemis-degisiklik.mjs';
import { aramaTeriminiOku, aramaAdresi } from './lib/arama-url.mjs';
/*
  ARTIK GECİKMELİ — ÖN RENDER YEDEĞİ SAYESİNDE

  Bu ekranlar önce bilerek gecikmesiz tutuluyordu: /araclar, /bolum/*,
  /rehber/* ön render edilen adresler ve React kabı temizlediği için
  parça inene kadar ekran boş kalıyordu.

  `lib/onrender-yedek` o engeli kaldırdı: ön render edilen HTML React
  devreye girmeden kopyalanıyor ve parça beklenirken `Suspense` yedeği
  olarak geri çiziliyor. Ekran boşalmıyor, ama `bolumler.ts` (205 KB) ve
  rehber gövdeleri (≈310 KB) ana paketten çıkıyor.
*/
import { listingSlug, idPrefixFromSlug } from './lib/slug';
import { ilanBellegi } from './lib/ilan-ayrinti';
import { ilanNiyetiniDinle, ondenYuklemeSerbest } from './lib/ilan-bellek';
import { konfetiAt } from './lib/konfeti';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { SAYFA_GENISLIGI } from './lib/duzen';
import { basvuruBasladiBildir, cikisiDinle, sayfaBildir } from './lib/izleme.mjs';
import { PAYLASIM_SURUMU } from './lib/basvuru-durumu.mjs';
import { listeTanimi } from './lib/seo/sehir-sayfalari.mjs';
import { ELCI_YOLU, bekleyenElciKodu, elciKoduBitti, elciKoduYakala, elciKodunuUnut } from './lib/kampus-elcisi.mjs';
import { elciDavetiniKaydet } from './lib/queries/kampus-elcisi';

/*
  GECİKMELİ YÜKLEME

  Ölçüldü: uygulama kodu tek bir dosyada 770 KB (sıkıştırılmış 211 KB) ve
  ilk açılışta tamamı iniyordu. Oysa bu ekranların çoğu ilk boyamada hiç
  gerekmiyor: şirket portalı, yönetim ekranları, profil, hesaplama araçları,
  giriş penceresi.

  Ön render sayesinde metin zaten JavaScript'ten önce görünüyor. Buradaki
  kazanç sayfanın ETKİLEŞİMLİ olma süresinde — mobil bağlantıda hissedilen
  fark bu.

  Ana sayfanın ilan listesi (MatchedInternshipsView), üst çubuk, rehber ve
  bölüm sayfaları bilerek gecikmeli DEĞİL: onlar zaten ilk ekranda.
*/
/* --- Belge sayfaları: ön render edilmiş, yedeği var, parçaları ayrı --- */

/*
  ŞİRKET AĞIM SAYFASI GECİKMELİ (30 Kasım 2026): statik içe aktarma
  zinciri (SirketAgim → SirketKimlikKarti → SirketProfili →
  SirketYanSutunlari → RehberKartlari → data/rehberler) 76 rehberin
  metnini HER ziyaretçinin ana paketine sokuyordu. Sayfa yalnız şirket
  hesabında açılıyor.
*/
/*
  İLAN LİSTESİ VE VİTRİN AYRI PARÇALARDA (23 Aralık 2026): liste ekranı
  veri tablolarıyla birlikte ana paketin en büyük parçasıydı ama yalnız
  /staj-ilanlari çiziyor. İkisi de kendi adresinde HTML'den isteniyor ve
  main.tsx ilk çizimden önce bekliyor (lib/rota-parcalari): yeni bekleme yok.
*/
const vitrin = tembel(() => import('./components/anasayfa/AnaSayfaVitrini').then((m) => m.AnaSayfaVitrini));
const AnaSayfaVitrini = vitrin.Bilesen;
const ilanListesi = tembel(() => import('./components/MatchedInternshipsView').then((m) => m.MatchedInternshipsView));
const MatchedInternshipsView = ilanListesi.Bilesen;
const OpportunitiesHomeSection = gecikmeli(() =>
  import('./components/OpportunitiesHomeSection').then((m) => ({ default: m.OpportunitiesHomeSection })),
);

const AnaSayfaBolumleri = gecikmeli(() =>
  import('./components/AnaSayfaBolumleri').then((m) => ({ default: m.AnaSayfaBolumleri })),
);
const AnaSayfaIlanBaglantilari = gecikmeli(() =>
  import('./components/AnaSayfaBolumleri').then((m) => ({ default: m.AnaSayfaIlanBaglantilari })),
);
const AnaSayfaTanitim = gecikmeli(() =>
  import('./components/AnaSayfaBolumleri').then((m) => ({ default: m.AnaSayfaTanitim })),
);
const AnaSayfaAramaKutusu = gecikmeli(() =>
  import('./components/AnaSayfaArama').then((m) => ({ default: m.AnaSayfaAramaKutusu })),
);

/** İlk çizimden önce beklenecek parça; öteki adreslerde `null`. */
export function ilkRotaParcasi(yol: string): Promise<void> | null {
  const temiz = yol.replace(/\/+$/, '') || '/';
  if (temiz === '/') return vitrin.onden();
  if (temiz === '/staj-ilanlari') return ilanListesi.onden();
  return null;
}

/** Katalog ya da liste parçası gelene kadar duran iskelet. */
const IlanlarYukleniyor = () => (
  <div className="w-full space-y-4 py-10" role="status" aria-live="polite">
    <div className="h-40 rounded-3xl bg-gray-100 animate-pulse"/>
    <div className="h-28 rounded-2xl bg-gray-100 animate-pulse"/>
    <div className="h-28 rounded-2xl bg-gray-100 animate-pulse"/>
    <p className="text-center text-xs text-gray-500">
      İlanlar yükleniyor…
    </p>
  </div>
);
const SirketAgim = gecikmeli(() =>
  import('./sirket/SirketAgim').then((m) => ({ default: m.SirketAgim }))
);
const GuideHub = gecikmeli(() =>
  import('./components/GuidePages').then((m) => ({ default: m.GuideHub }))
);
const GuidePage = gecikmeli(() =>
  import('./components/GuidePages').then((m) => ({ default: m.GuidePage }))
);
/*
  Bölüm rehberleri TEK parçada değil: `BolumPage` kendi içinde
  `src/data/bolumler.ts` kaydını gecikmeli okuyor, böylece /bolum/<slug>
  yalnız kendi içeriğini indiriyor.
*/
const BolumHub = gecikmeli(() =>
  import('./components/BolumPages').then((m) => ({ default: m.BolumHub }))
);
const BolumPage = gecikmeli(() =>
  import('./components/BolumPages').then((m) => ({ default: m.BolumPage }))
);
const EmployerGuide = gecikmeli(() =>
  import('./components/EmployerGuide').then((m) => ({ default: m.EmployerGuide }))
);
const AracHub = gecikmeli(() =>
  import('./components/Araclar').then((m) => ({ default: m.AracHub }))
);
const NetHesaplama = gecikmeli(() =>
  import('./components/Araclar').then((m) => ({ default: m.NetHesaplama }))
);
const SiralamaTahmini = gecikmeli(() =>
  import('./components/Araclar').then((m) => ({ default: m.SiralamaTahmini }))
);
const StajUcretiHesaplama = gecikmeli(() =>
  import('./components/Araclar').then((m) => ({ default: m.StajUcretiHesaplama }))
);
const StajGunuHesaplama = gecikmeli(() =>
  import('./components/Araclar').then((m) => ({ default: m.StajGunuHesaplama }))
);

/* --- Rota ve pencere gövdeleri: yalnız açıldıklarında iniyorlar --- */

const LegalPage = gecikmeli(() =>
  import('./components/LegalPage').then((m) => ({ default: m.LegalPage }))
);
/*
  İLAN SAYFASI PARÇASI ÖNDEN İNİYOR (23 Aralık 2026, lib/ilan-bellek)

  Parça inmişse `lazy`ye SENKRON çözülen bir söz veriliyor: gerçek bir Promise,
  parça elde olsa bile sayfayı bir kez askıya alıp ekranı boşaltıyor.
*/
type IlanParcasi = { default: typeof import('./components/ListingPage').ListingPage };
let ilanParcasi: IlanParcasi | null = null;
const ListingPage = React.lazy(() =>
  ilanParcasi
    ? ({ then: (coz: (m: IlanParcasi) => void) => coz(ilanParcasi!) } as unknown as Promise<IlanParcasi>)
    : parcayiGetir(() => import('./components/ListingPage').then((m) => ({ default: m.ListingPage })))
);
async function ilanParcasiniOndenIndir(): Promise<void> {
  if (ilanParcasi || !ondenYuklemeSerbest()) return;
  /*
    ÖNDEN İNDİRME DÜŞERSE SAYFA YENİLENMİYOR: kullanıcının henüz istemediği
    bir parça için ekranı elinden almak olurdu (index.html işarete bakıyor).
    Karta basınca olağan yol: `lazy` bekleyerek yeniden deniyor.
  */
  try {
    const m = await import('./components/ListingPage');
    if (m?.ListingPage) ilanParcasi = { default: m.ListingPage };
  } catch (hata) {
    beklemeyeAl(hata);
  }
}
const BasvuruSablonu = gecikmeli(() =>
  import('./components/BasvuruSablonu').then((m) => ({ default: m.BasvuruSablonu }))
);
const SifreYenile = gecikmeli(() =>
  import('./components/SifreYenile').then((m) => ({ default: m.SifreYenile }))
);
const OgrenciTemelBilgileri = gecikmeli(() =>
  import('./components/OgrenciTemelBilgileri').then((m) => ({ default: m.OgrenciTemelBilgileri }))
);
const ProfilTamamla = gecikmeli(() =>
  import('./components/ProfilTamamla').then((m) => ({ default: m.ProfilTamamla }))
);
/*
  /staj-ilanlari GECİKMELİ YÜKLENİYOR

  Sayfa bölüm listesini çiziyor ve `src/data/bolumler.ts` 195 KB kaynak.
  Doğrudan içe aktarılınca ana paket 440 -> 629 KB oldu (ölçüldü): bu
  sayfayı hiç açmayan ziyaretçinin de indirdiği 190 KB. Bölüm ve rehber
  sayfaları da aynı sebeple gecikmeli.
*/
const StajIlanlariIcerik = gecikmeli(() =>
  import('./components/StajIlanlariIcerik').then((m) => ({ default: m.StajIlanlariIcerik }))
);
/* Açık ilanların sayfalı tam listesi (/staj-ilanlari/sayfa/<n>) — bkz. lib/seo/ilan-arsivi.mjs. */
const YazStajiIlanlari = gecikmeli(() =>
  import('./components/YazStajiIlanlari').then((m) => ({ default: m.YazStajiIlanlari }))
);
const SehirIlanlari = gecikmeli(() =>
  import('./components/SehirIlanlari').then((m) => ({ default: m.SehirIlanlari }))
);
const StajIlanlariArsivi = gecikmeli(() =>
  import('./components/StajIlanlariArsivi').then((m) => ({ default: m.StajIlanlariArsivi }))
);

const SosyalProfilSayfasi = gecikmeli(() =>
  import('./components/sosyal/SosyalProfilSayfasi').then((m) => ({ default: m.SosyalProfilSayfasi }))
);
const KuluplerimSayfasi = gecikmeli(() =>
  import('./components/sosyal/KuluplerimSayfasi').then((m) => ({ default: m.KuluplerimSayfasi }))
);
const TopluluklarSayfasi = gecikmeli(() =>
  import('./components/sosyal/TopluluklarSayfasi').then((m) => ({ default: m.TopluluklarSayfasi }))
);
const AgimSayfasi = gecikmeli(() =>
  import('./components/sosyal/AgimSayfasi').then((m) => ({ default: m.AgimSayfasi }))
);
const PaylasimSayfasi = gecikmeli(() =>
  import('./components/sosyal/PaylasimSayfasi').then((m) => ({ default: m.PaylasimSayfasi }))
);
const BaglantilarSayfasi = gecikmeli(() =>
  import('./components/sosyal/BaglantilarSayfasi').then((m) => ({ default: m.BaglantilarSayfasi }))
);
const MesajlarSayfasi = gecikmeli(() =>
  import('./components/mesaj/MesajlarSayfasi').then((m) => ({ default: m.MesajlarSayfasi }))
);
const TakipEttiklerimSayfasi = gecikmeli(() =>
  import('./components/sosyal/TakipEttiklerimSayfasi').then((m) => ({
    default: m.TakipEttiklerimSayfasi,
  }))
);
/*
  Kampüsüm sayfası GECİKMELİ: panel burs listesini ve kampüs sorgusunu
  çekiyor; sayfayı hiç açmayan ziyaretçinin indirmesi gerekmiyor.
*/
const KampusumSayfasi = gecikmeli(() =>
  import('./components/kampus/KampusumSayfasi').then((m) => ({ default: m.KampusumSayfasi }))
);
const BolumTalepleri = gecikmeli(() =>
  import('./components/yonetim/BolumTalepleri').then((m) => ({ default: m.BolumTalepleri }))
);
const StajProgramlariSayfasi = gecikmeli(() =>
  import('./components/StajProgramlari').then((m) => ({ default: m.StajProgramlariSayfasi }))
);
const IsverenBaslangic = gecikmeli(() =>
  import('./components/IsverenBaslangic').then((m) => ({ default: m.IsverenBaslangic }))
);
const IsverenGirisi = gecikmeli(() =>
  import('./components/IsverenGirisi').then((m) => ({ default: m.IsverenGirisi }))
);
const SirketPaneli = gecikmeli(() =>
  import('./sirket/SirketPaneli').then((m) => ({ default: m.SirketPaneli }))
);
const DunyaGecisi = gecikmeli(() =>
  import('./sirket/DunyaGecisi').then((m) => ({ default: m.DunyaGecisi }))
);
const KariyerMerkezleriSayfasi = gecikmeli(() =>
  import('./components/KariyerMerkezleri').then((m) => ({ default: m.KariyerMerkezleriSayfasi }))
);
/* Gömülebilir staj günü hesaplayıcı (28 Kasım 2026) — üst çubuksuz, başka sitelerin <iframe>'i için. */
const GomuluStajGunu = gecikmeli(() =>
  import('./components/GomuluStajGunu').then((m) => ({ default: m.GomuluStajGunu }))
);
/* Gömülebilir staj ilanları (27 Aralık 2026) — üst çubuksuz, kariyer merkezlerinin <iframe>'i için. */
const GomuluStajIlanlari = gecikmeli(() =>
  import('./components/GomuluStajIlanlari').then((m) => ({ default: m.GomuluStajIlanlari }))
);
/* Staj ilanları raporu (28 Kasım 2026) — canlı istatistik, lib/staj-raporu. */
const BasvuruTakvimiSayfasi = gecikmeli(() =>
  import('./components/BasvuruTakvimi').then((m) => ({ default: m.BasvuruTakvimiSayfasi }))
);
/* Staj belgeleri şablonları (27 Aralık 2026) — data/staj-belgeleri.json, lib/staj-belgeleri. */
const StajBelgeleriSayfasi = gecikmeli(() =>
  import('./components/StajBelgeleri').then((m) => ({ default: m.StajBelgeleriSayfasi }))
);
/* Kampüs elçileri (28 Aralık 2026) — lib/kampus-elcisi, migrations/20270409010000. */
const KampusElcisiSayfasi = gecikmeli(() =>
  import('./components/KampusElcisi').then((m) => ({ default: m.KampusElcisiSayfasi }))
);
const KampusElcileriYonetim = gecikmeli(() =>
  import('./components/yonetim/KampusElcileri').then((m) => ({ default: m.KampusElcileri }))
);
/* Üniversite staj rehberleri (27 Aralık 2026) — data/universite-stajlari.json, lib/universite-staj. */
const UniversiteStajListesiSayfasi = gecikmeli(() =>
  import('./components/UniversiteStaj').then((m) => ({ default: m.UniversiteStajListesiSayfasi }))
);
const UniversiteStajSayfasi = gecikmeli(() =>
  import('./components/UniversiteStaj').then((m) => ({ default: m.UniversiteStajSayfasi }))
);
/* 2027 staj sezonu raporu (26 Aralık 2026) — dondurulmuş veri, lib/staj-sezonu. */
const StajSezonuRaporuSayfasi = gecikmeli(() =>
  import('./components/StajSezonuRaporu').then((m) => ({ default: m.StajSezonuRaporuSayfasi }))
);
const StajRaporuSayfasi = gecikmeli(() =>
  import('./components/StajRaporu').then((m) => ({ default: m.StajRaporuSayfasi }))
);
const OpportunitiesPage = gecikmeli(() =>
  import('./components/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage }))
);
const BurslarKesfetPage = gecikmeli(() =>
  import('./components/BurslarKesfetPage').then((m) => ({ default: m.BurslarKesfetPage }))
);
const IsverenLanding = gecikmeli(() =>
  import('./components/IsverenLanding').then((m) => ({ default: m.IsverenLanding }))
);
const OpportunityDetailPage = gecikmeli(() =>
  import('./components/OpportunityDetailPage').then((m) => ({ default: m.OpportunityDetailPage }))
);
const AdminOpportunitiesView = gecikmeli(() =>
  import('./components/AdminOpportunitiesView').then((m) => ({ default: m.AdminOpportunitiesView }))
);
const AdminOpportunityCreate = gecikmeli(() =>
  import('./components/AdminOpportunitiesView').then((m) => ({ default: m.AdminOpportunityCreate }))
);
const BursDogrulamaMasasi = gecikmeli(() =>
  import('./components/BursDogrulamaMasasi').then((m) => ({ default: m.BursDogrulamaMasasi }))
);
const AdminInstagramView = gecikmeli(() =>
  import('./components/AdminInstagramView').then((m) => ({ default: m.AdminInstagramView }))
);
const AdminDiscoverForm = gecikmeli(() =>
  import('./components/AdminDiscoverView').then((m) => ({ default: m.AdminDiscoverForm }))
);
const AdminDiscoverView = gecikmeli(() =>
  import('./components/AdminDiscoverView').then((m) => ({ default: m.AdminDiscoverView }))
);
const InternshipDetailModal = gecikmeli(() =>
  import('./components/InternshipDetailModal').then((m) => ({ default: m.InternshipDetailModal }))
);
const ApplyDialog = gecikmeli(() =>
  import('./components/ApplyDialog').then((m) => ({ default: m.ApplyDialog }))
);
const HesapSilmePenceresi = gecikmeli(() =>
  import('./components/HesapSilmePenceresi').then((m) => ({ default: m.HesapSilmePenceresi }))
);

const StudentProfileView = gecikmeli(() =>
  import('./components/StudentProfileView').then((m) => ({ default: m.StudentProfileView }))
);
const CompanyPortalView = gecikmeli(() =>
  import('./components/CompanyPortalView').then((m) => ({ default: m.CompanyPortalView }))
);
const SkillQuizzesView = gecikmeli(() =>
  import('./components/SkillQuizzesView').then((m) => ({ default: m.SkillQuizzesView }))
);
const EpostaTercihAnahtari = gecikmeli(() =>
  import('./sirket/EpostaTercihleri').then((m) => ({ default: m.EpostaTercihAnahtari }))
);
const EslesmeEpostasiAnahtari = gecikmeli(() =>
  import('./components/EslesmeEpostasiAnahtari').then((m) => ({ default: m.EslesmeEpostasiAnahtari }))
);
const KayitliAramalar = gecikmeli(() =>
  import('./components/KayitliAramalar').then((m) => ({ default: m.KayitliAramalar }))
);
const EngellediklerimSayfasi = gecikmeli(() =>
  import('./components/sosyal/EngellediklerimSayfasi').then((m) => ({ default: m.EngellediklerimSayfasi }))
);
const KisiselTakipListesi = gecikmeli(() =>
  import('./components/KisiselTakipListesi').then((m) => ({ default: m.KisiselTakipListesi }))
);
const ApplicationsTrackerView = gecikmeli(() =>
  import('./components/ApplicationsTrackerView').then((m) => ({
    default: m.ApplicationsTrackerView,
  }))
);
const SkillAssessmentModal = gecikmeli(() =>
  import('./components/SkillAssessmentModal').then((m) => ({ default: m.SkillAssessmentModal }))
);
const AuthModal = gecikmeli(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const CvOlusturucu = gecikmeli(() =>
  import('./components/CvOlusturucu').then((m) => ({ default: m.CvOlusturucu }))
);
const CvPage = gecikmeli(() =>
  import('./components/CvPage').then((m) => ({ default: m.CvPage }))
);
const CompanyPage = gecikmeli(() =>
  import('./components/CompanyPage').then((m) => ({ default: m.CompanyPage }))
);
const AdminClaimsView = gecikmeli(() =>
  import('./components/AdminClaimsView').then((m) => ({ default: m.AdminClaimsView }))
);
const AdminListingsQueue = gecikmeli(() =>
  import('./components/AdminListingsQueue').then((m) => ({ default: m.AdminListingsQueue }))
);
const AdminIlanBildirimleri = gecikmeli(() =>
  import('./components/AdminIlanBildirimleri').then((m) => ({ default: m.AdminIlanBildirimleri }))
);
/*
  YÖNETİM PANELİ — kendi kabuğu, kendi sayfaları.

  `AdminDashboard` duruyor ve özet kartlarının kaynağı hâlâ o veri
  (`fetchAdminOzet`); panel onu kendi Özet sayfasında kullanıyor.
  Eski bileşen kaldırılmadı: `/yonetim/talepler` gibi mevcut adresler
  ona bağlı ve tek seferde hepsini taşımak, çalışan ekranları aynı
  anda riske atmak olurdu.
*/
const YonetimPaneli = gecikmeli(() =>
  import('./components/yonetim/YonetimPaneli').then((m) => ({ default: m.YonetimPaneli }))
);
/* Eski yönetim ekranlarını (Keşfet, bölüm, fırsat, Instagram) panel kabuğunda sarar. */
const YonetimSarmal = gecikmeli(() =>
  import('./components/yonetim/YonetimPaneli').then((m) => ({ default: m.YonetimSarmal }))
);

const AdminDashboard = gecikmeli(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

const AdminRouteGate: React.FC<{ authenticated: boolean; isAdmin: boolean; onLogin: () => void; children: React.ReactNode }> = ({ authenticated, isAdmin, onLogin, children }) => {
  React.useEffect(() => { if (!authenticated) onLogin(); }, [authenticated, onLogin]);
  if (!authenticated) return <main className="min-h-screen grid place-items-center p-6"><p className="rounded-2xl border bg-white p-6 text-center">Yönetim paneli için giriş yapmanız gerekiyor.</p></main>;
  if (!isAdmin) return <main className="min-h-screen grid place-items-center p-6"><p className="rounded-2xl border bg-white p-6 text-center">403 — Bu alan yalnızca yöneticilere açıktır.</p></main>;
  return <>{children}</>;
};

/**
 * Adres bulunamadı sayfası.
 *
 * İki iş yapıyor: kullanıcıya çıkış yolu gösteriyor ve tarayıcıya bu adresi
 * dizine almamasını söylüyor. `noindex` etiketi bileşen ekrandayken ekleniyor,
 * ayrılırken kaldırılıyor — kalıcı bırakılsaydı uygulama içinde bu sayfadan
 * geçen bir kullanıcı sonraki gerçek sayfayı da dizin dışı bırakırdı.
 */
const BulunamadiSayfasi: React.FC<{
  yol: string;
  ustCubuk: React.ReactNode;
  onNavigate: (p: string) => void;
}> = ({ yol, ustCubuk, onNavigate }) => {
  React.useEffect(() => {
    const eskiBaslik = document.title;
    document.title = 'Sayfa bulunamadı | StajımVar';

    const etiket = document.createElement('meta');
    etiket.name = 'robots';
    etiket.content = 'noindex, follow';
    document.head.appendChild(etiket);

    return () => {
      document.title = eskiBaslik;
      etiket.remove();
    };
  }, []);

  const yollar: [string, string][] = [
    ['/', 'Staj ilanları'],
    ['/rehber', 'Staj rehberi'],
    ['/bolumler', 'Bölüme göre staj'],
    ['/staj-programlari', 'Büyük işverenlerde staj'],
    ['/universite-kariyer-merkezleri', 'Üniversite kariyer merkezleri'],
    UYE_GIRISI_ACIK ? ['/isveren/ilan-ver', 'Şirketini sahiplen, ilan gir'] : ['/isveren', 'Ücretsiz ilan ver'],
    ['/araclar', 'Hesaplama araçları'],
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FAFB]">
      {ustCubuk}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-16 pb-[calc(120px+env(safe-area-inset-bottom))] lg:pb-16 space-y-6">
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
            Bu sayfa bulunamadı
          </h1>
          <p className="text-gray-600 leading-relaxed">
            Aradığın adres yok ya da taşınmış olabilir. Adres:{' '}
            <span className="font-mono text-sm text-gray-500 break-all">{yol}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {yollar.map(([y, etiket]) => (
            <a
              key={y}
              href={y}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(y);
              }}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 bg-white border border-gray-200 hover:border-gray-300 cursor-pointer"
            >
              {etiket}
            </a>
          ))}
        </div>
        <p className="text-sm text-gray-500 leading-relaxed">
          Kırık bir bağlantı bulduysan{' '}
          <a
            href="/iletisim"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/iletisim');
            }}
            className="text-blue-600 hover:underline font-semibold"
          >
            iletişim sayfasından
          </a>{' '}
          bize yazabilirsin.
        </p>
      </main>
    </div>
  );
};

/**
 * "Yok" cevabı yalnız belirteç bu kişinin ise geçerli: başka hesabın
 * belirteciyle RLS var olan satırı da gizliyor.
 */
async function ogrenciProfiliniOku(kimlik: string): Promise<StudentProfile | null | 'baska-oturum'> {
  const profil = await fetchStudentProfile(kimlik);
  return profil || (await oturumGuncelMi(kimlik)) ? profil : 'baska-oturum';
}

/**
 * HESAP DEĞİŞİNCE UYGULAMA BAŞTAN KURULUYOR (26 Aralık 2026)
 *
 * A açıkken B'nin oturumu gelirse (onay bağlantısı, öteki sekme) A'nın profili,
 * başvuruları, bildirimleri ve sayfaların kendi durumu ekranda kalıyordu. Tek
 * tek temizlemek yerine `key` değişiyor: hiçbir ekran eski hesabı taşımıyor.
 * Giriş ve çıkış baştan kurdurmuyor; onların akışı (dönüş yolu, mesaj) sürüyor.
 */
export default function App() {
  const [kurulum, setKurulum] = useState<{ no: number; oturum: AuthResult | null }>({ no: 0, oturum: null });
  /* Anahtar kimlik değil sayaç: araya çıkış girip aynı hesaba dönülünce kimlik değişmemiş görünürdü. */
  return (
    <>
      <Uygulama
        key={kurulum.no}
        ilkOturum={kurulum.oturum}
        onHesapDegisti={(oturum) => setKurulum((k) => ({ no: k.no + 1, oturum }))}
      />
      {/* Kabuğun kardeşi: adres değişince sohbet pencereleri sökülmesin. */}
      <MesajPenceresiKatmani />
    </>
  );
}

/** Hesap menüsünden açılan, adresi olmayan ekranın geçmiş kaydındaki izi. */
type HesapEkrani = 'aktivite' | 'kaydedilenler' | null;
const hesapEkraniOku = (): HesapEkrani => {
  const ekran = typeof window === 'undefined' ? null : window.history.state?.hesapEkrani;
  return ekran === 'aktivite' || ekran === 'kaydedilenler' ? ekran : null;
};

function Uygulama({
  ilkOturum,
  onHesapDegisti,
}: {
  ilkOturum: AuthResult | null;
  onHesapDegisti: (yeni: AuthResult) => void;
}) {
  /**
   * Yasal sayfalar için hafif yol tabanlı geçiş. Uygulama tek sayfa olduğu için
   * tam bir router eklemek yerine yalnızca bu üç yol ayrıştırılıyor; Cloudflare
   * Pages tarafında public/_redirects ile bilinmeyen yollar index.html'e düşüyor.
   */
  const [path, setPath] = React.useState<string>(
    typeof window === 'undefined' ? '/' : window.location.pathname
  );
  /* Aynı sayfada yalnız sorgusu değişen adres (/agim?kulup=…) de çizimi yenilesin. */
  const [sorgu, setSorgu] = React.useState<string>(() => (typeof window === 'undefined' ? '' : window.location.search));

  const hesapEkrani = React.useRef<HesapEkrani>(hesapEkraniOku());

  React.useEffect(() => {
    const onPop = () => {
      setPath(window.location.pathname);
      setSorgu(window.location.search);
      /*
        Hesap menüsünün "Aktivite" ve "Kaydedilenler" ekranları adreste değil
        sekme durumunda yaşıyor; geçmiş kaydındaki iz olmadan geri tuşu aynı
        ekranda kalıyor, ileri tuşu yanlış ekranı açıyordu.
      */
      const ekran = hesapEkraniOku();
      const onceki = hesapEkrani.current;
      hesapEkrani.current = ekran;
      if (ekran === 'aktivite') {
        setActiveTab('applications');
        setActiveSubTab('all');
      } else if (ekran === 'kaydedilenler') {
        setActiveTab('internships');
        setActiveSubTab('kaydettiklerim');
      } else if (onceki) {
        setActiveTab('internships');
        setActiveSubTab('all');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /*
    İLK HTML'DEKİ ÇEREZ BANDI (index.html, 20 Aralık 2026)

    Bandı çizen sayfalarda CerezBandi onu kendi bandıyla aynı karede
    kaldırıyor. Bu satır bandı çizmeyen ekranlar için: uygulama açıldıktan
    sonra JavaScript'siz kopya ekranda kalmasın.
  */
  React.useEffect(() => {
    onRenderCerezBandiniKaldir();
  }, []);

  /*
    ESKİ ADRES: /ilanlar  ->  /staj-ilanlari

    Önce ana sayfaya gidiyordu: /ilanlar diye bir sayfa yoktu ve liste
    ana sayfadaydı. Artık ilan aramanın KENDİ sayfası var
    (`/staj-ilanlari`) ve eski adresin doğru karşılığı orası — ana sayfa
    değil. Sunucu tarafındaki kalıcı yönlendirme public/_redirects'te;
    burası uygulama içinden (geri tuşu, eski bağlantı) o yola düşen
    durumu karşılıyor.
  */
  React.useEffect(() => {
    if (path.replace(/\/+$/, '') === '/ilanlar') {
      window.history.replaceState({}, '', `/staj-ilanlari${window.location.search}`);
      setPath('/staj-ilanlari');
    }
  }, [path]);

  /*
    `degistir`: geçmişe YENİ kayıt eklemeden adresi değiştiriyor.

    Kanonik adrese yönlendiren sayfalar için gerekiyor. /profil kendi
    /profil/<kullaniciadi> adresine gidiyor; bu push edilseydi geri tuşu
    kullanıcıyı yeniden yönlendirilecek adrese düşürür ve geri tuşu hiç
    çalışmaz hâle gelirdi. Aynı kalıp /ilanlar düzeltmesinde de var
    (yukarıda, replaceState ile).
  */
  const navigate = (to: string, secenek?: { degistir?: boolean }) => {
    /*
      GENİŞ EKRANDA SOHBET PENCEREDE (28 Aralık 2026): profildeki, aday
      listesindeki ve bildirimdeki "Mesaj" hep `/mesajlar/<ad>` adresine
      geliyor; karar tek yerde. Sayfa değişmediği için kaydedilmemiş
      değişiklik de sorulmuyor.
    */
    if (!secenek?.degistir && mesajPenceresiAc(to)) return;
    /*
      KAYDEDİLMEMİŞ DEĞİŞİKLİK (6 Ekim 2026): "Profilini düzenle" ekranında
      yazılmış ama kaydedilmemiş bilgi varsa geçişten önce soruluyor;
      yönlendirmeler (`degistir`) kullanıcı eylemi olmadığı için sorulmuyor.
    */
    if (!secenek?.degistir && !ayrilmaOnayi()) return;
    if (secenek?.degistir) window.history.replaceState({}, '', to);
    else {
      /*
        "İlanlara dön" için: ilan listesinden kaç adım uzaktayız. Yeni bir
        liste açmak yerine geçmişteki listeye dönülüyor; süzgeçler o
        kayıtta duruyor (lib/suzgec-donusu).
      */
      const onceki = window.history.state?.listeAdimi ?? 0;
      const listede = /^\/(staj-ilanlari\/?)?$/.test(window.location.pathname);
      const listeAdimi = !to.startsWith('/ilan/') ? 0 : listede ? 1 : onceki > 0 ? onceki + 1 : 0;
      window.history.pushState(listeAdimi > 0 ? { listeAdimi } : {}, '', to);
    }
    /*
      Adres çubuğuna tamamı yazılıyor ama rota durumuna YALNIZCA yol
      konuyor. Sorgu dizesi de duruma girseydi "/firsatlar?q=yazılım"
      hiçbir rotayla eşleşmez ve sayfa bulunamadı ekranına düşerdi;
      sayfalar sorguyu zaten window.location.search üzerinden okuyor.
    */
    setPath(to.split('?')[0].split('#')[0] || '/');
    setSorgu(window.location.search);
    window.scrollTo(0, 0);
  };

  /*
    /kesfet KAPANDI (11 Eylül 2026)

    Bölüm arşive alındı (göç 20260926120000): 163 kaydın hiçbiri kariyer
    etkinliği değildi, Fırsatlar'a taşınacak satır yoktu. Sunucu tarafı
    301 public/_redirects'te; burası uygulama İÇİNDEN o adrese düşen
    durumu karşılıyor — geri tuşu, eski bir bağlantı, /kesfet/<slug>.
    `degistir`: yönlendirilen adres geçmişe girmesin, geri tuşu döngüye
    düşmesin (/ilanlar düzeltmesiyle aynı gerekçe).
  */
  React.useEffect(() => {
    if (/^\/kesfet(\/|$)/.test(path)) navigate('/firsatlar', { degistir: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  /**
   * İlan araması.
   *
   * Durum burada, çünkü kutu iki yerde çiziliyor: geniş ekranda üst çubukta
   * (Header), mobilde ilan listesinin başında. İkisi de aynı değeri yazıp
   * okuyor. Bölüm sayfalarındaki "ilanlara bak" düğmesi de buraya yazıyor.
   *
   * Terim adres çubuğunda `?q=` olarak tutuluyor: `stajimvar.com/?q=yazılım`
   * bağlantısını açan kişi aramanın uygulanmış hâlini görüyor, sayfa
   * yenilendiğinde terim kaybolmuyor ve arama paylaşılabiliyor. Yazarken
   * `replaceState` kullanılıyor — her harf için geçmişe kayıt düşmesi geri
   * tuşunu kullanılamaz hale getirirdi.
   */
  /* Şirket kabuğunun üst çubuk araması: Başvurular sayfasındaki aday süzgeciyle aynı terim. */
  const [sirketAramasi, setSirketAramasi] = React.useState('');
  const [aramaTerimi, setAramaTerimi] = React.useState(() =>
    typeof window === 'undefined' ? '' : aramaTeriminiOku(window.location.search)
  );

  React.useEffect(() => {
    const yeniAdres = aramaAdresi(window.location.pathname, window.location.search, aramaTerimi);
    if (yeniAdres !== window.location.pathname + window.location.search) {
      /* Durum korunuyor: ilan listesinin süzgeçleri bu kayıtta. */
      window.history.replaceState(window.history.state, '', ayniKokenAdresi(yeniAdres));
    }
  }, [aramaTerimi]);

  /* Kendi başlığı olmayan ekranlar: önceki sayfanın sekme başlığı kalıyordu. */
  const ekranBasligi = sekmeBasligi(path);
  React.useEffect(() => {
    if (!ekranBasligi) return;
    const eskiBaslik = document.title;
    document.title = ekranBasligi;
    return () => {
      document.title = eskiBaslik;
    };
  }, [ekranBasligi]);

  const goHome = () => navigate('/');

  /** Bolum sayfasindan ilan listesine gecis. */
  const bolumdenAra = (terim: string) => {
    setAramaTerimi(terim);
    navigate('/');
  };

  // Global State
  /** Supabase oturumu. null = ziyaretçi. */
  const [session, setSession] = useState<AuthResult | null>(ilkOturum);
  const [sessionReady, setSessionReady] = useState(Boolean(ilkOturum));

  /*
    KAMPÜS ELÇİSİ DAVETİ (28 Aralık 2026): ?elci=KOD hangi sayfada gelirse
    gelsin 30 gün tarayıcıda tutuluyor; öğrenci oturumu açılınca bir kez
    sunucuya bildiriliyor. Sayıp saymamaya sunucu karar veriyor (yeni
    hesap mı, elçinin kendisi mi). Ağ hatasında kod tutuluyor.
  */
  React.useEffect(() => {
    try {
      elciKoduYakala(window.location.search, window.localStorage);
    } catch {
      /* depo kapalı olabilir */
    }
  }, []);
  React.useEffect(() => {
    if (session?.role !== 'student') return;
    let depo: Storage | null = null;
    try {
      depo = window.localStorage;
    } catch {
      return;
    }
    const kod = bekleyenElciKodu(depo);
    if (!kod) return;
    elciDavetiniKaydet(kod)
      .then((sonuc) => {
        if (elciKoduBitti(sonuc)) elciKodunuUnut(depo);
      })
      .catch(() => {
        /* bir sonraki oturumda yeniden denenir */
      });
  }, [session?.userId, session?.role]);
  /** Giriş yapmış öğrencinin gerçek profili. */
  const [student, setStudent] = useState<StudentProfile | null>(null);
  /*
    PROFİLİN DURUMU — `student` TEK BAŞINA YETMİYOR

    `student === null` üç ayrı şey demekti: henüz yükleniyor, satır yok,
    okuma hata verdi. "Başvur" bu üçünü ayıramadığı için profil daha
    yüklenirken oturumu açık kişiye KAYIT penceresi açıyordu. Sonuç
    hangi kullanıcı için alındıysa onunla birlikte tutuluyor
    (`basvurularYuklenen` ile aynı kalıp): eski oturumun geç dönen
    yanıtı yeni oturumun durumu sayılmıyor. Kayıt yoksa ya da başka
    kullanıcıya aitse durum "yükleniyor".
  */
  const [profilYuklenen, setProfilYuklenen] = useState<{
    kullanici: string;
    durum: 'hazir' | 'yok' | 'hata';
  } | null>(null);
  const profilDurumu: 'yukleniyor' | 'hazir' | 'yok' | 'hata' =
    session && profilYuklenen?.kullanici === session.userId ? profilYuklenen.durum : 'yukleniyor';
  /*
    PROFİL FOTOĞRAFI TEK KAYNAKTAN — İKİ SÜTUN, TEK OKUMA

    `/cv` ekranı aynı fotoğrafı iki yerde gösteriyor: solda kimlik kartı,
    sağda sosyal portfolyo paneli. Tek kaynak `social_profiles.avatar_path`
    ve o satırı zaten sağdaki panel okuyor. Sol sütun kendi sorgusunu
    atsaydı aynı satır aynı ekranda iki kez okunur, ikisi ayrı zamanlarda
    tazelenir ve yeni yüklenen fotoğraf solda eski kalırdı.

    `undefined` = HENÜZ OKUNMADI; `null` = fotoğraf yok. İkisi ayrı,
    çünkü kimlik kartı bilinmeyen durumda eski `avatar_url` yedeğine
    düşüyor, "yok" durumunda ise baş harfleri çiziyor.

    ARTIK YALNIZ `/cv` DEĞİL, HER SAYFADA

    Değer önce yalnız `/cv` açıkken doluyordu ve üst çubuk
    `student.avatarUrl` okuyordu — yani ESKİ alan (`profiles.avatar_url`).
    Sonuç: fotoğrafını sosyal profilden yüklemiş kullanıcı solda
    fotoğrafını, sağ üstteki hesap alanında baş harflerini görüyordu
    (ölçüldü: @stajimvar'da `avatar_url` null, `avatar_path` dolu).

    Yol artık oturum açılır açılmaz bir kez okunuyor ve üst çubuğa prop
    olarak iniyor. `/cv` açıldığında `onAvatarYolu` aynı durumu
    tazeliyor, yani fotoğraf değiştirilince üst çubuk da hemen
    güncelleniyor — ikinci bir istek gerekmiyor.
  */
  const [sosyalAvatarYolu, setSosyalAvatarYolu] = useState<string | null | undefined>(undefined);
  /*
    Paylaşım ön koşulu (`sosyalPaylasabilir`) da bu okumadan üst çubuğa
    iniyordu; üst çubuktaki fotoğraf simgesi kullanıcı isteğiyle kalkınca
    (25 Eylül 2026) okuyanı kalmadı ve durum silindi. `/cv`deki paylaşma
    düğmesi ön koşulu kendi profil okumasından alıyor.
  */
  React.useEffect(() => {
    const kimlik = session?.userId ?? null;
    if (!kimlik) {
      setSosyalAvatarYolu(undefined);
      return;
    }
    let iptal = false;
    void kendiSosyalProfiliGetir(kimlik)
      .then((profil) => {
        if (iptal) return;
        setSosyalAvatarYolu(profil?.avatarYolu ?? null);
      })
      .catch(() => {
        /* Yol alınamadı: baş harfler kalıyor, ekran bozulmuyor. */
        if (!iptal) setSosyalAvatarYolu(null);
      });
    return () => {
      iptal = true;
    };
  }, [session?.userId]);
  /*
    PORTFOLYO SATIRI DA AYNI YOLDAN: sayaçlar, "Paylaş" ve dişli menüsü
    sol sütundaki kimlik kartında çiziliyor ama verisi ve eylemleri sağ
    sütundaki panelden geliyor. `undefined` = henüz okunmadı, `null` =
    satır gelmedi ya da sahibi değil (kart ne sayı ne eylem çiziyor).
    Yalnız `/cv`nin portfolyo kipi yazıyor; düzenleme kipi dokunmuyor.
  */
  const [sosyalPortfolyoSatiri, setSosyalPortfolyoSatiri] = useState<
    PortfolyoSatiri | null | undefined
  >(undefined);
  const globalListings = useGlobalListingPreferences(student?.preferredJobCountries ?? []);
  /* Karttaki ilan, sayfasının ilk çizimine veriliyor (lib/ilan-bellek). */
  const katalogIlanlari = globalListings.page?.listings;
  React.useEffect(() => {
    if (katalogIlanlari) ilanBellegi.onBilgiYaz(katalogIlanlari);
  }, [katalogIlanlari]);
  React.useEffect(() => {
    const birak = ilanNiyetiniDinle({
      kok: document,
      onekBul: idPrefixFromSlug,
      getir: (onek) => {
        void ilanParcasiniOndenIndir();
        return ilanBellegi.ayrinti(onek);
      },
    });
    /* Sayfanın kendi yükü bitsin diye boş an bekleniyor; Safari'de requestIdleCallback yok. */
    const bosta = typeof window.requestIdleCallback === 'function';
    /* İlan listesi de: ana sayfadan /staj-ilanlari'na geçiş ana pakettekiyken olduğu gibi beklemesiz. */
    const indir = () => {
      void ilanParcasiniOndenIndir();
      if (ondenYuklemeSerbest()) void ilanListesi.sessizce();
    };
    const k = bosta
      ? window.requestIdleCallback(indir, { timeout: 4000 })
      : window.setTimeout(indir, 2000);
    return () => {
      birak();
      if (bosta) window.cancelIdleCallback(k);
      else window.clearTimeout(k);
    };
  }, []);
  /* Geniş ekranda "/" dinamik vitrin; telefonda ilan akışı (bkz. AnaSayfaVitrini). */
  const genisEkran = useGenisEkran();
  /*
    BÜTÜN İLANLARIN LİSTESİ — YALNIZ OTURUM VARKEN

    Bu liste ekrandaki ilan listesi DEĞİL: onu `globalListings` ülkeye
    göre getiriyor. Buradaki liste üç yerde kullanılıyor ve üçü de
    oturum istiyor — "Başvurularım" (başvurunun hangi ilana ait olduğu),
    şirket paneli ve girişten sonra kaldığı yerden devam eden başvuru
    niyeti.

    Yine de HER ZİYARETÇİDE, her sayfada çekiliyordu: giriş yapmamış
    birinin ana sayfası, hiçbir yerde çizilmeyecek yüzlerce ilan satırı
    indiriyordu. Artık oturum kimliğine bağlı; ziyaretçi bu isteği hiç
    açmıyor, kullanıcı giriş yapınca açılıyor.

    DURUM VE HATA DURUMU KALDIRILDI: `listingsStatus` ile
    `listingsError` yazılıyor ama HİÇBİR YERDE OKUNMUYORDU. "Hatayı
    yutma" diyen yorum da bu yüzden doğru değildi — hata bir değişkene
    konup orada kalıyordu. Okunmayan bir durumu taşımak, ileride
    birinin ona güvenmesini kolaylaştırır.
  */
  const [allListings, setAllListings] = useState<InternshipListing[]>([]);

  React.useEffect(() => {
    if (!session?.userId) return;
    let cancelled = false;
    fetchPublishedListings()
      .then((rows) => {
        if (cancelled) return;
        setAllListings(rows);
        ilanBellegi.onBilgiYaz(rows);
      })
      .catch(() => {
        /*
          Liste alınamazsa `allListings` boş kalıyor: "Başvurularım"
          başvuruyu ilanla eşleştiremiyor ve kendi boş/eksik durumunu
          çiziyor. Buradan gösterilecek bir ekran yok.
        */
      });
    return () => {
      cancelled = true;
    };
  }, [session?.userId]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  /*
    BAŞVURU LİSTESİ KİMİN İÇİN YÜKLENDİ

    `applications` boş dizi ile başlıyor; "henüz yüklenmedi" ile "hiç
    başvurusu yok" o diziye bakarak ayrılamıyor. Girişten sonra başvuruya
    devam eden etki "zaten başvurdun mu?" sorusunu yüklenmemiş listeye
    sorarsa yanlış "hayır" alır ve pencereyi açardı. Burada yükleme
    denemesinin BİTTİĞİ kullanıcının kimliği tutuluyor.
  */
  const [basvurularYuklenen, setBasvurularYuklenen] = useState<string | null>(null);
  /*
    Bekleyen bir isteğin dönüşünde oturumun hâlâ aynı kişide olup
    olmadığına bakmak için. Durum, eşzamansız kapanışta eski değeriyle
    okunurdu; ref her çizimde güncelleniyor.
  */
  const oturumKimligiRef = useRef<string | null>(null);
  oturumKimligiRef.current = session?.userId ?? null;
  /** Öğrencinin başvuru listesini sunucudan yeniden okur; başka kullanıcıya geçildiyse yazmaz. */
  const basvurulariTazele = React.useCallback(async (kullaniciId: string) => {
    try {
      const satirlar = await fetchStudentApplications(kullaniciId);
      if (oturumKimligiRef.current === kullaniciId) setApplications(satirlar);
    } catch {
      /* Okunamadıysa eldeki liste kalıyor; yanlış bir boş liste yazılmıyor. */
    }
  }, []);

  /*
    BİLDİRİMDEN GELEN BAŞVURU

    Bildirime tıklayan kullanıcıyı genel bir sayfaya atıp aratmıyoruz:
    ilgili başvurunun kimliği ekrana geçiyor ve o kartın paneli
    kendiliğinden açılıyor. Adres satırındaki sorgu parametresine
    güvenilmiyor — `/profil` yolu ana sayfaya çevriliyor ve sorgu
    orada kayboluyordu.
  */
  const [acilacakBasvuru, setAcilacakBasvuru] = useState<string | null>(null);
  const [acilacakAday, setAcilacakAday] = useState<string | null>(null);

  /*
    Bildirim durumu TEK yerde: aynı kullanıcı işveren paneline geçince
    aynı kayıtları görüyor, çünkü bildirim kullanıcıya ait, dünyaya
    değil. İki kabuk da bu durumu okuyor.
  */
  /*
    ZİYARET ÖLÇÜMÜ

    Panel ziyaretçi sayılarını gösteriyor; o sayıların gerçek olması
    için ziyaretin bildirilmesi gerekiyor. Yol her değiştiğinde bir
    olay gidiyor, sekme gizlenince ya da kapanınca çıkış bildiriliyor.

    Kullanıcı kimliği yalnız GİRİŞ YAPMIŞSA gönderiliyor; misafir
    ziyaretçi şehir, sayfa ve kaynakla anılıyor, adı yok. Yönetim
    paneli yolları hiç sayılmıyor — kendi bakışımız trafik değil.
  */
  React.useEffect(() => {
    sayfaBildir(path, session?.userId ?? null);
  }, [path, session?.userId]);

  useMesajPenceresiBaglami(session?.userId ?? null, path, navigate);
  React.useEffect(() => cikisiDinle(() => window.location.pathname), []);

  const bildirim = useBildirimler(session?.userId ?? null);

  /*
    BİLDİRİME TIKLAMA

    Hedef adres hangi DÜNYAYA gideceğini söylüyor; hangi kaydın
    açılacağını ise bildirimin taşıdığı başvuru kimliği. Kimliği
    adresten ayrıştırmak yerine kolondan okumak, adres biçimi
    değiştiğinde bağlantıyı kırmıyor.
  */
  const bildirimAc = React.useCallback(
    (b: { hedef: string | null; basvuruId: string | null; id: string; okunduMu: boolean }) => {
      void bildirim.okunduYap(b as never);
      bildirim.kapat();
      /*
        BAŞVURU AKIŞI AYRI TUTULUYOR

        Başvuruya bağlı bildirimde asıl iş bir KAYDI AÇMAK: adres tek
        başına yetmiyor, kartın paneli kimlikle açılıyor. Bu yüzden
        `basvuruId` doluyken hedef yine yalnızca hangi dünyaya
        gidileceğini söylüyor.
      */
      if (b.basvuruId) {
        if (b.hedef?.startsWith('/sirket')) {
          setAcilacakAday(b.basvuruId);
          navigate('/sirket/basvuranlar');
        } else {
          setAcilacakBasvuru(b.basvuruId);
          setActiveTab('profile');
          navigate('/');
        }
        return;
      }
      /*
        HEDEF ADRESİ YOK SAYMAK BİR KUSURDU

        Sosyal bildirimler kendi adreslerini `target_url` ile getiriyor
        (bağlantı isteği `/agim/baglantilar`, bağlantı kabul `/agim`,
        beğeni `/cv`, takip `/profil/<kullaniciadi>`). Buradaki kod
        `/sirket` ile başlamayan her hedefte `navigate('/')` çağırıyordu:
        dokunan kullanıcı hedefe değil ana sayfaya düşüyordu, şirket
        kabuğunda da `/` yönlendirmesi onu `/sirket/ilanlar`a atıyordu.
        Yani hiçbir sosyal bildirim çalışmıyordu. Hedef varsa artık
        doğrudan ona gidiliyor.
      */
      if (b.hedef) {
        navigate(b.hedef);
        return;
      }
      /*
        Ne kayıt ne adres: gidilecek tek dürüst yer bulunulan dünyanın
        ana ekranı. `kabukRolu` bu bileşende AŞAĞIDA tanımlı; bağımlılık
        dizisi render sırasında okunduğu için onu burada kullanmak
        zamansal ölü bölgeye (TDZ) düşüyor — aynı ifade yerinde okunuyor.
      */
      navigate(session?.role === 'company' ? '/sirket/ilanlar' : '/');
    },
    [bildirim, navigate, session?.role],
  );
  /*
    Testler veritabanindan geliyor. Eskiden uygulamayla birlikte gonderilen
    duragan bir dosyadan okunuyordu ve o dosyada DOGRU CEVAPLAR vardi --
    paketi acan herkes hepsini gorebiliyordu. Sorular artik cevapsiz
    gorunumden aliniyor, puanlama sunucuda yapiliyor.
  */
  const [quizzes, setQuizzes] = useState<SkillQuiz[]>([]);

  /*
    OTURUM YOKSA İSTEK DE YOK.

    Testleri çizen iki ekran da (`SkillQuizzesView` ve profildeki
    yetenek kartı) `activeStudent` istiyor, yani giriş yapmamış
    kullanıcıda ikisi de DOM'a hiç girmiyor. İstek ise her ziyaretçide,
    her sayfada atılıyordu: ana sayfayı açan birinin göremeyeceği
    sorular indiriliyordu.
  */
  React.useEffect(() => {
    if (!session?.userId) return;
    let iptal = false;
    fetchQuizzes()
      .then((v) => {
        if (!iptal) setQuizzes(v);
      })
      .catch(() => {
        // Testler yuklenemezse sekme bos kalir; site geri kalani calisir.
      });
    return () => {
      iptal = true;
    };
  }, [session?.userId]);

  /*
    Şirket hesapları.

    Eskiden uydurma üç şirketle başlıyordu ve arayüzde gerçek hesap gibi
    görünüyorlardı — biri seçili bile geliyordu. Artık boş başlıyor: gerçek
    şirket kaydı akışı kurulana kadar (Faz 2.5) burada hesap olmayacak.
    `activeCompany` bu yüzden tanımsız olabilir; portal öyleyse çizilmiyor.
  */
  const [allCompanies, setAllCompanies] = useState<CompanyAccount[]>([]);
  const [activeCompanyId, setActiveCompanyId] = useState<string>('');
  const activeCompany: CompanyAccount | undefined =
    allCompanies.find((c) => c.id === activeCompanyId) ?? allCompanies[0];

  const handleSelectCompany = (companyId: string) => {
    setActiveCompanyId(companyId);
    const comp = allCompanies.find((c) => c.id === companyId);
    if (comp) {
      showToast(`${comp.name} şirket hesabına geçiş yapıldı.`);
    }
  };

  const handleUpdateCompany = (updated: Partial<CompanyAccount>) => {
    if (!activeCompany) return;
    setAllCompanies((prev) =>
      prev.map((c) => (c.id === activeCompany.id ? { ...c, ...updated } : c))
    );
    showToast('Şirket profili başarıyla güncellendi!');
  };

  const handleCreateCompany = (newComp: CompanyAccount) => {
    setAllCompanies((prev) => [newComp, ...prev]);
    setActiveCompanyId(newComp.id);
    showToast(`"${newComp.name}" kurumsal şirket hesabı oluşturuldu!`);
  };

  /*
    Yonetici mi?

    Rol istemcide tutulan bir bayrakla degil, veritabanindaki is_admin()
    fonksiyonuna sorularak belirleniyor. Istemcideki bir degeri degistirmek
    kimseye yetki vermez -- onay ve ret islemleri zaten sunucuda ayni
    fonksiyonla korunuyor. Buradaki bayrak yalnizca menuyu gostermek icin.
  */
  const [isAdmin, setIsAdmin] = useState(false);

  React.useEffect(() => {
    if (!session) {
      setIsAdmin(false);
      return;
    }
    let iptal = false;
    fetchIsAdmin()
      .then((sonuc) => {
        if (!iptal) setIsAdmin(sonuc);
      })
      .catch(() => {
        if (!iptal) setIsAdmin(false);
      });
    return () => {
      iptal = true;
    };
  }, [session]);

  // Navigation State
  const [activeTab, setActiveTab] = useState<
    'internships' | 'badges' | 'applications' | 'profile' | 'company-portal'
  >(() => (hesapEkraniOku() === 'aktivite' ? 'applications' : 'internships'));
  const [activeSubTab, setActiveSubTab] = useState<string>(() =>
    hesapEkraniOku() === 'kaydedilenler' ? 'kaydettiklerim' : 'all',
  );
  /* Kullanıcı o ekrandan sekmeyle ayrıldıysa iz siliniyor: yenileyince geri gelmesin. */
  React.useEffect(() => {
    const ekran = hesapEkraniOku();
    const yerinde =
      ekran === 'aktivite' ? activeTab === 'applications' : ekran === 'kaydedilenler' ? activeSubTab === 'kaydettiklerim' : true;
    if (!yerinde) {
      const { hesapEkrani: _iz, ...kalan } = window.history.state;
      window.history.replaceState(kalan, '');
    }
    hesapEkrani.current = hesapEkraniOku();
  }, [path, activeTab, activeSubTab]);
  /*
    Arayüz rolü yalnızca iki durum tanıyor: öğrenci görünümü ya da şirket
    portalı. Yönetici öğrenci görünümünü kullanıyor, fazladan menüsü
    `isAdmin` ile geliyor.
  */
  const [userRole, setUserRole] = useState<'student' | 'company'>('student');

  const handleTabChange = (
    newTab: 'internships' | 'badges' | 'applications' | 'profile' | 'company-portal'
  ) => {
    setActiveTab(newTab);
    setActiveSubTab('all');
  };

  // Modal States
  const [selectedListingDetail, setSelectedListingDetail] = useState<{
    listing: InternshipListing;
    match: MatchBreakdown;
  } | null>(null);

  const [activeQuiz, setActiveQuiz] = useState<SkillQuiz | null>(null);
  /** StajımVar üzerinden başvuru diyaloğu. */
  const [applyTarget, setApplyTarget] = useState<{
    listing: InternshipListing;
    matchScore: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Authentication State
  /** Oturumdan türüyor; ayrı bir bayrak tutmak ikisini ayrı düşürebilirdi. */
  const isLoggedIn = Boolean(session);

  /** Öğrenci kaydı/girişi artık gerçek Supabase oturumuna bağlı. */
  const AUTH_ENABLED = true;
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  /*
    KAYIT BAĞLAMI

    İki şey taşınıyor:

      baglam  → pencerede hangi metinlerin görüneceği. Arkadaki hesap
                aynı; ölçüldü, şirket sayfasındaki "Giriş yap" düğmesi
                "Öğrenci Hesabınıza Giriş Yapın" başlığını açıyordu ve
                işveren orada akışın yanlış yerde olduğunu düşünüyordu.

      donusYolu → girişten sonra nereye dönüleceği. Insider One sayfasından
                gelen kişi giriş yapınca ana sayfaya atılıyordu ve
                sahiplenme talebini bir daha bulamıyordu.
  */
  const [authBaglam, setAuthBaglam] = useState<'ogrenci' | 'isveren'>('ogrenci');
  /* OAuth dönüşünde ad gelmediyse bir kez soruluyor; "Sonra" diyene tekrar sorulmuyor. */
  const [adSoruluyor, setAdSoruluyor] = useState(false);

  /*
    DUNYA GECISI

    Iki dunya tek hesapta yasiyor ve temalari taban tabana zit. Gecis
    aninda hicbir sey olmazsa kullanici bir an "yanlis siteye mi dustum"
    diye duraksiyor. Esik oturumda BIR KEZ calisiyor: her sayfa
    yenilemesinde tekrar eden bir animasyon ucuncu seferde engel olur.
  */
  const [dunyaGecisi, setDunyaGecisi] = useState<'sirkete' | 'ogrenciye' | null>(null);
  const dunyaEsigiGosterildi = useRef(false);

  /*
    SIRKET UYELIGI

    Isveren sayfasindaki ana dugmenin ne diyecegini bu belirliyor: uye
    olmayana "sirket hesabi olustur", uyeye "panele git". Yetki kapisi
    DEGIL -- asil kapi RLS'te; burasi yalnizca dogru dugmeyi cizmek icin.
  */
  const [sirketUyesi, setSirketUyesi] = useState(false);
  /*
    Hangi şirketin üyesi olduğu da gerekiyor: öğrenci görünümünde kendi
    şirketinin ilanına "Başvur" düğmesi çizilmemeli.
  */
  const [kendiSirketId, setKendiSirketId] = useState<string | null>(null);
  /* Üst çubuktaki hesap bağlantısı için; aynı okumadan, ikinci sorgu yok. */
  const [sirketAdi, setSirketAdi] = useState<string | null>(null);
  const [sirketLogosu, setSirketLogosu] = useState<string | null>(null);
  /* Üyelik okundu mu: okunmadan "üye değil" sayıp yönlendirmek, şirketi olan
     hesabı bir anlığına şirket profili sayfasına atardı. */
  const [uyelikOkundu, setUyelikOkundu] = useState(false);
  /* Şirket profili gönderildi/otomatik onaylandı: üyelik yeniden okunsun. */
  const [isverenTalepSurumu, setIsverenTalepSurumu] = useState(0);
  React.useEffect(() => {
    const kullanici = session?.userId;
    setUyelikOkundu(false);
    if (!kullanici) {
      setSirketUyesi(false);
      setKendiSirketId(null);
      setSirketAdi(null);
      setSirketLogosu(null);
      return;
    }
    let iptal = false;
    import('./lib/sirket-veri')
      .then((m) => m.sirketBaglami(kullanici, false))
      .then((b) => {
        if (iptal) return;
        setSirketUyesi(Boolean(b.companyId));
        setKendiSirketId(b.companyId);
        setSirketAdi(b.ad || null);
        setSirketLogosu(b.logoUrl ?? null);
        setUyelikOkundu(true);
      })
      .catch(() => {
        /* Okunamazsa uye degil sayiliyor; kapi zaten arkada. */
        if (!iptal) setUyelikOkundu(true);
      });
    return () => {
      iptal = true;
    };
  }, [session?.userId, isverenTalepSurumu]);

  const sirketDunyasinaGec = () => {
    if (!dunyaEsigiGosterildi.current) {
      dunyaEsigiGosterildi.current = true;
      setDunyaGecisi('sirkete');
    }
    navigate('/sirket/ilanlar');
  };

  /*
    OAuth sağlayıcıdan hatayla dönüldüyse (iptal, izin reddi) adres
    çubuğunda geliyor. Okunmazsa kullanıcı hiçbir şey olmamış gibi giriş
    ekranına bakıyor ve neden giremediğini anlamıyor.
  */
  React.useEffect(() => {
    const hata = adrestekiOAuthHatasi();
    if (hata) showToast(hata);
    /* E-postadaki onay / şifre / davet bağlantısı (token_hash, 20261110). */
    void adrestekiEpostaBaglantisi().then((h) => {
      if (h) showToast(h);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [authDonusYolu, setAuthDonusYolu] = useState<string | null>(null);

  /**
   * Giriş penceresini açar.
   *
   * BAŞVURUDAN GELİYORSA NİYET YAZILIYOR
   *
   * `authDonusYolu` React durumu ve e-posta girişinde yetiyor: modal aynı
   * sayfada açılıp kapanıyor. OAuth'ta yetmiyor — Google'a gidiş tam sayfa
   * yönlendirmesi, dönüşte uygulama sıfırdan kuruluyor ve durum silinmiş
   * oluyor. Misafir başvuru düğmesine basıp Google'dan dönünce ana sayfada
   * buluyordu kendini.
   *
   * Niyet sessionStorage'a yazılıyor; dönüşte okunup işlem sürdürülüyor.
   * `donusYolu` da veriliyor ki OAuth kullanıcıyı doğrudan ilanın sayfasına
   * getirsin — böylece dönüş anında zaten doğru sayfadayız.
   */
  /* Dış başvuruya basan misafire kayıt penceresinde neden üye olması gerektiği. */
  const [uyelikNotu, setUyelikNotu] = useState<(typeof UYELIK_NOTLARI)['ilan'] | null>(null);
  const handleOpenLogin = (niyet?: {
    tur: 'dis' | 'ic';
    ilanId: string;
    yol: string;
    disAdres?: string;
    baslik?: string;
  }, not?: 'ilan' | 'burs') => {
    setAuthBaglam('ogrenci');
    /*
      ÜYE OLMAYAN DIŞARI GİTMİYOR, KAYDA GİDİYOR (9 Kasım 2026): dış
      başvuru niyetinde ya da açık bir notla pencere KAYIT kipinde ve
      nedenini anlatan notla açılıyor.
    */
    const notTuru = not ?? (niyet?.tur === 'dis' ? 'ilan' : null);
    setUyelikNotu(notTuru ? UYELIK_NOTLARI[notTuru] : null);
    if (!niyet && notTuru) {
      setAuthDonusYolu(window.location.pathname);
      setAuthModalMode('register');
      setIsAuthModalOpen(true);
      return;
    }
    if (niyet && niyetYaz(window.sessionStorage, niyet)) {
      setAuthDonusYolu(niyet.yol);
      /* Kayıt modu: başvurmak isteyen misafirin çoğu henüz üye değil. */
      setAuthModalMode('register');
      setIsAuthModalOpen(true);
      return;
    }
    setAuthDonusYolu(null);
    setAuthModalMode('login');
    setIsAuthModalOpen(true);
  };

  const handleOpenRegister = () => {
    setUyelikNotu(null);
    setAuthBaglam('ogrenci');
    setAuthDonusYolu(null);
    setAuthModalMode('register');
    setIsAuthModalOpen(true);
  };

  /**
   * İşveren tarafından açılan giriş/kayıt.
   *
   * @param kip      'login' ya da 'register'
   * @param donusYolu giriş bitince dönülecek adres; verilmezse bulunulan sayfa
   */
  const isverenGirisiAc = (kip: 'login' | 'register' = 'login', donusYolu?: string) => {
    setAuthBaglam('isveren');
    setAuthDonusYolu(donusYolu ?? window.location.pathname);
    setAuthModalMode(kip);
    setIsAuthModalOpen(true);
  };

  /* Hesabımı sil (20270114010000): pencere App'te, iki menüden açılıyor. */
  const [hesapSilme, setHesapSilme] = useState<'ogrenci' | 'sirket' | null>(null);
  const hesapSilindi = (epostaGitti: boolean) => {
    setHesapSilme(null);
    setSession(null);
    setStudent(null);
    setApplications([]);
    setActiveTab('internships');
    navigate('/');
    showToast(epostaGitti ? 'Hesabın silindi. Bilgi e-postası gönderildi.' : 'Hesabın silindi.');
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      /* Oturum bu tarayıcıda duruyor (lib/auth signOut): "çıkıldı" demek yanlış olur, yenileyince hesap geri gelirdi. */
      showToast('Çıkış yapılamadı. Bağlantını kontrol edip yeniden dene.');
      return;
    }
    setSession(null);
    setStudent(null);
    setApplications([]);
    setActiveTab('internships');
    showToast('Hesabınızdan güvenle çıkış yapıldı.');
  };

  const handleAuthSuccess = async (
    role: 'student' | 'company' | 'admin',
    name: string,
    userId?: string,
    niyet?: 'ogrenci' | 'isveren',
  ) => {
    // Oturumun kendisi onAuthChange üzerinden geliyor; burada yalnızca
    // arayüzü kullanıcının rolüne göre konumlandırıyoruz.
    // Yönetici de öğrenci görünümünü kullanıyor.
    /*
      `userRole` ARTIK HER ZAMAN 'student'

      Bu alan bir yetki değil, hangi kabuğun çizileceğini seçen bir görünüm
      anahtarıydı: 'company' olunca eski mavi Şirket Portalı ve ona ait üst
      çubuk çiziliyordu. İşveren dünyası artık /sirket altında kendi
      kabuğuyla duruyor ve erişimi company_members belirliyor — yani gerçek
      sinyal. İki kabuk aynı anda yaşayınca iki farklı sözlük ortaya
      çıkıyordu ("İncelemede" / "İnceleniyor").

      Oturum, profiles.role ve şirket üyeliği DEĞİŞMİYOR; yalnızca şirket
      hesabı giriş yapınca öğrenci kabuğu yerine işveren paneline gidiyor.
    */
    setUserRole('student');

    /*
      GELDİĞİ YERE GERİ DÖN

      Sahiplenme akışı buna bağlı: "Insider One'ı sahiplen" → giriş →
      formun başına dön. Dönüş yolu yoksa eski davranış sürüyor.
    */
    /*
      NEREYE GİDİLECEĞİNİ HESAP SÖYLÜYOR (kullanıcı kararı, 23 Eylül 2026)

      Giriş ekranı tek kapıya indi; ayrı "öğrenci girişi / şirket girişi"
      tabelaları kalktı. Dolayısıyla hedefi artık hangi düğmeden
      gelindiği değil, hesabın kendisi belirliyor.

      SİNYAL `company_members`, `profiles.role` DEĞİL: rol istemciden
      gelen bir görünüm anahtarı, üyelik ise RLS'in de dayandığı gerçek
      yetki. Üretimde role='company' olmayan ama şirketi sahiplenmiş
      hesap da var; rol'e bakılsaydı onlar öğrenci tarafına düşerdi.

      Üyelik okunamazsa (ağ hatası) öğrenci tarafına düşüyor: erişimi
      olmayan bir panele göndermek, ana sayfaya göndermekten kötü.
    */
    let sirketeUye = role === 'company';
    if (userId) {
      try {
        const m = await import('./lib/sirket-veri');
        const baglam = await m.sirketBaglami(userId, false);
        sirketeUye = Boolean(baglam.companyId);
      } catch {
        /* Okunamadı: aşağıdaki kural rol ile ilerliyor. */
      }
    }

    /*
      GELDİĞİ YERE GERİ DÖN

      Sahiplenme akışı buna bağlı: "Insider One'ı sahiplen" → giriş →
      formun başına dön. Tek istisna: dönüş yolu işveren paneliyse ve
      hesabın şirketi yoksa panel boş bir ekran olurdu; oradaki doğru
      adım şirketi sahiplenmek.
    */
    if (authDonusYolu) {
      const istenen = authDonusYolu;
      setAuthDonusYolu(null);
      setAuthBaglam('ogrenci');
      /* Tek işveren kapısı (9 Kasım 2026): şirketi olmayan işveren hangi
         yoldan gelirse gelsin şirket profili sayfasına. */
      const hedef =
        (istenen.startsWith('/sirket') || istenen === '/isveren/ilan-ver') && !sirketeUye
          ? '/isveren/baslangic'
          : istenen;
      if (hedef !== window.location.pathname) navigate(hedef);
      showToast(
        hedef === istenen
          ? `Hoş geldiniz, ${name}!`
          : `Hoş geldiniz, ${name}. Şimdi şirketini bulalım.`,
      );
      return;
    }

    /*
      "İŞVERENİM" DİYEN SAHİPLENMEYE GİDİYOR

      Kayıtta ne için geldiği soruluyor (AuthModal). İşveren seçen kişinin
      sıradaki adımı şirketini sahiplenmek; kayıt düğmesi de bunu
      söylüyor ("Devam Et — Şirketini Bul"). Eskiden bu yalnızca işveren
      SAYFASINDAN gelene oluyordu (dönüş yoluyla); ana sayfadan kaydolan
      işveren öğrenci akışında kalıyordu.

      Şirketi zaten olan hesap bu dalın önünde: o doğrudan panele gidiyor.
    */
    if (niyet === 'isveren' && !sirketeUye) {
      setActiveTab('internships');
      /* Şirket profili sayfası (7 Kasım 2026): ara → sahiplen ya da ekle → onaya gönder. */
      navigate('/isveren/baslangic');
      showToast(`Hoş geldiniz, ${name}. Şimdi şirketini bulalım.`);
      return;
    }

    setActiveTab('internships');
    if (sirketeUye) {
      /* Şirketi olan hesap doğrudan işveren paneline gidiyor; eski portal yok. */
      navigate('/sirket/ilanlar');
      showToast(`Hoş geldiniz, ${name}. İşveren paneli açık.`);
    } else {
      showToast(`Hoş geldiniz, ${name}!`);
    }
  };

  /*
    Karanlık tema kaldırıldı; site tek temalı.

    Özelliği kullanmış olanların tarayıcısında `stajimvar_theme` anahtarı ve
    kökte `dark` sınıfı kalmış olabiliyor. İkisini de temizliyoruz: sınıf
    kalırsa artık hiçbir kural onunla eşleşmediği için görünürde bir şey
    olmaz, ama çerez politikasında "saklamıyoruz" yazarken veriyi kullanıcının
    tarayıcısında bırakmak doğru olmaz.
  */
  React.useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.removeItem('stajimvar_theme');
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // --- Oturum ---------------------------------------------------------
  /** Oturum kapandı: sonraki hesap bu sekmede öncekinin verisini görmesin. */
  const hesapVerisiniBirak = () => {
    setStudent(null);
    setProfilYuklenen(null);
    setApplications([]);
    setBasvurularYuklenen(null);
    setSosyalPortfolyoSatiri(undefined);
    setAcilacakBasvuru(null);
    setAcilacakAday(null);
    setAdSoruluyor(false);
    setCvAkisi(null);
    setApplyTarget(null);
  };
  /**
   * Sayfa açıldığında mevcut oturumu okur, sonra değişiklikleri dinler.
   * Dinleyici başka sekmede yapılan çıkışı da yakalar.
   */
  /*
    OTURUM NESNESİ AYNI KALDIĞINDA KİMLİĞİ DE AYNI KALIYOR

    `session` bir NESNE ve ona bağlı etkiler nesne kimliğine bakıyor.
    Aynı kullanıcı için yeni bir nesne yazmak, hiçbir şey değişmemişken
    profil, başvuru ve yönetici sorgularını baştan koşturuyordu. İkinci
    kapı burada: dinleyicideki eleme kaçırırsa da etkiler tetiklenmiyor.
  */
  const oturumuYaz = React.useCallback((yeni: AuthResult | null) => {
    const onceki = oturumKimligiRef.current;
    if (onceki && yeni && onceki !== yeni.userId) {
      onHesapDegisti(yeni);
      return;
    }
    if (onceki && !yeni) hesapVerisiniBirak();
    setSession((eski) => {
      if (!eski || !yeni) return yeni;
      const ayni =
        eski.userId === yeni.userId &&
        eski.role === yeni.role &&
        eski.displayName === yeni.displayName;
      return ayni ? eski : yeni;
    });
  }, []);

  React.useEffect(() => {
    const unsubscribe = onAuthChange((user, { giris }) => {
      /* Üye girişi kapalı (lib/acik-site): açık kalmış oturum da kapanıyor. */
      if (user && !UYE_GIRISI_ACIK && user.role !== 'admin') {
        oturumuYaz(null);
        setSessionReady(true);
        void signOut().catch(() => undefined);
        return;
      }
      oturumuYaz(user);
      setSessionReady(true);

      /*
        OAUTH DÖNÜŞÜ

        Google/Microsoft ile gelen kullanıcının adı sağlayıcıdan geliyorsa
        profile yazılıyor; gelmiyorsa bir kez soruluyor. Bazı kurumsal
        kiracılar profil alanlarını paylaşıma kapatıyor ve o durumda kişi
        sitede kendi adı yerine boşluk görüyordu.

        Ad üretmiyoruz (e-postanın baş kısmı gibi): kişi profilinde kendi
        adını görmez ve düzeltebileceğini de bilmez.
      */
      if (user && giris) {
        void oauthProfiliTamamla()
          .then(({ eksikAd }) => {
            if (eksikAd) setAdSoruluyor(true);
          })
          .catch(() => {
            /* tamamlama başarısızsa site çalışmaya devam etsin */
          });
      }
    });
    return unsubscribe;
  }, []);

  /** Oturum değiştikçe gerçek profili ve başvuruları çeker. */
  React.useEffect(() => {
    /*
      Şirket hesabı dışındaki herkesin öğrenci profili yüklenir.

      Eskiden koşul `session.role !== 'student'` idi. Hesabı yönetici
      yapınca kendi profilim de yüklenmez oldu: avatar, profil menüsü ve
      ONUN İÇİNDEKİ ÇIKIŞ DÜĞMESİ kayboldu. Kullanıcı giriş yapmış halde
      kilitli kalıyordu.
    */
    if (!session || session.role === 'company') {
      setStudent(null);
      setApplications([]);
      return;
    }
    let cancelled = false;

    const profilSahibi = session.userId;
    ogrenciProfiliniOku(profilSahibi)
      .then((profile) => {
        if (cancelled || profile === 'baska-oturum') return;
        setStudent(profile);
        setProfilYuklenen({ kullanici: profilSahibi, durum: profile ? 'hazir' : 'yok' });
      })
      .catch(() => {
        if (cancelled) return;
        setStudent(null);
        /* Okunamadı ≠ yok: hatada "profil oluştur" denmiyor. */
        setProfilYuklenen({ kullanici: profilSahibi, durum: 'hata' });
      });

    setBasvurularYuklenen(null);
    fetchStudentApplications(session.userId)
      .then((rows) => {
        if (!cancelled) setApplications(rows);
      })
      .catch(() => {
        if (!cancelled) setApplications([]);
      })
      .finally(() => {
        /*
          Hata da "bitti" sayılıyor: devam etkisi sonsuza dek beklemesin.
          Liste okunamadıysa pencere açılabilir; ikinci başvuruyu yine
          sunucudaki `(listing_id, student_id)` tekilliği durduruyor ve
          pencere o hatayı gösteriyor.
        */
        if (!cancelled) setBasvurularYuklenen(session.userId);
      });

    return () => {
      cancelled = true;
    };
  }, [session]);

  /*
    REKLAM BETİĞİNİ APP YÜKLEMİYOR

    Burada rıza verilince betiği açılışta yükleyen bir etki vardı. Sonuç:
    izin verildikten sonra betik ANA SAYFADA, ilan listesinde, fırsatlarda,
    boş süzgeç ekranlarında ve 404'te de yükleniyordu (bildirildi). O
    sayfalarda görünür reklam yok, yalnızca boş istek çıkıyordu — ama Auto
    Ads açılırsa Google oralara reklam yerleştirebilir ve boş/hata ekranında
    reklam göstermek yayıncı politikasına aykırı.

    Yükleme kararı artık yalnızca GoogleAdBanner'da: betik ancak gerçekten
    bir reklam yuvası çizilirken isteniyor, o da yalnızca editoryal kapıyı
    geçmiş rehber sayfalarında oluyor (lib/reklam-kapisi.mjs).
  */
  const [rizaSayaci, setRizaSayaci] = useState(0);
  const [tercihlerAcik, setTercihlerAcik] = useState(false);

  const activeStudent = student;

  /*
    NİYETİ SÜRDÜR — GİRİŞTEN SONRA BAŞVURUYA DEVAM

    Kullanıcı başvuru düğmesinden giriş yaptıysa sessionStorage'da bir niyet
    duruyor. Oturum kurulunca burada okunup işlem tamamlanıyor: kullanıcı
    ilanı yeniden aramak ya da düğmeye ikinci kez basmak zorunda kalmıyor.

    `sessionReady` bekleniyor: oturum daha okunmadan niyeti çalıştırmak,
    girişi başarısız olmuş kullanıcıyı da dış siteye gönderirdi.

    Yol kontrolü: niyet yalnızca kendi ilanının sayfasındayken çalışıyor.
    OAuth `redirectTo` zaten oraya getiriyor; başka bir sayfadaysak kullanıcı
    arada gezinmiş demektir ve onu habersiz yönlendirmek sürpriz olur.
  */
  React.useEffect(() => {
    if (!sessionReady || !session) return;
    const niyet = niyetOku(window.sessionStorage);
    if (!niyet) return;
    if (niyet.yol !== window.location.pathname) return;

    if (niyet.tur === 'dis' && niyet.disAdres) {
      niyetSil(window.sessionStorage);
      /*
        Yeni sekmede açılıyor: kullanıcıyı siteden atmadan başvuruya
        götürüyor. Açılır pencere engelleyicisi `null` döndürürse zorlamıyoruz
        — düğme artık girişli kullanıcı için çalışan bir bağlantı, tek
        dokunuş kaldı. Sessizce hiçbir şey yapmamaktansa bunu söylüyoruz.
      */
      const pencere = window.open(niyet.disAdres, '_blank', 'noopener,noreferrer');
      showToast(
        pencere
          ? 'Giriş tamam. Resmî başvuru sayfası yeni sekmede açıldı.'
          : 'Giriş tamam. Başvuru sayfasını açmak için düğmeye dokun.',
      );
      return;
    }

    /*
      PLATFORM İÇİ NİYET: KARAR BEKLEYEN BAŞVURUYA DEVREDİLİYOR

      Burada ayrı bir `if` zinciri vardı (şirket hesabı, liste yüklendi mi,
      platform içi mi, zaten başvurdu mu). Aynı soruları "Başvur" tıklaması
      da soruyordu ve ikisi ayrıştı: şirket hesabının niyeti burada SESSİZCE
      siliniyordu. Artık iki yol da `basvuruKarari`na (lib/basvuru-devam.mjs)
      gidiyor; burada yalnız ilan sunucudan okunuyor.

      Niyet hemen siliniyor, ama sonucu her dalda kullanıcıya söyleniyor
      (şirket hesabı, kapanmış ilan, zaten başvurdun, okunamadı) — sessiz
      düşen dal kalmadı.

      İLAN HER ZAMAN SUNUCUDAN, TAZE. `allListings` girişten ÖNCE
      yüklendi; kullanıcı Google'dayken ilan yayından kalkmış ya da son
      başvuru günü geçmiş olabilir. Önek sorgusu yalnız yayındaki ilanı
      veriyor ve birden çok eşleşmede `null` dönüyor; tek eşleşme de başka
      bir ilan olabileceği için kimlik TAM eşleşmeli. `null` = bulunamadı
      (karar: "artık başvuru kabul etmiyor"). Ağ hatası kapalı SAYILMIYOR:
      ilanın durumunu bilmiyoruz, ayrı cümleyle söyleniyor.

      İstek etkinin temizliğine bağlanmadı: niyet silindikten sonra etki
      yeniden çalışırsa temizlik isteği iptal eder, niyet de kaybolurdu.
      Yanıt yalnız aynı bekleyen başvuruya (anahtar) yazılıyor.
    */
    niyetSil(window.sessionStorage);
    const anahtar = ++bekleyenSayaci.current;
    const kullanici = session.userId;
    setBekleyenBasvuru({
      anahtar,
      kullanici,
      ilan: null,
      ilanDurumu: 'yukleniyor',
      matchScore: 0,
      kaynak: 'niyet',
    });
    void fetchListingByIdPrefix(niyet.ilanId.slice(0, 8))
      .then((getirilen) => {
        const ilan = getirilen && getirilen.id === niyet.ilanId ? getirilen : null;
        setBekleyenBasvuru((o) =>
          o?.anahtar === anahtar ? { ...o, ilan, ilanDurumu: ilan ? 'bulundu' : 'bulunamadi' } : o,
        );
      })
      .catch(() => {
        /*
          Durumdan değil ref'lerden okunuyor: yanıt, bekleyen kayıt daha
          çizime yansımadan dönebiliyor (taklitle ölçüldü: anında dönen
          hata mesajı yutuluyordu). Karar zaten verildiyse (ör. şirket
          hesabı) ya da yerine daha yeni bir başvuru geldiyse susuyor.
        */
        if (uygulananAnahtar.current === anahtar || bekleyenSayaci.current !== anahtar) return;
        if (oturumKimligiRef.current !== kullanici) return;
        uygulananAnahtar.current = anahtar;
        setBekleyenBasvuru((o) => (o?.anahtar === anahtar ? null : o));
        showToast(MESAJ_ILAN_OKUNAMADI);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionReady, session]);


  /*
    CV AKIŞI — KAYIT SONRASI KARŞILAMA VE KISA CV OLUŞTURMA (17 Eylül 2026)

    Katman adres değil durum: `null` kapalı. `ilan` doluysa akış bir ilanın
    başvuru penceresinden açıldı; "İlana dön" o pencereyi yeniden açıyor.

    KARŞILAMA YALNIZ YENİ HESABA, BİR KEZ. Karar `lib/cv-hazirlik.mjs`:
    hesap yayından sonra açılmış ve 14 günden yeni, CV'si yok ve bu hesap
    için işaret yazılmamış. İşaret AÇILDIĞI ANDA yazılıyor; kullanıcı
    sayfayı yenilese de ikinci kez çıkmıyor. Başvuru niyetiyle kayıt olan
    (ilan sayfası, bekleyen niyet) ya da işveren alanındaki kullanıcıda
    açılmıyor: başvurusunun önüne geçmesin.
  */
  const [cvAkisi, setCvAkisi] = useState<{
    baslangic: 'karsilama' | 'form';
    ilan: InternshipListing | null;
    /*
      Akış profil tamamlamadan açıldıysa dolu: "İlana dön" pencereyi
      doğrudan açmıyor, kararı yeniden veriyor (ilan arada kapanmış ya
      da başvuru başka sekmeden yapılmış olabilir).
    */
    yenidenKarar?: { matchScore: number };
  } | null>(null);
  React.useEffect(() => {
    if (!sessionReady || !session || !student || cvAkisi) return;
    if (session.userId !== student.id) return;
    const yol = window.location.pathname;
    if (yol.startsWith('/sirket') || yol.startsWith('/ilan/') || yol.startsWith('/cv/yazdir')) return;
    if (niyetOku(window.sessionStorage)) return;
    /* "İşverenim" diye kaydolan kişiye öğrenci CV karşılaması gösterilmiyor (7 Kasım 2026). */
    if (session.kayitNiyeti === 'isveren') return;
    let depo: Storage | null = null;
    try {
      depo = window.localStorage;
    } catch {
      depo = null;
    }
    if (
      !karsilamaGosterilsinMi({
        depo,
        kullaniciId: session.userId,
        hesapOlusturmaAni: session.hesapOlusturmaAni,
        cvVar: cvVarMi(student),
      })
    )
      return;
    /* İşaret yazılamıyorsa (gizli sekme, kapalı depo) her açılışta tekrar etmesin diye hiç açılmıyor. */
    if (!karsilamaIsaretle(depo, session.userId, 'gosterildi')) return;
    setCvAkisi({ baslangic: 'karsilama', ilan: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionReady, session?.userId, session?.hesapOlusturmaAni, student?.id]);

  /*
    E-POSTA DOĞRULAMASINDAN DÖNEN İŞVEREN (7 Kasım 2026)

    "İşverenim" diye kaydolan kişi, oturum kayıtta hemen açılırsa
    handleAuthSuccess ile "şirketini bul" adımına gidiyordu. E-posta
    doğrulaması gerektiğinde ise niyet kayboluyor, bağlantıyla ana sayfaya
    dönen kişi öğrenci CV karşılamasını görüyordu (ölçüldü). Niyet artık
    kullanıcı üst verisinde; burada bir kez, yalnız ana sayfaya düşüldüyse
    ve şirket üyeliği yoksa sahiplenme adımına götürülüyor. İşaret
    yazılamıyorsa (kapalı depo) hiç yönlendirilmiyor, her açılışta tekrar
    etmesin diye.
  */
  React.useEffect(() => {
    if (!sessionReady || !session || session.kayitNiyeti !== 'isveren') return;
    if (window.location.pathname !== '/') return;
    let depo: Storage | null = null;
    try {
      depo = window.localStorage;
    } catch {
      depo = null;
    }
    const anahtar = `stajimvar_isveren_ilk_giris:${session.userId}`;
    try {
      if (!depo || depo.getItem(anahtar)) return;
    } catch {
      return;
    }
    let iptal = false;
    (async () => {
      let uye = false;
      try {
        const m = await import('./lib/sirket-veri');
        uye = Boolean((await m.sirketBaglami(session.userId, false)).companyId);
      } catch {
        /* Okunamadı: sahiplenme adımı yine doğru yer. */
      }
      if (iptal) return;
      try {
        depo.setItem(anahtar, '1');
      } catch {
        return;
      }
      if (uye) return;
      navigate('/isveren/baslangic');
      showToast(`Hoş geldiniz${session.displayName ? `, ${session.displayName}` : ''}. Şimdi şirketini bulalım.`);
    })();
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionReady, session?.userId, session?.kayitNiyeti]);

  /**
   * Profil güncelleme. Önce ekranda gösterir, sonra Supabase'e yazar.
   *
   * Eskiden yalnızca yerel state'i değiştiriyordu; kullanıcı fotoğraf ekleyip
   * sayfayı yenileyince her şey kayboluyordu. Yazma başarısız olursa değişiklik
   * geri alınıyor — "kaydedildi" deyip kaybetmek en kötüsü.
   */
  const handleUpdateProfile = async (updated: Partial<StudentProfile>): Promise<boolean> => {
    if (!session || !activeStudent) return false;
    const onceki = activeStudent;

    setStudent((prev) =>
      prev
        ? {
            ...prev,
            ...updated,
            skills: updated.skills || prev.skills,
            preferences: updated.preferences
              ? { ...prev.preferences, ...updated.preferences }
              : prev.preferences,
          }
        : prev
    );

    try {
      await saveStudentProfile(session.userId, updated);
      showToast('Profil kaydedildi.');
      /* Sonuç çağırana dönüyor: CV akışı "hazır" demeden önce buna bakıyor. */
      return true;
    } catch (error) {
      setStudent(onceki);
      showToast(
        error instanceof Error ? `Kaydedilemedi: ${error.message}` : 'Profil kaydedilemedi.'
      );
      return false;
    }
  };

  // Handler: Earn Badge from Quiz
  const handleEarnBadge = (badgeId: string, skillName: string) => {
    const currentBadges = activeStudent.earnedBadges || [];
    if (!currentBadges.includes(badgeId)) {
      const updatedBadges = [...currentBadges, badgeId];
      // Also mark the corresponding skill as verified
      const updatedSkills = activeStudent.skills.map((sk) => {
        if (sk.name.toLowerCase() === skillName.toLowerCase()) {
          return { ...sk, verified: true };
        }
        return sk;
      });

      handleUpdateProfile({
        earnedBadges: updatedBadges,
        skills: updatedSkills,
      });
    }
  };

  /*
    BEKLEYEN BAŞVURU — "Başvur"a basıldı ya da girişten dönüldü, ama karar
    için gereken bilgi (profil, başvuru listesi, ilanın sunucudaki hâli)
    henüz gelmedi. Tek seferlik: karar verilince siliniyor; oturum
    değişince de (aşağıdaki etki) siliniyor ki başka hesabın başvurusu
    devam etmesin. `anahtar`, geç dönen ilan yanıtının yerine yazılacağı
    kaydı tanımlıyor.
  */
  const [bekleyenBasvuru, setBekleyenBasvuru] = useState<{
    anahtar: number;
    kullanici: string;
    ilan: InternshipListing | null;
    ilanDurumu: 'yukleniyor' | 'bulundu' | 'bulunamadi';
    matchScore: number;
    kaynak: 'tik' | 'niyet';
  } | null>(null);
  const bekleyenSayaci = useRef(0);
  /* StrictMode ya da üst üste değişen bağımlılıklar aynı kararı iki kez uygulamasın. */
  const uygulananAnahtar = useRef(0);
  /* "Profilin yükleniyor…" hangi bekleyen kayıt için söylendi. */
  const duyurulanBekleme = useRef(0);

  /*
    Profili olmayan kişi profil tamamlamaya gönderildiğinde başvurduğu
    ilan burada bekliyor; profil açılınca CV adımı o ilanla açılıyor ve
    "İlana dön" kararı yeniden veriyor.
  */
  const [profilBekleyenIlan, setProfilBekleyenIlan] = useState<{
    kullanici: string;
    ilan: InternshipListing;
    matchScore: number;
  } | null>(null);

  /**
   * TEK KARAR — doğrudan tıklama ve giriş sonrası devam aynı tabloyu
   * soruyor (lib/basvuru-devam.mjs). Burada yalnız girdiler toplanıyor.
   *
   * `acik` Europe/Istanbul gününe göre: son başvuru günü TR'de bitiyor,
   * tarayıcının saat dilimi başka olsa da gece yarısı kayması olmasın.
   */
  const basvuruKarariVer = (
    ilan: InternshipListing | null,
    ilanDurumu: 'yukleniyor' | 'bulundu' | 'bulunamadi',
  ) =>
    basvuruKarari({
      oturumVar: Boolean(session),
      rol: session?.role ?? null,
      profil: profilDurumu,
      basvurularHazir: Boolean(session) && basvurularYuklenen === session?.userId,
      zatenBasvurdu: Boolean(ilan) && applications.some((a) => a.listingId === ilan?.id),
      ilan: ilanDurumu,
      platformIci: Boolean(ilan) && basvuruYolu(ilan ?? {}).anaEylem === 'platform-ici',
      acik: basvuruyaAcikMi(ilan, istanbulGunBaslangici().slice(0, 10)),
    });

  /** Verilen kararın sonucu. `bekle` burada değil, çağıranda ele alınıyor. */
  const basvuruKarariniUygula = (
    karar: ReturnType<typeof basvuruKarari>,
    b: { ilan: InternshipListing | null; matchScore: number; kaynak: 'tik' | 'niyet' },
  ) => {
    switch (karar.tur) {
      case 'giris':
        if (!b.ilan) return;
        showToast('Başvurmak için önce hesap açman gerekiyor.');
        handleOpenLogin({ tur: 'ic', ilanId: b.ilan.id, yol: window.location.pathname, baslik: b.ilan.title });
        return;
      case 'ac':
        if (!b.ilan) return;
        setApplyTarget({ listing: b.ilan, matchScore: b.matchScore });
        /* Huni (20270210010000): iç başvuru penceresi açıldı; gönderim applications'ta. */
        if (b.ilan.applicationMethod === 'internal') {
          basvuruBasladiBildir(`/ilan/${listingSlug(b.ilan)}`, b.ilan.title, session?.userId ?? null);
        }
        if (b.kaynak === 'niyet') showToast('Giriş tamam. Başvurunu tamamlayabilirsin.');
        return;
      case 'profil-yok':
        /*
          Yeniden KAYIT istenmiyor: kişinin oturumu var, eksik olan öğrenci
          profili satırı. `/cv` bu durumda "Öğrenci profilini oluştur"
          adımını gösteriyor.
        */
        showToast(karar.mesaj ?? '');
        if (session && b.ilan) {
          setProfilBekleyenIlan({ kullanici: session.userId, ilan: b.ilan, matchScore: b.matchScore });
        }
        navigate('/cv');
        return;
      case 'bekle':
        return;
      default:
        /* sirket-hesabi, profil-hata, kapali, zaten: pencere yok, cümle var. */
        showToast(karar.mesaj ?? '');
    }
  };

  /**
   * "Başvur" tıklaması.
   *
   * Eskiden `!session || !activeStudent` tek koşuldu ve profil henüz
   * yüklenirken de kayıt penceresi açılıyordu: oturumu açık kişiden
   * yeniden hesap isteniyordu. Artık karar `basvuruKarari`nda; profil
   * yükleniyorsa başvuru bekletiliyor ve hazır olunca aynı karar yeniden
   * veriliyor. Misafir yolu değişmedi: niyet yazılıyor (`handleOpenLogin`),
   * devamı "NİYETİ SÜRDÜR" etkisinde.
   *
   * Ekrandaki ilan nesnesi yeterli; yine de `basvuruyaAcikMi` soruluyor ki
   * sayfa açıkken son günü geçen ilanda pencere açılmasın.
   */
  const handleApplyToJob = (listing: InternshipListing, matchScore: number) => {
    const karar = basvuruKarariVer(listing, 'bulundu');
    if (karar.tur === 'bekle' && session) {
      setBekleyenBasvuru({
        anahtar: ++bekleyenSayaci.current,
        kullanici: session.userId,
        ilan: listing,
        ilanDurumu: 'bulundu',
        matchScore,
        kaynak: 'tik',
      });
      /* "Profilin yükleniyor…" bekleyen başvurunun etkisinde, iki yol için tek yerden. */
      return;
    }
    basvuruKarariniUygula(karar, { ilan: listing, matchScore, kaynak: 'tik' });
  };

  /*
    BEKLEYEN BAŞVURUNUN KARARI

    Profil, başvuru listesi ya da ilanın sunucu yanıtı geldikçe karar
    yeniden veriliyor; `bekle` dışındaki ilk sonuç uygulanıp kayıt
    siliniyor. Oturum kapandıysa ya da başka hesaba geçildiyse kayıt
    sessizce düşüyor — o başvuru bu kişinin değil.
  */
  React.useEffect(() => {
    const b = bekleyenBasvuru;
    if (!b) return;
    if (!session || session.userId !== b.kullanici) {
      setBekleyenBasvuru(null);
      return;
    }
    const karar = basvuruKarariVer(b.ilan, b.ilanDurumu);
    if (karar.tur === 'bekle') {
      /*
        BEKLEME BİR KEZ SÖYLENİYOR — TIKLAMADA DA, GİRİŞTEN DÖNÜŞTE DE

        Cümle burada, iki yolun ortak noktasında: tıklama ve niyet devamı
        aynı bekleyen kayda yazıyor. Aynı bekleme için bir kez (bekleyen
        kaydın anahtarı ref'te); etki her yeni yanıtla yeniden çalıştığı
        için işaret olmasa cümle her seferinde tekrar çıkardı.

        Yalnız profil ya da başvuru listesi beklenirken söyleniyor. Tek
        eksik ilanın sunucu yanıtıysa "profilin yükleniyor" yanlış olurdu;
        o yanıt gelip profil hâlâ beklenirse cümle o zaman çıkıyor.
      */
      const profilBekleniyor = profilDurumu === 'yukleniyor' || basvurularYuklenen !== session.userId;
      if (profilBekleniyor && duyurulanBekleme.current !== b.anahtar) {
        duyurulanBekleme.current = b.anahtar;
        showToast(MESAJ_PROFIL_YUKLENIYOR);
      }
      return;
    }
    setBekleyenBasvuru(null);
    if (uygulananAnahtar.current === b.anahtar) return;
    uygulananAnahtar.current = b.anahtar;
    basvuruKarariniUygula(karar, b);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bekleyenBasvuru, session, profilDurumu, basvurularYuklenen, applications]);

  /* Profil tamamlamada bekleyen ilan başka hesaba taşınmıyor. */
  React.useEffect(() => {
    if (profilBekleyenIlan && profilBekleyenIlan.kullanici !== session?.userId) setProfilBekleyenIlan(null);
  }, [session?.userId, profilBekleyenIlan]);

  /**
   * `/cv` "Öğrenci profilini oluştur".
   *
   * Satır `ogrenciProfiliniAc` ile açılıyor (yalnız kendi satırı, var
   * olana dokunmuyor) ve okunuyor; ardından mevcut düzenleme girişi (CV
   * adımı, `baslangic: 'form'`) açılıyor. Başvuru bekliyorsa adım o
   * ilanla açılıyor: "İlana dön" kararı yeniden veriyor. Okul ya da ad
   * eksikken gönderilen başvuruyu sunucu reddediyor; o hata başvuru
   * penceresinin mevcut hata yolundan geçiyor.
   */
  const ogrenciProfiliniOlustur = async () => {
    if (!session) return;
    const kullanici = session.userId;
    /* Belirteç başka hesabın: yazma 403 alırdı (canlıda 8 kez). Ekran güncel oturuma geçiyor. */
    if (!(await oturumGuncelMi(kullanici))) return;
    const profil = await ogrenciProfiliniAc(kullanici);
    if (oturumKimligiRef.current !== kullanici) return;
    if (!profil) throw new Error('Profil açıldı ama okunamadı.');
    setStudent(profil);
    setProfilYuklenen({ kullanici, durum: 'hazir' });
    const bekleyen = profilBekleyenIlan?.kullanici === kullanici ? profilBekleyenIlan : null;
    setProfilBekleyenIlan(null);
    setCvAkisi({
      baslangic: 'form',
      ilan: bekleyen?.ilan ?? null,
      yenidenKarar: bekleyen ? { matchScore: bekleyen.matchScore } : undefined,
    });
  };

  /** `/cv` profil okunamadıysa "Yeniden dene". */
  const ogrenciProfiliniYenidenOku = () => {
    if (!session) return;
    const kullanici = session.userId;
    setProfilYuklenen(null);
    ogrenciProfiliniOku(kullanici)
      .then((profil) => {
        if (oturumKimligiRef.current !== kullanici || profil === 'baska-oturum') return;
        setStudent(profil);
        setProfilYuklenen({ kullanici, durum: profil ? 'hazir' : 'yok' });
      })
      .catch(() => {
        if (oturumKimligiRef.current !== kullanici) return;
        setProfilYuklenen({ kullanici, durum: 'hata' });
      });
  };

  /**
   * "BAŞVURDUĞUMU İŞARETLE" — yalnız kişisel takip.
   *
   * `handleApplyToJob`den AYRI: o gerçek başvuru gönderiyor, bu
   * yalnız öğrencinin defterine yazıyor. Şirkete hiçbir şey gitmiyor.
   *
   * HARİCİ BAĞLANTIYA TIKLAMAK BUNU TETİKLEMİYOR: ilan sayfasındaki
   * "Resmî sitede başvur" bağlantısı düz bir `<a>` ve hesapsız
   * kullanıcı da kullanabiliyor. Kayıt ayrı ve açık bir işlem.
   *
   * Giriş gerekiyorsa dönüş yolu İLANIN KENDİSİ: kullanıcı giriş
   * yaptıktan sonra baktığı ilana geri geliyor.
   */
  const handleTrackApplication = async (listing: InternshipListing) => {
    if (!session || !activeStudent) {
      setAuthDonusYolu(window.location.pathname);
      setAuthModalMode('register');
      setIsAuthModalOpen(true);
      showToast('Takip listene eklemek için önce giriş yapman gerekiyor.');
      return;
    }
    try {
      const { basvurdumIsaretle } = await import('./lib/queries');
      await basvurdumIsaretle({
        listingId: listing.id,
        listingTitle: listing.title,
        companyName: listing.companyName,
        studentId: session.userId,
      });
      showToast('Takip listene eklendi. Şirkete başvuru gönderilmedi.');
    } catch (hata) {
      showToast(hata instanceof Error ? hata.message : 'Takip kaydı oluşturulamadı.');
    }
  };

  const submitApplication = async (
    consent: boolean,
    onElemeCevaplari?: OnElemeCevabi[],
  ) => {
    if (!applyTarget || !activeStudent) return;

    /*
      GÖNDERİM ORTAK İŞLEVDE (mobil A2, 11 Aralık 2026)

      Sıra `lib/basvuru-gonder.ts · basvuruGonder` içinde ve mobil uygulama
      da aynı işlevi kullanıyor: CV kopyası başvurudan ÖNCE (çıkarılamazsa
      başvuru yine gider, `cvEklenemedi`), sonra kayıt.
      Burada yalnız ekran işleri kalıyor: liste, pencere, mesaj.
    */
    let created: ApplicationRecord;
    let cvEklenemedi = false;
    try {
      const sonuc = await basvuruyuGonder({
        profilCvYolu: activeStudent.cvPath ?? null,
        listingId: applyTarget.listing.id,
        studentId: activeStudent.id,
        matchScore: applyTarget.matchScore,
        applicationMethod: applyTarget.listing.applicationMethod,
        applicationChannelId: applyTarget.listing.applicationChannelId,
        contactShareConsent: consent,
        consentVersion: KVKK_VERSION,
        /*
          Şirket öğrencinin `profiles` satırını okuyamıyor; başvuran
          kartındaki ad, okul ve bölüm yalnızca bu kopyadan geliyor. Kopya
          rıza verilmediyse ortak işlevde yazılmıyor.
        */
        profileSnapshot: basvuruKopyasi(activeStudent),
        onElemeCevaplari,
      });
      created = sonuc.basvuru;
      cvEklenemedi = sonuc.cvEklenemedi;
    } catch (hata) {
      /*
        İKİNCİ İSTEK SUNUCUDA DÖNDÜ

        En sık sebep "Bu ilana zaten başvurdunuz." (tekil kısıt): başvuru
        başka bir sekmeden ya da önceki bir çift tıklamadan yazılmış ama bu
        ekranın listesi eski. Liste yeniden okunuyor ki pencere ve kartlar
        `alreadyApplied` durumuna geçsin. Hata yine fırlatılıyor; pencere
        mesajı gösteriyor. Ağ hatasında da okunuyor: başvurunun yazılıp
        yanıtın kaybolduğu durumda liste gerçeği söylesin.
      */
      void basvurulariTazele(activeStudent.id);
      throw hata;
    }

    setApplications((prev) => [created, ...prev]);
    setApplyTarget(null);

    void konfetiAt({ particleCount: 60, spread: 60, origin: { y: 0.7 } });

    /*
      Mesaj, gerçekte ne olduğunu söylüyor. Önce dış ilanlarda "şirkete
      ulaşıp başvuru kanalını doğrulamalarını isteyeceğiz" deniyordu —
      böyle çalışan bir süreç yok. Kaydın şirkete gitmediğini söylemek,
      öğrencinin resmî sayfadan başvurmasını sağlayan tek şey.
    */
    showToast(
      cvEklenemedi
        ? 'Başvurun kaydedildi ama CV eklenemedi. Profilinden CV dosyanı kontrol edip tekrar deneyebilirsin.'
        : basvuruSonucMesaji(applyTarget.listing, applyTarget.listing.companyName),
    );
  };

  // Handler: Add New Listing (Company portal)
  const handleAddNewListing = (listing: InternshipListing) => {
    setAllListings((prev) => [listing, ...prev]);
    showToast(`"${listing.title}" staj ilanı başarıyla yayınlandı ve adaylarla eşleştirildi.`);
  };

  // Handler: Delete Listing
  const handleDeleteListing = (listingId: string) => {
    setAllListings((prev) => prev.filter((l) => l.id !== listingId));
    showToast('Staj ilanı kaldırıldı.');
  };

  // Handler: Update Application Status & Notes (Company portal)
  const handleUpdateApplicationStatus = (
    applicationId: string,
    newStatus: ApplicationRecord['status'],
    feedback?: string,
    interviewDate?: string
  ) => {
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id === applicationId) {
          return {
            ...app,
            status: newStatus,
            ...(feedback !== undefined ? { companyFeedback: feedback } : {}),
            ...(interviewDate !== undefined ? { interviewDate } : {}),
          };
        }
        return app;
      })
    );
    showToast('Aday başvuru durumu başarıyla güncellendi.');
  };

  /**
   * Savunma katmanı: giriş yapılmamışken öğrenciye özel sekmeler açılamaz.
   * Sekmeleri Header'da gizlemek yeterli değil — durum başka bir yoldan da
   * (eski state, geri tuşu) o değere düşebilir ve ziyaretçi kendisine aitmiş
   * gibi görünen örnek verileri görür.
   */
  /*
    "BAŞVURULARIM" YİNE KENDİ SEKMESİ

    Bir süre 'applications' burada 'profile'a ÇEVRİLİYORDU: başvuru
    listesi profil sayfasının içinde bir bölümdü ve sekmenin kendi ekranı
    yoktu. O bölüm profilin sağ sütunundan kalktı (yerini sosyal
    portfolyo aldı), yani çeviri artık hesap menüsündeki "Başvurularım"
    satırını hiçbir yere götürmeyen bir yola sokardı — kullanıcı profil
    ekranına düşer ve orada başvuru diye bir şey bulamazdı.
  */
  const istenenTab = activeTab;
  const safeTab = !isLoggedIn && istenenTab !== 'internships' ? 'internships' : istenenTab;

  const temizYol = path.replace(/\/+$/, '') || '/';
  /*
    İLAN LİSTESİ İKİ ADRESTE (14 Ekim 2026): `/` ve `/staj-ilanlari` aynı
    ana kabuğu ve aynı listeyi çiziyor. `/staj-ilanlari`da sekme hep
    "ilanlar": bu adresin konusu ilan listesi, başvurular ya da rozetler
    değil (öteki sekmelere basınca zaten `/`'ya dönülüyor).
  */
  const stajIlanlariAdresi = temizYol === '/staj-ilanlari';
  /*
    İLAN LİSTESİNE GİDİŞ TEK YERDE (28 Aralık 2026)

    `/` artık vitrin (21 Aralık). `/`e gidip liste sekmesini açan yollar
    (Profil > Kaydedilenler, boş başvurular ekranı, CV akışının "İlanları
    keşfet"i) listeyi değil vitrini gösteriyordu.
  */
  const ilanListesiniAc = (altSekme: 'all' | 'kaydettiklerim' = 'all') => {
    navigate('/staj-ilanlari');
    /* Kaydedilmemiş değişiklik uyarısında "kal" dendiyse geçiş yok. */
    if (window.location.pathname !== '/staj-ilanlari') return false;
    setActiveTab('internships');
    setActiveSubTab(altSekme);
    return true;
  };
  /*
    KAYDEDİLEN İLANLAR — Profil'deki satır ve Ana Sayfa'daki "Tümü" aynı
    işlevi çağırıyor: sayının gittiği yerde aynı sayı duruyor. Ülke `all`:
    kayıtlı ilan başka bir ülkede olabilir. Eski arama terimi de düşüyor,
    yoksa listeyi sessizce daraltırdı. Ülke aynı geçmiş kaydına yazılıyor;
    geri tuşu gelinen sayfaya dönüyor.
  */
  const kaydedilenleriAc = () => {
    if (!ilanListesiniAc('kaydettiklerim')) return;
    setAramaTerimi('');
    if (globalListings.country !== 'all') globalListings.setCountry('all', { degistir: true });
  };
  const ilanListesiAdresi = temizYol === '/' || stajIlanlariAdresi;
  const icerikSekmesi = stajIlanlariAdresi ? 'internships' : safeTab;

  /*
    ESKİ ŞİRKET PORTALI ARTIK ÇİZİLMİYOR

    İşveren tarafının iki ayrı yüzü vardı: eski mavi "Şirket Portalı"
    (CompanyPortalView, `company-portal` sekmesi) ve yeni yeşil-beyaz panel
    (/sirket). İkisi aynı işi farklı sözlükle anlatıyordu — eskisinde
    "İncelemede" ve "Ön İncele", yenisinde "İnceleniyor". `profiles.role`
    değeri 'company' olan hesap giriş yapınca eskisine düşüyordu.

    Ölçüldü (üretim, 31 Ağustos 2026): role='company' olan tek bir profil
    var ve o profilin company_members kaydı da var — yani yeni panele
    girebiliyor. Bu yüzden eski portala giden yol yeni panele
    yönlendiriliyor. Bileşen silinmedi; yalnızca kullanıcıya çizilmiyor.
  */
  React.useEffect(() => {
    if (safeTab !== 'company-portal') return;
    setActiveTab('internships');
    if (!temizYol.startsWith('/sirket')) navigate('/sirket/ilanlar');
  }, [safeTab, temizYol]);

  /*
    TEK KABUK, İKİ ROL (kullanıcı kararı, 18 Eylül 2026)

    Ayrı işveren paneli kalktı. Şirket hesabı (`profiles.role` =
    'company') öğrenciyle AYNI kabuğu — Header ve alt menü — kullanıyor;
    İlanlar, Başvuranlar ve Profil sekmeleri şirketin kendi ekranlarına
    (/sirket/ilanlar, /sirket/basvuranlar, /sirket/profil) gidiyor,
    Ağım dürüst boş durum. `kabukRolu` Header'a hangi sekme takımının
    çizileceğini söylüyor; bir yetki değil. Yetki company_members ve
    RLS'te.

    Öğrenci görünümüne geçiş YOK (kalıcı karar): şirket hesabı `/` ve
    `/cv` adreslerine düşerse kendi karşılıklarına alınıyor. Ana sayfa
    ve `/cv` öğrenci ekranları; şirket hesabının orada göreceği şey ya
    "giriş yap" (profili yok) ya da başvuramayacağı bir liste olurdu.

    FIRSATLAR DA ÖYLE (18 Eylül 2026): şirket kabuğunda Fırsatlar
    sekmesi yok, yeri Başvuranlar. Salt okunur burs listesi şirkete
    hiçbir iş yaptırmıyordu; şirketler etkinlik de açmayacak. Fırsat
    listesinin sekiz adresi (`FIRSAT_LISTE_YOLLARI` — /burslar, /kyk…
    hepsi aynı bileşen) şirkette Başvuranlar'a alınıyor; tek fırsat
    sayfası (/firsatlar/<slug>) herkese açık içerik olduğu için
    duruyor. `OpportunitiesPage`in `saltOkunur` dalı buradan artık
    çağrılmıyor; prop ve dal bileşende duruyor — silmek ayrı bir iş,
    burası küçük tutuldu.
  */
  const kabukRolu: 'student' | 'company' = session?.role === 'company' ? 'company' : 'student';
  /* 21 Aralık 2026: vitrin telefonda da (kullanıcı isteği); ilan listesi /staj-ilanlari'nda. */
  const anaSayfaVitriniGoster = kabukRolu === 'student' && temizYol === '/' && !stajIlanlariAdresi;

  /*
    ONAY BEKLEYEN İŞVEREN (7 Kasım 2026, kullanıcı kararı)

    "İşverenim" diye kaydolup şirketi henüz onaylanmamış hesap işveren
    görünümünde: üst çubukta "İşveren hesabı", öğrenci profili (/cv) yerine
    şirket profili sayfası. Yetki DEĞİŞMİYOR — RLS'e göre hâlâ öğrenci
    hesabı; değişen yalnız gösterilen yüz. Niyet kullanıcı üst verisinde
    (kayit_niyeti), şirket profili gönderilince de yazılıyor.
  */
  const bekleyenIsveren = Boolean(session && session.kayitNiyeti === 'isveren' && !sirketUyesi && kabukRolu !== 'company');
  const [isverenTalepDurumu, setIsverenTalepDurumu] = useState<'bekliyor' | 'onaylandi' | 'reddedildi' | null>(null);
  React.useEffect(() => {
    if (!bekleyenIsveren || !session) {
      setIsverenTalepDurumu(null);
      return;
    }
    let iptal = false;
    import('./lib/isveren-baslangic')
      .then((m) => m.benimSonTalebim(session.userId))
      .then((t) => !iptal && setIsverenTalepDurumu(t?.durum ?? null))
      .catch(() => !iptal && setIsverenTalepDurumu(null));
    return () => {
      iptal = true;
    };
  }, [bekleyenIsveren, session?.userId, isverenTalepSurumu]);
  React.useEffect(() => {
    if (!bekleyenIsveren) return;
    if (temizYol === '/cv' || temizYol === '/cv/yazdir') navigate('/isveren/baslangic', { degistir: true });
  }, [bekleyenIsveren, temizYol]);
  /*
    TEK İŞVEREN KAPISI (9 Kasım 2026)

    Şirketi olmayan giriş yapmış hesap eski sahiplenme sayfasına
    (/isveren/ilan-ver) ya da boş panele düşmüyor: şirket profili sayfası
    tek kapı. Şirketi olan hesap o sayfaya gelirse panele geçiyor.
    Üyelik okunmadan karar verilmiyor.
  */
  React.useEffect(() => {
    if (!session || !uyelikOkundu || isAdmin) return;
    if (temizYol === '/isveren/baslangic' && sirketUyesi) {
      navigate('/sirket/ilanlar', { degistir: true });
      return;
    }
    if (sirketUyesi) return;
    if (
      temizYol === '/isveren/ilan-ver' ||
      SIRKET_PANEL_YOLLARI.some((p) => temizYol === p || temizYol.startsWith(`${p}/`))
    ) {
      navigate('/isveren/baslangic', { degistir: true });
    }
  }, [session, uyelikOkundu, sirketUyesi, isAdmin, temizYol]);
  /* Şirket hesapları kapalıyken (lib/acik-site) hesap ve panel adresleri e-postayla ilan sayfasına gidiyor. */
  React.useEffect(() => {
    if (UYE_GIRISI_ACIK || !sessionReady || session) return;
    if (
      temizYol === '/isveren/ilan-ver' ||
      temizYol === '/isveren/baslangic' ||
      SIRKET_PANEL_YOLLARI.some((p) => temizYol === p || temizYol.startsWith(`${p}/`))
    ) {
      navigate('/isveren', { degistir: true });
    }
  }, [sessionReady, session, temizYol]);
  /*
    /sirket/mesajlar YOKTU (404, 10 Kasım 2026): mesajlar herkes için ortak
    /mesajlar ekranında. Ara katman bu yolu panel yolu sayıp kabuğu veriyor
    (yönlendirme hedefi yazılmış sayfa olmak zorunda, /mesajlar değil);
    buradan herkes /mesajlar'a geçiyor.
  */
  React.useEffect(() => {
    if (temizYol === '/sirket/mesajlar' || temizYol.startsWith('/sirket/mesajlar/')) {
      navigate(temizYol.replace('/sirket/mesajlar', '/mesajlar'), { degistir: true });
    }
  }, [temizYol]);
  React.useEffect(() => {
    if (kabukRolu !== 'company') return;
    /*
      /isveren/ilan-ver sahiplenme/başlangıç sayfası; şirket üyesine anlamsız.
      Eski /sirket → /isveren/ilan-ver 301'i tarayıcı önbelleğinde kalan
      hesap da buradan paneline geliyor (10 Kasım 2026).
    */
    if (temizYol === '/' || temizYol === '/sirket' || temizYol === '/isveren/ilan-ver') {
      navigate('/sirket/ilanlar', { degistir: true });
    }
    else if (temizYol === '/cv' || temizYol === '/cv/yazdir') navigate('/sirket/profil', { degistir: true });
    else if (FIRSAT_LISTE_YOLLARI.has(temizYol)) navigate('/sirket/basvuranlar', { degistir: true });
  }, [kabukRolu, temizYol]);

  /*
    BİLDİRİM PANELİ ÜST ÇUBUĞUN YANINDA

    P0: zile basılıyor, durum `acik` oluyor, ama PANEL HİÇBİR YERDE
    ÇİZİLMİYORDU. Merkez yalnızca işveren panelinin döndüğü dalda
    bağlanmıştı; öğrenci tarafındaki bütün dallar zili gösteriyor ama
    paneli mount etmiyordu. Yani tetikleyici sağlamdı — ölçüldü: gerçek
    `<button type="button">`, 44×44, `pointer-events: auto`, merkez
    koordinatındaki elementFromPoint düğmenin içinde ve tıklama
    durumu değiştiriyor — kaybolan şey render'dı.

    Panel `ustCubuk` ile aynı ifadeye bağlanıyor: zili çizen her dal
    paneli de çiziyor, ikisi ayrı düşemiyor. Merkez zaten `createPortal`
    ile `document.body` altına gidiyor, dolayısıyla başlık ağacının
    içinde durması yerleşimi etkilemiyor.
  */
  /*
    BAĞLANTI İSTEĞİ ZİLİN ALTINDAN YANITLANIYOR

    İsteği KİM gönderdi: bildirimin `anahtar` alanından okunuyor
    ("baglanti_istegi:<isteyen>:<alıcı>"). Bildirim satırında ayrıca bir
    kullanıcı kimliği tutmak gerekmiyor; olayın kimliği zaten tarafları
    taşıyor.

    ÜÇ İŞ SIRAYLA: isteği yanıtla, bildirimi okundu yap, listeyi ve
    sayacı tazele. Üçü de sunucudan yeniden okunuyor — yerelde iyimser
    bir durum tutmuyoruz, çünkü yanıt başarısız olsa bile ekranda
    "kabul edildi" kalırdı.
  */
  const baglantiIsteginiYanitla = React.useCallback(
    async (bildirimId: string, karar: 'kabul' | 'red'): Promise<BaglantiYanitSonucu> => {
      const kimlik = session?.userId;
      if (!kimlik) return 'gecersiz';
      const satir = bildirim.bildirimler.find((b) => b.id === bildirimId);
      const parcalar = (satir?.anahtar ?? '').split(':');
      const isteyen = parcalar.length === 3 ? parcalar[1] : null;
      if (!isteyen) return 'gecersiz';

      /*
        "ZATEN KABUL EDİLMİŞ" BİR HATA DEĞİL

        `baglantiYanitla` yalnız `durum='bekliyor'` satırı güncelliyor;
        istek başka bir yerden (ya da önceki bir tıklamayla) yanıtlandıysa
        hiçbir satır dönmüyor ve fonksiyon hata fırlatıyor. Bu hatayı
        olduğu gibi ekrana yazmak yanlış olurdu: kullanıcı bağlantıyı
        kurmuş, ekran ona "bu istek artık geçerli değil" diyordu
        (bildirildi ve canlıda ölçüldü — bağlantı kurulmuştu).

        Hata yakalanınca GERÇEK DURUM sunucuya soruluyor. Kabul edilmişse
        sonuç başarı; değilse gerçekten geçersiz.
      */
      let sonuc: BaglantiYanitSonucu;
      try {
        await baglantiYanitla(kimlik, isteyen, karar);
        sonuc = karar;
      } catch {
        const bilgi = await baglantiDurumu(isteyen).catch(() => null);
        sonuc = bilgi?.durum === 'kabul' ? 'kabul' : 'gecersiz';
      }

      if (satir) await bildirim.okunduYap(satir);
      await bildirim.ac();
      return sonuc;
    },
    [session?.userId, bildirim],
  );

  /*
    BEKLEYEN İSTEKLER PANEL AÇILINCA BİR KEZ OKUNUYOR

    İsteğin yanıtlanıp yanıtlanmadığı yalnız bileşenin belleğindeydi:
    sayfa yenilenince kabul edilmiş bir istek yeniden "Kabul et /
    Reddet" gösteriyordu. Bellek bir gerçeğin kaynağı olamaz.

    Liste panel her açıldığında bir kez çekiliyor — bildirim başına bir
    sorgu değil. Gelen istekler "bekliyor", kurulmuş bağlantılar
    "kabul"; ikisinde de olmayan istek geçmişte kalmış demek (geri
    çekilmiş ya da reddedilmiş) ve satırda ne düğme ne sonuç yazıyor.
  */
  const [baglantiHaritasi, setBaglantiHaritasi] = useState<Record<string, IstekDurumu>>({});
  React.useEffect(() => {
    const kimlik = session?.userId ?? null;
    if (!bildirim.acik || !kimlik) return;
    let iptal = false;
    void baglantilarimiGetir(kimlik)
      .then((liste) => {
        if (iptal) return;
        const harita: Record<string, IstekDurumu> = {};
        for (const k of liste.kabul) harita[k.kisiId] = 'kabul';
        for (const k of liste.gelen) harita[k.kisiId] = 'bekliyor';
        setBaglantiHaritasi(harita);
      })
      .catch(() => {
        /* Liste alınamadı: eski davranışa düşülüyor, düğmeler çiziliyor. */
        if (!iptal) setBaglantiHaritasi({});
      });
    return () => {
      iptal = true;
    };
  }, [bildirim.acik, session?.userId]);

  /*
    BİLDİRİMDEKİ KİŞİNİN AD VE FOTOĞRAFI

    Panel açıkken, listedeki kişi kimlikleri (olay anahtarından,
    `lib/bildirim-kisisi.mjs`) için tek sorgu. Görünmeyen ya da okunamayan
    profil haritaya girmiyor; o satır tür simgesiyle kalıyor.
  */
  const [bildirimKisileri, setBildirimKisileri] = useState<
    Map<string, { ad: string; avatarYolu: string | null }>
  >(() => new Map());
  const bildirimKisiAnahtari = bildirim.acik
    ? bildirim.bildirimler
        .map((b) => bildirimKisisi(b.anahtar, session?.userId ?? null))
        .filter(Boolean)
        .sort()
        .join(',')
    : '';
  React.useEffect(() => {
    if (!bildirimKisiAnahtari) return;
    let iptal = false;
    void bildirimKisileriniGetir(bildirimKisiAnahtari.split(','))
      .then((harita) => {
        if (!iptal) setBildirimKisileri(harita);
      })
      .catch(() => {
        if (!iptal) setBildirimKisileri(new Map());
      });
    return () => {
      iptal = true;
    };
  }, [bildirimKisiAnahtari]);
  const bildirimKisiBilgisi = React.useCallback(
    (b: { anahtar: string | null }) => {
      const kimlik = bildirimKisisi(b.anahtar, session?.userId ?? null);
      return kimlik ? (bildirimKisileri.get(kimlik) ?? null) : null;
    },
    [bildirimKisileri, session?.userId],
  );

  /*
    BEĞENİLEN PAYLAŞIMIN ÖZETİ VE KAPAĞI

    Kişi çözümüyle aynı desen: panel açıkken, listedeki paylaşım
    kimlikleri (olay anahtarından, `lib/bildirim-icerigi.mjs`) için tek
    sorgu. Görünmeyen paylaşım haritaya girmiyor; o satır önizlemesiz
    kalıyor — "silinmiş paylaşım" gibi bir yer tutucu çizilmiyor.

    NEDEN: "… paylaşımını beğendi" satırları birbirinin aynısıydı ve
    hangi paylaşımın beğenildiği hiçbir yerde yazmıyordu.
  */
  const [bildirimIcerikleri, setBildirimIcerikleri] = useState<
    Map<string, { ozet: string | null; kapakYolu: string | null }>
  >(() => new Map());
  const bildirimIcerikAnahtari = bildirim.acik
    ? bildirim.bildirimler
        .map((b) => bildirimIcerigi(b.anahtar))
        .filter(Boolean)
        .sort()
        .join(',')
    : '';
  React.useEffect(() => {
    if (!bildirimIcerikAnahtari) return;
    let iptal = false;
    void bildirimIcerikleriniGetir(bildirimIcerikAnahtari.split(','))
      .then((harita) => {
        if (!iptal) setBildirimIcerikleri(harita);
      })
      .catch(() => {
        if (!iptal) setBildirimIcerikleri(new Map());
      });
    return () => {
      iptal = true;
    };
  }, [bildirimIcerikAnahtari]);
  const bildirimIcerikBilgisi = React.useCallback(
    (b: { anahtar: string | null }) => {
      const kimlik = bildirimIcerigi(b.anahtar);
      return kimlik ? (bildirimIcerikleri.get(kimlik) ?? null) : null;
    },
    [bildirimIcerikleri],
  );

  /*
    BAŞVURU BİLDİRİMİNİN ŞİRKET LOGOSU YA DA ADAY FOTOĞRAFI

    Kişi ve içerik çözümüyle aynı desen: panel açıkken, listedeki başvuru
    bildirimlerinin `application_id`'leri için tek sorgu. Yalnız görseli
    olabilecek türler soruluyor (öğrencinin başvuru durumu bildirimleri
    ve işverenin "Yeni başvuru"su); öteki türler için sorgu atılmıyor.

    Hangi görselin gösterileceği `basvuruGorseli`nin kararı — aday
    fotoğrafının rıza, başvuru yolu, şirket doğrulaması ve adres kuralı
    orada. Burada ikinci bir kural yok. Okunamayan başvuru (RLS) haritaya
    girmiyor, sorgu hata verirse harita boşalıyor: satırlar tür simgesi
    ve sunucu metniyle kalıyor.
  */
  const [bildirimBasvurulari, setBildirimBasvurulari] = useState<Map<string, BildirimBasvurusu>>(
    () => new Map(),
  );
  const bildirimBasvuruAnahtari = bildirim.acik
    ? Array.from(
        new Set(
          bildirim.bildirimler
            .filter((b) => OGRENCI_BASVURU_TURLERI.has(b.tur) || ADAY_FOTOGRAFLI_TURLER.has(b.tur))
            .map((b) => b.basvuruId)
            .filter((k): k is string => Boolean(k)),
        ),
      )
        .sort()
        .join(',')
    : '';
  React.useEffect(() => {
    if (!bildirimBasvuruAnahtari) return;
    let iptal = false;
    void bildirimBasvurulariniGetir(bildirimBasvuruAnahtari.split(','))
      .then((harita) => {
        if (!iptal) setBildirimBasvurulari(harita);
      })
      .catch(() => {
        if (!iptal) setBildirimBasvurulari(new Map());
      });
    return () => {
      iptal = true;
    };
  }, [bildirimBasvuruAnahtari]);
  /*
    YÖNETİCİ TALEP BİLDİRİMİNDE ŞİRKET LOGOSU (12 Kasım 2026): yeni şirket
    ve sahiplenme talebi satırları; olay kimliği dedupe_key'de. Yalnız
    yöneticide ve panel açıkken; logo yoksa satır simgeyle kalıyor.
  */
  const [talepGorselleri, setTalepGorselleri] = useState<Map<string, { sirketAdi: string | null; logo: string | null }>>(
    () => new Map(),
  );
  /* İlan anahtarları (takip edilen şirketin yeni ilanı, kapanan kayıtlı ilan) herkeste; talepler yalnız yöneticide. */
  const talepGorselAnahtari = bildirim.acik
    ? Array.from(
        new Set(
          bildirim.bildirimler
            .map((b) => talepAnahtari(b.anahtar))
            .filter((k): k is { tur: 'talep' | 'sahiplenme' | 'ilan'; id: string } => Boolean(k) && (isAdmin || k!.tur === 'ilan'))
            .map((k) => `${k.tur}:${k.id}`),
        ),
      )
        .sort()
        .join(',')
    : '';
  React.useEffect(() => {
    if (!talepGorselAnahtari) return;
    let iptal = false;
    const anahtarlar = talepGorselAnahtari.split(',').map((k) => {
      const [tur, id] = k.split(':');
      return { tur: tur as 'talep' | 'sahiplenme' | 'ilan', id };
    });
    void talepBildirimGorselleri(anahtarlar).then((h) => {
      if (!iptal) setTalepGorselleri(h);
    });
    return () => {
      iptal = true;
    };
  }, [talepGorselAnahtari]);

  const bildirimBasvuruBilgisi = React.useCallback(
    (b: { tur: string; basvuruId: string | null; anahtar?: string | null }) => {
      if (b.basvuruId) {
        const g = basvuruGorseli(b.tur, bildirimBasvurulari.get(b.basvuruId) ?? null, import.meta.env.VITE_SUPABASE_URL);
        if (g) return g;
      }
      const k = talepAnahtari(b.anahtar ?? null);
      const g = k ? talepGorselleri.get(`${k.tur}:${k.id}`) : undefined;
      if (g) return { tip: 'sirket' as const, sirketAdi: g.sirketAdi, logo: g.logo, ilanAdi: null };
      /*
        Geri kalan her şey StajımVar'dan (1 Aralık 2026, kullanıcı isteği):
        sistem türleri ve bir kişiye ya da başvuruya bağlanamayan bildirimler
        (uygun yeni ilanlar özeti, profil tamamla…). Kişi türlerinde görsel
        kişinin fotoğrafı (`kisi`), o yüzden onlar burada logo almıyor.
      */
      return sistemBildirimiMi(b.tur) || !KISI_BILDIRIM_TURLERI.has(b.tur)
        ? { tip: 'sirket' as const, sirketAdi: 'StajımVar', logo: STAJIMVAR_LOGOSU, ilanAdi: null }
        : null;
    },
    [bildirimBasvurulari, talepGorselleri],
  );

  /* Bildirimin işaret ettiği kişi, olayın kimliğinden okunuyor. */
  const istekDurumu = React.useCallback(
    (b: { anahtar: string | null }): IstekDurumu => {
      const parcalar = (b.anahtar ?? '').split(':');
      const isteyen = parcalar.length === 3 ? parcalar[1] : null;
      if (!isteyen) return 'bekliyor';
      return baglantiHaritasi[isteyen] ?? 'yok';
    },
    [baglantiHaritasi],
  );

  const ogrenciBildirimleri = bildirim.acik ? (
    <BildirimMerkezi
      bildirimler={bildirim.bildirimler}
      okunmamis={bildirim.okunmamis}
      yukleniyor={bildirim.yukleniyor}
      renk="#2563EB"
      onKapat={bildirim.kapat}
      onAc={bildirimAc}
      onTumunuOkundu={() => void bildirim.tumunuOkunduYap()}
      onSil={bildirim.sil}
      onBaglantiYanitla={baglantiIsteginiYanitla}
      istekDurumu={istekDurumu}
      kisi={bildirimKisiBilgisi}
      icerik={bildirimIcerikBilgisi}
      basvuru={bildirimBasvuruBilgisi}
    />
  ) : null;

  /*
    CANONICAL HER YOL DEĞİŞİMİNDE GÜNCELLENİYOR

    Sayfalar sunucuda ön render ediliyor ve doğrudan açıldıklarında doğru
    canonical ile geliyor. Ama uygulama içinde gezinildiğinde belge aynı
    kalıyor: ana sayfadan bir ilana tıklandığında yalnızca başlık
    değişiyordu, canonical ve og:url ANA SAYFAYI göstermeye devam ediyordu.
    Ölçüldü ve doğrulandı.

    Burada merkezî yapılıyor çünkü başlık yirmi altı ayrı yerde ayarlanıyor;
    her birine ayrı ayrı canonical eklemek, eklenmeyen bir tanesinin sessizce
    yanlış kalması demekti. Zengin veri taşıyan sayfalar (ilan, şirket)
    ayrıca kendi og:title ve açıklamasını yazıyor.
  */
  React.useEffect(() => {
    const adres = `https://stajimvar.com${temizYol === '/' ? '/' : temizYol}`;

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = adres;

    let ogUrl = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = adres;
  }, [temizYol]);

  /*
    HESAP MENÜSÜ (29 Aralık 2026) — üst çubuktaki profil resminin altında,
    yalnız masaüstünde. Zaten /cv'deyken `pushState` ekrana haber vermiyor;
    `stajimvar:cv-adresi` olayı profili yeni adrese uyduruyor.
  */
  const profilEkraniAc = (to: '/cv' | '/cv#disaridan' | '/cv#ayarlar') => {
    if (window.location.pathname + window.location.hash === to) window.scrollTo(0, 0);
    else navigate(to);
    window.dispatchEvent(new Event('stajimvar:cv-adresi'));
  };
  const hesapEkraniIzi = (ekran: HesapEkrani) => {
    window.history.replaceState({ ...window.history.state, hesapEkrani: ekran }, '');
  };
  const hesapMenusu: HesapMenusuEylemleri = {
    profil: () => profilEkraniAc('/cv'),
    /* Onay bekleyen işverende /cv işveren başlangıcına gidiyor; öğrenci satırları orada karşılıksız. */
    ...(bekleyenIsveren
      ? {}
      : {
          aktivite: () => {
            if (hesapEkraniOku() === 'aktivite') return;
            navigate('/');
            if (window.location.pathname !== '/') return;
            hesapEkraniIzi('aktivite');
            setActiveTab('applications');
            setActiveSubTab('all');
          },
          kaydedilenler: () => {
            if (hesapEkraniOku() === 'kaydedilenler') return;
            kaydedilenleriAc();
            if (window.location.pathname === '/staj-ilanlari') hesapEkraniIzi('kaydedilenler');
          },
          baskasiGibi: () => profilEkraniAc('/cv#disaridan'),
          ayarlar: () => profilEkraniAc('/cv#ayarlar'),
        }),
  };
  /* Sol menü kalktı; hesap menüsünden açılan iki ekranın profile dönüşü. Telefonda değişiklik yok. */
  const profileDon = (
    <a
      href="/cv"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate('/cv');
      }}
      className={`hidden min-h-11 w-fit items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 lg:inline-flex ${ODAK_HALKASI}`}
    >
      <ArrowLeft aria-hidden className="h-4 w-4" /> Profilime dön
    </a>
  );

  /**
   * ÜST ÇUBUK HER SAYFADA SABİT
   *
   * Önce yalnızca ana sekmelerde vardı: rehber, bölüm, araç, işveren ve
   * yasal sayfalar kendi sade başlığını (geri oku + logo) çiziyordu.
   * Kullanıcı rehbere girdiğinde arama kutusu, sekmeler ve profili
   * kayboluyordu; siteden çıkmış gibi oluyordu ve geri dönmenin tek yolu
   * geri okuydu.
   *
   * Artık aynı çubuk her yerde. Alt sayfalar `SayfaKabugu` ile çiziliyor ve
   * o bileşen kendi başlığını artık çizmiyor — iki başlık üst üste binmesin.
   */
  const ustCubuk = (
    <>
    <Header
      hesapEtiketi={
        bekleyenIsveren
          ? isverenTalepDurumu === 'bekliyor'
            ? 'İşveren hesabı · onay bekleniyor'
            : 'İşveren hesabı'
          : undefined
      }
      activeTab={safeTab}
      setActiveTab={(sekme) => {
        // Alt sayfadayken sekmeye basılırsa önce ana sayfaya dönülüyor.
        // /staj-ilanlari zaten ilan listesi: "İlanlar" sekmesi orada kalıyor.
        if (temizYol !== '/' && !(stajIlanlariAdresi && sekme === 'internships')) navigate('/');
        handleTabChange(sekme);
      }}
      activeSubTab={activeSubTab}
      setActiveSubTab={setActiveSubTab}
      userRole={kabukRolu}
      setUserRole={setUserRole}
      activeStudent={activeStudent}
      activeCompany={activeCompany}
      allCompanies={allCompanies}
      onSelectCompany={handleSelectCompany}
      applicationsCount={applications.length}
      /*
        Üst çubuktaki hesap bağlantısı ve alt çubuktaki Profil birleşik
        ekrana gidiyor: sol sütunda profil/CV kartı, sağ sütunda sosyal
        fotoğraf portfolyosu. Sekme durumunu değiştirmek yetmezdi — alt
        sayfadayken adres değişmiyor ve düğme hiçbir şey yapmamış gibi
        görünüyordu.
      */
      onOpenProfilVeCv={() => navigate('/cv')}
      hesapMenusu={hesapMenusu}
      sosyalAvatarYolu={sosyalAvatarYolu}
      onOpenGuides={() => navigate('/rehber')}
      onOpenOpportunities={() => navigate('/firsatlar')}
      onOpenStajIlanlari={() => {
        if (!stajIlanlariAdresi) navigate('/staj-ilanlari');
        handleTabChange('internships');
      }}
      /*
        Masaüstü "Ana Sayfa" sekmesi (17 Aralık 2026 hata): yalnız sekme
        durumunu 'internships' yapıyordu; /staj-ilanlari'ndayken durum zaten
        oydu, adres değişmiyordu ve tıklama hiçbir şey yapmıyordu.
      */
      onOpenAnaSayfa={() => {
        if (temizYol !== '/') navigate('/');
        handleTabChange('internships');
      }}
      /*
        "Ücretsiz İlan Ver" ilan verme sayfasına götürüyor. Zaten oradaysa
        götürecek yer yok: kayıt penceresini açıyor, yoksa düğme hiçbir şey
        yapmıyormuş gibi görünüyordu.
      */
      /*
        ISVEREN KAPISI TEK YERE BAKIYOR

        Once dogrudan /isveren/ilan-ver'e (sahiplenme formuna) gidiyordu:
        sirketi henuz tanimayan bir IK calisani, ne oldugunu anlamadan bir
        arama kutusuyla karsilasiyordu. Artik once /isveren landing'i
        aciliyor; sahiplenme oradan bir adim sonra.
      */
      onOpenEmployer={() =>
        temizYol === '/isveren/ilan-ver'
          ? isverenGirisiAc('register', '/isveren/ilan-ver')
          : navigate('/isveren')
      }
      onOpenEmployerLogin={AUTH_ENABLED && UYE_GIRISI_ACIK ? (kip) => isverenGirisiAc(kip) : undefined}
      /*
        Şirket yetkisi olmayan kişiye panel değil KAPI gösteriliyor.
        Yetkiyi burada değil veritabanı biliyor; panel açılırken bağlam
        okunuyor ve üyelik yoksa kullanıcı zaten ilan verme sayfasına
        düşüyor. Buradaki yönlendirme yalnızca yolu kısaltıyor.
      */
      /* Şirket kabuğunda "İşveren paneline dön" düğmesi anlamsız: zaten orada. */
      onDunyaDegistir={kabukRolu === 'company' ? undefined : sirketDunyasinaGec}
      okunmamisBildirim={bildirim.okunmamis}
      onBildirimAc={() => void bildirim.ac()}
      sirketUyesiMi={sirketUyesi}
      sirketAdi={sirketAdi}
      sirketLogosu={sirketLogosu}
      bulunulanYol={temizYol}
      sirketAramasi={sirketAramasi}
      onSirketAramaDegis={setSirketAramasi}
      searchQuery={aramaTerimi}
      onSearchChange={(q) => {
        setAramaTerimi(q);
        /*
          YAZARKEN SAYFA DEĞİŞMİYOR (28 Aralık 2026): ilk harfte ilan
          sayfasına gidiliyordu; üst çubuk o geçişte yeniden kurulduğu için
          odak düşüyor, "mark" yazan kişinin kutusunda "m" kalıyordu
          (ölçüldü, /firsatlar). Gidiş "Ara"/Enter'da: Header
          `ustAramaGonder` terimi /staj-ilanlari'na taşıyor. Rehber ve ilan
          listesi terimi olduğu yerde süzüyor.
        */
      }}
      /*
        Sosyal sayfalarda (/cv, /profil, /topluluklar, /baglantilar) üst
        çubuktaki kutu kişi arıyor ve sonuç satırı /profil/<ad>'a gidiyor.
        Yazılan metin `onSearchChange`e GİRMİYOR: kişi adı ilan aramasının
        terimine karışırdı. Gezinme bu yüzden ayrı prop.
      */
      onNavigate={navigate}
      isAdmin={isAdmin}
      onOpenAdmin={() => navigate('/yonetim')}
      isLoggedIn={isLoggedIn}
      onOpenLogin={AUTH_ENABLED && UYE_GIRISI_ACIK ? handleOpenLogin : undefined}
      /* Oturum izi varsa okunana dek "Giriş yap" yazılmıyor; ana sayfadaki `seninIcin` ile aynı ölçüt. */
      oturumOkunuyor={!sessionReady && oturumIziVar(window.location, () => Object.keys(window.localStorage))}
      onOpenRegister={AUTH_ENABLED && YENI_UYELIK_ACIK ? handleOpenRegister : undefined}
      onLogout={handleLogout}
    />
    {ogrenciBildirimleri}
    </>
  );

  /** İçerik sayfalarını üst çubukla birlikte çizer. */
  /*
    GİRİŞ MODALI İÇERİK SAYFALARINDA DA ÇİZİLMELİ

    Modal yalnızca ana uygulama ağacında duruyordu; içerik sayfaları (fırsat
    detayı, şirket sayfası, hukuki metinler) o ağaca hiç ulaşmadan erken
    `return` ediyor. Sonuç: bu sayfalardaki "Giriş yap" ve "Kaydet"
    düğmeleri durumu değiştiriyor ama ekranda hiçbir şey açılmıyordu —
    ölçüldü, iki sayfada da tıklama sessizce kayboluyordu.
  */
  /*
    PENCERE KAPALIYKEN AĞACA HİÇ KURULMUYOR.

    `AuthModal` gecikmeli bir parça (42 KB kaynak) ve burada koşulsuz
    çiziliyordu: `isOpen={false}` ile bile React parçayı indirmek için
    beklemek zorunda kalıyordu, yani siteye giren herkes giriş
    penceresinin inmesini bekliyordu. Bileşen kapalıyken zaten `null`
    dönüyor (`if (!isOpen) return null`) ve kip her açılışta
    `initialMode`'a çekiliyor — koşullu kurulum davranışı değiştirmiyor.

    Kendi `Suspense` sınırı da şart: sınır olmasaydı bekleme en
    yukarıdaki sınıra çıkar ve pencere açılırken tüm sayfa yerine ön
    render kopyası çizilirdi.
  */
  const girisModali = !isAuthModalOpen ? null : (
    <Suspense fallback={null}>
    <AuthModal
      isOpen={isAuthModalOpen}
      onClose={() => setIsAuthModalOpen(false)}
      initialMode={authModalMode}
      allCompanies={allCompanies}
      activeCompanyId={activeCompanyId}
      onSelectCompany={handleSelectCompany}
      onCreateCompany={handleCreateCompany}
      onSuccess={handleAuthSuccess}
      baglam={authBaglam}
      /* İşveren penceresinden Google/Microsoft: dönüş şirket profili sayfası;
         niyet orada hesaba yazılıyor (IsverenBaslangic). Şirketi olan oradan panele geçer. */
      oauthDonusYolu={authBaglam === 'isveren' && !sirketUyesi ? '/isveren/baslangic' : authDonusYolu ?? undefined}
      uyelikNotu={authBaglam === 'ogrenci' ? uyelikNotu : null}
      onIsverenSayfasi={() => {
        setIsAuthModalOpen(false);
        navigate('/isveren');
      }}
    />
    </Suspense>
  );

  /*
    BAŞVURU PENCERESİ TEK YERDE

    Yalnız ana kabukta çiziliyordu; ilan detay sayfasındaki (`/ilan/…`)
    "StajımVar ile Başvur" düğmesi `applyTarget`i dolduruyor ama pencere o
    rotada çizilmiyordu. Aynı öğe iki kabuğa da giriyor.
  */
  const hesapSilmePenceresi = hesapSilme ? (
    <Suspense fallback={null}>
      <HesapSilmePenceresi tur={hesapSilme} onKapat={() => setHesapSilme(null)} onSilindi={hesapSilindi} />
    </Suspense>
  ) : null;

  const basvuruPenceresi = applyTarget ? (
    <Suspense fallback={null}>
      <ApplyDialog
        listing={applyTarget.listing}
        alreadyApplied={applications.some((a) => a.listingId === applyTarget.listing.id)}
        onClose={() => setApplyTarget(null)}
        onSubmit={submitApplication}
        /*
          BAŞVURU ÖNCESİ İLETİŞİM KONTROLÜ: paylaşılacak değerler gerçek
          profilden geliyor. Telefon eksikse diyalog aynı ekranda
          tamamlatıyor; zorunlu değil.
        */
        paylasilacak={
          activeStudent
            ? {
                ad: activeStudent.fullName ?? '',
                eposta: activeStudent.email ?? '',
                telefon: activeStudent.phone ?? '',
              }
            : undefined
        }
        onTelefonKaydet={
          activeStudent
            ? async (telefon) => {
                await saveStudentProfile(activeStudent.id, { phone: telefon });
                setStudent((ö) => (ö ? { ...ö, phone: telefon } : ö));
              }
            : undefined
        }
        /*
          Fotoğraf zorunlu (20270224010000): sosyal satır henüz okunmadıysa
          (undefined) "var" sayılıyor — istemci engellemiyor, sunucu denetliyor.
        */
        fotografVar={sosyalAvatarYolu === undefined || Boolean(sosyalAvatarYolu || activeStudent?.avatarUrl)}
        onFotografYukle={
          session && activeStudent
            ? async (dosya) => {
                const [{ kareyeCevir }, { profilFotografiYukle, SosyalHata }] = await Promise.all([
                  import('./components/sosyal/ProfilFotografiYukleme'),
                  import('./lib/queries/sosyal'),
                ]);
                let kare;
                try {
                  kare = await kareyeCevir(dosya);
                } catch {
                  throw new Error('Bu dosya açılamadı. JPEG, PNG ya da WEBP bir fotoğraf seç.');
                }
                try {
                  const yol = await profilFotografiYukle(session.userId, {
                    veri: kare.veri,
                    uzanti: kare.uzanti,
                    genislik: kare.kenar,
                    yukseklik: kare.kenar,
                    alt: null,
                  });
                  setSosyalAvatarYolu(yol);
                } catch (sorun) {
                  throw new Error(
                    sorun instanceof SosyalHata && sorun.kod === 'satir-yok'
                      ? sorun.message
                      : 'Fotoğraf eklenemedi. Yeniden deneyebilirsin.',
                  );
                }
              }
            : undefined
        }
        /* Okul ve bölüm zorunlu (20270224010000): eksikse pencerede tamamlanıyor. */
        okulBolum={activeStudent ? { okul: activeStudent.university ?? '', bolum: activeStudent.department ?? '' } : undefined}
        onOkulBolumKaydet={
          activeStudent
            ? async (okul, bolum) => {
                await saveStudentProfile(activeStudent.id, { university: okul, department: bolum });
                setStudent((ö) => (ö ? { ...ö, university: okul, department: bolum } : ö));
              }
            : undefined
        }
        /* Yalnız CV'si olmayan öğrenciye; dönüşte aynı ilanın penceresi yeniden açılıyor. */
        onCvOlustur={
          activeStudent && !cvVarMi(activeStudent)
            ? () => {
                const ilan = applyTarget.listing;
                setApplyTarget(null);
                setCvAkisi({ baslangic: 'form', ilan });
              }
            : undefined
        }
      />
    </Suspense>
  ) : null;

  const cvPenceresi =
    cvAkisi && session && activeStudent ? (
      <Suspense fallback={null}>
        <CvOlusturucu
          student={activeStudent}
          kullaniciId={session.userId}
          fotografYolu={sosyalAvatarYolu ?? null}
          baslangic={cvAkisi.baslangic}
          ilanaDonus={Boolean(cvAkisi.ilan)}
          onKaydet={handleUpdateProfile}
          onFotografKaydedildi={(yol) => {
            setSosyalAvatarYolu(yol);
            showToast('Fotoğrafın kaydedildi.');
          }}
          onKapat={(sebep) => {
            const ilan = cvAkisi.ilan;
            const yenidenKarar = cvAkisi.yenidenKarar;
            setCvAkisi(null);
            if (sebep !== 'ilanlar') return;
            if (ilan && yenidenKarar) {
              /*
                Akış `/cv`de açıldı ve başvuru penceresi o rotada
                çizilmiyor (`basvuruPenceresi` yalnız ana kabukta ve
                `/ilan/` rotasında): önce ilanın kendi sayfasına
                dönülüyor, karar orada veriliyor.
              */
              navigate(`/ilan/${listingSlug(ilan)}`);
              handleApplyToJob(ilan, yenidenKarar.matchScore);
              return;
            }
            if (ilan) {
              /* Geldiği ilanın başvuru penceresine geri. */
              setApplyTarget({ listing: ilan, matchScore: 0 });
              return;
            }
            ilanListesiniAc();
          }}
          onPdf={() => {
            setCvAkisi(null);
            navigate('/cv/yazdir');
          }}
          onProfil={() => {
            setCvAkisi(null);
            navigate('/cv');
          }}
        />
      </Suspense>
    ) : null;

  /* Eksik ad penceresi: oturum açık her sayfada çizilebilmeli. */
  const adSorusu = adSoruluyor ? (
    <Suspense fallback={null}>
    <ProfilTamamla
      isveren={authBaglam === 'isveren'}
      onKapat={() => setAdSoruluyor(false)}
      onKaydedildi={(ad) => {
        setAdSoruluyor(false);
        setSession((o) => (o ? { ...o, displayName: ad } : o));
        showToast(`Hoş geldin, ${ad}!`);
      }}
    />
    </Suspense>
  ) : null;
  /*
    OKUL, BÖLÜM VE ŞEHİR ZORUNLU (17 Kasım 2026): öğrenci profilinde biri
    eksikse kapatılamayan pencere (ayrıntısı OgrenciTemelBilgileri.tsx).
    Ad sorusu açıkken beklemede: önce ad, sonra okul.
  */
  const temelBilgiSorusu =
    session?.role === 'student' &&
    activeStudent &&
    activeStudent.id === session.userId &&
    !adSoruluyor &&
    temelBilgilerEksik({
      university: activeStudent.university,
      department: activeStudent.department,
      city: activeStudent.city ?? '',
    }) ? (
      <Suspense fallback={null}>
        <OgrenciTemelBilgileri
          baslangic={{
            university: activeStudent.university ?? '',
            department: activeStudent.department ?? '',
            city: activeStudent.city ?? '',
          }}
          onKaydet={async (bilgi) => {
            await saveStudentProfile(activeStudent.id, bilgi);
            setStudent((o) => (o ? { ...o, ...bilgi } : o));
            showToast('Bilgilerin kaydedildi.');
          }}
          onCikis={() => void handleLogout()}
        />
      </Suspense>
    ) : null;
  /* Ad sorusu ve CV akışı aynı noktadan her kabuğa giriyor. */
  const adPenceresi = (
    <>
      {adSorusu}
      {temelBilgiSorusu}
      {cvPenceresi}
    </>
  );

  /*
    ÇEREZ BANDI HER İKİ KABUKTA DA

    Band önce yalnızca ana kabuğun return'ünde duruyordu. İçerik sayfaları
    (`icerikSayfasi`) oraya HİÇ ULAŞMIYOR — erken dönüyorlar. Ölçüldü:
    /rehber/... sayfasında band çıkmıyordu, yani reklamın gösterildiği
    sayfalarda rıza hiç sorulmuyordu.
  */
  const cerezBandi = (
    <CerezBandi
      acikBasla={tercihlerAcik}
      onKapat={() => setTercihlerAcik(false)}
      onKarar={() => setRizaSayaci((n) => n + 1)}
    />
  );

  /*
    `zemin` — sayfanın arka planı.

    Varsayılan gri, içeriğin beyaz kartlar hâlinde yüzdüğü sayfalar için
    doğru. Profil bunun istisnası: orada içerik kart değil YÜZEY, ve gri
    zemin üstünde beyaz bir kart olarak durunca iki yanında gri şeritler,
    bloklar arasında gri bantlar kalıyordu.
  */
  /*
    BİLDİRİM ŞERİDİ (TOAST) İKİ KABUKTA DA

    Şerit yalnız ana kabuğun return'ündeydi; içerik sayfaları
    (`icerikSayfasi`) oraya hiç ulaşmıyor. İlan sayfasındaki "Başvur"un
    bütün cümleleri ("Bu ilan artık başvuru kabul etmiyor", "Başvurmak
    için öğrenci hesabıyla giriş yapmalısın", "Profilin yükleniyor…")
    `showToast` ile veriliyordu ve o sayfada hiç görünmüyordu. Aynı öğe
    iki kabuğa da giriyor. `role="status"`: ekran okuyucu da duyuyor.
  */
  const toastBandi = toastMessage ? (
    <div
      role="status"
      aria-live="polite"
      /* Açık sohbet penceresinin soluna kayıyor; genişliği MesajPencereleri yazıyor. */
      className="fixed bottom-6 right-[calc(1.5rem+var(--mesaj-pencereleri-genisligi,0px))] z-50 bg-gray-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-gray-800 flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
      <span>{toastMessage}</span>
    </div>
  ) : null;

  /*
    ALT BİLGİ — components/Footer.tsx (20 Ekim 2026)

    Eski alt bilgi yalnız ana kabuktaydı: içerik sayfaları (rehber, bölüm,
    fırsat, yasal metinler…) alt bilgisiz açılıyordu. Aynı öğe artık iki
    kabukta da. Eski bağlantıların hepsi Footer'da duruyor (adres
    doğrulaması orada). Telefondaki sabit alt menü (Header, `lg:hidden`,
    ~60 px + güvenli alan) iki kabukta da var; son satırı örtmesin diye
    alt dolgu menü + güvenli alan kadar ve Footer'ın koyu zemininde.
  */
  const altBilgi = (
    <div className="mt-auto shrink-0 bg-[#111827] pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-0">
      <Footer onNavigate={navigate} onCookiePreferences={() => setTercihlerAcik(true)} />
    </div>
  );

  const icerikSayfasi = (icerik: React.ReactNode, zemin = 'bg-[#F9FAFB]') => (
    <div className={`min-h-screen flex flex-col ${zemin}`}>
      {ustCubuk}
      <SayfaBekleme yol={temizYol}>{icerik}</SayfaBekleme>
      {altBilgi}
      {girisModali}
      {adPenceresi}
      {cerezBandi}
      {toastBandi}
    </div>
  );

  /**
   * ANA ALAN ÖLÇÜSÜ — TEK YERDE
   *
   * Ana sayfanın `main`i ile birleşik profil ekranının `main`i aynı
   * genişlikte ve aynı kenar boşluklarında olmalı: iki farklı dize
   * olsaydı, aynı ekran iki adreste iki farklı hizada başlardı.
   */
  /*
    ÜST BOŞLUK TELEFONDA SIFIR.

    `pt-2` sayfa başlığının üstüne nefes payı bırakıyordu; başlıklar
    telefonda `sr-only` olunca o boşluk boşa çıktı ve üst çubukla liste
    arasında bant olarak kaldı. `sm:` üstünde eskisi gibi.
  */
  /*
    ALT BOŞLUK TELEFONDA DA `pb-8` (16 Aralık 2026).

    `main` telefonda 120 px + güvenli alan alt dolgu taşıyordu: sabit alt
    menü son kartı örtmesin diye. Ama her kabukta `main`in ardından alt
    bilgi (`altBilgi`) geliyor ve menü payını o zaten kendi koyu zemininde
    bırakıyor. İki pay üst üste binince ana sayfanın sonunda, alt bilgiden
    önce boş bir bant kalıyordu (kullanıcı ekran görüntüsüyle bildirdi).
  */
  const anaAlanSinifi = `flex-1 ${SAYFA_GENISLIGI} w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-0 sm:pt-3 pb-8`;


  /**
   * BAŞVURU TAKİBİ — KENDİ EKRANI
   *
   * Liste bir süre profil sayfasının içinde bir bölümdü; profilin sağ
   * sütunu sosyal portfolyoya geçince oradan çıktı. Silinmedi: hesap
   * menüsündeki "Başvurularım" satırı ve profil başlığındaki iki sayaç
   * buraya götürüyor.
   */
  const basvuruTakibi = activeStudent ? (
    <div className="max-w-5xl mx-auto space-y-3">
      {profileDon}
      {/*
        BAŞLIK BURADA, LİSTENİN İÇİNDE DEĞİL

        Liste kendi başlığını çizmiyor: bir süre profil sayfasında
        "Başvurularım" başlıklı bir bölümün İÇİNDEYDİ ve orada ikinci bir
        başlık aynı şeyi iki kez söylerdi. Ekran kendi başına durunca o
        başlığın sahibi kalmadı — sayfa doğrudan süzgeç haplarıyla
        başlıyordu ve neyin süzüldüğü hiçbir yerde yazmıyordu.

        Genişlik listenin kendi ölçüsüyle aynı (`max-w-5xl`): başlık
        kartların hizasında başlasın.
      */}
      <h1 className="text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">
        Başvurularım
      </h1>
              <ApplicationsTrackerView
                applications={applications}
                allListings={allListings}
                subTab={activeSubTab}
                onSubTabChange={setActiveSubTab}
                onExploreInternships={() => ilanListesiniAc()}
                /*
                  Geri çekme öğrencinin kendi kararı. Veritabanı
                  politikası da yalnızca bu değeri veriyor; buton
                  onun görünür karşılığı, güvenlik sınırı değil.
                */
                onWithdraw={async (id) => {
                  await withdrawApplication(id);
                  setApplications((prev) =>
                    prev.map((a) =>
                      a.id === id
                        ? { ...a, status: 'withdrawn', statusChangedAt: new Date().toISOString() }
                        : a,
                    ),
                  );
                  showToast('Başvurun geri çekildi.');
                }}
                /*
                  Paylaşım izni: dönen değer SUNUCUNUN yazdığı an (ya da
                  kapatıldıysa null). Ekran onu yazıyor, kendi tahminini değil.
                */
                /*
                  İLETİŞİM PAYLAŞIMI: kararı SUNUCU veriyor, ekranın
                  tahmini değil. Kapatıldığında şirketin erişimi
                  sunucuda kesiliyor.
                */
                onIletisimPaylasimi={async (id, acik) => {
                  const an = await iletisimPaylasimi(id, acik);
                  setApplications((prev) =>
                    prev.map((a) =>
                      a.id === id
                        ? { ...a, contactShareConsentAt: an, contactShareConsentVersion: an ? PAYLASIM_SURUMU : null }
                        : a,
                    ),
                  );
                  return an;
                }}
                /*
                  Kararı SUNUCU veriyor: dönen durum yazılıyor, ekranın
                  tahmini değil. Aynı teklife iki kez yanıt verilirse
                  işlev mevcut sonucu döndürüyor, hata değil.
                */
                onRespondToOffer={async (id, kabul) => {
                  const durum = await respondToOffer(id, kabul);
                  setApplications((prev) =>
                    prev.map((a) =>
                      a.id === id
                        ? { ...a, status: durum, statusChangedAt: new Date().toISOString() }
                        : a,
                    ),
                  );
                  showToast(
                    durum === 'offer_accepted'
                      ? 'Teklifi kabul ettin. İletişim bilgileri açıldı.'
                      : 'Teklifi reddettin.',
                  );
                  return durum;
                }}
                /*
                  Görüşme yanıtı da sunucudan dönüyor. İkinci yanıt
                  hata değil: işlev mevcut yanıtı döndürüyor.
                */
                onRespondToInterview={async (id, katilacak) => {
                  const yanit = await respondToInterview(id, katilacak);
                  setApplications((prev) =>
                    prev.map((a) =>
                      a.id === id
                        ? { ...a, interviewResponse: yanit, interviewRespondedAt: new Date().toISOString() }
                        : a,
                    ),
                  );
                  showToast(
                    yanit === 'accepted'
                      ? 'Görüşmeye katılacağını bildirdin.'
                      : 'Görüşmeye katılamayacağını bildirdin.',
                  );
                  return yanit;
                }}
                onFetchContact={(id) => fetchApplicationContact(id)}
                /*
                  Bildirimden gelindiyse ilgili başvurunun paneli
                  kendiliğinden açılıyor: kullanıcı listeyi tekrar
                  taramak zorunda kalmıyor.
                */
                acilacakBasvuru={acilacakBasvuru}
                onBasvuruAcildi={() => setAcilacakBasvuru(null)}
              />

      {/*
        KİŞİSEL TAKİP DEFTERİ — AYNI SEKMEDE, AYRI BÖLÜM

        Yeni bir adres açılmadı: öğrenci başvurularına bakmak için
        buraya geliyor. İki liste AYRI bölümde çünkü iki farklı şey:
        yukarısı GERÇEK başvurular (platform içi / e-postayla
        ilettiğimiz), burası öğrencinin kendi işaretlediği harici
        başvurular. Tek listede birleşseydi "başvurun şirkete gitti"
        ile "ben başvurdum diye işaretledim" aynı görünürdü.
      */}
      <section className="space-y-3 pt-2">
        <h2 className="text-base font-bold text-gray-900">Kendi takip listem</h2>
        <p className="text-xs text-gray-600">
          Şirketin kendi sayfasından yaptığın başvurular. Bu kayıtlar yalnızca senin takibin
          içindir; şirkete başvuru göndermez ve şirketler bu listeyi görmez.
        </p>
        <React.Suspense
          fallback={<div className="h-24 rounded-2xl bg-gray-100 animate-pulse" />}
        >
          <KisiselTakipListesi onToast={showToast} onNavigate={navigate} />
        </React.Suspense>
      </section>
    </div>
  ) : null;

  /**
   * BİRLEŞİK PROFİL EKRANI — İKİ GİRİŞ, TEK TANIM
   *
   * Aynı ekran iki yerden açılıyor: `/cv` adresi ve alt gezinme
   * çubuğundaki `profile` sekmesi. İki ayrı tanım olsaydı biri
   * değiştiğinde öteki geride kalır ve kullanıcı hangi girişten geldiğine
   * göre farklı bir profil görürdü.
   *
   * Fonksiyon, değişken değil: erken dönen `/cv` rotası bunu çağırdığı
   * anda çalışsın diye. Değişken olsaydı her rotada — hiç kullanılmayan
   * sayfalarda da — bütün ağaç kurulurdu.
   */
  const ogrenciProfilEkrani = () =>
    activeStudent ? (
      <>
              {hesapSilmePenceresi}
              <StudentProfileView
                student={activeStudent}
                subTab={activeSubTab}
                onSubTabChange={setActiveSubTab}
                /*
                  Çıkış ve yönetim paneli üst çubuktaki avatar menüsünden
                  buraya taşındı ve o menü artık masaüstünde de yok: üst
                  çubuktaki hesap bağlantısı ile alt çubuktaki Profil
                  doğrudan bu sayfaya geliyor. Bu iki düğme çıkışın ve
                  yönetim panelinin TEK yeri — kaldırılırsa hesaptan
                  çıkmanın yolu kalmaz.
                */
                onLogout={handleLogout}
                onHesabiSil={isAdmin ? undefined : () => setHesapSilme('ogrenci')}
                isAdmin={isAdmin}
                /* Rota `/yonetim`; `/admin` diye bir adres yok, 404'e düşüyordu. */
                onOpenAdmin={() => navigate('/yonetim')}
                onUpdateProfile={handleUpdateProfile}
                /*
                  YAZDIRILABİLİR CV KENDİ ADRESİNDE

                  `/cv` artık birleşik ekranın kendisi; oraya götürseydi
                  düğme kullanıcıyı bulunduğu sayfaya geri koyardı.
                  Yazdırılabilir belge `/cv/yazdir` adresinde ve o adres
                  sunucu tarafında da tanımlı (functions/_middleware.ts).
                */
                onOpenCv={() => navigate('/cv/yazdir')}
                onCvOlustur={() => setCvAkisi({ baslangic: 'form', ilan: null })}
                basvurular={applications}
                /*
                  Başlıktaki iki sayaç artık AYRI başvuru ekranına
                  götürüyor: bu sayfadaki `basvuru` bölümü kalktı ve
                  sayının gittiği yerde aynı sayı durmalı.
                */
                sosyalAvatarYolu={sosyalAvatarYolu}
                sosyalPortfolyoSatiri={sosyalPortfolyoSatiri}
                katalogIlanlari={katalogIlanlari}
                onBasvurulariAc={(altSekme) => {
                  /*
                    Birleşik ekran KENDİ ADRESİNDE de açılıyor (`/cv`).
                    Orada yalnız sekme durumunu değiştirmek hiçbir şey
                    yapmazdı: rota hâlâ `/cv` olduğu için ekranda aynı
                    profil kalırdı. Sekmeler ana sayfada yaşıyor, o yüzden
                    önce oraya dönülüyor.
                  */
                  if (temizYol !== '/') navigate('/');
                  setActiveTab('applications');
                  setActiveSubTab(altSekme ?? 'all');
                }}
                /*
                  SOSYAL PORTFOLYO PANELİ

                  `SosyalProfilSayfasi` gömülü kipte çiziliyor: veri
                  yükleme, dört durum, sahiplik kararı ve sahibe özel alt
                  ekranlar orada zaten kurulu. İkinci bir bileşen
                  yazılsaydı yetki dalları iki yerde tutulurdu.

                  Ziyaretçi bu panele HİÇ ulaşmıyor: birleşik ekran
                  oturum sahibinin kendi ekranı, başkasının profili
                  `/profil/<kullaniciadi>` adresinde ziyaretçi görünümüyle
                  açılıyor.
                */
                sosyalPortfolyo={
                  <SosyalProfilSayfasi
                    gomulu
                    rotaKullaniciAdi={null}
                    kullaniciId={session?.userId ?? null}
                    oturumHazir={sessionReady}
                    onNavigate={navigate}
                    onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
                    /*
                      Fotoğraf yolu sol sütuna buradan geçiyor: satırı bu
                      panel zaten okuyor, ikinci bir sorgu aynı ekranda
                      aynı satırı iki kez okurdu.
                    */
                    onAvatarYolu={setSosyalAvatarYolu}
                    /*
                      Sayaçlar, "Paylaş" ve dişli de aynı yoldan sol
                      sütuna: ikinci bir veri yolu ya da ikinci bir
                      sahiplik dalı yazılmadı, panel sahip dalından geçen
                      satırı yukarı veriyor. `setState` kimliği sabit;
                      paneldeki effect bu yüzden döngüye girmiyor.
                    */
                    onPortfolyoSatiri={setSosyalPortfolyoSatiri}
                  />
                }
                /*
                  SOSYAL ALANLAR DÜZENLEME EKRANININ İÇİNDE

                  Aynı bileşen, ikinci bir kip: sosyal profilin alanları
                  (görünen ad, kullanıcı adı, biyografi, eğitim notu,
                  sınıf, şehir) artık dişliden açılan ayrı bir ekranda
                  değil, öğrenci bilgileriyle AYNI düzenleme ekranında.

                  İkisi aynı anda ağaçta DEĞİL: `/cv` düzenlemeye
                  geçerken portfolyoyu söküp bu paneli kuruyor.
                  Dolayısıyla iki ayrı sorgu değil, sırayla tek sorgu var
                  ve ekrandaki değer her girişte sunucudan tazeleniyor.

                  Kaydetme atomik değil ve öyle gösterilmiyor: bu panel
                  `social_profiles`a, üstündeki bölümler
                  `student_profiles`a yazıyor; her birinin kendi düğmesi
                  ve kendi durumu var.
                */
                /*
                  "PROFİLİNİ DÜZENLE" İKİ PARÇA (6 Ekim 2026): fotoğraf
                  sayfanın üstündeki kartta, sosyal alanlar
                  kendi "Sosyal profil" satırında. İkisi de aynı bileşen
                  ve aynı sahiplik dalı; yalnız çizdikleri parça farklı.
                */
                sosyalFotografKarti={
                  <SosyalProfilSayfasi
                    gomulu
                    gomuluKip="duzenleme"
                    duzenlemeParcasi="fotograf"
                    fotografKartiAdi={activeStudent.fullName}
                    rotaKullaniciAdi={null}
                    kullaniciId={session?.userId ?? null}
                    oturumHazir={sessionReady}
                    onNavigate={navigate}
                    onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
                    onAvatarYolu={setSosyalAvatarYolu}
                    ogrenciAvatarAdresi={activeStudent.avatarUrl}
                  />
                }
                sosyalProfilDuzenleme={
                  <SosyalProfilSayfasi
                    gomulu
                    gomuluKip="duzenleme"
                    duzenlemeParcasi="sosyal"
                    rotaKullaniciAdi={null}
                    kullaniciId={session?.userId ?? null}
                    oturumHazir={sessionReady}
                    onNavigate={navigate}
                    onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
                    /*
                      Fotoğraf bu parçada DEĞİL (üstteki kartta); yolu o
                      parça bildiriyor. Burada da bildirseydi eski bir
                      okuma yeni fotoğrafın üstüne yazabilirdi.

                      Eski kamera düğmesiyle yüklenmiş fotoğraf YEDEK:
                      `avatar_path`i olmayan kullanıcı sosyal blokta da
                      fotoğrafsız görünmesin.
                    */
                    ogrenciAvatarAdresi={activeStudent.avatarUrl}
                  />
                }
                onKaydedilenlere={kaydedilenleriAc}
                quizzes={quizzes}
                onStartQuiz={(quiz) => setActiveQuiz(quiz)}
                onOpenQuiz={(skillName) => {
                  const matchedQ =
                    quizzes.find(
                      (q) => q.skillName.toLowerCase() === skillName.toLowerCase()
                    );
                  /*
                    Eskiden eşleşme yoksa quizzes[0]'a düşüyordu: Rusça
                    doğrulamak isteyen kullanıcıya React sorusu geliyordu.
                    Olmayan sınavı uydurmak yerine durumu söylüyoruz.
                  */
                  if (!matchedQ) {
                    showToast(`${skillName} için henüz doğrulama sınavı yok.`);
                    return;
                  }
                  setActiveQuiz(matchedQ);
                }}
              />
      </>
    ) : null;

  const legalSlug = LEGAL_ROUTES[temizYol];
  if (legalSlug) {
    return icerikSayfasi(<LegalPage slug={legalSlug} onBack={goHome} />);
  }

  /*
    ÜYELİK KAPALIYKEN (lib/acik-site) HESAP İSTEYEN ADRESLER: "giriş yap"
    demek yerine durumu söyleyen tek sayfa. Açık oturum (yönetici) etkilenmiyor.
  */
  if (!UYE_GIRISI_ACIK && sessionReady && !session && uyelikIsteyenYolMu(temizYol)) {
    return icerikSayfasi(<UyelikYenileniyorSayfasi onNavigate={navigate} />);
  }
  /*
    YEDİ ADRES, TEK BİLEŞEN

    /burslar bir süre ayrı bir vitrin sayfasıydı (BurslarKesfetPage) ve
    aynı kayıtları ikinci bir kart diliyle gösteriyordu: iki sayfa
    ayrı süzgeç, ayrı sıralama ve ayrı boş durum taşıyordu. Hepsi
    artık OpportunitiesPage; adres yalnızca başlangıç durumunu
    seçiyor (bkz. ROTA_BASLANGICI). Sekiz adresin hiçbiri silinmedi:
    hepsi ön-render edilip indekslenmiş durumda.
  */
  if (FIRSAT_LISTE_YOLLARI.has(temizYol)) {
    /*
      Şirket hesabı buraya düşmüyor: yukarıdaki etki sekiz adresi
      /sirket/basvuranlar'a alıyor (kabukRolu etkisi). Etki bir çizim
      sonra koşuyor; o tek karede öğrenci listesi çizilmesin diye
      burada da kapı var. `saltOkunur` artık geçilmiyor.
    */
    if (kabukRolu === 'company') return null;
    return icerikSayfasi(
      <OpportunitiesPage
        path={temizYol}
        userId={session?.userId ?? null}
        student={student}
        onNavigate={(to) => {
          if (to === '/profil') { setActiveTab('profile'); navigate('/'); return; }
          navigate(to);
        }}
        onRequireLogin={handleOpenLogin}
      />
    );
  }
  if (temizYol.startsWith('/firsatlar/')) {
    const slug = temizYol.slice('/firsatlar/'.length);
    if (slug) return icerikSayfasi(<OpportunityDetailPage slug={slug} userId={session?.userId ?? null} onBack={() => navigate('/firsatlar')} onRequireLogin={() => handleOpenLogin(undefined, 'burs')} />);
  }

  /* Yönetim → Instagram bağlantı durumu. Uç yönetici jetonu istiyor. */
  if (temizYol === '/yonetim/instagram') {
    return <AdminRouteGate authenticated={Boolean(session)} isAdmin={isAdmin} onLogin={handleOpenLogin}>
      <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
        <YonetimSarmal yol={temizYol} onNavigate={navigate}>
          <AdminInstagramView onNavigate={navigate} />
        </YonetimSarmal>
      </React.Suspense>
    </AdminRouteGate>;
  }

  /*
    Burs dogrulama masasi: 68 kaydin uygunluk kisitlarini kaynak okuyarak
    isaretlemek icin tek ekran. Yetki kapisi sunucuda -- bu ekrani gormek
    yetki vermiyor, karari security definer RPC yaziyor.
  */
  if (temizYol === '/yonetim/firsatlar/dogrulama') {
    return (
      <AdminRouteGate authenticated={isLoggedIn} isAdmin={isAdmin} onLogin={handleOpenLogin}>
        <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
          <YonetimSarmal yol={temizYol} onNavigate={navigate}>
            <BursDogrulamaMasasi onNavigate={navigate} />
          </YonetimSarmal>
        </React.Suspense>
      </AdminRouteGate>
    );
  }

  /*
    Bolum talep kuyrugu: kullanicinin "bolumum listede yok" ya da
    "bolumumun alani tanimli degil" talepleri. Ekrani gormek yetki
    vermiyor -- satirlari RLS yalniz yoneticiye veriyor ve karari
    `bolum_talebini_karara_bagla` security definer RPC'si yaziyor.
  */
  if (temizYol === '/yonetim/kampus-elcileri') {
    return (
      <AdminRouteGate authenticated={isLoggedIn} isAdmin={isAdmin} onLogin={handleOpenLogin}>
        <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
          <YonetimSarmal yol={temizYol} onNavigate={navigate}>
            <main className="p-4 sm:p-8"><KampusElcileriYonetim onToast={showToast} /></main>
          </YonetimSarmal>
        </React.Suspense>
      </AdminRouteGate>
    );
  }

  if (temizYol === '/yonetim/bolum-talepleri') {
    return (
      <AdminRouteGate authenticated={isLoggedIn} isAdmin={isAdmin} onLogin={handleOpenLogin}>
        <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
          <YonetimSarmal yol={temizYol} onNavigate={navigate}>
            <main className="p-4 sm:p-8"><BolumTalepleri onToast={showToast} /></main>
          </YonetimSarmal>
        </React.Suspense>
      </AdminRouteGate>
    );
  }

  if (temizYol === '/yonetim/firsatlar' || temizYol === '/yonetim/firsatlar/yeni' || /^\/yonetim\/firsatlar\/[^/]+\/duzenle$/.test(temizYol)) {
    const editId = /^\/yonetim\/firsatlar\/([^/]+)\/duzenle$/.exec(temizYol)?.[1];
    return <AdminRouteGate authenticated={Boolean(session)} isAdmin={isAdmin} onLogin={handleOpenLogin}>
      <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
        <YonetimSarmal yol={temizYol} onNavigate={navigate}>
          {temizYol.endsWith('/yeni') || editId ? <AdminOpportunityCreate onDone={navigate} editId={editId} /> : <AdminOpportunitiesView onNavigate={navigate} />}
        </YonetimSarmal>
      </React.Suspense>
    </AdminRouteGate>;
  }

  if (temizYol === '/yonetim/kesfet' || temizYol === '/yonetim/kesfet/yeni' || /^\/yonetim\/kesfet\/[^/]+\/duzenle$/.test(temizYol)) {
    const editId = /^\/yonetim\/kesfet\/([^/]+)\/duzenle$/.exec(temizYol)?.[1];
    return <AdminRouteGate authenticated={Boolean(session)} isAdmin={isAdmin} onLogin={handleOpenLogin}>
      <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
        <YonetimSarmal yol={temizYol} onNavigate={navigate}>
          {temizYol.endsWith('/yeni') || editId ? <AdminDiscoverForm onDone={navigate} editId={editId} /> : <AdminDiscoverView onNavigate={navigate} />}
        </YonetimSarmal>
      </React.Suspense>
    </AdminRouteGate>;
  }

  /*
    BİLDİRİM AYARLARI

    Kendi adresi var: günlük özet e-postası buraya bağlanıyor ve
    bağlantı oturum açmadan da açılabilmeli (içerik oturum istiyor,
    adres istemiyor). WhatsApp/SMS alanı YOK — olmayan bir kanalı
    "yakında" diye göstermek vaat olurdu.
  */
  /*
    ENGELLEDİKLERİM (20270225010000): profilde ya da sohbette "Engelle"
    sonrası buraya geliniyor; engeli kaldırmanın tek yeri. Bildirim
    ayarlarındaki gibi adres oturum istemiyor, içerik istiyor.
  */
  /* 19 Aralık 2026: kulüplerden ayrılmanın tek yeri (Profil → Ayarlar → Topluluk ve kulüpler). */
  if (temizYol === '/ayarlar/kulupler') {
    return icerikSayfasi(
      session?.userId ? (
        <React.Suspense fallback={<div className="mx-auto h-24 max-w-3xl animate-pulse rounded-2xl bg-gray-100" />}>
          <KuluplerimSayfasi benId={session.userId} onNavigate={navigate} />
        </React.Suspense>
      ) : (
        <p className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          Kulüplerini görmek için giriş yapman gerekiyor.
        </p>
      )
    );
  }

  if (temizYol === '/ayarlar/engellenenler') {
    return icerikSayfasi(
      session?.userId ? (
        <React.Suspense fallback={<div className="mx-auto h-24 max-w-3xl animate-pulse rounded-2xl bg-gray-100" />}>
          <EngellediklerimSayfasi benId={session.userId} />
        </React.Suspense>
      ) : (
        <p className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          Engellediklerini görmek için giriş yapman gerekiyor.
        </p>
      )
    );
  }

  if (temizYol === '/ayarlar/bildirimler') {
    return icerikSayfasi(
      <div className="max-w-3xl mx-auto space-y-4">
        <h1 className="text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">
          Bildirim ayarları
        </h1>
        {session ? (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-bold text-gray-900">Kayıtlı aramalarım</h2>
              <p className="text-xs text-gray-600">
                Her arama için günlük e-posta özetini ayrı ayrı açıp kapatabilirsin. Özet
                Türkiye saatiyle 09.00'da gönderiliyor ve yeni eşleşme yoksa e-posta
                gitmiyor.
              </p>
              <React.Suspense
                fallback={<div className="h-24 rounded-2xl bg-gray-100 animate-pulse" />}
              >
                <KayitliAramalar
                  onToast={showToast}
                  onNavigate={navigate}
                  /*
                    İŞVEREN HESABINA ÖĞRENCİ ÖZETİ AÇILMIYOR: bölüm
                    yalnız öğrenci bağlamında çiziliyor.
                  */
                  ogrenciMi={Boolean(activeStudent)}
                />
              </React.Suspense>
            </section>
            {/*
              BÖLÜME UYGUN İLAN VE YENİ BURS E-POSTASI (20270305010000):
              kayıttaki izin kutusunun (marketing_consent) aynısı.
            */}
            {activeStudent && session.userId && (
              <section className="space-y-2">
                <h2 className="text-base font-bold text-gray-900">Yeni ilan ve burs e-postaları</h2>
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <React.Suspense fallback={<div className="h-11 rounded-xl bg-gray-100 animate-pulse" />}>
                    <EslesmeEpostasiAnahtari />
                  </React.Suspense>
                </div>
              </section>
            )}
            {/*
              TAKİP EDİLEN ŞİRKETİN YENİ İLANI (20270109010000): zil
              bildirimi her zaman; e-postası buradan kapatılabiliyor.
              İşveren hesabında yok — şirket takip etmiyor.
            */}
            {activeStudent && session.userId && (
              <section className="space-y-2">
                <h2 className="text-base font-bold text-gray-900">Takip ettiğin şirketler</h2>
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <React.Suspense fallback={<div className="h-11 rounded-xl bg-gray-100 animate-pulse" />}>
                    <EpostaTercihAnahtari userId={session.userId} alan="takip_ilan_eposta" />
                  </React.Suspense>
                </div>
              </section>
            )}
            {/* MESAJ E-POSTASI (20270308010000): öğrenci ve işveren, ikisi de mesajlaşıyor. */}
            {session.userId && (
              <section className="space-y-2">
                <h2 className="text-base font-bold text-gray-900">Mesajlar</h2>
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <React.Suspense fallback={<div className="h-11 rounded-xl bg-gray-100 animate-pulse" />}>
                    <EpostaTercihAnahtari userId={session.userId} alan="mesaj_eposta" />
                  </React.Suspense>
                </div>
              </section>
            )}
            {/* ENGELLEDİKLERİM (20270225010000): ayarlardan ulaşılabilen tek kapı. */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-gray-900">Engellediklerim</h2>
              <a
                href="/ayarlar/engellenenler"
                onClick={(olay) => {
                  if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
                  olay.preventDefault();
                  navigate('/ayarlar/engellenenler');
                }}
                className="flex min-h-11 items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-50"
              >
                Engellediğin kişiler ve engeli kaldırma
                <span aria-hidden>›</span>
              </a>
            </section>
            {/* HAFTALIK ÖZET E-POSTASI (20270115010000): pazartesi zil bildiriminin kopyası. */}
            {activeStudent && session.userId && (
              <section className="space-y-2">
                <h2 className="text-base font-bold text-gray-900">Haftalık özet</h2>
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                  <React.Suspense fallback={<div className="h-11 rounded-xl bg-gray-100 animate-pulse" />}>
                    <EpostaTercihAnahtari userId={session.userId} alan="haftalik_ozet_eposta" />
                  </React.Suspense>
                </div>
              </section>
            )}
          </>
        ) : (
          <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
            Bildirim ayarlarını görmek için giriş yapman gerekiyor.
          </p>
        )}
      </div>
    );
  }

  /* /ilan/frontend-stajyeri-3f2a1b9c */
  if (temizYol.startsWith('/ilan/')) {
    const onek = idPrefixFromSlug(temizYol.slice('/ilan/'.length));
    if (onek) {
      /*
        İLAN DETAYI SİTE KABUĞUNDA (17 Eylül 2026)

        Sayfa kendi sade başlığıyla ve `max-w-3xl` dar sütunla açılıyordu;
        ana sayfadan ilana girince site bir anda daralıyordu. Artık üst
        çubuk ve genişlik öteki sayfalarla aynı (`icerikSayfasi`).
      */
      return icerikSayfasi(
        <>
          <ListingPage
            gomulu
            idPrefix={onek}
            onBack={() => {
              const adim = window.history.state?.listeAdimi ?? 0;
              if (adim > 0) window.history.go(-adim);
              else goHome();
            }}
            onNavigate={navigate}
            onApply={(ilan) => handleApplyToJob(ilan, 0)}
            onTrack={handleTrackApplication}
            girisGerekli={!session}
            onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
            ogrenciId={student?.id ?? null}
            kaydedilebilir={AUTH_ENABLED && (!session || Boolean(student))}
            onKayitGirisi={() => handleOpenLogin()}
            /* Girişte bütün ilanlar elde; misafirde katalogun yüklenmiş sayfaları. */
            adaylar={allListings.length > 0 ? allListings : katalogIlanlari}
            basvurduMu={(ilanId) => applications.some((b) => b.listingId === ilanId)}
            onBasvurulariAc={() => {
              navigate('/');
              setActiveTab('applications');
              setActiveSubTab('all');
            }}
          />
          {basvuruPenceresi}
        </>,
      );
    }
  }

  /*
    Yazdırılabilir CV. Oturum gerekiyor: sayfa kişinin kendi profilinden
    üretiliyor, başkasının CV'si buradan görüntülenemiyor.
  */
  /*
    BAŞVURU E-POSTASI ŞABLONU KENDİ ADRESİNDE

    Şablon yalnızca sıfır sonuç ekranındaki bir düğmeden açılabiliyordu —
    yani onu görebilmek için önce hiçbir ilan bulamamak gerekiyordu.
    Rehberdeki "Sıradaki adım" buraya bağlanıyor ve adres paylaşılabilir
    oluyor. Kapatınca rehbere dönüyor: kullanıcı buraya oradan geldi.
  */
  /*
    Şifre yenileme sayfası. E-postadaki kurtarma bağlantısı buraya düşüyor;
    bu adres tanımlı olmadığı sürece "şifremi unuttum" akışı e-postada
    bitiyordu.
  */
  if (temizYol === '/sifre-yenile') {
    return icerikSayfasi(<SifreYenile onNavigate={navigate} />);
  }

  if (temizYol === '/basvuru-sablonu') {
    return icerikSayfasi(
      <BasvuruSablonu
        acik
        onKapat={() => navigate('/rehber/staj-basvuru-epostasi')}
        ogrenci={isLoggedIn ? activeStudent : null}
      />
    );
  }

  /*
    /cv        BİRLEŞİK EKRAN — solda profil/CV kartı, sağda sosyal
               fotoğraf portfolyosu. Sahibin tek ekranı burası;
               `/profil` ve `/profil/<kendi adı>` de buraya yönleniyor.
    /cv/yazdir YAZDIRILABİLİR CV — profildeki bilgilerden üretilen belge.

    İki adres AYRILDI çünkü iki farklı iş: biri profili yönetmek, öteki
    bir belgeyi almak. Tek adreste dursalardı yazdırma görünümü profili
    düzenleyen kullanıcının altından ekranı çeker, ya da tersine belge
    adresi paylaşılamazdı.

    Oturum kapısı İKİSİ İÇİN DE aynı: sayfa kişinin kendi profilinden
    üretiliyor, başkasının CV'si buradan görüntülenemiyor.
  */
  if (temizYol === '/cv' || temizYol === '/cv/yazdir') {
    /*
      OTURUM VAR, PROFİL YOK — "GİRİŞ YAPIN" DENMİYOR

      Aşağıdaki "Profilin için giriş yapın" yalnız oturumsuz kişi için.
      Oturumu açık ama öğrenci profili satırı olmayan kişi zaten girişli;
      ona profil oluşturma adımı gösteriliyor. Şirket hesabı buraya
      gelmiyor (`/cv` → `/sirket/profil` yönlendirmesi yukarıda).
    */
    if (!student && session && session.role !== 'company' && profilDurumu !== 'hazir') {
      return icerikSayfasi(
        <main className={anaAlanSinifi}>
          <OgrenciProfiliOlustur
            durum={profilDurumu}
            onOlustur={ogrenciProfiliniOlustur}
            onYenidenDene={ogrenciProfiliniYenidenOku}
            bekleyenIlanBasligi={
              profilBekleyenIlan?.kullanici === session.userId ? profilBekleyenIlan.ilan.title : null
            }
          />
        </main>,
        /*
          Varsayılan gri zemin: bu ekran profilin kendisi değil, ortada
          tek bir kart. Profil yüzeyinin "telefonda beyaz" dizesi
          (profil-mobil-yuzey testi) gerçek profil ekranlarına ait.
        */
      );
    }
    if (!student) {
      return (
        <div className="min-h-screen bg-[#F9FAFB] flex items-center justify-center p-6">
          <div className="max-w-md bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
            {/*
              Cümle İKİ ADRESİ birden karşılıyor: birleşik profil ekranı
              da yazdırılabilir CV de kişinin kendi hesabından üretiliyor.
              "CV oluşturmak için" yazsaydı, `/cv` adresine gelen kişiye
              profilini de göremeyeceğini söylemezdi.
            */}
            <h1 className="font-bold text-gray-900">Profilin için giriş yapın</h1>
            <p className="text-sm text-gray-600">
              Profil ve CV, hesabındaki bilgilerden oluşturuluyor.
            </p>
            <button
              type="button"
              onClick={goHome}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
            >
              Ana sayfaya dön
            </button>
          </div>
        </div>
      );
    }
    /*
      Geri dönüş birleşik ekrana: kullanıcı buraya oradaki "CV'yi
      görüntüle" eyleminden geldi. Ana sayfaya dönseydi, aradığı ekranı
      yeniden bulması gerekirdi.
    */
    if (temizYol === '/cv/yazdir') {
      return (
        <CvPage
          student={student}
          onBack={() => navigate('/cv')}
          /* Profildeki fotoğrafla aynı kaynak; /cv'den gelinmediyse yedek adres. */
          fotografYolu={sosyalAvatarYolu ?? null}
        />
      );
    }

    /*
      Zemin YALNIZ TELEFONDA beyaz. `sm:bg-[#F9FAFB]` geniş ekranda eski
      gri zemini geri veriyor — orada içerik kartlar hâlinde duruyor ve
      kartın nerede bittiğini gösteren şey zeminin rengi.
    */
    return icerikSayfasi(
      <main className={anaAlanSinifi}>{ogrenciProfilEkrani()}</main>,
      'bg-white sm:bg-[#F9FAFB]',
    );
  }

  /*
    SOSYAL PROFİL

    İki adres tek bileşene bağlanıyor:
      /profil                 kısa yol — profil yoksa kurulum, varsa kalıcı
                              adrese yönlendirme
      /profil/<kullaniciadi>  kalıcı profil adresi

    Adresteki ad yalnızca bir GİRDİ; sahiplik oturum kimliği ile
    `social_profiles.profile_id` ilişkisinden doğrulanıyor. Bu yüzden
    burada ad üzerinden hiçbir yetki kararı verilmiyor, ad olduğu gibi
    bileşene geçiyor.

    `decodeURIComponent` bir try içinde: bozuk yüzde kodlaması (%zz) bu
    fonksiyonu fırlatıyor ve tek bir hatalı adres bütün uygulamayı beyaz
    ekrana düşürürdü. Çözülemeyen adres ham hâliyle geçiyor; bileşen onu
    zaten geçerli bir kullanıcı adıyla eşleştiremeyip güvenli ekranı
    çiziyor.

    Öğrenci tarafındaki ÖZEL alan (başvurular, kaydedilen ilanlar, hesap
    ayarları) buraya taşınmadı: o alan ana sayfadaki `profile` sekmesinde
    duruyor ve bu rota ona hiç dokunmuyor.
  */
  if (temizYol === '/profil' || temizYol.startsWith('/profil/')) {
    const hamAd = temizYol === '/profil' ? null : temizYol.slice('/profil/'.length);
    let rotaKullaniciAdi: string | null = hamAd;
    if (hamAd) {
      try {
        rotaKullaniciAdi = decodeURIComponent(hamAd);
      } catch {
        rotaKullaniciAdi = hamAd;
      }
    }
    return icerikSayfasi(
      <SosyalProfilSayfasi
        rotaKullaniciAdi={rotaKullaniciAdi}
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
        /* "Sana uygun ilanlar" BAKANIN kaydıyla. */
        bakanKaydi={session?.role === 'student' ? student : null}
        katalogIlanlari={katalogIlanlari}
      />,
      /*
        Zemin `/cv` ile BİREBİR AYNI: telefonda beyaz yüzey, `sm:`
        üstünde eski gri. İki ekran aynı tasarımın iki yüzü; biri beyaz
        öteki gri kalsaydı aynı kişi kendi profiliyle başkasınınki
        arasında geçerken zemin değişirdi.
      */
      'bg-white sm:bg-[#F9FAFB]',
    );
  }

  /*
    /baglantilar

    Tek adres, tek sayfa, üç bölüm (bağlantılar, gelen istekler,
    gönderilen istekler). Sekme adresi ya da alt rota YOK: üçü de aynı
    okumadan geliyor ve bir isteği kabul etmek satırı bölümler arasında
    taşıyor. Yetki kapısı sunucuda: `connections` politikası satırları
    yalnız tarafına veriyor.
  */
  /*
    /agim — sosyal akış.

    Zemin `/cv` ve profille aynı: telefonda beyaz yüzey, `sm:` üstünde
    gri. Akış kenardan kenara ve kendi kompakt başlığını çiziyor; bu
    yüzden sitenin büyük üst çubuğu TELEFONDA gizleniyor (bkz. Header
    `akistaMi`) — iki başlık üst üste binerdi.
  */
  /*
    /paylasim/<id> — PAYLAŞIMIN KALICI ADRESİ

    Beğeni bildiriminin indiği yer. Eskiden `/cv` idi ve göç bunu bir
    ödün olarak yazıyordu ("paylaşımın kalıcı bir adresi yok"); artık
    var. Kabuk ayrımının DIŞINDA: şirket yönlendirme listesine
    eklenmedi, çünkü üretimde ölçülen alıcılar arasında şirket hesabı da
    var ve `/cv` şirkette `/sirket/profil`e yönlendiği için o kişi
    beğenilen paylaşımı hiç göremiyordu.

    Kimlik bir GİRDİ, yetki değil: satırı `posts` okuma politikası
    veriyor. Biçimi tutmayan kimlik de aynı ekrana düşüyor — uydurma ve
    gerçek kimlik aynı yanıtı alıyor, var-yok sızdırmıyor (ara katmanda
    da aynı gerekçe yazılı).
  */
  if (temizYol.startsWith('/paylasim/')) {
    return icerikSayfasi(
      <PaylasimSayfasi
        paylasimId={temizYol.slice('/paylasim/'.length)}
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
        ogrenciAvatarAdresi={activeStudent?.avatarUrl ?? null}
      />,
      'bg-white sm:bg-[#F9FAFB]',
    );
  }

  /*
    ŞİRKET HESABINDA AĞIM: SENİ TAKİP EDENLER

    Takip modeli açık (öğrenci/şirket → şirket; 20261015010000 listeyi
    veriyor). Sosyal akış yine çizilmiyor: akış öğrenci profili istiyor
    ve o profil şirkete ait değil. Liste yalnız oturum sahibinin kendi
    takipçileri (RPC `auth.uid()`i içeride okuyor).
  */
  if (kabukRolu === 'company' && /^\/(agim|baglantilar)(\/|$)/.test(temizYol)) {
    return icerikSayfasi(
      <main className={anaAlanSinifi}>
        <Suspense fallback={null}>
          <SirketAgim userId={session?.userId ?? null} onNavigate={navigate} />
        </Suspense>
      </main>,
    );
  }

  /* /agim/alanim ve /agim/kesfet aynı kabuk (Faz C, mesleki alan görünümleri). */
  if (temizYol === '/agim' || temizYol === '/agim/alanim' || temizYol === '/agim/kesfet') {
    return icerikSayfasi(
      <AgimSayfasi
        bolum={temizYol === '/agim/alanim' ? 'alanim' : temizYol === '/agim/kesfet' ? 'kesfet' : 'akis'}
        kulupSlug={new URLSearchParams(sorgu).get('kulup')}
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
        onPaylasimOlustur={() => navigate('/cv')}
        /* Eski kamera düğmesiyle yüklenmiş fotoğraf: akışta da yedek. */
        ogrenciAvatarAdresi={activeStudent?.avatarUrl ?? null}
      />,
      'bg-white sm:bg-[#F9FAFB]',
    );
  }

  /*
    /agim/baglantilar — üç bölüm (bağlantılar, gelen, gönderilen).

    Aynı bileşen `/baglantilar` adresinde de duruyor: eski adres canlıda
    paylaşılmış olabilir ve kırmak, çalışan bir bağlantıyı 404'e
    düşürmek olurdu.
  */
  if (temizYol === '/agim/baglantilar' || temizYol === '/baglantilar') {
    return icerikSayfasi(
      <BaglantilarSayfasi
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
      />
    );
  }

  /*
    /takip — takip ettiklerin.

    Profil kartındaki "takip" sayacının gittiği yer; sayaç 19 Eylül
    2026'ya kadar düz bir `<span>`di ve basılınca hiçbir şey olmuyordu.
    `/baglantilar` ile birebir aynı kalıp: aynı prop dörtlüsü, oturum
    yoksa aynı davranış (giriş kartı + `handleOpenLogin`).

    Liste YALNIZ oturum sahibinin kendi listesi: RPC `takip_ettiklerim`
    hedef parametresi almıyor, `auth.uid()`i içeride okuyor
    (20261015010000). Bu yüzden adres bir kimlik taşımıyor — taşısaydı
    başkasının takip listesini sormanın hazır bir yolu olurdu.
  */
  /*
    /mesajlar · /mesajlar?kutu=istekler · /mesajlar/<kullaniciadi>

    Mesajlaşma (20261107010000). Adresteki ad yalnız bir GİRDİ; sohbetin
    kime ait olduğu sunucuda (`sohbet_kimligi`, RLS). `decodeURIComponent`
    profil rotasındaki gerekçeyle try içinde. Oturum yoksa aynı giriş
    akışı. Yetki (öğrenci mi) sayfanın içinde ve sunucuda.

    İSTEK SEKMESİ SORGUDA (24 Eylül 2026 kararı): `/mesajlar/<ad>` HER
    kullanıcı adı için sohbet; "istekler" adlı bir kullanıcıyla çakışmasın
    diye sekme yolda değil. Kutuyu sayfa sorgudan kendisi okuyor — rota
    durumu yalnız yolu tutuyor (bkz. `navigate`).
  */
  if (temizYol === '/mesajlar' || temizYol.startsWith('/mesajlar/')) {
    const parca = temizYol.slice('/mesajlar/'.length);
    let mesajRotasi: { liste: true } | { kullaniciAdi: string } = { liste: true };
    if (temizYol !== '/mesajlar' && parca) {
      try {
        mesajRotasi = { kullaniciAdi: decodeURIComponent(parca) };
      } catch {
        mesajRotasi = { kullaniciAdi: parca };
      }
    }
    return icerikSayfasi(
      <MesajlarSayfasi
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        rota={mesajRotasi}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
      />,
      'bg-white sm:bg-[#F9FAFB]',
    );
  }

  if (temizYol === '/takip') {
    return icerikSayfasi(
      <TakipEttiklerimSayfasi
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
      />
    );
  }

  /*
    /kampusum — bakan öğrencinin kampüs paneli (kullanıcı isteği,
    25 Eylül 2026). Telefonda başlığın sol üstündeki Kampüsüm düğmesinin
    gittiği yer. `/takip` ile aynı prop dörtlüsü ve aynı oturumsuz
    davranış (giriş kartı + `handleOpenLogin`); ayrıca şirket kabuğu ve
    bakanın profili (`student`, profil sayfalarındaki `bakanKaydi` ile
    aynı kaynak). Adres kimlik taşımıyor: okul sunucuda `auth.uid()`den
    çözülüyor. `onUniversiteEkle` verilmiyor — panel o durumda
    `/cv#universite`e gidiyor.

    Zemin `/cv` ve profille aynı: telefonda panel kenardan kenara bir
    yüzey, `sm:` üstünde gri zeminde kart.
  */
  /*
    /kampusum/<kullaniciadi>: başkasının kampüsü (25 Eylül 2026). Ad
    yalnız harf (`social_profiles.username` kuralı); başka bir şey
    gelirse sayfa bakanın kendi kampüsüne düşmüyor, sunucu NULL dönüyor
    ve panel "okul bilgisi görünmüyor" diyor.
  */
  let kampusKisisi: string | undefined;
  if (temizYol.startsWith('/kampusum/')) {
    const parca = temizYol.slice('/kampusum/'.length).split('/')[0];
    try {
      kampusKisisi = decodeURIComponent(parca) || undefined;
    } catch {
      kampusKisisi = parca || undefined;
    }
  }
  if (temizYol === '/kampusum' || kampusKisisi) {
    return icerikSayfasi(
      <KampusumSayfasi
        key={kampusKisisi ?? ''}
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        sirketHesabi={kabukRolu === 'company'}
        ogrenci={student}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
        kullaniciAdi={kampusKisisi}
      />,
      'bg-white sm:bg-[#F9FAFB]',
    );
  }

  /*
    /topluluklar ve /topluluklar/<slug>

    ÜYELİK ARTIK KENDİ EKRANINDA. Katılma/ayrılma bir zamanlar profil
    dişlisindeydi ve orada `yayinda_mi` kolonunu yazıyordu; 20260926030000
    üyeliği `community_members` tablosuna, 20260926040000 da kolonun
    anlamını yalnız profil görünürlüğüne indirdi. İki kavram aynı menüde
    dursaydı kullanıcı profilini gizlerken topluluğundan çıktığını sanırdı.

    İKİ ADRES TEK BİLEŞEN: liste ve detay aynı okumadan (`sosyal_topluluklar`)
    besleniyor ve katılma eylemi ikisinde de aynı satırı değiştiriyor. İki
    bileşen olsaydı aynı üyelik iki yerden yazılır, biri değiştiğinde öteki
    geride kalırdı. Detay için ayrı bir sorgu da YOK: sunucu topluluk
    büyüklüğünü yalnız üyeye veriyor ve o değer zaten listede geliyor.

    Slug adresten OLDUĞU GİBİ geçiyor; bir yetki kararı taşımıyor.
    Listede bulunmayan slug bileşenin kendi güvenli ekranına düşüyor —
    "böyle bir topluluk yok" ile "bu topluluk sana kapalı" ayrı cümleler
    olsaydı adres çubuğu bir topluluk sözlüğüne dönerdi.
  */
  if (temizYol === '/topluluklar' || temizYol.startsWith('/topluluklar/')) {
    const hamSlug =
      temizYol === '/topluluklar' ? null : temizYol.slice('/topluluklar/'.length) || null;
    return icerikSayfasi(
      <TopluluklarSayfasi
        slug={hamSlug}
        kullaniciId={session?.userId ?? null}
        oturumHazir={sessionReady}
        onNavigate={navigate}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
        ogrenciAvatarAdresi={activeStudent?.avatarUrl ?? null}
        sirketHesabi={kabukRolu === 'company'}
      />
    );
  }

  /* Rehber merkezi ve tek rehber sayfaları. */
  if (temizYol === '/rehber') {
    return icerikSayfasi(
      <GuideHub
        onBack={goHome}
        onNavigate={navigate}
        sirketHesabi={kabukRolu === 'company'}
        ogrenci={isLoggedIn ? activeStudent : null}
        arama={aramaTerimi}
        onAramaDegis={setAramaTerimi}
        onAramaTemizle={() => setAramaTerimi('')}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
      />
    );
  }
  if (temizYol.startsWith('/rehber/')) {
    return icerikSayfasi(
      <GuidePage
        slug={temizYol.slice('/rehber/'.length)}
        onBack={() => navigate('/rehber')}
        onNavigate={navigate}
      />
    );
  }

  /*
    STAJ İLANLARI — "staj ilanları" arama niyetinin birincil sayfası.

    Veri AYRI BİR SORGU AÇMIYOR: katalog zaten `globalListings` içinde
    yüklü ve ana sayfa da onu kullanıyor. İkinci bir çağrı, aynı ekranda
    aynı satırları iki kez okumak olurdu.

    Ön render bu sayfanın gövdesini AYNI bileşenle basıyor
    (scripts/onrender.mjs), yani arama motoru boş bir kabuk değil
    sayfanın kendisini görüyor.
  */
  /*
    TÜM AÇIK İLANLAR — SAYFALI LİSTE (12 Ekim 2026)

    Ön render her sayfayı dosya olarak yazıyor; olmayan sayfa numarası ara
    katmanda 404 alıyor (dosya yok, uygulama önekinde değil).
  */
  /* Şehir ve konu sayfası (listeTanimi): lib/seo/sehir-ilanlari, kenarda da çiziliyor. */
  const sehirEslesmesi = temizYol.match(/^\/staj-ilanlari\/([a-z-]+)(?:\/sayfa\/([1-9]\d{0,3}))?$/);
  if (sehirEslesmesi && listeTanimi(sehirEslesmesi[1])) {
    /* Yaz stajının kendi görünümü var (süzgeç, kaydetme); veri kuralı ve metin yine ortak. */
    if (sehirEslesmesi[1] === 'yaz-staji') {
      return icerikSayfasi(
        <YazStajiIlanlari
          sayfa={Number(sehirEslesmesi[2] ?? 1)}
          ogrenciId={student?.id ?? null}
          onGirisGerekli={() => handleOpenLogin()}
          onBack={goHome}
          onNavigate={navigate}
        />,
      );
    }
    return icerikSayfasi(
      <SehirIlanlari
        slug={sehirEslesmesi[1]}
        sayfa={Number(sehirEslesmesi[2] ?? 1)}
        ogrenciId={student?.id ?? null}
        onGirisGerekli={() => handleOpenLogin()}
        onBack={goHome}
        onNavigate={navigate}
      />,
    );
  }
  const arsivEslesmesi = temizYol.match(/^\/staj-ilanlari\/sayfa\/([1-9]\d{0,3})$/);
  if (arsivEslesmesi) {
    return icerikSayfasi(
      <StajIlanlariArsivi sayfa={Number(arsivEslesmesi[1])} onBack={goHome} onNavigate={navigate} />,
    );
  }

  /*
    /staj-ilanlari ARTIK ANA LİSTE KABUĞUNDA (14 Ekim 2026)

    Bu adres burada erken dönüp yalnız metinden oluşan bir sayfa
    (StajIlanlariSayfasi) çiziyordu; üst çubuktaki "Staj İlanları" sekmesi
    buraya götürdüğü için kullanıcı logolu kartları, süzgeçleri ve
    kaydet/incele alanlarını hiç görmüyordu. Artık erken dönüş yok: adres
    aşağıdaki ana kabuğa düşüyor ve `/` ile AYNI listeyi çiziyor; yalnız
    h1/giriş cümlesi bu adresin konusunu söylüyor ve listenin altına SEO
    bilgi bölümü (StajIlanlariIcerik) ekleniyor. Bkz. `stajIlanlariAdresi`.
  */

  /* Bölüme göre staj rehberi. */
  if (temizYol === '/bolumler') {
    return icerikSayfasi(<BolumHub onBack={goHome} onNavigate={navigate} />);
  }
  /*
    Buyuk isverenler dizini.

    Ilan DEGIL: bu sayfa isverenin kendi basvuru sayfasina yonlendiriyor.
    Gerekcesi src/data/stajProgramlari.ts basinda.
  */
  /* Universite kariyer merkezleri — dogrulanmis dis baglanti dizini. */
  if (temizYol === '/universite-kariyer-merkezleri') {
    return icerikSayfasi(<KariyerMerkezleriSayfasi onBack={goHome} ogrenci={isLoggedIn ? activeStudent : null} />);
  }
  /*
    GÖMÜLÜ ARAÇ: kabuk (üst çubuk, alt bilgi, giriş penceresi) YOK — başka
    sitenin çerçevesinde yalnız araç görünsün.
  */
  if (temizYol === '/gomulu/staj-ilanlari') {
    return (
      <React.Suspense fallback={null}>
        <GomuluStajIlanlari />
      </React.Suspense>
    );
  }
  if (temizYol === '/gomulu/staj-gunu-hesaplama') {
    return (
      <React.Suspense fallback={null}>
        <GomuluStajGunu />
      </React.Suspense>
    );
  }
  if (temizYol === '/staj-raporu') {
    return icerikSayfasi(<StajRaporuSayfasi onBack={goHome} />);
  }
  if (temizYol === '/staj-takvimi') {
    return icerikSayfasi(<BasvuruTakvimiSayfasi onBack={goHome} onNavigate={navigate} />);
  }
  if (temizYol === '/staj-belgeleri') {
    return icerikSayfasi(<StajBelgeleriSayfasi onBack={goHome} onNavigate={navigate} />);
  }
  if (temizYol === ELCI_YOLU) {
    return icerikSayfasi(
      <KampusElcisiSayfasi
        onBack={goHome}
        kullaniciId={session?.userId ?? null}
        ogrenciMi={session?.role === 'student'}
        onLogin={() => handleOpenLogin()}
      />
    );
  }
  if (temizYol === '/universite-staj') {
    return icerikSayfasi(<UniversiteStajListesiSayfasi onBack={goHome} onNavigate={navigate} />);
  }
  if (temizYol.startsWith('/universite-staj/')) {
    return icerikSayfasi(
      <UniversiteStajSayfasi slug={temizYol.slice('/universite-staj/'.length)} onBack={goHome} onNavigate={navigate} />
    );
  }
  if (temizYol === '/staj-sezonu-2027') {
    return icerikSayfasi(<StajSezonuRaporuSayfasi onBack={goHome} onNavigate={navigate} />);
  }
  if (temizYol === '/staj-programlari') {
    return icerikSayfasi(
      <StajProgramlariSayfasi
        onBack={goHome}
        onNavigate={navigate}
        ogrenci={isLoggedIn ? activeStudent : null}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
      />
    );
  }
  if (temizYol.startsWith('/bolum/')) {
    return icerikSayfasi(
      <BolumPage
        slug={temizYol.slice('/bolum/'.length)}
        onBack={() => navigate('/bolumler')}
        onNavigate={navigate}
        onSearch={bolumdenAra}
        ogrenci={isLoggedIn ? activeStudent : null}
        onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
      />
    );
  }

  /* Hesaplama araçları. */
  if (temizYol === '/araclar') {
    return icerikSayfasi(<AracHub onBack={goHome} onNavigate={navigate} />);
  }
  if (temizYol === '/araclar/net-hesaplama') {
    return icerikSayfasi(<NetHesaplama onBack={() => navigate('/araclar')} onNavigate={navigate} />);
  }
  if (temizYol === '/araclar/siralama-tahmini') {
    return icerikSayfasi(<SiralamaTahmini onBack={() => navigate('/araclar')} onNavigate={navigate} />);
  }
  if (temizYol === '/araclar/staj-ucreti-hesaplama') {
    return icerikSayfasi(<StajUcretiHesaplama onBack={() => navigate('/araclar')} onNavigate={navigate} />);
  }
  if (temizYol === '/araclar/staj-gunu-hesaplama') {
    return icerikSayfasi(<StajGunuHesaplama onBack={() => navigate('/araclar')} onNavigate={navigate} />);
  }

  /* İşveren rehberi: şirketin bizi bulmasının ana yolu. */
  /*
    Isverenin ilan verme kanalina giris kapisi.

    /isveren'DEN ONCE geliyor: alt yol olmasaydi bile sira onemli, cunku
    yukaridaki kosul tam esitlik ariyor ve bu bloktan sonra kalsaydi
    /isveren/ilan-ver bilinmeyen adrese dusup 404 uretirdi.
  */
  if (temizYol === '/isveren/baslangic') {
    return icerikSayfasi(
      <IsverenBaslangic
        onBack={goHome}
        onNavigate={navigate}
        userId={session?.userId ?? null}
        niyetKayitli={session?.kayitNiyeti === 'isveren'}
        userEmail={activeStudent?.email ?? ''}
        adSoyad={session?.displayName ?? ''}
        onGirisGerekli={AUTH_ENABLED ? () => isverenGirisiAc('login', '/isveren/baslangic') : undefined}
        onDurumDegisti={() => setIsverenTalepSurumu((n) => n + 1)}
        onOgrenciyim={() => {
          /* Niyet hesaptan kaldırıldı; oturum dinleyicisi bunu duyurmuyor, burada düşülüyor. */
          setSession((o) => {
            if (!o) return o;
            const { kayitNiyeti: _niyet, ...geri } = o;
            return geri;
          });
          navigate('/');
          showToast('Öğrenci hesabına dönüldü.');
        }}
      />
    );
  }
  if (temizYol === '/isveren/ilan-ver') {
    return icerikSayfasi(
      <IsverenGirisi
        onBack={goHome}
        onNavigate={navigate}
        userId={session?.userId ?? null}
        onIsverenGirisi={
          AUTH_ENABLED ? (kip) => isverenGirisiAc(kip, '/isveren/ilan-ver') : undefined
        }
      />
    );
  }
  /*
    /isveren ARTIK ÜRÜNÜN KAPISI

    Önce burada "stajyer nasıl alınır" rehberi vardı: içerik iyi ve arama
    motoru için değerli, ama İK çalışanı "ne yapabiliyorum" sorusunun
    cevabını üç ekran aşağıda buluyordu. Rehber /stajyer-nasil-alinir
    adresinde duruyor (adres değişmedi, SEO korundu) ve landing'den
    bağlantılı.
  */
  if (temizYol === '/isveren') {
    return icerikSayfasi(
      <IsverenLanding
        onNavigate={navigate}
        onIsverenGirisi={AUTH_ENABLED ? (kip) => isverenGirisiAc(kip, '/sirket/ilanlar') : undefined}
        sirketUyesiMi={sirketUyesi}
      />
    );
  }
  if (temizYol === '/stajyer-nasil-alinir') {
    /* Şirket üyesiyse (company_members) sayfanın sonraki adımı sahiplenme değil, ilan açmak. */
    return icerikSayfasi(<EmployerGuide onBack={goHome} onNavigate={navigate} sirketUyesi={sirketUyesi} />);
  }

  /*
    /yonetim/talepler

    Ayri bir yol, sekme degil: yonetici ekrani gunluk kullanimda degil ve
    ogrenci menusunde yer kaplamamali. Yetkisiz biri adresi bilse bile
    listeyi goremiyor -- RLS yalnizca admin'e satirlari veriyor, kuyruk
    bos gorunur ve onay fonksiyonu hata dondurur.
  */
  /*
    YENİ PANEL: /yonetim ve alt sayfaları.

    `/yonetim/talepler`, `/yonetim/kesfet`, `/yonetim/instagram` ve
    `/yonetim/bolum-talepleri` ESKİ ekranlarda kalıyor — onlar çalışan
    kuyruklar ve tek seferde taşımak hepsini aynı anda riske atardı.
    Yeni panel önce ölçüm sayfalarını (özet, trafik, canlı) devraldı.
  */
  const YENI_PANEL_YOLLARI = new Set([
    '/yonetim', '/yonetim/trafik', '/yonetim/canli', '/yonetim/ogrenciler',
    '/yonetim/ilanlar', '/yonetim/basvurular', '/yonetim/sirketler',
    '/yonetim/onay', '/yonetim/tarama', '/yonetim/kalite',
    '/yonetim/gunluk', '/yonetim/seo', '/yonetim/otomasyonlar', '/yonetim/bildirimler',
    '/yonetim/guvenlik', '/yonetim/veritabani', '/yonetim/raporlar', '/yonetim/ayarlar',
    '/yonetim/crm', '/yonetim/crmsirketler', '/yonetim/crmkisiler', '/yonetim/crmgorevler', '/yonetim/crmaktar', '/yonetim/crmuyum', '/yonetim/crmveri',
    '/yonetim/sikayetler',
    '/yonetim/alanduzelt',
  ]);
  /* Kaynak detayı (20270211010000): /yonetim/tarama/<kaynak kimliği>; CRM şirketi: /yonetim/crmsirketler/<kimlik>. */
  if (YENI_PANEL_YOLLARI.has(temizYol) || /^\/yonetim\/tarama\/[0-9a-f-]{36}$/i.test(temizYol)
    || /^\/yonetim\/crmsirketler\/[0-9a-f-]{36}(\/veri)?$/i.test(temizYol)) {
    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-gray-50 p-6">
          <p className="text-sm font-bold text-gray-900">Bu sayfa yalnız yöneticiler içindir.</p>
          {/* Üye girişi kapalıyken yöneticinin tek giriş yolu bu düğme. */}
          {!session && (
            <button
              type="button"
              onClick={() => handleOpenLogin()}
              className="mr-2 mt-3 min-h-11 cursor-pointer rounded-xl border border-gray-300 bg-white px-4 text-sm font-bold text-gray-800"
            >
              Yönetici girişi
            </button>
          )}
          <button
            type="button"
            onClick={goHome}
            className="mt-3 min-h-11 cursor-pointer rounded-xl bg-blue-600 px-4 text-sm font-bold text-white"
          >
            Siteye dön
          </button>
          {girisModali}
        </div>
      );
    }
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
        <YonetimPaneli yol={temizYol} onNavigate={navigate} />
      </React.Suspense>
    );
  }

  if (temizYol === '/yonetim/talepler') {
    /*
      `/yonetim` artık YENİ panele gidiyor; burası yalnız onay kuyruğu.
      Değişken eskiden iki yolu ayırıyordu ve şimdi her zaman true —
      ama koşullu dallar aşağıda okunaklı olsun diye korunuyor,
      kaldırmak JSX'i baştan yazmayı gerektirirdi ve bu commit'in
      konusu o değil.
    */
    const kuyrukSayfasi = true;
    return (
      <div className="min-h-screen bg-[#F9FAFB] font-sans text-[#111827] p-4 sm:p-8">
        <button
          type="button"
          onClick={goHome}
          className="mb-4 text-sm font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          &larr; Siteye don
        </button>
        {isAdmin ? (
          <div className="max-w-3xl mx-auto space-y-8">
            {kuyrukSayfasi ? (
              <>
                <section className="space-y-3">
                  <h2 className="text-lg font-bold text-gray-900">Onay bekleyen ilanlar</h2>
                  <AdminListingsQueue onToast={showToast} />
                </section>
                <AdminClaimsView onToast={showToast} />
                {/*
                  İLAN BİLDİRİMLERİ AYNI YOLDA

                  Ayrı bir adres açılmadı: yönetici zaten onay kuyruğuna
                  bakmak için buraya geliyor ve iki iş de "yayındaki ilan
                  doğru mu" sorusunun parçası. Üçüncü bir yol, bildirimin
                  bakılmayan bir sekmede birikmesi olurdu.
                */}
                <section className="space-y-3">
                  <h2 className="text-lg font-bold text-gray-900">İlan bildirimleri</h2>
                  <AdminIlanBildirimleri onToast={showToast} />
                </section>
              </>
            ) : (
              <AdminDashboard onNavigate={navigate} />
            )}
          </div>
        ) : (
          <p className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-600">
            Bu sayfa yalnizca yoneticiye acik.
          </p>
        )}
      </div>
    );
  }

  /* /sirket/vertigo-games */
  /*
    SIRKET PANELI

    /sirket/... koku ikiye bolunuyor: asagidaki dort yol PANEL, geri kalani
    herkese acik sirket sayfasi. Panel yollari once bakiliyor cunku bir
    sirketin slug'i "ilanlar" olsaydi panel erisilemez hale gelirdi.

    KAPI 1: sirket yetkisi olmayan kullanici panele girmiyor,
    /isveren/ilan-ver'e gidiyor. Panelin bos halini gostermek, olmayan bir
    yetkiyi varmis gibi gostermek olurdu.
  */
  /*
    Ciplak /sirket panelin GENEL BAKIS ekrani. Giris yoksa asagidaki
    Kapi 1 yine isveren kapisini gosteriyor -- yol yetkiyi atlamiyor.
  */
  const sirketPanelYolu = temizYol;

  /*
    Çıplak /sirket eski "Genel" sekmesiydi; Genel kalktı, İlanlar onun
    yerini aldı. Uygulama içi gezinme buraya alınıyor. Kenar tarafındaki
    301 (public/_redirects) hâlâ /isveren/ilan-ver'e gidiyor — o dosya bu
    turun kapsamı dışında, rapora yazıldı.
  */
  if (temizYol === '/sirket') {
    navigate('/sirket/ilanlar', { degistir: true });
    return null;
  }

  if (
    SIRKET_PANEL_YOLLARI.some(
      (p) => sirketPanelYolu === p || sirketPanelYolu.startsWith(`${p}/`)
    )
  ) {
    if (!isLoggedIn) {
      return icerikSayfasi(
        <IsverenGirisi
          onBack={goHome}
          onNavigate={navigate}
          userId={null}
          onIsverenGirisi={
            AUTH_ENABLED ? (kip) => isverenGirisiAc(kip, temizYol) : undefined
          }
        />
      );
    }
    /*
      PANEL ARTIK KABUĞUN İÇİNDE

      `SirketPaneli` tam sayfa çiziliyor ve kendi üst çubuğunu taşıyordu;
      şimdi öteki sayfalar gibi `icerikSayfasi` ile Header + alt menünün
      içinde. Bildirim merkezi de artık ayrı bağlanmıyor: `ustCubuk`
      zaten paneli zille aynı ifadede çiziyor (bkz. ogrenciBildirimleri).
      `DunyaGecisi` eşiği olduğu gibi duruyor.
    */
    return (
      <>
        {icerikSayfasi(
          <main className={anaAlanSinifi}>
            <SirketPaneli
              yol={sirketPanelYolu}
              userId={session?.userId ?? null}
              yoneticiMi={isAdmin}
              onNavigate={navigate}
              acilacakAday={acilacakAday}
              adayAramasi={{ terim: sirketAramasi, degis: setSirketAramasi }}
              onAdayAcildi={() => setAcilacakAday(null)}
              onCikis={() => void handleLogout()}
              onHesabiSil={isAdmin ? undefined : () => setHesapSilme('sirket')}
            />
          </main>,
          /*
            Şirket profili (/sirket/profil) öğrenci profiliyle (/cv) aynı
            zemin: telefonda beyaz yüzey, `sm:` üstünde gri. Düzenleme
            ve öteki panel ekranları kart üstüne kart çizdiği için gri
            zeminde kalıyor.
          */
          sirketPanelYolu === '/sirket/profil' ? 'bg-white sm:bg-[#F9FAFB]' : undefined,
        )}
        {dunyaGecisi && (
          <DunyaGecisi yon={dunyaGecisi} onBitti={() => setDunyaGecisi(null)} />
        )}
        {hesapSilmePenceresi}
      </>
    );
  }

  if (temizYol.startsWith('/sirket/')) {
    const sirketSlug = temizYol.slice('/sirket/'.length);
    if (sirketSlug) {
      /* Şirket profili site kabuğunda (17 Eylül 2026): üst çubuk ve genişlik öteki sayfalarla aynı. */
      return icerikSayfasi(
        <>
          <CompanyPage
            gomulu
            slug={sirketSlug}
            onBack={goHome}
            onNavigate={navigate}
            userId={session?.userId ?? null}
            userEmail={student?.email}
            /*
              Şirket sayfasından açılan giriş İŞVEREN metinleriyle geliyor
              ve girişten sonra bu sayfaya dönüyor. Önce öğrenci penceresi
              açılıyordu ve giriş bitince kullanıcı ana sayfaya düşüyordu;
              sahiplenme talebini bir daha bulamıyordu.
            */
            onRequireLogin={() => isverenGirisiAc('login', `/sirket/${sirketSlug}`)}
            /* İlan kaydetme öğrenci kimliğiyle; dış başvuruda misafir kayda gidiyor (ilan sayfasıyla aynı kapı). */
            ogrenciId={student?.id ?? null}
            onGirisGerekli={AUTH_ENABLED ? handleOpenLogin : undefined}
            /* Takip için öğrenci girişi; giriş bitince bu şirket sayfasına dönülüyor. */
            onOgrenciGirisi={() => {
              setUyelikNotu(null);
              setAuthBaglam('ogrenci');
              setAuthDonusYolu(`/sirket/${sirketSlug}`);
              setAuthModalMode('login');
              setIsAuthModalOpen(true);
            }}
          />
        </>,
      );
    }
  }

  /*
    BİLİNMEYEN ADRES: YUMUŞAK 404 ÜRETMEYİ BIRAK

    Buraya kadar hiçbir kural eşleşmediyse adres yok demektir. Önce bu
    durumda da ana sayfa çiziliyordu ve sonuç şuydu: sitedeki HER hatalı
    adres, HTTP 200 ile ana sayfayı döndürüyordu. Ölçüldü — var olmayan
    "/kullanim-sartlari" adresi 200 ve ana sayfa içeriğiyle cevap veriyordu.

    Google buna yumuşak 404 diyor ve iki zararı var: hatalı bağlantılar
    dizine giriyor, ayrıca aynı içerik onlarca adreste görünüyor.

    Sunucu tarafında gerçek 404 kodu veremiyoruz: Cloudflare Pages'te SPA
    yedeği bütün adresleri 200 ile index.html'e düşürüyor ve bu yedek
    /cv, /profil gibi ön render edilmeyen uygulama adresleri için gerekli.
    Yapılabilecek en doğru şey, sayfanın kendisinin "burada bir şey yok"
    demesi ve dizine girmeyi reddetmesi.
  */
  /*
    /staj-ilanlari METNİ VE SAYILARI SEÇİLİ KAPIYA GÖRE (17 Eylül 2026)

    Türkiye kataloğunda sunucu sayıları doğrudan Türkiye'yi anlatıyor.
    Yurtdışı `country=all` kataloğundan sınıflandırmayla ayrılıyor: toplam
    ülke dağılımındaki TR dışı ülkelerin toplamı; şirket/şehir sayısı o
    kapsam için sunucuda yok, yazılmıyor. Sayılar listenin KENDİ katalog
    sayfasından — üstteki listeyle aynı kaynak, ikinci bir sayım yok.
  */
  const stajIlanlariGorunumu: 'turkiye' | 'yurtdisi' | 'tumu' =
    globalListings.country === 'TR'
      ? 'turkiye'
      : new URLSearchParams(window.location.search).get('bolge') === 'yurtdisi' ||
          (/^[A-Z]{2}$/.test(globalListings.country) && globalListings.country !== 'TR')
        ? 'yurtdisi'
        : 'tumu';
  const stajIlanlariVerisi = (sayfa: NonNullable<typeof globalListings.page>) => {
    const yurtdisiTumden = stajIlanlariGorunumu === 'yurtdisi' && globalListings.country === 'all';
    return {
      gorunum: stajIlanlariGorunumu,
      toplam: yurtdisiTumden
        ? sayfa.facets.countries.filter((u) => u.code !== 'TR').reduce((n, u) => n + u.count, 0)
        : sayfa.total,
      sirketToplam: yurtdisiTumden ? undefined : sayfa.companyTotal,
      sehirToplam: yurtdisiTumden ? undefined : sayfa.cityTotal,
      dogrulananToplam: yurtdisiTumden ? undefined : sayfa.verifiedTotal,
      sonKontrol: sayfa.lastVerifiedAt ?? null,
    };
  };

  /*
    YURTDIŞI'NA GEÇERKEN GÖRÜNÜM AYAKTA KALIYOR: ülke `all`e dönünce katalog
    sayfası bir an boşalıyor ve bütün liste iskelete düşüp yeniden
    kuruluyordu. Yurtdışı listesi ayrı okunuyor (`globalListings.yurtdisi`);
    o an yalnız sayılar ve süzgeç seçenekleri son sayfadan geliyor.
  */
  const listeSayfasi =
    globalListings.page ??
    (stajIlanlariAdresi && stajIlanlariGorunumu === 'yurtdisi' && globalListings.country === 'all' ? globalListings.sonSayfa : null);

  if (!ilanListesiAdresi) {
    return <BulunamadiSayfasi yol={temizYol} ustCubuk={ustCubuk} onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] font-sans text-[#111827] flex flex-col selection:bg-blue-600 selection:text-white transition-colors duration-200">
      {/*
        ÇEREZ BANDI

        Reklam betiği bu banda verilen karara bağlı; band çıkmadan hiçbir
        dış reklam isteği başlamıyor. `tercihlerAcik` altbilgideki
        "Çerez tercihleri" bağlantısıyla açılıyor — kullanıcı kararını
        sonradan değiştirebilsin diye.
      */}
      {cerezBandi}

      {/* Toast Banner */}
      {toastBandi}

      {/* Üst çubuk: içerik sayfalarıyla aynı bileşen, tek yerden. */}
      {ustCubuk}

      {/* Main Content Area */}
      {/*
        Üst boşluk incelendi: başlık çubuğu ile ilk kart arasında 24 piksel
        duruyordu ve sayfanın ilk ekranında boş bir bant gibi görünüyordu.
        Alt boşluğa dokunulmadı; oradaki pay mobil gezinme çubuğu için.
      */}
      <main className={anaAlanSinifi}>
        {icerikSekmesi === 'company-portal' && !activeCompany ? (
          /*
            Şirket hesabı yokken portalı çizmek, uydurma bir şirketin panelini
            göstermek demekti. Gerçek kayıt akışı kurulana kadar durumu
            olduğu gibi söylüyoruz.
          */
          <div className="max-w-xl mx-auto my-16 bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
            <h2 className="text-lg font-bold text-gray-900">Şirket hesabınız yok</h2>
            <p className="text-sm text-gray-600">
              Şirket kaydı ve ilan girişi artık açık. İşveren sayfasından şirketinizi
              oluşturabilir ya da StajımVar&apos;da zaten görünen şirket sayfanızı
              sahiplenebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab('internships');
                navigate('/isveren');
              }}
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
            >
              İşveren sayfasına git
            </button>
          </div>
        ) : icerikSekmesi === 'company-portal' ? (
          <CompanyPortalView
            allListings={allListings}
            allStudents={[]}
            applications={applications}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
            subTab={activeSubTab}
            onSubTabChange={setActiveSubTab}
            onAddNewListing={handleAddNewListing}
            onDeleteListing={handleDeleteListing}
            activeCompany={activeCompany}
            allCompanies={allCompanies}
            onSelectCompany={handleSelectCompany}
            onUpdateCompany={handleUpdateCompany}
            onCreateCompany={handleCreateCompany}
          />
        ) : (
          <>
            {icerikSekmesi === 'internships' && globalListings.phase === 'loading' && !listeSayfasi && <IlanlarYukleniyor />}

            {icerikSekmesi === 'internships' && globalListings.phase === 'error' && !listeSayfasi && (
              <div className="w-full my-10 rounded-2xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
                <p className="font-bold text-red-800">
                  İlanlar yüklenemedi.
                </p>
                <p className="text-xs text-red-700 max-w-lg mx-auto">
                  {globalListings.error}
                </p>
                <button
                  type="button"
                  onClick={globalListings.retry}
                  className="min-h-11 text-sm font-bold px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-colors"
                >
                  Yeniden dene
                </button>
              </div>
            )}

            {/*
              MASAÜSTÜ ANA SAYFA VİTRİNİ (17 Aralık 2026, kullanıcı kararı)

              "/" geniş ekranda mevsime ve akademik takvime göre değişen
              vitrin. Telefon ve /staj-ilanlari aşağıdaki ilan akışında
              kaldı. Ön render HTML'i (scripts/onrender.mjs) değişmedi:
              arama motoru ana sayfada yine ilan listesini okuyor.
            */}
            {icerikSekmesi === 'internships' && globalListings.phase === 'ready' && globalListings.page && anaSayfaVitriniGoster && (
              /*
                YEDEK TAM EKRAN BOYUNDA: %60 iken alt bilgi ilk ekrana giriyor,
                vitrin gelince aşağı fırlıyordu (telefonda CLS 0,295 ölçüldü).
              */
              <Suspense fallback={<AnaSayfaYedegi />}>
                <AnaSayfaVitrini
                  ogrenci={isLoggedIn ? activeStudent : null}
                  fotografVar={sosyalAvatarYolu === undefined && !activeStudent?.avatarUrl ? null : Boolean(sosyalAvatarYolu || activeStudent?.avatarUrl)}
                  katalog={globalListings.page}
                  basvurular={applications}
                  /* Oturum izi varsa okunana dek "misafir" sayılmıyor: Duyurular bir an görünüp değişmesin. */
                  seninIcin={
                    !sessionReady
                      ? oturumIziVar(window.location, () => Object.keys(window.localStorage)) ? 'bekliyor' : null
                      : session && session.role !== 'company' && session.kayitNiyeti !== 'isveren'
                        ? { kullaniciId: session.userId, basvurularHazir: basvurularYuklenen === session.userId }
                        : null
                  }
                  ogrenciOturumu={session?.role === 'student' && session.kayitNiyeti !== 'isveren' && uyelikOkundu && !sirketUyesi ? session.userId : null}
                  onBasvurulariAc={() => handleTabChange('applications')}
                  onKaydedilenleriAc={kaydedilenleriAc}
                  onNavigate={navigate}
                  onGirisYap={() => handleOpenLogin()}
                  onKayitOl={handleOpenRegister}
                  /* Terim duruma da yazılıyor: App `?q=`'yu yalnız ilk yüklemede okuyor. */
                  onAra={(q) => {
                    setAramaTerimi(q);
                    navigate(aramaAdresi('/staj-ilanlari', '', q));
                  }}
                />
              </Suspense>
            )}

            {icerikSekmesi === 'internships' && listeSayfasi && !anaSayfaVitriniGoster && (
              <Suspense fallback={<IlanlarYukleniyor />}>
              {isLoggedIn && activeSubTab === 'kaydettiklerim' && hesapEkraniOku() === 'kaydedilenler' && (
                <div className="mb-3 max-lg:hidden">{profileDon}</div>
              )}
              {/*
                FIRSAT ŞERİDİ İLANLARIN ALTINDA

                Bölüm tepedeydi ve ekranın çoğunu kaplıyordu: "İlanlar"
                sekmesindeyken staj ilanları ilk ekranın altında kalıyordu.
                Sekmenin adı neyse ekranın çoğu o olmalı.
              */}
              <CihazKayitlari onNavigate={navigate} />
              <MatchedInternshipsView
                student={isLoggedIn ? activeStudent : null}
                fotografVar={Boolean(sosyalAvatarYolu || activeStudent?.avatarUrl)}
                allListings={listeSayfasi.listings}
                applications={applications}
                subTab={activeSubTab}
                onSubTabChange={setActiveSubTab}
                onViewDetails={(listing) => navigate(`/ilan/${listingSlug(listing)}`)}
                kendiSirketId={kendiSirketId}
                onQuickApply={(listing, match) =>
                  handleApplyToJob(listing, match.overallScore)
                }
                onGoToProfile={() => setActiveTab('profile')}
                onCvOlustur={() => setCvAkisi({ baslangic: 'form', ilan: null })}
                searchQuery={aramaTerimi}
                onSearchChange={setAramaTerimi}
                onNavigate={navigate}
                onRequireLogin={handleOpenLogin}
                countrySelection={globalListings.country}
                onToast={showToast}
                /*
                  Giriş kapısı burada: kaydetme oturum istiyor ve dönüş
                  yolu kullanıcının baktığı liste.
                */
                onAramaKaydetGirisi={() => {
                  setAuthDonusYolu(window.location.pathname + window.location.search);
                  setAuthModalMode('register');
                  setIsAuthModalOpen(true);
                  showToast('Aramayı kaydetmek için önce giriş yapman gerekiyor.');
                }}
                countryFacets={listeSayfasi.facets.countries}
                alanFacets={listeSayfasi.facets.alanlar}
                tipFacets={listeSayfasi.facets.tipler}
                onCountryChange={globalListings.setCountry}
                catalogTotal={listeSayfasi.total}
                catalogCompanyTotal={listeSayfasi.companyTotal}
                catalogCityTotal={listeSayfasi.cityTotal}
                catalogVerifiedTotal={listeSayfasi.verifiedTotal}
                catalogLastVerifiedAt={listeSayfasi.lastVerifiedAt}
                ilFacets={globalListings.country === 'TR' ? listeSayfasi.facets.iller : undefined}
                hasMoreCountriesPage={listeSayfasi.hasMore}
                onLoadMoreCountriesPage={globalListings.loadMore}
                devamHatasi={globalListings.devamHatasi}
                /* Katalog zaten bütünüyle eldeyse Yurtdışı ondan süzülüyor, ikinci bir okuma yok. */
                tumKatalogElde={globalListings.country === 'all' && globalListings.page?.hasMore === false}
                yurtdisiKatalogu={globalListings.yurtdisi}
                onYurtdisiGerekli={globalListings.yurtdisiOku}
                giris={stajIlanlariAdresi ? { baslik: STAJ_ILANLARI_METNI[stajIlanlariGorunumu].h1, aciklama: STAJ_ILANLARI_METNI[stajIlanlariGorunumu].aciklama, kisa: STAJ_ILANLARI_METNI[stajIlanlariGorunumu].kisa } : undefined}
                /* Ana sayfa: ön render'daki "Tüm staj ilanları → · İstanbul staj ilanları →" satırı, aynı yerde (ilk kartların ardında). */
                ilkKartlarSonrasi={stajIlanlariAdresi ? undefined : <AnaSayfaIlanBaglantilari onNavigate={navigate} />}
                /*
                  ANA SAYFA İLK EKRANI (30 Kasım 2026): tek sayaçtan satır +
                  JavaScript'siz arama formu (ön render'la aynı alanlar) ve
                  şirket başına en fazla 2 kart (lib/anasayfa-arama).
                */
                sonKontrolTarihi={stajIlanlariAdresi ? null : listeSayfasi.lastVerifiedAt ?? null}
                ilkKartlarOncesi={
                  stajIlanlariAdresi ? undefined : (
                    <AnaSayfaAramaKutusu
                      yedek={
                        globalListings.country === 'TR'
                          ? {
                              turkiye: listeSayfasi.total,
                              kontrolEdilenTurkiye: listeSayfasi.verifiedTotal,
                              sonKontrolTurkiye: listeSayfasi.lastVerifiedAt ?? null,
                            }
                          : null
                      }
                    />
                  )
                }
                sirketBasinaEnFazla={stajIlanlariAdresi ? undefined : ANASAYFA_SIRKET_BASINA_KART}
              />
              {/*
                /staj-ilanlari: fırsat şeridinin yerinde SEO bilgi bölümü
                (aynı bileşen ön render'da da çiziliyor). Ana sayfada şerit
                kaldı; iki adres aynı içeriği taşımıyor.
              */}
              {stajIlanlariAdresi ? (
                <Suspense fallback={null}>
                  <StajIlanlariIcerik {...stajIlanlariVerisi(listeSayfasi)} onNavigate={navigate} />
                </Suspense>
              ) : (
                <OpportunitiesHomeSection
                  onNavigate={navigate}
                  searchQuery={aramaTerimi}
                  ogrenci={isLoggedIn ? activeStudent : null}
                />
              )}
              {/*
                Ana sayfadan bölüm sayfalarına düz bağlantılar (ön render'la
                aynı liste, lib/anasayfa-baglantilari). /staj-ilanlari'da
                yok: orada bilgi bölümü 42 bölümün tamamına bağlanıyor.
              */}
              {!stajIlanlariAdresi && <AnaSayfaBolumleri onNavigate={navigate} />}
              {!stajIlanlariAdresi && <AnaSayfaTanitim onNavigate={navigate} />}
              </Suspense>
            )}

            {icerikSekmesi === 'badges' && activeStudent && (
              <SkillQuizzesView
                quizzes={quizzes}
                student={activeStudent}
                subTab={activeSubTab}
                onSubTabChange={setActiveSubTab}
                onStartQuiz={(quiz) => setActiveQuiz(quiz)}
              />
            )}

            {icerikSekmesi === 'profile' && <SayfaBekleme yol={temizYol}>{ogrenciProfilEkrani()}</SayfaBekleme>}

            {/*
              BAŞVURULARIM ARTIK KENDİ SEKMESİ

              Bir süre bu sekme 'profile'a ÇEVRİLİYORDU (bkz. `istenenTab`)
              çünkü başvuru listesi profil sayfasının içinde bir bölümdü. O
              bölüm profilin sağ sütunundan kalktı ve yerini sosyal
              portfolyo aldı; çeviri bırakılsaydı hesap menüsündeki
              "Başvurularım" satırı hiçbir yere götürmezdi.
            */}
            {icerikSekmesi === 'applications' && <SayfaBekleme yol={temizYol}>{basvuruTakibi}</SayfaBekleme>}
          </>
        )}
      </main>

      {/*
        Pencereler (modal) kendi `Suspense` sınırında.

        Üçü de gecikmeli parça. Sınır olmasaydı bir pencere açılırken
        bekleme en yukarıdaki sınıra çıkar ve React tüm sayfayı ön render
        kopyasıyla değiştirirdi — kullanıcı pencereyi açarken sayfanın
        yok olduğunu görürdü. Burada bekleme sessiz: pencere iner inmez
        açılıyor, arkadaki sayfa yerinde duruyor.
      */}
      <Suspense fallback={null}>
      {selectedListingDetail && (
        <InternshipDetailModal
          listing={selectedListingDetail.listing}
          match={selectedListingDetail.match}
          student={activeStudent}
          hasApplied={applications.some(
            (a) => a.listingId === selectedListingDetail.listing.id
          )}
          onClose={() => setSelectedListingDetail(null)}
          onApply={() => {
            handleApplyToJob(
              selectedListingDetail.listing,
              selectedListingDetail.match.overallScore
            );
            setSelectedListingDetail(null);
          }}
        />
      )}

      {basvuruPenceresi}

      {activeQuiz && activeStudent && (
        <SkillAssessmentModal
          quiz={activeQuiz}
          student={activeStudent}
          onClose={() => setActiveQuiz(null)}
          onEarnBadge={handleEarnBadge}
        />
      )}
      </Suspense>

      {/* Authentication Modal (Giriş Yap / Kayıt Ol) */}
      {girisModali}
      {adPenceresi}

      {altBilgi}
    </div>
  );
}
