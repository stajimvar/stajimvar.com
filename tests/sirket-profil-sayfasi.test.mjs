import test from 'node:test';
import assert from 'node:assert/strict';
import { darHali } from './profil-karti-kaynagi.mjs';
import { readFileSync } from 'node:fs';
import path from 'node:path';

/*
  ŞİRKET PROFİLİ — SAHİP VE ÖĞRENCİ GÖRÜNÜMÜ (18 Eylül 2026)

  Bileşenler oturum ve Supabase istiyor, jsdom kurulu değil; buradaki
  iddialar kaynak üzerinden. Tarayıcı ölçümü gerçek yerel oturumla
  Playwright'ta yapıldı (390 / 430 / 1280): sahip ve öğrenci sayfaları,
  13 paylaşımlı ızgara, boş profil, uzun ad, düzenleme kaydı.

  Ölçülen sınır: öğrencinin gördüğü sayfa İK e-postasını, VKN'yi ve
  sahibe özel düğmeleri DOM'a HİÇ almıyor — bir bayrakla gizlenmiyor.
*/
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
/* "Şu metin geçmiyor" iddiaları yorumsuz koda bakıyor; gerekçe yorumları kelimeyi anabilir. */
const kod = (m) => m.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const GORUNUM = oku('src/sirket/SirketProfilGorunumu.tsx');
const SAHIP = oku('src/sirket/SirketProfili.tsx');
const ZIYARETCI = oku('src/sirket/SirketSayfasi.tsx');
const VERI = oku('src/lib/sirket-veri.ts');
const SOSYAL = oku('src/lib/queries/sosyal.ts');
const SAYFA = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
const OLUSTUR = oku('src/components/sosyal/PaylasimOlustur.tsx');
const IZGARA = oku('src/components/sosyal/PaylasimIzgarasi.tsx');
const OGRENCI_GORUNUM = darHali(oku('src/components/sosyal/SosyalProfilGorunumu.tsx'));
const PANEL = oku('src/sirket/SirketPaneli.tsx');
const TIPLER = oku('src/lib/database.types.ts');

test('herkese açık kimlik tipi İK e-postasını tanımıyor; öğrenci sorgusu o sütunu istemiyor', () => {
  const tip = VERI.slice(VERI.indexOf('export interface SirketAcikKimlik'), VERI.indexOf('const bosNull'));
  assert.doesNotMatch(tip, /hrEmail|hr_email|vkn|mersis/i);
  const sorgu = VERI.slice(VERI.indexOf('export async function sirketAcikKimliginiOku'));
  /*
    26 Eylül 2026: `verified` eklendi — oturumsuz şirket sayfasının da
    okuduğu herkese açık sütun (öğrenciye ve anon'a açık; `hr_email`
    kapalı, yerelde 42501 ile doğrulandı).
  */
  /* 9 Kasım 2026: şirket sayfası ekleri (yan haklar, sosyal, video) açık sütunlar olarak eklendi. */
  /* 5 Aralık 2026: kuruluş yılı, şirket kültürü, faaliyet şehirleri (20270207010000) — yine açık sütun. */
  assert.match(
    sorgu,
    /\.select\(\s*'id, name, slug, logo_url, industry, size, location, website_url, description, verified, ' \+\s*'yan_haklar, linkedin_url, instagram_url, tanitim_video_url, kurulus_yili, sirket_kulturu, faaliyet_sehirleri, ' \+\s*'zorunlu_staj_kabul, stajyere_ucret',?\s*\)/,
  );
  assert.doesNotMatch(sorgu, /hr_email/);
  /* Görünüm bileşeni de bu alanları hiç anmıyor. */
  assert.doesNotMatch(kod(GORUNUM), /hrEmail|hr_email|vkn/i);
});

test('sahibe özel eylemler yalnız `sahip` nesnesinin içinde; ziyaretçi kabı o nesneyi hiç vermiyor', () => {
  /*
    "İlan paylaş" (20 Eylül 2026, kullanıcı kararı): düğme "Fotoğraf
    paylaş"ın yanına taşınınca aynı fiili kullanması istendi. Eski metin
    "İlan oluştur"du; iddia GEVŞETİLMEDİ, yeni etikete göre yazıldı. Rota
    ve tıklama değişmedi — onların iddiası aşağıdaki sahip testinde.
  */
  for (const iz of ['İlan paylaş', 'Profili düzenle', 'İlk fotoğrafınızı paylaşın']) {
    assert.ok(GORUNUM.includes(iz), `${iz} görünümde yok`);
  }
  /*
    "Öğrencinin gördüğü sayfa" KALDIRILDI (20 Eylül 2026, kullanıcı isteği:
    ekran görüntüsünde üstünü çizdi). Eskiden "sahibe özel izler" listesinde
    aranıyordu; iddia GEVŞETİLMEDİ, yönü çevrildi — artık kodda HİÇ
    olmadığını doğruluyor. Bağlantıyla birlikte `SAKIN_BAGLANTI` sabiti,
    `ExternalLink` ikonu ve `ogrenciSayfasiYolu` prop'u da kalktı; üçünün
    de kodda kalmadığı burada kontrol ediliyor (yorumlar metni anabilir,
    bu yüzden `kod()` süzgeci).
  */
  assert.doesNotMatch(kod(GORUNUM), /Öğrencinin gördüğü sayfa|SAKIN_BAGLANTI|ExternalLink|ogrenciSayfasiYolu/);
  assert.doesNotMatch(kod(SAHIP), /ogrenciSayfasiYolu|profilYolu/);
  assert.match(GORUNUM, /\{sahip && \(/);
  assert.match(GORUNUM, /sahibiMi=\{Boolean\(sahip\)\}/);
  assert.match(GORUNUM, /onArsivlendi=\{sahip\?\.onPaylasimArsivlendi\}/);
  /* Ziyaretçi kabı `sahip` prop'unu tanımıyor bile. */
  assert.doesNotMatch(ZIYARETCI, /sahip=/);
  /* Etiketin eski hâli de yasak listesinde: ziyaretçi dalına iki metinden hiçbiri girmemeli. */
  assert.doesNotMatch(kod(ZIYARETCI), /İlan paylaş|İlan oluştur|Profili düzenle|Fotoğraf paylaş|Çıkış yap/);
  /*
    Takip et (18 Eylül 2026): görünüm düğmeyi kendisi çizmiyor,
    `ziyaretciEylemi` yuvasını YALNIZ sahip yokken açıyor; düğmeyi
    ziyaretçi kabı veriyor ve bakan sayfanın sahibiyse (aynı kimlik) hiç
    vermiyor. Sahip kabı yuvaya dokunmuyor.
  */
  assert.match(GORUNUM, /\{!sahip && ziyaretciEylemi && \(/);
  assert.doesNotMatch(kod(GORUNUM), /Takip et|TakipDugmesi/);
  assert.match(ZIYARETCI, /bakanId && bakanId !== profil\.profilId \? \(\s*<TakipDugmesi/);
  assert.match(ZIYARETCI, /ziyaretciEylemi=\{takipDugmesi\}/);
  assert.doesNotMatch(SAHIP, /ziyaretciEylemi|TakipDugmesi/);
});

test('üç sayaç üç ayrı durum; takipçi gerçek RPC; sıfır uydurulmuyor', () => {
  assert.match(GORUNUM, /\| \{ durum: 'yukleniyor' \}\s*\| \{ durum: 'hazir'; deger: number \}\s*\| \{ durum: 'hata' \}/);
  /*
    26 Eylül 2026: sayaçlar dizi üzerinden; sahipte sıra aktif ilan ·
    takipçi · paylaşım, ziyaretçide eski sıra. Üç etiket ikisinde de var.
  */
  for (const e of ["etiket: 'paylaşım'", "etiket: 'aktif ilan'"]) {
    assert.equal(GORUNUM.split(e).length - 1, 2, `${e} iki sırada da olmalı`);
  }
  /* Takipçi: iki sıra + /sirket/<slug> sırasında topluluk profili bulunduysa (30 Kasım 2026). */
  assert.equal(GORUNUM.split("etiket: 'takipçi'").length - 1, 3);
  assert.match(GORUNUM, /<Sayac key=\{s\.etiket\} etiket=\{s\.etiket\} deger=\{s\.deger\} onAc=\{s\.onAc\} \/>/);
  assert.match(GORUNUM, /alınamadı/);
  /*
    Takipçi `sosyal_sayaclar`ın aynı satırından (20261015010000);
    `takipci_sayisi` RPC'si istemciden hiç çağrılmıyor — aynı sayı iki
    kez sorulmuyor. Ziyaretçi kabı sayacı sayfadan alıyor, kendi okumuyor.
  */
  assert.match(SOSYAL, /takipci: Number\(satir\.takipci \?\? 0\),\s*takip: Number\(satir\.takip \?\? 0\),/);
  assert.doesNotMatch(kod(SOSYAL), /takipci_sayisi/);
  assert.match(SAHIP, /setTakipciSayaci\(s \? \{ durum: 'hazir', deger: s\.takipci \} : \{ durum: 'hata' \}\)/);
  assert.doesNotMatch(kod(SAHIP), /takipciSayisiGetir/);
  assert.match(ZIYARETCI, /takipciSayaci: SayacDurumu;/);
  assert.doesNotMatch(ZIYARETCI, /takipciSayisiGetir|sosyalSayaclariGetir/);
  assert.match(SAYFA, /takipciSayaci=\{\s*sayacDurumu === 'hazir' && sayaclar\s*\? \{ durum: 'hazir', deger: sayaclar\.takipci \}/);
  /* Aktif ilan sahipte yayındaki satırlardan, ziyaretçide yayındaki ilan sorgusundan. */
  assert.match(SAHIP, /ilanlar\.filter\(\(i\) => i\.status === 'published'\)\.length/);
  assert.match(ZIYARETCI, /fetchPublishedCompanyListings\(sirketId\)/);
  /* Sayaçlar arasında dikey çizgi yok. */
  assert.doesNotMatch(GORUNUM, /divide-x/);
});

test('şirket paylaşımı sabit kitleyle; seçici çizilmiyor; okuma 3 kitleyi tanıyor', () => {
  assert.match(SOSYAL, /export type SirketKitlesi = 'sirket';/);
  assert.match(SOSYAL, /export type OkunanKitle = PaylasimKitlesi \| 'resmi' \| SirketKitlesi;/);
  /* Öğrencinin seçtiği iki kitle değişmedi. */
  assert.match(SOSYAL, /export type PaylasimKitlesi = 'baglantilarim' \| 'alan-toplulugum';/);
  assert.match(OLUSTUR, /sabitKitle\?: SirketKitlesi;/);
  assert.match(OLUSTUR, /kitle: sabitKitle \?\? kitle,/);
  assert.match(OLUSTUR, /\{!sabitKitle && \(\s*<fieldset/);
  assert.match(OLUSTUR, /if \(sabitKitle\) return;/);
  assert.match(GORUNUM, /sabitKitle="sirket"/);
  /* Sunucu önkoşulu: kullanıcı adı + sirket_id; sağlanmıyorsa düğme yok, sebep var. */
  assert.match(SAHIP, /const paylasabilirMi = Boolean\(sosyal\?\.kullaniciAdi && sosyal\?\.sirketId\);/);
});

test('sosyal satır sirket_id okuyor; ziyaretçi dalı şirket satırını şirket sayfasına yönlendiriyor', () => {
  assert.match(SOSYAL, /sirketId: string \| null;/);
  assert.match(SOSYAL, /yayinda_mi, resmi_mi, sirket_id, avatar_path/);
  assert.match(SOSYAL, /sirketId: satir\.sirket_id \?\? null,/);
  assert.match(SAYFA, /ziyaretciDurumu === 'hazir' && ziyaretciProfili && ziyaretciProfili\.sirketId/);
  assert.match(SAYFA, /<SirketSayfasi/);
  /* Öğrenci profili görünümü DEĞİŞMEDİ: kendi dalı hâlâ SosyalProfilGorunumu. */
  assert.match(SAYFA, /<SosyalProfilGorunumu\s+profil=\{ziyaretciProfili\}/);
  /* Şirket görünümü öğrenci kimliği alanlarını hiç anmıyor. */
  assert.doesNotMatch(GORUNUM, /bolumAdi|sinifEtiketi|bolumEtiketi|sektorAdi/);
});

test('sekmeler ve kare ızgara; boş durumda stok görsel yok', () => {
  assert.match(GORUNUM, /role="tablist"/);
  /*
    ETİKET "ŞİRKETTEN KARELER" (20 Eylül 2026, kullanıcı bildirimi)

    Sekme "Paylaşımlar" yazarken panelin ilk satırında ikinci kez
    "Şirketten kareler" yazan bir `h2` duruyordu: aynı bölüm iki kez
    adlandırılıyordu. Bölümün adı sekmeye taşındı, `h2` ve onu taşıyan
    şerit silindi. İddia GEVŞETİLMEDİ, yeni etikete göre yazıldı —
    ayrıca artık "kodda hiç `h2` yok" diye daha sıkı bir iddia var.
  */
  for (const s of ["etiket: 'Şirketten kareler'", "etiket: 'İlanlar'", "etiket: 'Hakkımızda'"]) assert.ok(GORUNUM.includes(s), s);
  assert.doesNotMatch(kod(GORUNUM), /<h2/);
  /*
    İÇ KİMLİKLER DEĞİŞMEDİ: paylaşılmış bağlantılar, `SirketSekmesi`
    tipi ve ekran okuyucu ilişkisi bu adlara bakıyor; yalnız görünen
    etiket değişti.
  */
  assert.ok(GORUNUM.includes("{ id: 'paylasimlar', etiket: 'Şirketten kareler' },"));
  assert.match(GORUNUM, /export type SirketSekmesi = 'paylasimlar' \| 'ilanlar' \| 'hakkimizda';/);
  assert.match(GORUNUM, /id=\{`sirket-sekme-\$\{s\.id\}`\}/);
  assert.match(GORUNUM, /id="sirket-panel-paylasimlar"\s+aria-labelledby="sirket-sekme-paylasimlar"/);
  /*
    Fotoğraf paylaş düğmesi sahibin eylem satırında, "Profili düzenle"nin
    hemen ardında; koşulu (`sahip && paylasabilirMi`) değişmediği için
    ziyaretçi dalında hâlâ hiç kurulmuyor.
  */
  /*
    24 Eylül 2026 (X kalıbı, kullanıcı kararı): üç eylem logonun
    sağındaki hap sırasında. SIRA DEĞİŞMEDİ (İlan paylaş → Fotoğraf
    paylaş → Profili düzenle). "İlan paylaş" metni telefonda `sr-only`
    (hap yalnız ikon, `sm:` üstünde metinli) — bu yüzden etiket bir
    `<span>`in içinde.

    ESKİ ŞART KALKTI: "telefonda son düğme `col-span-2` ile tam satır".
    O şart üç hücrelik ızgaranın sorunuydu (sonuncusu yarım hücrede yalnız
    kalıyordu); hap sırası ızgara değil `flex-wrap`, yalnız kalan hücre
    diye bir şey yok.
  */
  /*
    26 Eylül 2026 (Şirketim, kullanıcı kararı): hap sırasında yalnız
    Fotoğraf paylaş ikonu; "Profili düzenle" (birincil) ve "Önizle"
    (ikincil) adın altındaki iki hücreli satırda. "İlan paylaş" bu
    ekrandan kalktı — İlanlarım'ın ve İlanlar sekmesinin birincil eylemi.
  */
  assert.match(GORUNUM, /\{sahip && paylasGirisi\}/);
  assert.match(GORUNUM, /<div className="mt-3 grid grid-cols-2 gap-2">\s*<a\s+href=\{sahip\.duzenleYolu\}[\s\S]{0,200}className=\{HAP_BIRINCIL\}[\s\S]{0,160}Profili düzenle/);
  assert.match(GORUNUM, /href=\{sahip\.onizleYolu\}[\s\S]{0,200}className=\{HAP\}[\s\S]{0,160}Önizle/);
  assert.doesNotMatch(kod(GORUNUM), /col-span-2/);
  assert.doesNotMatch(kod(GORUNUM), /İlan paylaş/);
  /* Sahipte varsayılan ve ilk sekme Hakkımızda; ziyaretçinin sırası değişmedi. */
  /* Sosyal katmanı olmayan /sirket/<slug> sayfasında (27 Eylül 2026) paylaşım sekmesi yok; açılış İlanlar. */
  assert.match(GORUNUM, /React\.useState<SirketSekmesi>\(\s*sahip \? 'hakkimizda' : sosyalYok \? 'ilanlar' : 'paylasimlar'\s*\)/);
  assert.match(GORUNUM, /const paylasGirisi = sahip && sahip\.paylasabilirMi && \(/);
  /* Boş durumdaki düğme hâlâ aynı seçiciyi kolla açıyor, ikinci besteci yok. */
  assert.match(GORUNUM, /onClick=\{\(\) => paylasKolu\.current\?\.sec\(\)\}/);
  /*
    IZGARA ÖĞRENCİ PROFİLİYLE AYNI KİPTE (28 Eylül 2026, kullanıcı kararı)

    Şirket sayfası `gorunum="kare"` ile ayrı bir kip kullanıyordu:
    galerinin bütün davranışı ama `aspect-square` karo. Kullanıcı şirket
    paylaşımlarının da öğrenci profilindeki gibi — Instagram karosu,
    dikey 3:4 — görünmesini istedi.

    Kip aynı orana çekilip bırakılmadı, SİLİNDİ: iki kip her alanında
    birebir aynı olsaydı ölü bir dal kalır ve `galeri` ileride
    değiştiğinde şirket sayfası sessizce geride kalırdı. Test bu yüzden
    artık "kare kipi var" değil, "İKİ EKRAN AYNI KİPİ KULLANIYOR"
    diyor — ayrışma bir daha sessizce olamaz.
  */
  assert.match(GORUNUM, /gorunum="galeri"/);
  assert.doesNotMatch(kod(GORUNUM), /gorunum="kare"/);
  assert.doesNotMatch(IZGARA, /KARE_IZGARASI|KARE_KAPAK_KABI/);
  /* Öğrenci profilinin geçtiği kip ile birebir aynı dize. */
  const OGRENCI = oku('src/components/sosyal/SosyalProfilGorunumu.tsx');
  assert.match(OGRENCI, /gorunum="galeri"/);
  /*
    Öğrenci galerisi: 24 Eylül 2026'dan beri (X sayfa düzeni, 600 piksellik
    sütun) her genişlikte 3 sütun; eski `lg:grid-cols-4` kalktı. Gerekçe
    `sosyal-profil-arayuzu`nun ızgara testinde.
  */
  assert.match(IZGARA, /export const GALERI_IZGARASI = 'grid grid-cols-3 gap-px sm:gap-0\.5';/);
  assert.match(GORUNUM, /Henüz paylaşım yok/);
  assert.doesNotMatch(kod(GORUNUM), /unsplash|placeholder|stok/i);
  /*
    Doğrulanmış rozeti (26 Eylül 2026): YALNIZ ziyaretçi dalında ve yalnız
    sunucu `verified` true derse — oturumsuz şirket sayfasıyla aynı gerçek.
    Sahibin Şirketim ekranında tekrarlanmıyor.
  */
  /* 27 Eylül 2026: rozet sahipte de profil sayfasında (İlanlarım'daki kimlik satırı kalktı). */
  assert.match(GORUNUM, /\{kimlik\.dogrulandi && \(/);
  assert.equal((kod(GORUNUM).match(/Doğrulanmış kurum/g) ?? []).length, 1);
});

test('bulanık kimlik bandı: zemin logonun kendisi ve logo yoksa zemin de yok', () => {
  /*
    BANDIN ZEMİNİ UYDURULMUYOR (19 Eylül 2026). Şirket profilinin üst
    bandı logonun bulanıklaştırılmış hâliyle doluyor. Tek koşul:
    bulanıklaştırılacak GÖRSEL olması. Logo girilmemişse ya da adres
    kırılmışsa (`logoBozuk`) zemin hiç çizilmiyor — yerine stok görsel,
    doku ya da gradyan KONMUYOR; bant beyaz kalıyor ve ortada baş harf
    dairesi duruyor.

    İkinci koşul: zemin ile ön plandaki logo AYNI adresi paylaşıyor.
    Ayrı bir alan/istek olsaydı tarayıcı aynı görseli iki kez indirir
    ve ikisi ayrışabilirdi.
  */
  assert.match(GORUNUM, /const bulanikZemin = kimlik\.logoUrl && !logoBozuk \? kimlik\.logoUrl : null;/);
  assert.match(GORUNUM, /\{bulanikZemin && \(/);
  assert.match(GORUNUM, /src=\{bulanikZemin\}/);
  /* Kalıbın kendisi tam ekran görüntüleyiciden; aynı sınıf dizisi. */
  assert.match(
    GORUNUM,
    /className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"/,
  );
  /* Dekoratif: ad okunmuyor, işaretçi almıyor. */
  assert.match(GORUNUM, /src=\{bulanikZemin\}\s*alt=""\s*aria-hidden/);
  /* Kırıklık kararı tek yerde: logo baş harfe düşerse zemin de düşüyor. */
  assert.match(GORUNUM, /onBozuk=\{\(\) => setLogoBozuk\(true\)\}/);
  assert.doesNotMatch(kod(GORUNUM), /unsplash|placeholder|gradient|bg-gradient/i);
  /*
    Kap kırpıyor; bulanıklık bandın dışına taşmıyor. 24 Eylül 2026 (X
    kalıbı): zemin kimlik metinlerinin arkasından kendi BANDINA taşındı —
    öğrenci kapağıyla aynı oranlı sınıf. Kimlik metinleri bandın altında,
    beyaz zeminde. Oran 24 Eylül 2026'dan beri (X sayfa düzeni) her
    genişlikte 3:1 (`KAPAK_SINIFI`); eski `KAPAK_BANDI_SINIFI` (3:1 / lg
    5:1) kalktı — profil sütunu 600 piksel.
  */
  assert.match(GORUNUM, /<div className=\{`relative w-full overflow-hidden bg-gray-100 \$\{KAPAK_SINIFI\}`\}>/);
  /*
    DAİRE ÖLÇÜSÜ ÖĞRENCİYLE AYNI (20 Eylül 2026, kullanıcı isteği): şirket
    dairesi 80 → 96 (sm) idi, `lg` basamağı yoktu; öğrenci avatarı 80 →
    112 → 144. Basamaklar eşitlendi. Halka ve zemin ŞİRKETİN KENDİSİ
    kaldı — iddia bunu da koruyor, yoksa bir dahaki düzenlemede sessizce
    öğrencininkine çevrilebilirdi.
  */
  assert.match(GORUNUM, /h-20 w-20 [^']*sm:h-28 sm:w-28 lg:h-36 lg:w-36/);
  /*
    HALKA DEĞİŞTİ (24 Eylül 2026, X kalıbı — kullanıcı kararı): logo artık
    bandın alt kenarına biniyor ve üç ekran X'teki beyaz ayracı taşıyor.
    Eski şart ("şirketin kendi mavi halkası `ring-2 ring-blue-600
    ring-offset-2` öğrencininkine çevrilmesin") kalktı: o şart, ölçü
    eşitlenirken halkanın sessizce kaymasını önlüyordu; halkanın
    değişmesi bu kez bilerek verilmiş bir karar. Zemin (`bg-white`)
    şirketin kendisi kalıyor: saydam logo banda karışmıyor.
  */
  assert.match(GORUNUM, /rounded-full bg-white ring-4 ring-white/);
  assert.doesNotMatch(kod(GORUNUM), /ring-blue-600/);
  assert.doesNotMatch(kod(GORUNUM), /sm:h-24 sm:w-24/);
  /* Baş harf daireyle birlikte üç basamak. */
  assert.match(GORUNUM, /text-3xl font-black text-blue-900 sm:text-4xl lg:text-5xl/);
  /* 23 Aralık 2026: öğrenci telefonda 72 piksele indi (kullanıcı isteği); lg ölçüsü ortak, şirket değişmedi. */
  assert.match(OGRENCI_GORUNUM, /\$\{OGRENCI_AVATAR_OLCUSU\}/);
  assert.match(oku('src/components/sosyal/ProfilKimlikKalibi.tsx'), /OGRENCI_AVATAR_OLCUSU = 'h-18 w-18 [^']*lg:h-36 lg:w-36/);
});

test('sahip: düzenleme ve ilan yolları mevcut akışlara; ilan yönetimi paneldeki geri çağrılarla', () => {
  assert.match(SAHIP, /const DUZENLE_YOLU = '\/sirket\/profil\/duzenle';/);
  assert.match(SAHIP, /const ILAN_OLUSTUR_YOLU = '\/sirket\/ilan\/yeni';/);
  assert.match(SAHIP, /<SirketProfilFormu[\s\S]{0,200}ozetsiz/);
  assert.match(SAHIP, /Henüz ilanınız yok/);
  assert.match(SAHIP, /<GenelBakis[\s\S]{0,300}onDurum=\{onDurum\}\s*onKaldir=\{onKaldir\}/);
  assert.match(PANEL, /<SirketProfili\s+yol=\{yol\}/);
  /*
    Sahip nesnesi iki yol veriyor; üçüncüsü (`ogrenciSayfasiYolu`) 20 Eylül
    2026'da bağlantıyla birlikte kalktığı için burada da aranmıyor.
    Kalan ikisinin sabitleri yukarıda birebir doğrulanıyor.
  */
  /*
    26 Eylül 2026: önizleme yolu geri geldi — bu kez ayrı bir öğrenci
    rotası değil, `SirketSayfasi`nı sahip nesnesi OLMADAN çizen
    /sirket/profil/onizle (yalnız açık sütunlar ve yayındaki ilanlar).
  */
  assert.match(SAHIP, /ilanOlusturYolu: ILAN_OLUSTUR_YOLU,\s*duzenleYolu: DUZENLE_YOLU,\s*onizleYolu: ONIZLE_YOLU,[\s\S]{0,200}kapakYolu: sosyal \? KAPAK_YOLU : undefined,\s*paylasabilirMi,/);
  assert.match(SAHIP, /<SirketSayfasi\s+profil=\{sosyal\}[\s\S]{0,400}bakanId=\{userId\}/);
  /*
    Çıkış ana içerikte değil, hesap ayarlarında. 27 Eylül 2026: "Şirketim"
    başlığı ve yanındaki dişli kalktı; "Ayarlar" hapı kartın hap sırasında
    (öğrenci /cv kartındaki gibi) ve ayarları sahip dalı açıyor.
  */
  assert.match(GORUNUM, /\{sahip\?\.onAyarlar && \(\s*<button type="button" onClick=\{sahip\.onAyarlar\} aria-label="Hesap ayarları" className=\{HAP\}>/);
  assert.match(SAHIP, /onAyarlar: \(\) => setAyarlarAcik\(true\),/);
  assert.doesNotMatch(SAHIP.replace(/\{\/\*[\s\S]*?\*\/\}/g, ''), />\s*Şirketim\s*</);
  assert.match(SAHIP, /etiket: 'Çıkış yap',[\s\S]{0,200}tehlike: true/);
  const anaGorunum = SAHIP.slice(SAHIP.indexOf("const aktifIlan = ilanlar.filter"));
  assert.doesNotMatch(anaGorunum, /<CikisDugmesi/);
});

test('database.types: takipler ve iki RPC göçle birebir', () => {
  assert.match(TIPLER, /takipler: \{\s*Row: \{\s*takipci_id: string;\s*hedef_id: string;\s*created_at: string;/);
  assert.match(TIPLER, /takipci_sayisi: \{ Args: \{ hedef: string \}; Returns: number \};/);
  assert.match(TIPLER, /takip_ediyor_muyum: \{ Args: \{ hedef: string \}; Returns: boolean \};/);
});

/* ------------------------------------------- sayaçlar tıklanabilir */

test('SAYAÇLAR KENDİ LİSTESİNİ AÇIYOR', () => {
  /*
    Sayılar ekranda duruyordu ama hiçbir yere götürmüyordu; "1 aktif
    ilan" yazıp ilanların nerede olduğunu söylememek kullanıcıyı
    sekmeleri denemeye bırakıyordu (kullanıcı isteği, 28 Eylül 2026).

    İlan ve paylaşım SEKME değiştiriyor — liste zaten bu sayfada, ikinci
    bir adrese gitmek gereksiz bir yükleme olurdu.
  */
  assert.match(GORUNUM, /etiket: 'aktif ilan', deger: sayaclar\.aktifIlan, onAc: \(\) => setSekme\('ilanlar'\)/);
  assert.match(GORUNUM, /etiket: 'paylaşım', deger: sayaclar\.paylasim, onAc: \(\) => setSekme\('paylasimlar'\)/);
  assert.match(GORUNUM, /etiket: 'açık ilan', deger: sayaclar\.aktifIlan, onAc: \(\) => setSekme\('ilanlar'\)/);
});

test('TAKİPÇİ SAYACI YALNIZ SAHİPTE tıklanıyor', () => {
  /*
    `/agim` ekranı oturum sahibinin KENDİ takipçilerini gösteriyor (RPC
    `auth.uid()`i içeride okuyor); ziyaretçi için böyle bir liste YOK.
    Ziyaretçide düğme çizmek, açılmayan bir yere götürmek olurdu.
  */
  assert.match(GORUNUM, /etiket: 'takipçi', deger: sayaclar\.takipci, onAc: \(\) => onNavigate\('\/agim'\)/);
  /* Ziyaretçi dizisindeki takipçi satırı hedefsiz. */
  assert.match(GORUNUM, /\{ etiket: 'takipçi', deger: sayaclar\.takipci \},/);
});

test('sayı BİLİNMİYORKEN düğme çizilmiyor', () => {
  /*
    Yükleniyor ya da alınamadı durumunda oraya götürmek, boş çıkabilecek
    bir yere yönlendirmek olurdu. Durum belli olunca düğme kendiliğinden
    geliyor.
  */
  assert.match(GORUNUM, /if \(!onAc \|\| deger\.durum !== 'hazir'\) \{/);
});

test('tanım listesi düğmeyle değiştirildi, ÖĞRENCİ tarafı bozulmadı', () => {
  /*
    `<dl>` içine düğme koymak geçerli değil (`dl > div > dt|dd` dışında
    akış içeriği kabul etmiyor). Şirket sayaç satırı `div` oldu; öğrenci
    profilindeki `dl` DURUYOR — orada sayaçlar tıklanmıyor.
  */
  assert.match(GORUNUM, /<div className=\{SAYAC_SATIRI\}>/);
  assert.doesNotMatch(GORUNUM, /<dl className=\{SAYAC_SATIRI\}>/);
  const ogrenci = darHali(oku('src/components/sosyal/SosyalProfilGorunumu.tsx'));
  assert.match(ogrenci, /<dl className=\{OGRENCI_SAYAC_SATIRI\}>/);
});

test('ALT MENÜ DÖRT SEKME; takipçi listesi kaybolmadı', () => {
  /*
    Kullanıcı kararı (28 Eylül 2026): şirket alt menüsünde Takipçiler'e
    gerek yok. Liste erişilebilir kalıyor — `/agim` adresi duruyor,
    geniş ekran sekmesi duruyor ve telefondaki kapısı sayaç.
  */
  const header = oku('src/components/Header.tsx');
  const altCubuk = header.slice(header.indexOf('aria-label="Mobil Alt Şirket Navigasyon"'));
  assert.doesNotMatch(altCubuk.slice(0, 4000), /Takipçiler/);
  /*
    11 Ekim 2026 (kullanıcı kararı): geniş ekran menüsünden de kalktı.
    Liste yine erişilebilir: `/agim` adresi ve Şirketim'deki takipçi sayacı.
  */
  assert.doesNotMatch(header, /<span>Takipçiler<\/span>/);
  assert.match(oku('src/App.tsx'), /if \(temizYol === '\/agim' \|\| temizYol === '\/agim\/alanim' \|\| temizYol === '\/agim\/kesfet'\) \{/);
});
