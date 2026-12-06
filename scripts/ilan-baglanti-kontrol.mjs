/**
 * Yayındaki ilanların BAŞVURU BAĞLANTISINI kontrol eder.
 *
 * NEDEN GEREKLİ
 * -------------
 * Ölçüldü: yayında görünen 13 ilanın 3'ünün başvuru sayfası kapanmıştı
 * (Workable 410, Workday 404) ama kartta "Son kontrol: bugün" yazıyordu.
 * Sebebi şu: `last_seen_at`, toplama hattının HAM KAYDI yeniden gördüğü anı
 * tutuyor — başvuru sayfasının hâlâ çalıştığını değil. İkisi farklı iddia ve
 * ikincisi kullanıcıya verilen sözün ta kendisi.
 *
 * Görünür envanterin dörtte birinin başvuru kabul etmemesi, "resmî kaynağa
 * götürüyoruz" vaadini doğrudan kırıyor.
 *
 * NE YAPIYOR
 * ----------
 *   1. Başvuru adresini gerçekten çağırıyor.
 *   2. Sağlayıcıya özel kapanma işaretlerini arıyor (aşağıda).
 *   3. Sayfanın KENDİ JSON-LD'sinden gerçek yayın tarihini alıyor.
 *   4. Sonucu ilana yazıyor: kapanan ilan status='closed' oluyor.
 *
 * GERÇEK YAYIN TARİHİ NEDEN ÖNEMLİ
 * --------------------------------
 * JobPosting yapısal verisinde `datePosted` olarak siteye EKLENME tarihi
 * kullanılıyordu. Ölçüldü: Alumil ilanının kaynaktaki gerçek tarihi
 * 2025-10-10, Çiçeksepeti'ninki 2022-01-25 — bizim yazdığımız tarih ise
 * 2026-08. Google eski bir ilanı yeniymiş gibi göstermemeyi açıkça istiyor.
 * Artık tarih kaynağın kendi beyanından geliyor.
 *
 * Kullanım:
 *   node scripts/ilan-baglanti-kontrol.mjs          # kontrol et ve yaz
 *   node scripts/ilan-baglanti-kontrol.mjs --kuru   # yalnızca rapor
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { acikKaniti, kapanmaSebebi, yenidenAcmaKaniti } from '../src/lib/ilan-kapanma.mjs';
import { PLANLI_KAPANIS_SEBEBI, planliKapanisGeldiMi, planliKapandiMi } from '../src/lib/planli-kapanis.mjs';
import { istanbulBugun } from '../src/lib/seo/ilan-sayfasi.mjs';
import { undiciKorumasiKur } from './undici-koruma.mjs';

/* undici iç hatası koşuyu öldürmesin (bkz. undici-koruma.mjs); o istek "erişilemedi" sayılır. */
const undiciKorumasi = undiciKorumasiKur();

const KOK = path.resolve(import.meta.dirname, '..');

/* Anahtarlar automation/.env içinde; ayrı bir dosya tutmuyoruz. */
function ortamOku() {
  const dosya = path.join(KOK, 'automation', '.env');
  if (!fs.existsSync(dosya)) return {};
  const cikti = {};
  for (const satir of fs.readFileSync(dosya, 'utf8').split('\n')) {
    const esles = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (esles) cikti[esles[1]] = esles[2].replace(/^["']|["']$/g, '');
  }
  return cikti;
}

const ortam = { ...ortamOku(), ...process.env };
const url = ortam.SUPABASE_URL;
const anahtar = ortam.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anahtar) {
  console.error('SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli (automation/.env).');
  process.exit(1);
}
const db = createClient(url, anahtar, { auth: { persistSession: false } });

const BASLIK = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
  'Accept-Language': 'tr,en;q=0.8',
};


/** Sayfanın kendi JobPosting verisinden gerçek yayın tarihi. */
function yayinTarihi(govde) {
  const bloklar = [...govde.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, ham] of bloklar) {
    try {
      const veri = JSON.parse(ham);
      for (const oge of Array.isArray(veri) ? veri : [veri]) {
        if (oge && oge['@type'] === 'JobPosting' && oge.datePosted) {
          const t = new Date(oge.datePosted);
          if (Number.isFinite(t.getTime())) return t.toISOString();
        }
      }
    } catch {
      /* Bozuk JSON-LD sayfayı düşürmesin. */
    }
  }
  return null;
}

const kuru = process.argv.includes('--kuru');

/*
  HANGİ İLANLAR GEZİLİYOR

  Yayındakiler ve kapanmış olanlar (geri açılabilir). Buna ek olarak
  AÇIKLIĞI DOĞRULANMAMIŞ TASLAKLAR: kaynak sayfası duran ama açık olduğu
  kanıtlanamayan ilanlar `status='draft'`, `origin='scraped'` olarak
  kaydediliyor (automation/promote.py). Gezilmeselerdi envanterde sessizce
  eskirlerdi; asıl soruları — "sayfa hâlâ duruyor mu" — yanıtsız kalırdı.

  İşveren taslakları (origin='employer') KAPSAM DIŞI: onlar yönetici
  onayını bekleyen kayıtlar, tarama otomasyonunun işi değil.
*/
/*
  ÖNCELİK SIRASI — HEPSİ KONTROL EDİLİYOR, SIRASI FARKLI

  Koşu bütün aktif ilanları kapsıyor (kapsam DEĞİŞMEDİ). Değişen şey
  sıra: üçüncü taraf bizi oran sınırına takarsa ya da koşu kotayı
  tüketirse, kuyruğun SONU kesiliyor. O yüzden en çok şüphe duyulan
  kayıtlar başa alınıyor:

    1. hiç kontrol edilmemiş        (`source_checked_at` null)
    2. art arda çok hata vermiş     (`consecutive_failures` büyük)
    3. en uzun süredir bakılmamış   (`source_checked_at` eski)

  Son başvuru tarihi yaklaşanlar ayrıca öne çekiliyor; onu SQL ile
  tek ifadede sıralamak yerine aşağıda JS ile yapıyoruz, çünkü
  "yaklaşan" göreli bir eşik ve PostgREST'te okunaklı olmuyor.
*/
/*
  PLANLI KAPANIŞ (25 Kasım 2026, lib/planli-kapanis)

  Otomasyonun kontrol edemediği (Workday 429) elle eklenmiş ilanlar
  `raw.planli_kapanis` gününde kapanıyor. Bağlantı kontrolünden ÖNCE
  çalışıyor; kapanan ilan aşağıdaki listeden de çıkarılıyor ki sayfası
  açık görünse bile yeniden yayına alınmasın.
*/
{
  const bugun = istanbulBugun();
  const { data: planlilar, error: planliHata } = await db
    .from('listings')
    .select('id, title, status, raw')
    .in('status', ['published', 'draft'])
    .not('raw->>planli_kapanis', 'is', null);
  if (planliHata) {
    console.error('Planlı kapanışlar okunamadı:', planliHata.message);
  } else {
    for (const ilan of (planlilar || []).filter((x) => planliKapanisGeldiMi(x, bugun))) {
      console.log(`PLANLI KAPANIŞ  ${ilan.title}  (${ilan.raw.planli_kapanis})`);
      if (kuru) continue;
      const { error: e } = await db
        .from('listings')
        .update({ status: 'closed', closed_at: new Date().toISOString(), closure_reason: PLANLI_KAPANIS_SEBEBI, source_status: 'kapali' })
        .eq('id', ilan.id);
      if (e) console.error('  kapatılamadı:', e.message);
    }
  }
}

const { data: ilanlarHam, error } = await db
  .from('listings')
  .select(
    'id, title, apply_url, source_url, status, origin, posted_at, ' +
      'consecutive_failures, application_deadline, source_checked_at, closed_at, closure_reason'
  )
  .or('status.in.(published,closed),and(status.eq.draft,origin.eq.scraped)')
  .order('source_checked_at', { ascending: true, nullsFirst: true })
  .order('consecutive_failures', { ascending: false });
if (error) {
  console.error('İlanlar okunamadı:', error.message);
  process.exit(1);
}
/* Planlı kapanışla kapanan ilan gezilmiyor: yeniden açma kanıtı onu geri getirmesin. */
const ilanlar = ilanlarHam.filter((x) => !planliKapandiMi(x));

/*
  SON BAŞVURUSU YAKLAŞAN İLANLAR ÖNE

  Sipariş: "Son başvuru tarihi yaklaşanları ve daha önce hata
  verenleri daha sık kontrol et." Hata verenleri SQL sıralaması
  hallediyor; son tarih eşiği burada.

  Yedi gün: staj başvurularında son haftada kapanma yoğunlaşıyor ve
  o pencerede yanlış "açık" göstermek, öğrenciyi boşa başvuruya
  gönderiyor.
*/
const YAKIN_GUN = 7;
const yakinEsik = Date.now() + YAKIN_GUN * 24 * 60 * 60 * 1000;
const yakinMi = (ilan) => {
  if (!ilan.application_deadline) return false;
  const t = new Date(ilan.application_deadline).getTime();
  return Number.isFinite(t) && t > Date.now() && t <= yakinEsik;
};
/* Kararlı sıralama: yakın olanlar başa, geri kalanın SQL sırası korunuyor. */
ilanlar.sort((a, b) => Number(yakinMi(b)) - Number(yakinMi(a)));

/*
  AYNI ALAN ADINA ART ARDA İSTEK ATMIYORUZ

  Kuyrukta aynı ATS'den (Workable, Lever, Greenhouse…) onlarca ilan
  yan yana olabiliyor. Art arda istek, üçüncü tarafın oran sınırına
  girmenin en kolay yolu — ve 429 bizim için "erişilemedi" demek,
  yani kendi ölçümümüzü kendimiz bozuyoruz.

  Alan adı başına son istek zamanı tutuluyor; aynı alana ikinci istek
  en az `ALAN_ARALIGI_MS` sonra gidiyor. Farklı alanlar birbirini
  beklemiyor.
*/
const ALAN_ARALIGI_MS = 1500;
const alanSonIstek = new Map();
function alanKoku(adres) {
  try {
    const h = new URL(adres).hostname.toLowerCase().replace(/^www\./, '');
    return h.split('.').slice(-2).join('.');
  } catch {
    return '';
  }
}
async function alanSirasiniBekle(adres) {
  const kok = alanKoku(adres);
  if (!kok) return;
  const oncekiZaman = alanSonIstek.get(kok) ?? 0;
  const bekle = oncekiZaman + ALAN_ARALIGI_MS - Date.now();
  if (bekle > 0) await new Promise((c) => setTimeout(c, bekle));
  alanSonIstek.set(kok, Date.now());
}

const simdi = new Date().toISOString();
let acik = 0;
let kapali = 0;
let erisilemedi = 0;
/* Belirsiz: cevap alındı ama ilanın açık olduğu doğrulanamadı. */
let belirsizSayisi = 0;
let tarihYazildi = 0;
/*
  AYRINTILI SAYAÇLAR

  Önce yalnızca üç sayı yazılıyordu: açık, kapalı, erişilemedi. Günlük
  zamanlı çalışmaya bağlanınca bu yetmiyor — "erişilemedi 9" satırı,
  dokuz sitenin bizi engellediğini mi yoksa dokuz kez zaman aşımı mı
  olduğunu söylemiyor. Birincisi User-Agent/oran sorunu, ikincisi ağ.
*/
/*
  DURUM GEÇİŞLERİ (13 Ekim 2026)

  Koşu her kapalı ilanı yeniden "KAPALI" yazdırıyordu; hangisinin BU
  koşuda kapandığı ayırt edilemiyordu (durum geçmişi tutan tablo yok).
  Gerçek geçişler ayrıca toplanıyor ve koşu sonunda listeleniyor. Adres
  yazılmıyor (iş kaydı herkese açık), başlık ve sebep yetiyor.
*/
const gecisler = [];
const sayac = { adresYok: 0, kapanma404: 0, kapanma410: 0, kapanmaMetin: 0, engel403: 0, oran429: 0, sunucu5xx: 0, digerHTTP: 0, zamanAsimi: 0, agHatasi: 0, belirsiz: 0 };
/*
  Yazma hatası sayılıyor: tek bir üçüncü taraf hatası işi kırmamalı ama
  veritabanına hiç yazamıyorsak bu gerçek bir betik/yetki hatasıdır ve
  iş yeşil görünmemeli.
*/
let yazmaHatasiSayisi = 0;

/*
  ZAMAN AŞIMI

  `fetch` süresiz bekleyebiliyor. Elle çalıştırıldığında insan fark
  edip iptal ediyordu; zamanlanmış işte bu, iş kotasını tüketene kadar
  asılı kalan bir koşu demek. Zaman aşımı `catch` bloğuna düşüyor, yani
  "erişilemedi" sayılıyor — KAPANDI SAYILMIYOR.
*/
const ZAMAN_ASIMI_MS = 20_000;

for (const ilan of ilanlar) {
  const adres = ilan.apply_url || ilan.source_url;
  if (!adres) {
    sayac.adresYok++;
    console.log(`${ilan.title.slice(0, 42).padEnd(44)} ADRES YOK`);
    continue;
  }

  /*
    BAŞARISIZ VE BELİRSİZ DENEMEDE `source_verified_at` YAZILMIYOR

    Güncelleme nesnesi yalnız `source_checked_at` ile başlıyor ve
    `source_verified_at` YALNIZCA kanıtlı açık dalında ekleniyor.
    Alanın hiç yazılmaması korunmasının ta kendisi.

    Ölçüldü (14 Eylül 2026, üretim): 10 ilanda `source_checked_at >
    source_verified_at` — yani bu davranış gerçekten çalışıyor.
  */
  let guncelleme = { source_checked_at: simdi };
  let etiket = '';

  try {
    await alanSirasiniBekle(adres);
    const yanit = await fetch(adres, {
      headers: BASLIK,
      redirect: 'follow',
      signal: AbortSignal.timeout(ZAMAN_ASIMI_MS),
    });
    /* Yönlendirmeler izlendikten sonra GERÇEKTEN okunan adres. */
    guncelleme.final_checked_url = yanit.url || adres;
    const govde = await yanit.text();
    /* Başlık ve adres ilana özgü kapanma ifadesinin sayfa kimliği için (src/lib/ilan-kapanma.mjs). */
    const sebep = kapanmaSebebi(yanit, govde, { baslik: ilan.title, adres });

    if (sebep) {
      kapali++;
      if (yanit.status === 404) sayac.kapanma404++;
      else if (yanit.status === 410) sayac.kapanma410++;
      else sayac.kapanmaMetin++;
      etiket = `KAPALI  ${sebep}`;
      /*
        ZATEN KAPALIYSA KAPANMA ANI EZİLMİYOR (13 Ekim 2026)

        Ölçüldü: kapalı 62 ilanın 56'sı daha önce kapanmıştı ama her koşu
        `closed_at`'i o günün tarihiyle yeniden yazıyordu; "son yedi günde
        kapananlar" sorusunun cevabı bozuluyordu. Zaten kapalı ve
        kapanma anı bilinen kayıtta an, devre dışı bırakma izi ve sebep
        korunuyor; sebep yalnız boşsa yazılıyor.
      */
      const zatenKapali = ilan.status === 'closed' && Boolean(ilan.closed_at);
      if (ilan.status !== 'closed') gecisler.push({ tur: 'KAPANDI', baslik: ilan.title, sebep });
      const kapanmaIzi = zatenKapali
        ? ilan.closure_reason
          ? {}
          : { closure_reason: sebep }
        : {
            /*
              KARARIN İZİ

              `sebep` zaten hesaplanıyordu ama yalnız konsola yazılıp
              atılıyordu; ilan kapandıktan sonra "niye kapandı" sorusunun
              veritabanında cevabı yoktu.
            */
            closure_reason: sebep,
            closed_at: simdi,
            deactivated_at: simdi,
            deactivation_reason: `başvuru bağlantısı kapandı — ${sebep}`,
          };
      guncelleme = {
        ...guncelleme,
        source_status: 'kapali',
        status: 'closed',
        /* Sayaç sıfırlanıyor: kayıt artık geçici hata kuyruğunda değil. */
        consecutive_failures: 0,
        ...kapanmaIzi,
      };
    } else if (yanit.ok) {
      /*
        200 ALINDI — ŞİMDİ KANIT ARANIYOR

        `yanit.ok` doğrudan 'acik' sayılıyordu. Kaynak ilanı kaldırıp
        adresi genel kariyer sayfasına yönlendirdiğinde o sayfa da 200
        dönüyor; kapanma metni yok, ilan da yok.
      */
      /*
        KAPALI İLAN İÇİN DAHA SIKI KANIT: yayına geri almak yalnız sayfa
        ilanın kendisiyse VE etkin başvuru düğmesi varsa (src/lib/
        ilan-kapanma.mjs, yenidenAcmaKaniti). join.com arşivlenmiş ilanda
        JobPosting verisini bırakıyor; o tek başına yeterli değil.
      */
      const kanit =
        ilan.status === 'closed'
          ? yenidenAcmaKaniti(govde, ilan.title, adres)
          : acikKaniti(govde, ilan.title, adres);

      if (kanit) {
        acik++;
        etiket = `açık  (${kanit})`;
        guncelleme = {
          ...guncelleme,
          source_status: 'acik',
          source_verified_at: simdi,
          /*
            Kanıtlı açık sonuç sayacı SIFIRLIYOR: art arda hata
            serisi bitti. Kapanma izi de temizleniyor — ilan bir kez
            kapanıp yeniden açıldıysa eski sebep yanıltıcı olur.
          */
          consecutive_failures: 0,
          closure_reason: null,
          closed_at: null,
        };
        /*
          İlan yeniden açıldıysa yayına geri alınıyor: kapanmış diye
          işaretlenen bir ilan sonsuza kadar kapalı kalmamalı.

          GERİ ALMA YALNIZ KANIT VARSA: eskiden 200 yeterliydi, yani
          kariyer sayfası cevap veren her kapanmış ilan yayına dönüyordu.
        */
        /*
          TASLAK KANIT BULUNSA DA YAYINA ÇIKMIYOR: başlığın sayfada
          geçmesi "ilan açık" demek değil; bu ilanların açıklığı zaten
          kanıtlanamadığı için taslakta duruyorlar. Yalnız `source_status`
          ilerliyor.
        */
        if (ilan.status === 'closed') gecisler.push({ tur: 'YENİDEN AÇILDI', baslik: ilan.title, sebep: kanit });
        if (ilan.status === 'closed') guncelleme.status = 'published';

        const tarih = yayinTarihi(govde);
        if (tarih && tarih !== ilan.posted_at) {
          guncelleme.posted_at = tarih;
          tarihYazildi++;
          etiket += `  yayın tarihi: ${tarih.slice(0, 10)}`;
        }
      } else {
        /*
          BELİRSİZ — ÜÇÜNCÜ SONUÇ

          Kapalı demiyoruz (kapanma işareti yok), açık da demiyoruz
          (ilanın kendi kanıtı yok). `source_checked_at` ilerliyor,
          `source_verified_at` KORUNUYOR ve ilanın durumu değişmiyor:
          yanlış kapatma da yanlış doğrulama da yapılmıyor.
        */
        sayac.belirsiz++;
        belirsizSayisi++;
        etiket = 'BELİRSİZ  200 ama ilanın kanıtı yok';
        guncelleme = { ...guncelleme, source_status: 'belirsiz' };
      }
    } else {
      /*
        Geçici hata kapanma sayılmıyor: 500 ya da 403 alan bir ilanı
        kapatmak, çalışan ilanı listeden düşürmek olurdu.
      */
      erisilemedi++;
      if (yanit.status === 403) sayac.engel403++;
      else if (yanit.status === 429) sayac.oran429++;
      else if (yanit.status >= 500) sayac.sunucu5xx++;
      else sayac.digerHTTP++;
      etiket = `ERİŞİLEMEDİ  HTTP ${yanit.status}`;
      /*
        GEÇİCİ HATA SAYACI ARTIYOR — KAPATMIYOR

        403/429/5xx ilanı kapatmıyor; yalnız bir sonraki koşuda bu
        kaydı kuyruğun başına taşıyor. Kapatma hâlâ kesin kanıt
        istiyor (404/410 ya da sayfadaki kapanma ifadesi).
      */
      guncelleme = {
        ...guncelleme,
        source_status: 'erisilemedi',
        consecutive_failures: (ilan.consecutive_failures ?? 0) + 1,
      };
    }
  } catch (hata) {
    erisilemedi++;
    /*
      Zaman aşımı, DNS ve TLS hataları burada birleşiyor. Hiçbiri
      "ilan kapandı" demek değil; hepsi source_status='erisilemedi'.
    */
    const ad = String(hata?.name || '');
    if (ad === 'TimeoutError' || ad === 'AbortError') sayac.zamanAsimi++;
    else sayac.agHatasi++;
    etiket = `ERİŞİLEMEDİ  ${String(hata.message).slice(0, 40)}`;
    /*
      ZAMAN AŞIMI VE AĞ HATASI DA GEÇİCİ

      Bu dal `fetch` hiç cevap alamadığında çalışıyor. Sayaç burada da
      artıyor: bir sonraki koşuda kayıt kuyruğun başına geçsin. İlan
      KAPATILMIYOR — cevap alamamak, ilanın bittiğinin kanıtı değil.
    */
    guncelleme = {
      ...guncelleme,
      source_status: 'erisilemedi',
      consecutive_failures: (ilan.consecutive_failures ?? 0) + 1,
    };
  }

  console.log(`${ilan.title.slice(0, 42).padEnd(44)} ${etiket}`);

  if (!kuru) {
    const { error: yazmaHatasi } = await db.from('listings').update(guncelleme).eq('id', ilan.id);
    if (yazmaHatasi) {
      yazmaHatasiSayisi++;
      console.log(`   YAZILAMADI: ${yazmaHatasi.message}`);
    }
  }
}

console.log(
  `\n${ilanlar.length} ilan kontrol edildi — açık ${acik}, kapalı ${kapali}, erişilemedi ${erisilemedi}` +
    (tarihYazildi ? `, ${tarihYazildi} ilanda gerçek yayın tarihi güncellendi` : '') +
    (kuru ? '  (kuru çalıştırma: yazılmadı)' : '')
);

/*
  KIRILIM — İŞ KAYDINDA OKUNABİLİR TEK SATIR

  Adres yazılmıyor: bazı başvuru adresleri sorgu dizesinde oturum ya da
  takip belirteci taşıyor ve iş kaydı herkese açık. Sayılar sorunun
  türünü anlatmaya yetiyor.
*/
console.log(
  `kirilim: kontrol=${ilanlar.length} acik=${acik} 404=${sayac.kapanma404} 410=${sayac.kapanma410} ` +
    `metinle_kapali=${sayac.kapanmaMetin} 403=${sayac.engel403} 429=${sayac.oran429} ` +
    `5xx=${sayac.sunucu5xx} diger_http=${sayac.digerHTTP} zaman_asimi=${sayac.zamanAsimi} ` +
    `belirsiz=${sayac.belirsiz} ` +
    `ag_hatasi=${sayac.agHatasi} adres_yok=${sayac.adresYok} yazma_hatasi=${yazmaHatasiSayisi} ` +
    `yeni_kapanan=${gecisler.filter((g) => g.tur === 'KAPANDI').length} ` +
    `yeniden_acilan=${gecisler.filter((g) => g.tur === 'YENİDEN AÇILDI').length} ` +
    `undici_ic_hatasi=${undiciKorumasi.yakalanan}`
);
if (gecisler.length) {
  console.log('\ndurum geçişleri (bu koşuda değişen):');
  for (const g of gecisler) console.log(`  ${g.tur.padEnd(15)} ${g.baslik.slice(0, 60)} — ${g.sebep}`);
}

/*
  İŞ NE ZAMAN KIRMIZI OLMALI

  Üçüncü taraf hatası NORMAL: 403, 429, 5xx ve zaman aşımı olağan ve
  zaten "erişilemedi" olarak kaydediliyor; bunlar için işi kırmak, her
  gün kırmızı olan ve bu yüzden kimsenin bakmadığı bir iş üretirdi.

  Veritabanına yazamamak ise gerçek bir hata: betiğin tek işi bu. Sessiz
  yeşil görünmemesi için çıkış kodu 1.
*/
if (yazmaHatasiSayisi > 0) {
  console.error(`::error::${yazmaHatasiSayisi} ilan güncellenemedi — kaynak sağlığı yazılamadı.`);
  process.exit(1);
}

