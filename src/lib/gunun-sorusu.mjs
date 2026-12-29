/**
 * GÜNÜN SORUSU — Topluluk akışının başındaki kart (28 Aralık 2026, kullanıcı isteği)
 *
 * Sorular burada sabit; sunucuda karşılığı yok. Cevap sıradan bir paylaşım;
 * karttaki "N cevap" da o paylaşımlardan, bakanın görebildikleri sayılarak
 * çıkıyor (`soruCevaplariniGetir`), ayrı bir sayaç yok.
 *
 * Gün Türkiye saatiyle gece yarısı dönüyor: aynı gün bakan herkes, cihazının
 * saat dilimi ne olursa olsun, aynı soruyu görsün.
 *
 * Yeni soru SONA eklenmeli: araya girerse bugünün sorusu değişir. Eski soru
 * silinmemeli ve düzeltilmemeli: verilmiş cevaplar soruyu bu listeden tanıyor.
 * Uzunluk sınırı testte: 280 karakterlik paylaşımda cevaba yer kalmalı.
 */
export const GUNUN_SORULARI = [
  'Staj görüşmesinde seni en çok hangi soru zorladı?',
  'Stajda öğrendiğin en işe yarar şey neydi?',
  'Staj ararken en çok nerede takıldın?',
  'Bölümünde okuyup da stajda hiç kullanmadığın konu hangisi?',
  'İlk staj gününden önce bilmek istediğin şey neydi?',
  'CV’nde en çok neyi değiştirdin ve neden?',
  'Bölümüne yeni başlayan birine ilk ne söylersin?',
  'Stajda yaptığın ilk hatadan ne öğrendin?',
  'Uzaktan staj mı, iş yerinde staj mı? Neden?',
  'Portfolyona koyduğun ilk iş neydi?',
  'Alanında en çok işine yarayan program ya da araç hangisi?',
  'Bir şirkete başvurmadan önce neye bakarsın?',
  'Bu dönem bitirmek istediğin proje ne?',
  'Hangi ders seni alanına ısındırdı?',
  'Stajda bir günün nasıl geçti?',
  'Mülakata nasıl hazırlanıyorsun?',
  'Kendi kendine öğrendiğin en faydalı beceri ne?',
  'Mezun olunca ilk nerede çalışmak istersin?',
  'Takım projesinde en çok hangi rolü seviyorsun?',
  'Staj defterini doldururken en çok neyi yazmakta zorlandın?',
  'Alanında takip ettiğin en iyi kaynak ne?',
  'Reddedildiğin bir başvurudan ne öğrendin?',
  'Okurken çalışmak sana ne kattı?',
  'Alanınla ilgili herkesin yanlış bildiği şey ne?',
  'Bugün stajınla ya da okulunla ilgili seni ne mutlu etti?',
  'Bu hafta öğrendiğin tek bir şeyi anlat.',
  'Staj ararken aldığın en iyi tavsiye neydi?',
  'Hangi şirkette bir gün geçirmek isterdin?',
  'Mülakatta en rahatladığın an hangisiydi?',
  'Ders çalışırken dikkatini nasıl topluyorsun?',
  'Bölümünü bir cümleyle nasıl anlatırsın?',
  'Bölümünü seçerken en çok ne etkili oldu?',
  'Yeniden seçsen aynı bölümü okur muydun?',
  'Stajyerken sana en çok kim yardımcı oldu?',
  'Bir stajda olmazsa olmazın ne?',
  'Hangi beceriyi keşke daha erken öğrenseydim dedin?',
  'Bitirme projen ne üzerine?',
  'Grup ödevinde seni en çok ne yorar?',
  'Sabah insanı mısın, gece insanı mı? En verimli saatin hangisi?',
  'Staja giderken çantanda mutlaka ne olur?',
  'İngilizceni nasıl geliştiriyorsun?',
  'CV’ne en son ne ekledin?',
  'Mülakatta sana sorulmasını istediğin soru ne?',
  'Okulda öğretilmeyen ama işte lazım olan şey ne?',
  'Bu yaz için planın ne?',
  'Erasmus’a gitsen hangi şehri seçerdin?',
  'Alanında örnek aldığın kişi kim?',
  'İlk maaşınla ne yapmak istersin?',
  'Staj yaptığın yerde en çok neyi sevdin?',
  'Hangi etkinlik sana gerçekten bir şey kattı?',
  'Ödev mi, sınav mı? Neden?',
  'Alanınla ilgili son okuduğun ya da izlediğin şey neydi?',
  'Bir arkadaşına staj ararken ne önerirsin?',
  'Kendinle gurur duyduğun son iş neydi?',
  'Staj için başka şehre gider misin?',
  'Büyük şirket mi, küçük ekip mi? Neden?',
  'Bir günlüğüne öğretmen olsan ne anlatırdın?',
  'Mezun olmadan önce mutlaka yapmak istediğin şey ne?',
  'Bugün bir şirkete tek soru sorabilsen ne sorardın?',
  'Bu ay kendine koyduğun hedef ne?',
];

/** Sorunun sahibi: StajımVar resmî hesabının kullanıcı adı (28 Aralık 2026'da canlıda doğrulandı). */
export const RESMI_HESAP_ADI = 'stajimvar';

/** Oturum belleğindeki kayıt: Topluluk açılınca kutu günün sorusuyla açılsın. */
export const SORU_CEVAPLA = 'soru-cevapla';

const GUN = 86400000;
/* Türkiye yıl boyu UTC+3; yaz saati yok. */
const TR_FARKI = 3 * 3600000;

/** 1 Ocak 1970'ten beri kaçıncı gün (Türkiye takvimiyle). */
export function gunNumarasi(an = new Date()) {
  return Math.floor((an.getTime() + TR_FARKI) / GUN);
}

/** Listenin ilk sorusu 28 Aralık 2026'da; sonrası sırayla, bitince baştan. */
const ILK_GUN = gunNumarasi(new Date('2026-12-28T12:00:00Z'));

export function gununSorusu(an = new Date()) {
  const n = GUNUN_SORULARI.length;
  return GUNUN_SORULARI[(((gunNumarasi(an) - ILK_GUN) % n) + n) % n];
}

/**
 * CEVAP = `soru\ncevap` (28 Aralık 2026)
 *
 * Alıntının ayrı bir kolonu yok: paylaşımın metni ilk satırda soruyu taşıyor,
 * ekranda alıntı kartı olarak çiziliyor. Birleştirme ve ayırma yan yana
 * duruyor ki biçim tek yerde değişsin.
 *
 * @param {string | null | undefined} soru alıntı yoksa metin olduğu gibi kalıyor
 * @param {string} cevap
 */
export function soruylaBirlestir(soru, cevap) {
  return soru ? `${soru}\n${cevap.trim()}` : cevap;
}

/** Alıntı varken cevaba kalan yer; soru ve satır sonu da sınırdan yiyor. */
export function cevapSiniri(soru, sinir) {
  return soru ? sinir - soru.length - 1 : sinir;
}

/**
 * İlk satır listedeki bir soruyla BİREBİR aynıysa ve altında cevap varsa ikisini
 * ayırıyor; değilse null ve metin olduğu gibi çiziliyor.
 *
 * @param {string | null | undefined} metin
 * @returns {{ soru: string, cevap: string } | null}
 */
export function sorudanAyir(metin) {
  const son = (metin ?? '').indexOf('\n');
  if (son < 0) return null;
  const soru = metin.slice(0, son).replace(/\r$/, '');
  const cevap = metin.slice(son + 1).trim();
  return cevap && GUNUN_SORULARI.includes(soru) ? { soru, cevap } : null;
}
