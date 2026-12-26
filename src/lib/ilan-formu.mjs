/**
 * İşveren ilan formunun kuralları.
 *
 * İKİ DAKİKA
 * ----------
 * Hedef, İK'nın telefonla iki dakikada ilan açması. Bunun tek yolu az
 * soru sormak: dokuz zorunlu alan, sihirbaz yok, tek ekran. Vergi
 * dairesi, zorunlu logo, zengin editör, on lokasyon ve ücretli paket
 * bilinçli olarak YOK — hiçbiri ilanı öğrenci için daha iyi yapmıyor,
 * hepsi formu uzatıyor.
 *
 * Kural burada saf işlev: form bileşeni değişse de doğrulama aynı kalıyor
 * ve sınanabiliyor.
 */
import { ulkeKoduGecerli, ulkeListesiTemizle } from './ulkeler.mjs';
import { INCE_ILAN_ESIGI, metinKelimeSayisi } from './ilan-kelime-sayisi.mjs';

/** Formun zorunlu alanları. Dokuzdan fazlası eklenmemeli. */
export const ZORUNLU_ALANLAR = [
  'unvan',
  'sehir',
  /* Ülke (13 Ekim 2026): yoksa ilan Google'da iş ilanı olarak çıkamıyor. */
  'ulke',
  'calismaSekli',
  'tur',
  'sure',
  'ucret',
  'aciklama',
];

export const ACIKLAMA_EN_AZ = 200;
/*
  EN AZ 50 KELİME (22 Aralık 2026, kullanıcı isteği: "bundan sonra da ilan
  girerken 50 harf sınırı koyarız")

  200 karakter, iki cümlelik ilana izin veriyordu: Yerliimalat'ın 21 Aralık'ta
  açtığı beş ilan 26–27 kelimeydi ve SEO kuralı (50 kelime altı noindex)
  yüzünden Google'a hiç girmedi. Sınır HARF değil KELİME: 50 harf yedi
  kelime eder ve ilanı yine dizine sokmazdı. Sayım SEO kuralıyla aynı
  işlevden (lib/ilan-kelime-sayisi), sunucuda da aynı eşik
  (ilan_kelime_en_az, 20270401010000). Karakter alt sınırı kalıyor; 50
  kelime neredeyse her zaman 200 karakterin üstünde.
*/
export const ACIKLAMA_EN_AZ_KELIME = INCE_ILAN_ESIGI;
export const aciklamaKelimeSayisi = (metin) => metinKelimeSayisi(metin);
export const KELIME_IPUCU =
  'Stajyerin yapacağı görevleri, aranan becerileri ve kullanılacak programları madde madde ekle.';
/*
  Üst sınır 5000 (önce 2000): geçerli, ayrıntılı iş tanımları yalnız
  uzun diye reddediliyordu. Sunucudaki otomatik kontrol aynı sınırı
  kullanıyor (ilan_aciklama_en_fazla, 20261120010000) — biri
  değişirse öteki de değişmeli.
*/
export const ACIKLAMA_EN_FAZLA = 5000;

export const CALISMA_SEKILLERI = [
  { id: 'On-site', etiket: 'Ofis' },
  { id: 'Hybrid', etiket: 'Hibrit' },
  { id: 'Remote', etiket: 'Uzaktan' },
];

export const STAJ_TURLERI = [
  { id: 'zorunlu', etiket: 'Zorunlu staj' },
  { id: 'gonullu', etiket: 'Gönüllü staj' },
  { id: 'uzun', etiket: 'Uzun dönem' },
  { id: 'yaz', etiket: 'Yaz stajı' },
];

/*
  ÜCRET SEÇENEKLERİ — DÖRT, ÇÜNKÜ ÜÇ DEĞER VAR

  Önce üç seçenek vardı ve "Belirtilmeyecek" `is_paid: false` olarak
  kaydediliyordu: açıklamamayı "ücretsiz" beyanı saymak. Üstelik
  gerçekten ücretsiz staj veren şirketin bunu söyleyeceği bir seçenek
  YOKTU.

  Artık üç değer üç seçenekten geliyor:
    asgari / net      → is_paid = true
    ucretsiz          → is_paid = false  (şirketin AÇIK beyanı)
    belirtilmeyecek   → is_paid = null   (bilinmiyor)
*/
export const UCRET_SECENEKLERI = [
  { id: 'asgari', etiket: 'Asgari staj ücreti' },
  { id: 'net', etiket: 'Net tutar yazacağım' },
  { id: 'ucretsiz', etiket: 'Ücretsiz staj' },
  { id: 'belirtilmeyecek', etiket: 'Belirtilmeyecek' },
];

/*
  İŞ TANIMI ŞABLONLARI POZİSYONA BAĞLI (27 Eylül 2026)

  Burada üç genel şablon vardı (Yazılım / Ofis / Saha). Pozisyondan
  bağımsızdılar ve içlerinde şirketin vermediği sözler vardı ("kıdemli
  bir geliştirici seni yönlendirecek", "eğitimler tarafımızdan
  verilecek"). Şablonlar artık pozisyona göre: src/lib/pozisyonlar.mjs.
*/

/*
  BAŞVURU ARTIK HER ZAMAN STAJIMVAR ÜZERİNDEN
  ------------------------------------------
  Şirketin açtığı ilanda "Kendi sitemizden" seçeneği ve başvuru adresi
  alanı kaldırıldı; `application_method` sistem tarafından 'internal'
  sabitlendi (kolon yetkisi: 20260906020000_ilan_basvuru_yolu_sabit).

  Dışarı yönlendirme geçici bir çözümdü: öğrenci siteden çıkıyor, ne
  başvurduğu ne de ne olduğu bilinebiliyordu. Başvuru burada kalınca
  öğrenci tek yerden takip edebiliyor, şirket de ilan başına gelen
  başvuru sayısını görüyor.

  DİKKAT — ADAY KİMLİĞİ HÂLÂ DOĞRULAMAYA BAĞLI: `applications` satırlarını
  yalnızca `sirket_dogrulandi()` şirket okuyabiliyor. Kademe 1 şirket
  başvuru SAYISINI görüyor, adayın kim olduğunu görmüyor. Bu bilinçli;
  öğrencinin adı, okulu ve projeleri doğrulanmamış bir kuruma
  aktarılmıyor.
*/

/**
 * Formu doğrular ve alan alan sorunları döndürür.
 *
 * Tek bir "form geçersiz" mesajı yerine alan başına sorun: kullanıcı
 * neyi düzelteceğini formun kendisinde görüyor.
 */
/** İstanbul'da bugünün tarihi (YYYY-AA-GG). Testte `bugun` verilebilir. */
function istanbulBugun(bugun) {
  if (bugun) return String(bugun).slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
}

/** Ön eleme soruları: boşlar atılıyor, en çok 3. */
export const ON_ELEME_EN_FAZLA = 3;
export function onElemeSorulariTemizle(liste) {
  return (Array.isArray(liste) ? liste : [])
    .map((x) => String(x ?? '').trim())
    .filter(Boolean)
    .slice(0, ON_ELEME_EN_FAZLA);
}

export function ilanSorunlari(deger) {
  const s = {};
  const metin = (x) => String(x ?? '').trim();

  if (metin(deger.unvan).length < 3) s.unvan = 'Pozisyon adını yaz.';
  /* Tamamen uzaktan çalışılan ilanda şehir zorunlu değil (sunucu kuralıyla aynı). */
  if (!metin(deger.sehir) && deger.calismaSekli !== 'Remote') s.sehir = 'Şehir gerekiyor.';
  /*
    ÜLKE (13 Ekim 2026) — sunucu kuralıyla aynı (20261213010000):
      ofis/hibrit  → işin yapılacağı ülke zorunlu
      uzaktan      → başvurulabilen en az bir ülke zorunlu; iş yeri ülkesi
                     isteğe bağlı
    Değer şirketin seçimi; şehirden ülke çıkarılmıyor.
  */
  if (deger.calismaSekli !== 'Remote' && !ulkeKoduGecerli(deger.ulke)) s.ulke = 'Ülkeyi seç.';
  if (deger.calismaSekli === 'Remote' && ulkeListesiTemizle(deger.basvuruUlkeleri).length === 0)
    s.basvuruUlkeleri = 'Hangi ülkelerden başvurulabileceğini seç.';
  if (!CALISMA_SEKILLERI.some((c) => c.id === deger.calismaSekli))
    s.calismaSekli = 'Çalışma şeklini seç.';
  if (!STAJ_TURLERI.some((t) => t.id === deger.tur)) s.tur = 'Staj türünü seç.';
  if (!metin(deger.sure)) s.sure = 'Süreyi yaz (örn. 20 iş günü).';

  if (!UCRET_SECENEKLERI.some((u) => u.id === deger.ucret)) s.ucret = 'Ücret seçeneğini seç.';
  else if (deger.ucret === 'net' && !metin(deger.ucretTutari))
    s.ucret = 'Net tutarı yaz ya da başka bir seçenek seç.';

  const aciklama = metin(deger.aciklama);
  const kelime = aciklamaKelimeSayisi(aciklama);
  if (kelime < ACIKLAMA_EN_AZ_KELIME)
    s.aciklama = `İş tanımı en az ${ACIKLAMA_EN_AZ_KELIME} kelime olmalı (şu an ${kelime}).`;
  else if (aciklama.length < ACIKLAMA_EN_AZ)
    s.aciklama = `İş tanımı en az ${ACIKLAMA_EN_AZ} karakter olmalı (şu an ${aciklama.length}).`;
  else if (aciklama.length > ACIKLAMA_EN_FAZLA)
    s.aciklama = `İş tanımı en fazla ${ACIKLAMA_EN_FAZLA} karakter (şu an ${aciklama.length}).`;

  /* Ön eleme soruları (20270105010000): isteğe bağlı, en çok 3, her biri 3–200 karakter. */
  const sorular = onElemeSorulariTemizle(deger.onElemeSorulari);
  if ((deger.onElemeSorulari ?? []).some((x) => metin(x) && metin(x).length < 3))
    s.onElemeSorulari = 'Her soru en az 3 karakter olmalı.';
  else if (sorular.some((x) => x.length > 200)) s.onElemeSorulari = 'Bir soru en fazla 200 karakter olabilir.';

  /*
    Son başvuru OPSİYONEL (boş = süresiz/yıl boyu); yazıldıysa geçmişte
    olamaz. "Bugün" İstanbul günü — sunucudaki kontrol de öyle sayıyor.
    İleri tarih için sınır yok.
  */
  if (metin(deger.sonBasvuru)) {
    const t = new Date(`${deger.sonBasvuru}T00:00:00`);
    if (Number.isNaN(t.getTime())) s.sonBasvuru = 'Tarihi okuyamadık.';
    else if (String(deger.sonBasvuru).slice(0, 10) < istanbulBugun(deger.bugun))
      s.sonBasvuru = 'Son başvuru tarihi geçmiş. Bugün ya da sonrası bir tarih seç ya da süresiz ilan için boş bırak.';
  }

  return s;
}

export function ilanGecerli(deger) {
  return Object.keys(ilanSorunlari(deger)).length === 0;
}

/**
 * Form değerlerini `listings` satırına çeviriyor.
 *
 * `origin: 'employer_posted'` — toplama hattından gelen ilanlarla
 * karışmasın: ikisi farklı kurallara tabi.
 */
export function ilanSatiri(deger, { companyId, durum }) {
  const metin = (x) => String(x ?? '').trim();
  const tur = deger.tur;

  return {
    company_id: companyId,
    title: metin(deger.unvan),
    city: metin(deger.sehir),
    work_type: deger.calismaSekli,
    /*
      Ülke yalnız geçerli bir kodsa gidiyor; boş seçim `null` (veritabanı
      kısıtı ISO alfa-2 istiyor). Başvurulabilen ülkeler YALNIZ uzaktan
      ilanda: öteki çalışma şekillerinde `null` gidiyor, aksi hâlde
      `listings_basvuru_ulkeleri_uzaktan` kısıtı kaydı reddeder.
    */
    country_code: ulkeKoduGecerli(deger.ulke) ? deger.ulke : null,
    basvuru_ulkeleri:
      deger.calismaSekli === 'Remote' && ulkeListesiTemizle(deger.basvuruUlkeleri).length
        ? ulkeListesiTemizle(deger.basvuruUlkeleri)
        : null,
    /*
      ILANIN "STAJ TURU" ILE SIRKETIN "HANGI STAJLARI KABUL ETTIGI"
      AYNI ALAN DEGIL

      Form tek bir "staj turu" soruyor ve bu iki alan ondan
      TURETILIYORDU: `tur === 'zorunlu'` ise mandatory true, degilse
      false. Ama "yaz stajı" secmek, sirketin zorunlu staj kabul
      ETMEDIGI anlamina gelmez -- tek secim oteki tur icin RET kaniti
      degil.

      Form bu iki bilgiyi AYRI AYRI sormadigi surece buraya tahmin
      yazilmiyor: ikisi de `null` gidiyor ve arayuz "bilinmiyor"
      gosteriyor. Form gelecekte Evet / Hayir / Belirtilmedi olarak
      sorarsa degerler oradan gelir.

      `term` DEGISMEDI: o gercekten ilanin donemi ve formun sordugu sey.
    */
    mandatory_staj_accepted: null,
    voluntary_staj_accepted: null,
    term: tur === 'yaz' ? 'Summer 2026' : tur === 'uzun' ? 'Long-term 2026' : 'All Year',
    duration: metin(deger.sure),
    /*
      ÜÇ DEĞER — "Belirtilmeyecek" ÜCRETSİZ DEĞİL

      `deger.ucret !== 'belirtilmeyecek'` yazıyordu, yani açıklamamak
      "ücretsiz" olarak kaydediliyordu. Şirketin bilgi vermemesi, staj
      hakkında bir beyan değil.
    */
    is_paid:
      deger.ucret === 'ucretsiz' ? false : deger.ucret === 'belirtilmeyecek' ? null : true,
    stipend_text:
      deger.ucret === 'asgari'
        ? 'Asgari staj ücreti'
        : deger.ucret === 'net'
          ? metin(deger.ucretTutari)
          : null,
    /*
      `apply_url` ve `application_method` BİLEREK GÖNDERİLMİYOR.

      İkisi de şirketin yazma yetkisi dışında; başvuru yolu istemcinin
      seçtiği bir şey değil. `application_method` kolon varsayılanından
      ('internal') geliyor, `apply_url` boş kalıyor. Buradan
      gönderilseydi istek "permission denied for column" ile düşerdi.
    */
    description: metin(deger.aciklama),
    /* Boş liste `null`: sorusuz ilan (veritabanı kısıtı 1–3 istiyor). */
    on_eleme_sorulari: onElemeSorulariTemizle(deger.onElemeSorulari).length
      ? onElemeSorulariTemizle(deger.onElemeSorulari)
      : null,
    application_deadline: metin(deger.sonBasvuru) || null,
    origin: 'employer_posted',
    status: durum,
    posted_at: durum === 'published' ? new Date().toISOString() : null,
  };
}

/**
 * `ilanSatiri`'nin TERSİ: veritabanı satırından form değeri.
 *
 * NEDEN GEREKİYOR
 * ---------------
 * Panelde ilan düzenleme yoktu; şirket bir yazım hatasını bile
 * düzeltemiyordu. Düzenleme için formu ikinci kez yazmak yerine aynı
 * form yeniden kullanılıyor — o zaman da kayıtlı satırı forma geri
 * çevirecek bir yol gerekiyor.
 *
 * TÜRETİLEN ALANLAR
 * -----------------
 * Form birkaç alanı sıkıştırıyor: staj türü üç sütuna (mandatory,
 * voluntary, term), ücret ikiye (is_paid, stipend_text). Geri çevirirken
 * aynı kuralın tersi uygulanıyor; uydurma yok, okunamayan bir değer
 * varsayılana düşüyor.
 */
export function ilanFormDegeri(satir) {
  const metin = (x) => String(x ?? '').trim();
  const donem = metin(satir?.term);

  const tur = donem.startsWith('Summer')
    ? 'yaz'
    : donem.startsWith('Long-term')
      ? 'uzun'
      : satir?.mandatory_staj_accepted
        ? 'zorunlu'
        : 'gonullu';

  const odeme = metin(satir?.stipend_text);
  /*
    GERİ ÇEVİRİM DE ÜÇ DEĞERLİ

    `!satir?.is_paid` hem false hem null'u "belirtilmeyecek"e
    düşürüyordu: şirketin "ücretsiz" beyanı formu yeniden açınca
    kayboluyordu.
  */
  const ucret =
    satir?.is_paid === false
      ? 'ucretsiz'
      : satir?.is_paid == null
        ? 'belirtilmeyecek'
        : odeme === 'Asgari staj ucreti' || odeme === 'Asgari staj ücreti'
          ? 'asgari'
          : 'net';

  return {
    unvan: metin(satir?.title),
    sehir: metin(satir?.city),
    /*
      Kayıtlı ülke yoksa BOŞ geliyor, Türkiye'ye düşmüyor: mevcut bir
      ilanın ülkesini şirket seçmeden doldurmak tahmin olurdu. Türkiye
      varsayılanı yalnız YENİ ilanın boş formunda (IlanFormu).
    */
    ulke: ulkeKoduGecerli(satir?.country_code) ? satir.country_code : '',
    basvuruUlkeleri: ulkeListesiTemizle(satir?.basvuru_ulkeleri),
    calismaSekli: CALISMA_SEKILLERI.some((c) => c.id === satir?.work_type)
      ? satir.work_type
      : 'On-site',
    tur,
    sure: metin(satir?.duration),
    ucret,
    ucretTutari: ucret === 'net' ? odeme : '',
    aciklama: metin(satir?.description),
    /* `date` sütunu; form `yyyy-aa-gg` bekliyor. */
    sonBasvuru: metin(satir?.application_deadline).slice(0, 10),
    onElemeSorulari: onElemeSorulariTemizle(satir?.on_eleme_sorulari),
  };
}

/**
 * Bir ilanda hangi eylemler açık?
 *
 * Kural JSX içinde dağınık durursa test edilemez ve zamanla kayar; bu
 * yüzden tek yerde ve saf.
 *
 * DÜZENLEME yalnızca şirketin KENDİ açtığı ilanda. Toplama hattından
 * gelen ilan (origin = 'scraped') kaynağın kendi metnini taşıyor ve
 * tarama onu her turda yeniden görüyor; elle düzeltme bir sonraki turda
 * geri alınır ve şirket değişikliğinin neden kaybolduğunu anlamaz.
 *
 * KALDIRMA yalnızca yayında OLMAYAN ilanda. Yayındaki ilan önce
 * kapatılıyor: liste bir anda boşalmasın ve öğrenci açık bir ilana
 * tıklayıp boş sayfa görmesin.
 *
 * BAŞVURUSU OLAN İLAN SİLİNMİYOR, arşivleniyor. Ölçüldü:
 * `applications_listing_id_fkey` ON DELETE CASCADE — silmek öğrencinin
 * kendi başvuru geçmişini de siler. Kural veritabanında da duruyor
 * (`listings_guard_delete`), yani arayüzü atlayan bir istek de düşüyor.
 *
 * YAYINA ALMA BİR GÖNDERİM (20261120010000)
 * -----------------------------------------
 * Taslak ya da kapalı ilanı yayına almak artık sunucudaki otomatik
 * kontrolden geçiyor; düğme "Yayınla" değil "Yayına gönder" / "Yeniden
 * yayınla" — basınca yayına çıkacağı söz verilmiyor, sonuç kontrolün.
 *
 * Kontrolü SÜREN ya da SONUÇLANMIŞ (düzeltme, inceleme) bir ilanda düğme
 * YOK (`durumEtiketi: null`): aynı içerik yeniden gönderilirse sunucu
 * yeni kontrol yapmadan aynı sonucu döndürüyor (çift gönderim kuralı),
 * yani düğme hiçbir şey değiştirmezdi. Şirketin yapacağı iş düzenlemek;
 * içerik değişince sunucu eski kararı siliyor ve düğme geri geliyor.
 */
export function ilanEylemleri(ilan) {
  const durum = String(ilan?.status ?? '');
  const kaynak = String(ilan?.origin ?? '');
  const basvuru = Number(ilan?.applicants_count ?? 0);
  const kontrol = String(ilan?.kontrol_durumu ?? '');

  const yayinda = durum === 'published';
  const kendiIlani = kaynak === 'employer_posted' || kaynak === 'internal';
  const kontrolAcik = kontrol === 'bekliyor' || kontrol === 'duzeltme' || kontrol === 'inceleme';

  return {
    duzenlenebilir: kendiIlani,
    durumEtiketi: yayinda
      ? 'Kapat'
      : kontrolAcik
        ? null
        : durum === 'closed'
          ? 'Yeniden yayınla'
          : 'Yayına gönder',
    kaldirilabilir: !yayinda,
    arsivlenecek: basvuru > 0,
  };
}
