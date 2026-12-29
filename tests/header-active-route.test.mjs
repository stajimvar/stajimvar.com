import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("src/components/Header.tsx", "utf8");

test("adres sekmeyi eziyor: rehber, fırsat, kurumsal ve sosyal sayfalarda İlanlar sönük", () => {
  assert.match(
    source,
    /\(!rehberdeMi && !firsatlardaMi && !kurumsalSayfada && !sosyaldeMi && !kampustaMi && activeTab === 'internships'\)/,
  );
  /*
    /kampusum (25 Eylül 2026) beş sekmenin hiçbiri değil: activeTab
    'internships' kalıyor ve adres ezmezse İlanlar yanardı. Tanım
    `ilanlardaMi`den ÖNCE olmalı — `const` ilk kullanımdan sonra
    tanımlansa bileşen ilk çizimde ReferenceError fırlatırdı.
  */
  /* /mesajlar (28 Aralık 2026): İlanlar ve Profil sönük. */
  assert.match(source, /\(!mesajlardaMi &&\s+\(!rehberdeMi/);
  assert.ok(source.includes("const kampustaMi = /^\\/kampusum(\\/|$)/.test(bulunulanYol);"));
  assert.ok(source.indexOf('const kampustaMi =') < source.indexOf('const ilanlardaMi ='));
  /*
    /staj-ilanlari DA "İlanlar" SEKMESİ

    Sekme artık oraya götürüyor (ana sayfa markayı anlatıyor, ilan
    aramanın kendi sayfası var). Koşul yalnız `activeTab`e bakınca o
    sayfa açıkken hiçbir sekme yanmıyordu; kullanıcı nerede olduğunu üst
    çubuktan okuyamıyordu.
  */
  assert.match(source, /const stajIlanlarindaMi = bulunulanYol === '\/staj-ilanlari';/);
  assert.match(source, /const ilanlardaMi =\s+stajIlanlarindaMi \|\|/);
});

/*
  KEŞFET NAVİGASYONDAN KALKTI (11 Eylül 2026)

  Göç 20260926120000: 163 kaydın hiçbiri kariyer etkinliği değildi
  (konser 57, festival 52, sergi 29, tiyatro 19, atölye 5, müze 1);
  bölüm arşive alındı, adres _redirects ile /firsatlar'a gidiyor.
  Yerine sosyal ağın girişi "Ağım" geldi; bugün /baglantilar.
*/
test("alt çubuk sırası İlanlar · Fırsatlar · Ağım · Rehber · Profil; Keşfet yok", () => {
  const altCubuk = source.slice(source.indexOf('aria-label="Mobil Alt Navigasyon"'), source.indexOf('aria-label="Mobil Alt Şirket Navigasyon"'));
  const etiketler = [...altCubuk.matchAll(/aria-label="([^"]+)"/g)].map((e) => e[1]).filter((e) => e !== 'Mobil Alt Navigasyon');
  /* 21 Aralık 2026 (kullanıcı kararı): Ana Sayfa · İlanlar · Topluluk · Rehber · Profil. */
  assert.deepEqual(etiketler, ['Ana sayfa', 'Staj ilanları', 'Topluluk', 'Öğrenci rehberi', 'İşveren tarafı', 'Profilim']);
  const hrefler = [...altCubuk.matchAll(/href="([^"]+)"/g)].map((e) => e[1]);
  assert.deepEqual(hrefler, ['/', '/staj-ilanlari', '/baglantilar', '/rehber']);
  /* Keşfet'in izi yok: adres, bayrak, etiket, ikon. Yorumlar atılıyor: kalkışı ANLATAN not kalabilir, kod kalamaz. */
  const kod = source.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const iz of ['/kesfet', 'kesfetteMi', 'onOpenDiscover', 'Etkinlikler', 'Compass']) {
    assert.ok(!kod.includes(iz), `${iz} hâlâ Header'da`);
  }
  /*
    Masaüstü üst menü (18 Aralık 2026, kullanıcı kararı): Ana Sayfa · İlanlar ·
    Topluluk · Rehber. Fırsatlar üst menüden kalktı; ana sayfadaki kartlar ve
    bannerlardan, telefonda bu alt çubuktan ulaşılıyor.
  */
  const ust = source.slice(source.indexOf('id="nav-tab-internships"'), source.indexOf('id="nav-tab-guides"'));
  assert.doesNotMatch(ust, /id="nav-tab-opportunities"/);
  assert.match(ust, /id="nav-tab-internships"[\s\S]+id="nav-tab-network"\s+href="\/baglantilar"/);
});

test("Ağım /agim ve /baglantilar'ta yanıyor; /profil/* ve Profil ayrı, her an tek sekme", () => {
  /*
    Ağım artık akışa (`/agim`) gidiyor; `/baglantilar` o akışın bağlantı
    ekranı ve sekme orada da yanmaya devam ediyor — iki adres tek sekme.
    `/takip` 19 Eylül 2026'da katıldı: profil kartındaki "takip"
    sayacının açtığı liste. Kümeye girmeden önce 390'da alt çubukta
    İLANLAR yanıyordu — üç adres, tek sekme.
  */
  /* 1 Aralık 2026: /baglantilar ve /takip profilin listeleri; alt menüde Profil yanıyor, Topluluk yalnız /agim'de. */
  assert.ok(source.includes(String.raw`const agimAilesi = /^\/(agim|baglantilar|takip)(\/|$)/.test(bulunulanYol);`));
  assert.ok(source.includes(String.raw`const profilListesindeMi = /^\/(baglantilar|takip)(\/|$)/.test(bulunulanYol);`));
  assert.ok(source.includes('const agimdaMi = agimAilesi && !profilListesindeMi;'));
  assert.ok(source.includes("const profildeMi = cvEkranindaMi || profilListesindeMi || (!mesajlardaMi && !rehberdeMi && !kurumsalSayfada && !agimdaMi && !kampustaMi && activeTab === 'profile');"));
  assert.match(source, /aria-label="Topluluk"\s*aria-current=\{agimdaMi \? 'page' : undefined\}/);
  /* /baglantilar ve /takip sosyal küme içinde, yani İlanlar da sönük (ilanlardaMi !sosyaldeMi). */
  assert.match(source, /const sosyaldeMi = \/\^\\\/\(agim\|cv\|profil\|topluluklar\|baglantilar\|takip\)\(\\\/\|\$\)\/\.test\(bulunulanYol\);/);
});

test("sosyal rotada (/cv) İlanlar sönük, Profil aktif; aria-current görselle aynı", () => {
  /* /cv'de activeTab 'internships' kalıyor; adres sekmeyi ezmeli, iki sekme birden yanmamalı. */
  assert.match(source, /const profildeMi = cvEkranindaMi \|\|/);
  assert.match(source, /aria-label="Profilim"\s*aria-current=\{profildeMi \? 'page' : undefined\}/);
});

test("üst arama rehberde rehber arıyor, başka yerde ilan; Keşfet dalı yok", () => {
  assert.match(source, /rehberSayfasindaMi\s*\? 'Rehberlerde ara'\s*: 'Pozisyon veya şirket ara'/);
  assert.match(source, /if \(rehberSayfasindaMi\) return;/);
});

test("şeritte masaüstünde dört kart yan yana durur", () => {
  const serit = readFileSync("src/ui/Serit.tsx", "utf8");
  /*
    Genişlik oranla veriliyor: (100% - 3 boşluk) / 4. Beşliydi; şerit o
    zaman sayfanın tamamını kaplıyordu. Süzgeç paneli sola alınınca şerit
    9 sütuna indi ve beş kart 200 pikselin altına düşüyordu — afiş okunmaz
    oluyordu. Sabit piksel yerine oran, çünkü kabın genişliği sayfaya göre
    değişiyor.
  */
  assert.match(serit, /lg:w-\[calc\(\(100%-3rem\)\/4\)\]/);
});

/*
  HESAP DÜĞMESİ MENÜ AÇIYOR (29 Aralık 2026, kullanıcı isteği)

  /cv'nin sol sütununda duran menü üst çubuktaki profil resminin altına
  taşındı ve her sayfadan açılıyor. Yalnız `lg` ve üstünde; altında düğme yok.
*/
const hesapMenusu = readFileSync("src/components/HesapMenusu.tsx", "utf8");

test("üst çubuktaki profil resmi hesap menüsünü açıyor; satırlar ve sıra", () => {
  assert.match(source, /\{userRole === 'student' && activeStudent && \(\s*<HesapMenusu/);
  assert.match(hesapMenusu, /className="relative hidden shrink-0 lg:block"/);
  assert.match(hesapMenusu, /aria-expanded=\{acik\}/);
  assert.match(hesapMenusu, /aria-controls=\{acik \? menuId : undefined\}/);
  const yerler = ['Profilini gör', '/> Aktivite', '/> Kaydedilenler', '/> Başkası gibi gör', '/> Ayarlar', '/> Çıkış yap'].map((m) => hesapMenusu.indexOf(m));
  assert.ok(yerler.every((y, i) => y > 0 && (i === 0 || y > yerler[i - 1])), yerler.join(','));
  /* Adresi olan üç satır gerçek bağlantı: orta tuş çalışıyor. */
  for (const adres of ['/cv', '/cv#disaridan', '/cv#ayarlar']) assert.ok(hesapMenusu.includes(`<a data-hesap-satiri href="${adres}"`), adres);
  assert.match(hesapMenusu, /const SATIR = `flex min-h-12 [^`]*text-\[15px\]/);
  assert.doesNotMatch(source, /profileDropdownOpen|<AccountSheet/);
});

test("hesap menüsü Esc, dış tıklama, geri tuşu ve sayfa değişimiyle kapanıyor", () => {
  assert.match(hesapMenusu, /e\.key !== 'Escape'\) return;\s*kapat\(\);\s*dugme\.current\?\.focus\(\)/);
  assert.match(hesapMenusu, /addEventListener\('mousedown', disari\)/);
  assert.match(hesapMenusu, /addEventListener\('popstate', kapat\)/);
  assert.match(hesapMenusu, /setAcik\(false\), \[bulunulanYol\]/);
});

test("menünün profil ekranları adreste, aktivite ve kaydedilenler geçmiş kaydında", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const profil = readFileSync("src/components/StudentProfileView.tsx", "utf8");
  const baslik = readFileSync("src/components/ProfilBasligi.tsx", "utf8");
  assert.match(app, /else navigate\(to\);\s*window\.dispatchEvent\(new Event\('stajimvar:cv-adresi'\)\)/);
  assert.match(profil, /addEventListener\('stajimvar:cv-adresi', adreseUy\)/);
  assert.match(baslik, /React\.useState\(adresteMi\)/);
  assert.match(baslik, /addEventListener\('stajimvar:cv-adresi', adresten\)/);
  assert.match(app, /hesapEkraniOku\(\) === 'aktivite' \? 'applications' : 'internships'/);
  assert.match(app, /hesapEkraniIzi\('kaydedilenler'\)/);
});

test("/cv ekranı çıkışı her öğrenciye, yönetim panelini yalnız yöneticiye çiziyor", () => {
  const profil = readFileSync("src/components/StudentProfileView.tsx", "utf8");
  const app = readFileSync("src/App.tsx", "utf8");

  /* App /cv'de aynı ekranı çiziyor ve iki prop'u da geçiyor. */
  assert.match(app, /return icerikSayfasi\([\s\S]{0,400}<main className=\{anaAlanSinifi\}>\{ogrenciProfilEkrani\(\)\}<\/main>,[\s\S]{0,80}'bg-white sm:bg-\[#F9FAFB\]',/);
  assert.match(app, /const ogrenciProfilEkrani = \(\) =>[\s\S]{0,1200}onLogout=\{handleLogout\}[\s\S]{0,200}isAdmin=\{isAdmin\}[\s\S]{0,200}onOpenAdmin=\{\(\) => navigate\('\/yonetim'\)\}/);

  /* Çıkış yalnız `onLogout` varlığına bağlı — yönetici koşulu yok. */
  /*
    İkisi "Ayarlar ve hareketler" (☰) menüsünde — 17 Eylül 2026. Çıkış
    her öğrenciye; yönetim paneli yalnız yöneticide veriliyor.
  */
  assert.match(profil, /onYonetim=\{isAdmin && onOpenAdmin \? onOpenAdmin : undefined\}/);
  assert.match(profil, /onCikis=\{onLogout\}/);
  const baslik = readFileSync("src/components/ProfilBasligi.tsx", "utf8");
  assert.match(baslik, /\.\.\.\(onYonetim\s*\?[\s\S]{0,200}Yönetim paneli/);
  assert.match(baslik, /\.\.\.\(onCikis\s*\?[\s\S]{0,200}Çıkış yap/);
});

/*
  SOSYAL SAYFALARDA ÜST ARAMA KİŞİ ARIYOR

  /cv sağ sütununda "Kullanıcı adıyla ara" kutusu, üst çubukta "Pozisyon
  veya şirket ara" duruyordu: aynı ekranda iki kutu, ikisi farklı şey
  arıyor. Burs ve rehberdeki kalıp izlendi — tek kutu, bulunulan sayfaya
  göre davranıyor. Yazılan metin ilan süzgecine (`onSearchChange`)
  GİTMİYOR: o çağrı App'te boş olmayan her terimde ana sayfaya götürüyor
  ve kişi arayan kullanıcıyı /cv'den atardı.
*/
test("sosyal sayfada üst arama kişi arıyor ve ilan süzgecine yazmıyor", () => {
  assert.ok(
    source.includes("const sosyaldeMi = /^\\/(agim|cv|profil|topluluklar|baglantilar|takip)(\\/|$)/.test(bulunulanYol);"),
  );
  assert.match(source, /sosyaldeMi\s*\? 'Kullanıcı adıyla ara'/);
  assert.match(source, /sosyaldeMi\s*\? 'Kişi ara'/);
  /* Değer ve değişim yerel duruma bağlı; `onSearchChange` sosyal dalda çağrılmıyor. */
  assert.ok(source.includes("value={sosyaldeMi ? kisiSorgusu : (searchQuery ?? '')}"));
  assert.match(
    source,
    /if \(sosyaldeMi\) \{\s*setKisiSorgusu\(e\.target\.value\);\s*setKisiListesiAcik\(true\);\s*return;\s*\}\s*onSearchChange\?\.\(e\.target\.value\);/,
  );
  /* Odaklanınca ilan sekmesine geçiş sosyal dalda çalışmıyor. */
  assert.match(
    source,
    /onFocus=\{\(\) => \{\s*if \(sosyaldeMi\) \{[\s\S]{0,120}return;\s*\}\s*if \(rehberSayfasindaMi\) return;/,
  );
  /* Sonuç mantığı kopyalanmadı: ortak parça çiziliyor; oturumsuz ve şirket hesabında kutu yok. */
  assert.ok(source.includes("import { KullaniciAramaSonuclari } from './sosyal/KullaniciArama';"));
  assert.ok(
    source.includes(
      "sosyaldeMi && isLoggedIn && userRole === 'student' && activeTab !== 'company-portal' && Boolean(onNavigate)",
    ),
  );
  /* Sayfadan çıkınca sorgu sıfırlanıyor. */
  assert.match(source, /useEffect\(\(\) => \{\s*setKisiSorgusu\(''\);\s*setKisiListesiAcik\(false\);\s*\}, \[bulunulanYol\]\)/);
  /* App gezinmeyi geçiyor; geçmeseydi kutu hiç çizilmezdi. */
  const app = readFileSync("src/App.tsx", "utf8");
  assert.match(app, /<Header[\s\S]{0,6000}onNavigate=\{navigate\}/);
});
