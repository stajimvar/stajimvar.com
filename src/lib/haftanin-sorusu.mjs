/**
 * HAFTANIN SORUSU — Topluluk'taki mavi kart (28 Aralık 2026, kullanıcı tasarımı)
 *
 * Sorular burada sabit; sunucuda karşılığı yok. "Kaç kişi cevapladı" gibi
 * bir sayı da yok, çünkü cevap sıradan bir paylaşım ve ayrıca ölçülmüyor.
 *
 * Hafta Türkiye saatiyle pazartesi başlıyor: aynı gün bakan herkes, cihazının
 * saat dilimi ne olursa olsun, aynı soruyu görsün.
 *
 * Yeni soru SONA eklenmeli: araya girerse içinde bulunulan haftanın sorusu
 * değişir. Uzunluk sınırı testte: soru kutuya yazılınca 280 karakterlik
 * paylaşımda cevaba yer kalmalı.
 */
export const HAFTANIN_SORULARI = [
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
];

const GUN = 86400000;
/* Türkiye yıl boyu UTC+3; yaz saati yok. */
const TR_FARKI = 3 * 3600000;

export function haftaNumarasi(an = new Date()) {
  const gun = Math.floor((an.getTime() + TR_FARKI) / GUN);
  /* 1 Ocak 1970 perşembe: 3 gün ekleyince her hafta pazartesiden başlıyor. */
  return Math.floor((gun + 3) / 7);
}

/** Listenin ilk sorusu 28 Aralık 2026 haftasında; sonrası sırayla, bitince baştan. */
const ILK_HAFTA = haftaNumarasi(new Date('2026-12-28T12:00:00Z'));

export function haftaninSorusu(an = new Date()) {
  const n = HAFTANIN_SORULARI.length;
  return HAFTANIN_SORULARI[(((haftaNumarasi(an) - ILK_HAFTA) % n) + n) % n];
}

/**
 * Soru paylaşım kutusuna yazılıyor. Kutuda yarım kalmış yazı varsa silinmiyor,
 * sorunun altına iniyor; soru zaten yazılıysa ikinci kez eklenmiyor.
 */
export function soruyuKutuyaYaz(soru, metin = '') {
  return metin.includes(soru) ? metin : `${soru}\n${metin}`;
}
