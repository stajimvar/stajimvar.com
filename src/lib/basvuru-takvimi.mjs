/**
 * 2027 staj takvimi — durum, gruplama ve metin. TEK KAYNAK.
 *
 * Hem sayfa bileşeni (components/BasvuruTakvimi.tsx) hem ön render
 * (scripts/onrender.mjs) buradaki işlevleri kullanıyor. Arama motorunun
 * okuduğu metin ile ekranda görünen metin aynı kuraldan çıkıyor; ikisi
 * ayrı yazılsaydı zamanla ayrışırdı.
 *
 * Durum elle yazılmıyor, tarihten hesaplanıyor: "açık" etiketi son başvuru
 * günü geçtiği an kendiliğinden "kapandı"ya dönüyor.
 */
import { tarihMetni } from './tarih.mjs';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Bugünün tarihi, YYYY-MM-DD (Türkiye saati). */
export function bugunIso(simdi = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(simdi);
}

/**
 * 2027 dönemi için durum.
 *   acik        : başvuru şu an açık
 *   yakinda     : 2027 açılış günü belli, henüz gelmedi
 *   kapandi     : 2027 başvurusu kapandı
 *   duyurulmadi : 2027 tarihi henüz yok
 */
export function takvimDurumu(kayit, bugun = bugunIso()) {
  const d = kayit.donem2027;
  if (!d) return 'duyurulmadi';
  if (d.kapanis && d.kapanis < bugun) return 'kapandi';
  if (d.acilis && d.acilis > bugun) return 'yakinda';
  return 'acik';
}

export const DURUM_ETIKETI = {
  acik: 'Başvuru açık',
  yakinda: 'Yakında açılıyor',
  kapandi: '2027 başvurusu kapandı',
  duyurulmadi: '2027 tarihi henüz duyurulmadı',
};

/** "9 Mart – 25 Mart 2026", "son başvuru 15 Ocak 2027" ya da null. */
export function pencereMetni(p) {
  if (!p) return null;
  const acilis = p.acilis ? tarihMetni(p.acilis) : null;
  const kapanis = p.kapanis ? tarihMetni(p.kapanis) : null;
  if (acilis && kapanis) return `${acilis} – ${kapanis}`;
  if (kapanis) return `son başvuru ${kapanis}`;
  if (acilis) return `${acilis} tarihinde açıldı`;
  return null;
}

/** Önceki dönemin hangi ayda başladığı; sıralama ve "geçen yıl" cümlesi için. */
function oncekiAy(kayit) {
  const t = kayit.oncekiDonem?.acilis || kayit.oncekiDonem?.kapanis;
  return t ? Number(t.slice(5, 7)) - 1 : null;
}

/**
 * Kayıt için okunacak satırlar. Bileşen ve ön render aynı satırları çiziyor.
 */
export function kayitSatirlari(kayit, bugun = bugunIso()) {
  const durum = takvimDurumu(kayit, bugun);
  const satirlar = [];
  const yeni = pencereMetni(kayit.donem2027);
  if (yeni) satirlar.push({ etiket: '2027 başvuru dönemi', metin: yeni, kaynak: kayit.donem2027.kaynak });
  const eski = pencereMetni(kayit.oncekiDonem);
  if (eski) {
    const ay = oncekiAy(kayit);
    const fiil = kayit.oncekiDonem.acilis ? 'açılmıştı' : 'kapanmıştı';
    const ek = durum === 'duyurulmadi' && ay !== null ? ` (önceki dönemde ${AYLAR[ay]} ayında ${fiil})` : '';
    satirlar.push({ etiket: 'Önceki dönem', metin: eski + ek, kaynak: kayit.oncekiDonem.kaynak });
  }
  if (kayit.kimler) satirlar.push({ etiket: 'Kimler başvurabilir (son ilana göre)', metin: kayit.kimler });
  if (kayit.stajDonemi) satirlar.push({ etiket: 'Staj dönemi', metin: kayit.stajDonemi });
  return { durum, durumEtiketi: DURUM_ETIKETI[durum], satirlar };
}

/** Sıralama anahtarı: yılın kaçıncı günü (önceki döneme göre). */
function yilGunu(t) {
  return t ? Number(t.slice(5, 7)) * 40 + Number(t.slice(8, 10)) : 9999;
}

/**
 * Takvim grupları: açık olanlar son güne göre, duyurulmamış olanlar geçen
 * yıl açıldıkları güne göre (yani muhtemel açılış sırasına göre), kapananlar en sonda.
 */
export function takvimGruplari(kayitlar, bugun = bugunIso()) {
  const gruplar = { acik: [], yakinda: [], duyurulmadi: [], kapandi: [] };
  for (const k of kayitlar) gruplar[takvimDurumu(k, bugun)].push(k);
  gruplar.acik.sort((a, b) => (a.donem2027.kapanis || '9999').localeCompare(b.donem2027.kapanis || '9999'));
  gruplar.yakinda.sort((a, b) => a.donem2027.acilis.localeCompare(b.donem2027.acilis));
  gruplar.duyurulmadi.sort(
    (a, b) =>
      yilGunu(a.oncekiDonem?.acilis || a.oncekiDonem?.kapanis) -
      yilGunu(b.oncekiDonem?.acilis || b.oncekiDonem?.kapanis),
  );
  gruplar.kapandi.sort((a, b) => (b.donem2027.kapanis || '').localeCompare(a.donem2027.kapanis || ''));
  return [
    { anahtar: 'acik', baslik: 'Başvurusu açık programlar', aciklama: 'Son başvuru günü en yakın olan en üstte.', kayitlar: gruplar.acik },
    { anahtar: 'yakinda', baslik: 'Açılış günü belli olanlar', aciklama: '2027 başvurusunun açılacağı gün resmî sayfada yazıyor.', kayitlar: gruplar.yakinda },
    {
      anahtar: 'duyurulmadi',
      baslik: '2027 tarihi henüz duyurulmayanlar',
      aciklama: 'Önceki dönemde başvuru aldıkları sıraya göre. Gösterilen tarihler önceki dönemin; 2027 dönemi duyurulunca güncellenecek.',
      kayitlar: gruplar.duyurulmadi,
    },
    { anahtar: 'kapandi', baslik: '2027 başvurusu kapanan programlar', aciklama: 'Bu programlar 2027 stajyerini seçti.', kayitlar: gruplar.kapandi },
  ].filter((g) => g.kayitlar.length);
}

/** Sayfa açıklaması (meta) ve giriş cümlesi. */
export function takvimOzeti(kayitlar, bugun = bugunIso()) {
  const acik = kayitlar.filter((k) => takvimDurumu(k, bugun) === 'acik').length;
  return (
    `${kayitlar.length} büyük staj programının başvuru dönemi tek sayfada` +
    (acik ? `; ${acik} program şu an başvuru alıyor.` : '.') +
    ' Her tarih resmî kaynağına bağlı.'
  );
}

/** Son kontrol günü: kayıtların en yenisi. */
export function sonKontrol(kayitlar) {
  return kayitlar.map((k) => k.kontrol).sort().pop() || null;
}

const kacir = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Ön render gövdesi. Bileşenin çizdiği metnin aynısı. */
export function takvimHtml(kayitlar, bugun = bugunIso()) {
  const kontrol = sonKontrol(kayitlar);
  let html = `<p>Son kontrol: ${kacir(tarihMetni(kontrol))}. Durum, son başvuru gününe göre kendiliğinden güncelleniyor.</p>`;
  for (const g of takvimGruplari(kayitlar, bugun)) {
    html += `<section><h2>${kacir(g.baslik)}</h2><p>${kacir(g.aciklama)}</p><ul>`;
    for (const k of g.kayitlar) {
      const { durumEtiketi, satirlar } = kayitSatirlari(k, bugun);
      html +=
        `<li><h3>${kacir(k.isveren)}: ${kacir(k.program)}</h3><p>${kacir(durumEtiketi)}</p><ul>` +
        satirlar
          .map(
            (s) =>
              `<li>${kacir(s.etiket)}: ${kacir(s.metin)}` +
              (s.kaynak ? ` (<a href="${kacir(s.kaynak)}" rel="noopener">kaynak</a>)` : '') +
              '</li>',
          )
          .join('') +
        '</ul>' +
        `<p><a href="${kacir(k.programUrl)}" rel="noopener">Program sayfası</a>` +
        (k.sirketSlug ? ` · <a href="/sirket/${kacir(k.sirketSlug)}">${kacir(k.isveren)} staj ilanları</a>` : '') +
        '</p></li>';
    }
    html += '</ul></section>';
  }
  html +=
    '<p>Takvim, şirketlerin kendi sayfalarından ve başvuru aldıkları program sayfalarından derleniyor. ' +
    'Bir tarih değiştiyse <a href="/iletisim">bize yaz</a>.</p>';
  return html;
}

/* ------------------------------------------------------------------ */
/*  ŞİRKET SAYFASI BLOĞU (26 Aralık 2026)                              */
/*                                                                     */
/*  /sirket/<slug> (dizin kaynaklı işveren sayfası) takvimde kaydı     */
/*  olan kurum için programın başvuru dönemini gösteriyor. Bileşen     */
/*  (IsverenKimlikSayfasi) ve ön render aynı işlevleri kullanıyor.     */
/* ------------------------------------------------------------------ */

/** Şirket slug'ına bağlı takvim kaydı ya da null. */
export function sirketTakvimKaydi(kayitlar, sirketSlug) {
  return kayitlar.find((k) => k.sirketSlug === sirketSlug) || null;
}

/** Takvim kaydı olan şirket sayfasının başlık ve h1'i. */
export function sirketProgramBasligi(isveren) {
  return {
    baslik: `${isveren} Staj Programı 2027: Başvuru Tarihleri | StajımVar`,
    h1: `${isveren} staj programı 2027`,
  };
}

/** Meta açıklaması: durum ve en somut tarih. */
export function sirketProgramAciklamasi(kayit, bugun = bugunIso()) {
  const { durumEtiketi, satirlar } = kayitSatirlari(kayit, bugun);
  const tarih = satirlar.find((s) => s.kaynak);
  return `${kayit.isveren} ${kayit.program}: ${durumEtiketi.toLocaleLowerCase('tr-TR')}.` + (tarih ? ` ${tarih.etiket}: ${tarih.metin}.` : '');
}

/** Ön render için program bölümü. Bileşenin çizdiği metnin aynısı. */
export function sirketProgramHtml(kayit, bugun = bugunIso()) {
  const { durumEtiketi, satirlar } = kayitSatirlari(kayit, bugun);
  return (
    `<section><h2>${kacir(kayit.program)}</h2><p>${kacir(durumEtiketi)}</p><ul>` +
    satirlar
      .map(
        (s) =>
          `<li>${kacir(s.etiket)}: ${kacir(s.metin)}` +
          (s.kaynak ? ` (<a href="${kacir(s.kaynak)}" rel="noopener">kaynak</a>)` : '') +
          '</li>',
      )
      .join('') +
    `</ul><p><a href="${kacir(kayit.programUrl)}" rel="noopener">Program sayfası</a> · ` +
    '<a href="/staj-takvimi">2027 staj takvimi</a></p>' +
    `<p>Son kontrol: ${kacir(tarihMetni(kayit.kontrol))}.</p></section>`
  );
}
