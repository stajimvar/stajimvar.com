import { kacir } from './metin.mjs';
import { ilanKartlariHtml } from './ilan-karti-html.mjs';
import { zorunluVeriGetir } from './veri-kaynagi.mjs';
import { adresTenFiltreler, aramaEslesiyorMu, ilaniNormalize } from '../kayitli-arama.mjs';
import { BOLUM_YOK, bolumeGoreAyir } from '../ilan-bolumu.mjs';
import { acikDonem, bugunIstanbul } from '../staj-turu.mjs';
import { ilanIli } from '../ilan-ili.mjs';
import { IL_YOK_CUMLESI } from '../anasayfa-arama.mjs';

/**
 * /staj-ilanlari ARAMASI — SUNUCUNUN BASTIĞI LİSTE DE SÜZÜLÜYOR (30 Kasım 2026)
 *
 * Ana sayfanın formu /staj-ilanlari?city=Ankara&bolum=makine-muhendisligi
 * adresine gidiyor. Statik sayfa parametreleri okumuyordu: sunucunun
 * bastığı ilk kartlar her aramada aynıydı (önce Boston Consulting Group);
 * süzme ancak JavaScript açılınca oluyordu. Ara katman bu adreste canlı
 * veriyi AYNI kurallarla süzüp statik sayfanın kart listesini değiştiriyor:
 *   - il, zorunlu, gönüllü, bölüm: kayıtlı aramanın sözleşmesi
 *     (lib/kayitli-arama `adresTenFiltreler` + `aramaEslesiyorMu`);
 *   - bölüm seçiliyse bölümü yazan ilanlar önce, "bölüm kaynakta yok"
 *     olanlar ara başlıkla sonra (lib/ilan-bolumu);
 *   - dönem yalnız kaynakta açık ve hâlâ açıksa (lib/staj-turu acikDonem);
 *   - ilanı olmayan il: "Bu ilde kariyer sayfasında açık ilan yok.", o
 *     ilin kariyer merkezleri ve hazır mektup bağlantısı.
 * React açılınca aynı süzgeçleri adresten okuyor; iki çizim aynı listeyi
 * gösteriyor.
 */

export const ARAMA_ILAN_SECIMI =
  'id,title,description,department,city,il,ilce,country_code,work_type,origin,term,application_deadline,' +
  'mandatory_staj_accepted,voluntary_staj_accepted,posted_at,created_at,companies(name,logo_url)';

const ILK_KART = 12;
const PARAMETRELER = ['city', 'bolum', 'zorunlu', 'gonullu', 'donem'];

/** Adreste arama parametresi var mı; yoksa null (statik sayfa olduğu gibi). */
export function aramaParametreleri(arama) {
  const p = new URLSearchParams(arama || '');
  if (!PARAMETRELER.some((ad) => (p.get(ad) || '').trim())) return null;
  return { filtre: adresTenFiltreler(arama), donem: (p.get('donem') || '').trim() };
}

/**
 * Süzülmüş, sıralanmış Türkiye ilanları.
 * @returns {{ liste: object[], bolumsuzBaslangici: number, ilToplami: number }}
 */
export function aramaSonucu(ilanlar, { filtre, donem }, bugun = bugunIstanbul()) {
  const acik = (Array.isArray(ilanlar) ? ilanlar : []).filter(
    (i) =>
      String(i.country_code || '').toUpperCase() === 'TR' &&
      (!i.application_deadline || String(i.application_deadline).slice(0, 10) >= bugun),
  );
  const il = filtre.city && filtre.city !== 'all' ? filtre.city : null;
  const ilToplami = il ? acik.filter((i) => ilanIli(i) === il).length : acik.length;
  const zaman = (i) => Date.parse(i.posted_at || i.created_at || '') || 0;
  let liste = acik
    .filter((i) => aramaEslesiyorMu(ilaniNormalize(i), filtre))
    .filter((i) => !donem || acikDonem(i, bugun) === donem)
    .sort((a, b) => zaman(b) - zaman(a) || String(a.id).localeCompare(String(b.id)));
  let bolumsuzBaslangici = -1;
  if (filtre.departments.length) {
    const { eslesen, bolumsuz } = bolumeGoreAyir(liste, filtre.departments);
    liste = [...eslesen, ...bolumsuz];
    if (bolumsuz.length) bolumsuzBaslangici = eslesen.length;
  }
  return { liste, bolumsuzBaslangici, ilToplami };
}

/**
 * Statik sayfanın kart listesinin yerine geçecek HTML.
 * @param {{ ilanlar: object[], parametre: ReturnType<typeof aramaParametreleri>,
 *           etiketler: object, merkezler: (il: string) => Array<{ universite: string, url: string }>, bugun?: string }} v
 */
export function aramaSonucuHtml({ ilanlar, parametre, etiketler, merkezler, bugun }) {
  const { liste, bolumsuzBaslangici, ilToplami } = aramaSonucu(ilanlar, parametre, bugun);
  const il = parametre.filtre.city && parametre.filtre.city !== 'all' ? parametre.filtre.city : null;

  if (!liste.length) {
    if (il && ilToplami === 0) {
      const m = merkezler(il);
      return (
        '<section class="sv-arama-sonuc" data-il-bos>' +
        `<p><strong>${kacir(IL_YOK_CUMLESI)}</strong></p>` +
        (m.length
          ? `<p>Üniversitelerin kariyer merkezleri (${kacir(il)}):</p><ul>` +
            m.map((x) => `<li><a href="${kacir(x.url)}" rel="noopener" target="_blank">${kacir(x.universite)}</a></li>`).join('') +
            '</ul>'
          : `<p>${kacir(il)} için doğrulanmış bir kariyer merkezi adresi listemizde yok. <a href="/universite-kariyer-merkezleri">Kariyer merkezleri listesi</a></p>`) +
        '<p><a href="/rehber/staj-basvuru-epostasi">Hazır başvuru mektubu: ilan açmayan şirkete nasıl yazılır</a></p>' +
        '</section>'
      );
    }
    return '<section class="sv-arama-sonuc"><p><strong>Bu filtrelere uygun açık ilan bulunamadı.</strong></p></section>';
  }

  const ilk = liste.slice(0, ILK_KART);
  const ust = `<p class="sv-arama-sonuc">${liste.length} açık ilan${il ? ` · ${kacir(il)}` : ''}</p>`;
  if (bolumsuzBaslangici < 0 || bolumsuzBaslangici >= ilk.length) return ust + ilanKartlariHtml(ilk, etiketler);
  return (
    ust +
    ilanKartlariHtml(ilk.slice(0, bolumsuzBaslangici), etiketler) +
    `<p class="sv-arama-sonuc" data-bolum-yok>${kacir(BOLUM_YOK)}: bu ilanlar bölüm yazmıyor, başvuru koşullarını ilanın kendisinde kontrol et.</p>` +
    ilanKartlariHtml(ilk.slice(bolumsuzBaslangici), etiketler)
  );
}

/** Statik HTML'deki ilk kart listesini (`<ul class="sv-kartlar">…</ul>`) değiştirir; liste yoksa null. */
export function kartListesiniDegistir(html, yeni) {
  const bas = html.indexOf('<ul class="sv-kartlar">');
  if (bas < 0) return null;
  const son = html.indexOf('</ul>', bas);
  if (son < 0) return null;
  return html.slice(0, bas) + yeni + html.slice(son + '</ul>'.length);
}

/**
 * Kenar isteği: parametre yoksa 'gec'; veri okunamazsa 'gec' (statik sayfa
 * olduğu gibi sunulur — süzülmemiş liste, ama yanlış sonuç değil).
 */
export async function aramaIsteginiCoz({ arama, ayar, getir, statikHtml, etiketler, merkezler, bugun = undefined }) {
  const parametre = aramaParametreleri(arama);
  if (!parametre) return { tur: 'gec' };
  let ilanlar;
  try {
    ilanlar = await zorunluVeriGetir({
      kaynak: 'arama ilanları',
      taban: ayar?.taban,
      anahtar: ayar?.anahtar,
      yol: `/rest/v1/listings?status=eq.published&country_code=eq.TR&select=${encodeURIComponent(ARAMA_ILAN_SECIMI)}`,
      zamanAsimiMs: 4000,
      deneme: 2,
      getir,
    });
  } catch {
    return { tur: 'gec' };
  }
  const html = kartListesiniDegistir(statikHtml, aramaSonucuHtml({ ilanlar, parametre, etiketler, merkezler, bugun }));
  return html ? { tur: 200, html } : { tur: 'gec' };
}
