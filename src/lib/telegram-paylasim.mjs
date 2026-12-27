/**
 * TELEGRAM KANALI PAYLAŞIMI (27 Aralık 2026) — t.me/stajimvar
 *
 * İki ileti, ikisi de iş akışından (.github/workflows/telegram-paylasim.yml):
 *   günlük   : son 24 saatte yayına giren ilanlar + son başvurusu iki gün
 *              sonra dolanlar. İkisi de boşsa ileti gönderilmiyor.
 *
 * Durum tutulmuyor, tekrar da olmuyor: 24 saatlik pencere zamanlanmış
 * saate (15.00 UTC) sabit, iş akışı gecikse de bir ilan bir kez düşüyor;
 * son tarih hatırlatması yalnız "iki gün sonra" olan güne bakıyor, yani
 * her ilan için bir kez.
 *   haftalık : 2027 staj takviminde başvurusu açık olan ve iki hafta içinde
 *              açılacak programlar.
 *
 * Seçim sitedeki kurallarla aynı: süresi geçmiş ve ince ilan yok, aynı
 * ilan iki kez yok, şirket başına en çok iki ilan (lib/gomulu-ilanlar),
 * Türkiye ilanları önce. Metin bu dosyada; gönderme betikte
 * (scripts/telegram-paylasim.mjs). Kanal herkese açık: iletide yalnız
 * sitede zaten yayında olan bilgi var.
 */
import { sonBasvuruDurumu, ilanInceMi } from './seo/ilan-sayfasi.mjs';
import { ilanYolu } from './seo/metin.mjs';
import { sirketCesitliligi } from './gomulu-ilanlar.mjs';
import { takvimDurumu, pencereMetni } from './basvuru-takvimi.mjs';

export const SITE = 'https://stajimvar.com';
export const YENI_EN_COK = 8;
export const SON_TARIH_EN_COK = 5;
export const SON_TARIH_GUN = 2;
/* Zamanlanmış günlük çalışma: 15.00 UTC = 18.00 İstanbul. */
export const GUNLUK_SAAT_UTC = 15;
export const YAKINDA_GUN = 14;
/* Telegram'ın sınırı 4096 karakter; bağlantı etiketleri dahil pay bırakılıyor. */
export const ILETI_SINIRI = 3800;

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Telegram HTML kipinde kaçış: yalnız & < > (ve özniteliklerde ") */
export const kacir = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** İstanbul saatine göre YYYY-MM-DD. */
export function istanbulGunu(simdi = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date(simdi));
}

const gunEkle = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const gunMetni = (iso) => {
  const [, a, g] = String(iso).split('-').map(Number);
  return `${g} ${AYLAR[a - 1]}`;
};

const sade = (m) => String(m || '').trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ');

/** Yayında, süresi geçmemiş, ince olmayan, tekrarsız ilanlar; Türkiye önce. */
function temizle(ilanlar, simdi) {
  const kimlik = new Set();
  const imza = new Set();
  const cikti = [];
  for (const ilan of Array.isArray(ilanlar) ? ilanlar : []) {
    if (!ilan || !ilan.id || !String(ilan.title || '').trim()) continue;
    if (ilan.status && ilan.status !== 'published') continue;
    if (sonBasvuruDurumu(ilan, simdi).suresiGecti) continue;
    if (ilanInceMi(ilan)) continue;
    const im = `${sade(ilan.companies?.name)}|${sade(ilan.title)}`;
    if (kimlik.has(ilan.id) || imza.has(im)) continue;
    kimlik.add(ilan.id);
    imza.add(im);
    cikti.push(ilan);
  }
  return [...cikti.filter((i) => i.country_code === 'TR'), ...cikti.filter((i) => i.country_code !== 'TR')];
}

/** Son zamanlanmış saat (simdi'den önceki en yakın 15.00 UTC). */
export function pencereSonu(simdi = Date.now()) {
  const d = new Date(simdi);
  d.setUTCHours(GUNLUK_SAAT_UTC, 0, 0, 0);
  if (d.getTime() > simdi) d.setUTCDate(d.getUTCDate() - 1);
  return d.getTime();
}

/** Pencerede (önceki 15.00 UTC ile sonraki arası) yayına girenlerin tamamı. */
export function yeniIlanlarinHepsi(ilanlar, simdi = Date.now()) {
  const son = pencereSonu(simdi);
  const bas = son - 24 * 3600 * 1000;
  return yeniOnce(
    temizle(ilanlar, simdi).filter((i) => {
      const t = Date.parse(i.posted_at || i.created_at || '');
      return Number.isFinite(t) && t >= bas && t < son;
    })
  );
}

export const yeniIlanlar = (ilanlar, simdi = Date.now(), adet = YENI_EN_COK) =>
  sirketCesitliligi(yeniIlanlarinHepsi(ilanlar, simdi), adet);

/** Son başvurusu tam iki gün sonra olanların tamamı. */
export function sonTarihiYaklasanlarinHepsi(ilanlar, simdi = Date.now()) {
  const hedef = gunEkle(istanbulGunu(simdi), SON_TARIH_GUN);
  return temizle(ilanlar, simdi).filter((i) => sonBasvuruDurumu(i, simdi).tarih === hedef);
}

export const sonTarihiYaklasanlar = (ilanlar, simdi = Date.now(), adet = SON_TARIH_EN_COK) =>
  sirketCesitliligi(sonTarihiYaklasanlarinHepsi(ilanlar, simdi), adet);

const dahaSatiri = (n, ne) => (n > 0 ? `<i>ve ${n} ${ne} daha sitede</i>` : '');

const konumVarsayilan = (i) => i.il || i.city || '';

function ilanSatiri(ilan, konum, ek = '') {
  const alt = [ilan.companies?.name, konum(ilan), ek].filter(Boolean).join(' · ');
  return `• <a href="${kacir(SITE + ilanYolu(ilan))}">${kacir(ilan.title)}</a>\n  ${kacir(alt)}`;
}

/** Satırları sınırı aşmadan ekler; sığmayanları sayar. */
function sigdir(bas, satirlar, son) {
  const govde = [];
  let uzunluk = bas.length + son.length;
  for (const s of satirlar) {
    if (uzunluk + s.length + 2 > ILETI_SINIRI) break;
    govde.push(s);
    uzunluk += s.length + 2;
  }
  return [bas, ...govde, son].join('\n\n');
}

/** Günlük ileti ya da (paylaşacak bir şey yoksa) null. */
export function gunlukIleti(ilanlar, { simdi = Date.now(), konum = konumVarsayilan } = {}) {
  const yeniHepsi = yeniIlanlarinHepsi(ilanlar, simdi);
  const yeni = sirketCesitliligi(yeniHepsi, YENI_EN_COK);
  const yeniKimlik = new Set(yeniHepsi.map((i) => i.id));
  const yaklasanHepsi = sonTarihiYaklasanlarinHepsi(ilanlar, simdi).filter((i) => !yeniKimlik.has(i.id));
  const yaklasan = sirketCesitliligi(yaklasanHepsi, SON_TARIH_EN_COK);
  if (!yeni.length && !yaklasan.length) return null;
  const parcalar = [];
  if (yeni.length) {
    parcalar.push(`<b>Yeni staj ilanları · ${gunMetni(istanbulGunu(simdi))}</b>`);
    parcalar.push(...yeni.map((i) => ilanSatiri(i, konum)));
    parcalar.push(dahaSatiri(yeniHepsi.length - yeni.length, 'yeni ilan'));
  }
  if (yaklasan.length) {
    const tarih = gunMetni(sonBasvuruDurumu(yaklasan[0], simdi).tarih);
    parcalar.push(`<b>Son başvuru ${tarih}: iki gün kaldı</b>`);
    parcalar.push(...yaklasan.map((i) => ilanSatiri(i, konum)));
    parcalar.push(dahaSatiri(yaklasanHepsi.length - yaklasan.length, 'ilan'));
  }
  const son = `<a href="${SITE}/staj-ilanlari">Tüm staj ilanları</a>`;
  const dolu = parcalar.filter(Boolean);
  return sigdir(dolu[0], dolu.slice(1), son);
}

/** Haftalık takvim iletisi ya da null. */
export function haftalikIleti(takvim, { simdi = Date.now() } = {}) {
  const bugun = istanbulGunu(simdi);
  const sinir = gunEkle(bugun, YAKINDA_GUN);
  const acik = takvim
    .filter((k) => takvimDurumu(k, bugun) === 'acik')
    .sort((a, b) => (a.donem2027?.kapanis || '9999').localeCompare(b.donem2027?.kapanis || '9999'));
  const yakinda = takvim
    .filter((k) => takvimDurumu(k, bugun) === 'yakinda' && k.donem2027.acilis <= sinir)
    .sort((a, b) => a.donem2027.acilis.localeCompare(b.donem2027.acilis));
  if (!acik.length && !yakinda.length) return null;
  const satir = (k) =>
    `• <a href="${kacir(k.programUrl)}">${kacir(k.isveren)}: ${kacir(k.program)}</a>\n  ${kacir(pencereMetni(k.donem2027) || '')}`;
  const parcalar = ['<b>Bu hafta 2027 staj takvimi</b>'];
  if (acik.length) parcalar.push('<b>Başvurusu açık</b>', ...acik.map(satir));
  if (yakinda.length) parcalar.push('<b>İki hafta içinde açılıyor</b>', ...yakinda.map(satir));
  return sigdir(parcalar[0], parcalar.slice(1), `<a href="${SITE}/staj-takvimi">Takvimin tamamı</a>`);
}

/*
 * GEÇMİŞE DÖNÜK İLETİLER (27 Aralık 2026) — kanal ilk açıldığında bir
 * kez, elle tetiklenerek. Telegram geçmiş tarih atamıyor; iletiler
 * gönderildiği gün görünüyor, başlıklar hangi günleri kapsadığını
 * söylüyor. Yalnız başvurusu hâlâ açık ilanlar. Sıra: eskiden yeniye,
 * en son yaklaşan son tarihler.
 */
export const GECMIS_EN_COK = 10;

const yayinZamani = (i) => Date.parse(i.posted_at || i.created_at || '');

/* Yeniden eskiye; Türkiye yine önce (sort kararlı). Veritabanı sırası
   posted_at boş olanları sona attığı için burada yeniden sıralanıyor. */
const yeniOnce = (liste) =>
  [...liste].sort((a, b) => (b.country_code === 'TR') - (a.country_code === 'TR') || yayinZamani(b) - yayinZamani(a));

function aralikIlanlari(ilanlar, simdi, bas, son) {
  return yeniOnce(
    temizle(ilanlar, simdi).filter((i) => {
      const t = yayinZamani(i);
      return Number.isFinite(t) && t >= bas && t < son;
    })
  );
}

function ilanIletisi(baslik, hepsi, konum, ek = () => '') {
  const secilen = sirketCesitliligi(hepsi, GECMIS_EN_COK);
  if (!secilen.length) return null;
  const satirlar = [...secilen.map((i) => ilanSatiri(i, konum, ek(i))), dahaSatiri(hepsi.length - secilen.length, 'ilan')].filter(Boolean);
  return sigdir(`<b>${kacir(baslik)}</b>`, satirlar, `<a href="${SITE}/staj-ilanlari">Tüm staj ilanları</a>`);
}

const gunAraligi = (a, b) => {
  const [, aa] = a.split('-');
  const [, ba] = b.split('-');
  return aa === ba ? `${Number(a.slice(8))}-${gunMetni(b)}` : `${gunMetni(a)} – ${gunMetni(b)}`;
};

export function gecmisIletileri(ilanlar, { simdi = Date.now(), konum = konumVarsayilan } = {}) {
  const gun = 24 * 3600 * 1000;
  const bugun = istanbulGunu(simdi);
  const t = (g) => Date.parse(`${gunEkle(bugun, g)}T00:00:00+03:00`);
  const eski = aralikIlanlari(ilanlar, simdi, t(-20), t(-6));
  const yeni = aralikIlanlari(ilanlar, simdi, t(-6), simdi + gun);
  /* İlk iki iletide görünenler son tarih iletisinde tekrar edilmiyor. */
  const gorulen = new Set([...sirketCesitliligi(eski, GECMIS_EN_COK), ...sirketCesitliligi(yeni, GECMIS_EN_COK)].map((i) => i.id));
  const yaklasan = temizle(ilanlar, simdi)
    .filter((i) => !gorulen.has(i.id))
    .map((i) => ({ i, d: sonBasvuruDurumu(i, simdi).tarih }))
    .filter((x) => x.d && x.d >= bugun && x.d <= gunEkle(bugun, 15))
    .sort((a, b) => a.d.localeCompare(b.d))
    .map((x) => x.i);
  /* Takvim özeti ayrı: haftalık iş akışı pazartesi zaten gönderiyor. */
  return [
    ilanIletisi(`${gunAraligi(gunEkle(bugun, -20), gunEkle(bugun, -7))} arası eklenen, başvurusu hâlâ açık staj ilanları`, eski, konum),
    ilanIletisi(`Bu hafta eklenen staj ilanları (${gunAraligi(gunEkle(bugun, -6), bugun)})`, yeni, konum),
    ilanIletisi('Son başvurusu yaklaşan staj ilanları', yaklasan, konum, (i) => `son gün ${gunMetni(sonBasvuruDurumu(i, simdi).tarih)}`),
  ].filter(Boolean);
}

/*
 * GÖRSELLİ İLETİLER (28 Aralık 2026) — sendPhoto
 *
 * Her ileti bir kart görseli (scripts/telegram-gorsel.mjs) ve altında
 * bağlantılı kısa liste. Telegram'da fotoğraf açıklaması en çok 1024
 * karakter, bu yüzden bir iletide en çok 4 ilan; sığmayan satır
 * "ve N ilan daha" sayısına ekleniyor. Yeni ilanlar ve son tarihler iki
 * ayrı ileti; ikisi de yoksa hiçbir şey gönderilmiyor.
 */
export const ACIKLAMA_SINIRI = 1024;
export const FOTO_EN_COK = 4;

function aciklamaKur(baslik, ilanlar, toplam, konum, ek, sonBag) {
  let secilen = ilanlar.slice(0, FOTO_EN_COK);
  for (;;) {
    const satirlar = secilen.map((i) => ilanSatiri(i, konum, ek(i)));
    const daha = dahaSatiri(toplam - secilen.length, 'ilan');
    const metin = [`<b>${kacir(baslik)}</b>`, ...satirlar, daha, sonBag].filter(Boolean).join('\n\n');
    if (metin.length <= ACIKLAMA_SINIRI || secilen.length <= 1) return { metin, secilen };
    secilen = secilen.slice(0, -1);
  }
}

/** Günlük görselli iletiler (0, 1 ya da 2 tane). */
export function gunlukFotoIletileri(ilanlar, { simdi = Date.now(), konum = konumVarsayilan } = {}) {
  const tumBag = `<a href="${SITE}/staj-ilanlari">Tüm staj ilanları</a>`;
  const yeniHepsi = yeniIlanlarinHepsi(ilanlar, simdi);
  const yeni = sirketCesitliligi(yeniHepsi, FOTO_EN_COK);
  const yeniKimlik = new Set(yeniHepsi.map((i) => i.id));
  const yaklasanHepsi = sonTarihiYaklasanlarinHepsi(ilanlar, simdi).filter((i) => !yeniKimlik.has(i.id));
  const yaklasan = sirketCesitliligi(yaklasanHepsi, FOTO_EN_COK);
  const gun = gunMetni(istanbulGunu(simdi));
  const cikti = [];
  if (yeni.length) {
    const baslik = `${yeniHepsi.length} yeni staj ilanı · ${gun}`;
    const { metin, secilen } = aciklamaKur(baslik, yeni, yeniHepsi.length, konum, () => '', tumBag);
    cikti.push({
      tur: 'yeni',
      kart: {
        etiket: gun,
        baslik: [`${yeniHepsi.length} yeni`, 'staj ilanı'],
        satirlar: secilen.map((i) => ({ ilan: i, sirket: i.companies?.name || '', unvan: i.title, sag: konum(i) })),
        daha: yeniHepsi.length - secilen.length,
      },
      aciklama: metin,
    });
  }
  if (yaklasan.length) {
    const tarih = gunMetni(sonBasvuruDurumu(yaklasan[0], simdi).tarih);
    const baslik = `Son başvuru ${tarih}: iki gün kaldı`;
    const { metin, secilen } = aciklamaKur(baslik, yaklasan, yaklasanHepsi.length, konum, () => '', tumBag);
    cikti.push({
      tur: 'son-tarih',
      kart: {
        etiket: `Son gün ${tarih}`,
        baslik: ['Son başvuruya', 'iki gün kaldı'],
        satirlar: secilen.map((i) => ({ ilan: i, sirket: i.companies?.name || '', unvan: i.title, sag: konum(i) })),
        daha: yaklasanHepsi.length - secilen.length,
      },
      aciklama: metin,
    });
  }
  return cikti;
}

/** Haftalık takvim görselli iletisi ya da null. */
export function haftalikFotoIletisi(takvim, { simdi = Date.now() } = {}) {
  const bugun = istanbulGunu(simdi);
  const sinir = gunEkle(bugun, YAKINDA_GUN);
  const acik = takvim
    .filter((k) => takvimDurumu(k, bugun) === 'acik')
    .sort((a, b) => (a.donem2027?.kapanis || '9999').localeCompare(b.donem2027?.kapanis || '9999'));
  const yakinda = takvim
    .filter((k) => takvimDurumu(k, bugun) === 'yakinda' && k.donem2027.acilis <= sinir)
    .sort((a, b) => a.donem2027.acilis.localeCompare(b.donem2027.acilis));
  const hepsi = [...acik.map((k) => ({ k, acik: true })), ...yakinda.map((k) => ({ k, acik: false }))];
  if (!hepsi.length) return null;
  let secilen = hepsi.slice(0, FOTO_EN_COK);
  const son = `<a href="${SITE}/staj-takvimi">Takvimin tamamı</a>`;
  let metin;
  for (;;) {
    const satirlar = secilen.map(
      ({ k, acik: a }) =>
        `• <a href="${kacir(k.programUrl)}">${kacir(k.isveren)}: ${kacir(k.program)}</a>\n  ${a ? 'Açık' : 'Açılıyor'} · ${kacir(pencereMetni(k.donem2027) || '')}`
    );
    metin = ['<b>Bu hafta 2027 staj takvimi</b>', ...satirlar, dahaSatiri(hepsi.length - secilen.length, 'program'), son]
      .filter(Boolean)
      .join('\n\n');
    if (metin.length <= ACIKLAMA_SINIRI || secilen.length <= 1) break;
    secilen = secilen.slice(0, -1);
  }
  return {
    tur: 'takvim',
    kart: {
      etiket: 'Bu hafta',
      baslik: ['2027 staj', 'takvimi'],
      satirlar: secilen.map(({ k, acik: a }) => ({
        ilan: null,
        sirket: k.isveren,
        unvan: k.program,
        sag: a ? (k.donem2027?.kapanis ? `Son gün ${gunMetni(k.donem2027.kapanis)}` : 'Başvuru açık') : `Açılış ${gunMetni(k.donem2027.acilis)}`,
      })),
      daha: hepsi.length - secilen.length,
    },
    aciklama: metin,
  };
}
