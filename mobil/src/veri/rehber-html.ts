/**
 * REHBER GÖVDESİ: HTML → YEREL BLOKLAR (mobil B6-3)
 *
 * Rehber gövdesi web'in ön render çıktısı (/mobil/rehber-veri.json · html).
 * WebView ve HTML çizim paketi yasak; bu dosya HTML'i ekranın çizdiği
 * küçük bir blok dizisine çeviriyor. Saf: ağ, React ya da RN yok.
 *
 * KURAL: METİN DÜŞMEZ. Tanınmayan etiketin metni akışa karışır; yalnız
 * şunlar atlanır, çünkü içerik değil süs ya da web'e özgü düğme:
 *   · aria-hidden="true" öğeler (öğrenci rehberlerinde 120'si span; süs
 *     çizgisi ve ✓/×/! simgeleri — yanındaki "Olur/Olmaz" metni kalıyor)
 *   · bütün svg (217'si de aria-hidden simge)
 *   · "Kopyala" düğmesi (pre bloğu zaten seçilebilir)
 *   · source (aynı görselin başka biçimi), script, style
 *   · web'in etkileşimli aracı (aşağıda, ETKİLEŞİMLİ ARAÇ)
 * 77 öğrenci rehberinin tamamında, etkileşimli araç dışında kayıp
 * ölçüldü: 0 (rapor B6-3).
 *
 * YERLEŞİM: web'de flex/grid ve `block` sınıflı span'lar görsel olarak
 * ayrı satır; düz metinde bitişik yazılıp kelimeleri birleştiriyordu
 * ("öğrenStaj"). Sınıf adından yalnız bu ayrım okunuyor: block/flex-col/
 * grid → yeni satır, yatay flex → boşluk; font-bold → kalın.
 */

export type Parca = { metin: string; kalin?: boolean; adres?: string };
export type Madde = { numara: string | null; parcalar: Parca[] };
export type Hucre = { etiket: string; parcalar: Parca[] };

export type Blok =
  | { tur: 'baslik'; parcalar: Parca[] }
  | { tur: 'paragraf'; parcalar: Parca[] }
  /* figcaption ve şekil içindeki küçük metin ("Temsili görsel"). */
  | { tur: 'not'; parcalar: Parca[] }
  | { tur: 'liste'; sirali: boolean; maddeler: Madde[] }
  | { tur: 'gorsel'; adres: string; oran: number | null; alt: string }
  /* SVG dosyası RN Image ile çizilemiyor (svg paketi yasak); ekran yerel PNG kopyasını (rehber-semalari.ts) ya da web bağlantısını çizer. */
  | { tur: 'sema'; adres: string; yol: string; oran: number | null; alt: string }
  | { tur: 'tablo'; baslik: Parca[]; sutunlar: string[]; satirlar: Hucre[][] }
  | { tur: 'kod'; metin: string }
  | { tur: 'tanim'; ogeler: Array<{ terim: Parca[]; tanim: Parca[] }> }
  /* Web'deki etkileşimli araç mobilde yeniden yazılmıyor (kullanıcı kararı, B6-3); ekran tek bilgi satırı + web bağlantısı çizer. */
  | { tur: 'etkilesim' };

export const SITE = 'https://stajimvar.com';

/* ---------- Ayrıştırma ---------- */

type Dugum = string | Oge;
type Oge = { ad: string; oz: Record<string, string>; cocuklar: Dugum[] };

const BOS_ETIKETLER = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

const ADLI: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', middot: '·', bull: '•',
  times: '×', copy: '©', reg: '®', trade: '™', euro: '€', shy: '',
};

/** HTML varlıklarını çözer; tanınmayan varlık olduğu gibi kalır (metin uydurulmaz). */
export function varlikCoz(s: string): string {
  return s.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (tam, k: string) => {
    if (k[0] === '#') {
      const kod = k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
      return Number.isFinite(kod) && kod > 0 && kod <= 0x10ffff ? String.fromCodePoint(kod) : tam;
    }
    const d = ADLI[k.toLowerCase()];
    return d === undefined ? tam : d;
  });
}

const ETIKET = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>/g;
const OZNITELIK = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

function agac(html: string): Oge {
  const kok: Oge = { ad: '#kok', oz: {}, cocuklar: [] };
  const yigin: Oge[] = [kok];
  const ekle = (d: Dugum) => yigin[yigin.length - 1].cocuklar.push(d);
  let son = 0;
  ETIKET.lastIndex = 0;
  for (let m = ETIKET.exec(html); m; m = ETIKET.exec(html)) {
    if (m.index > son) ekle(varlikCoz(html.slice(son, m.index)));
    son = m.index + m[0].length;
    if (!m[2]) continue; /* yorum */
    const ad = m[2].toLowerCase();
    if (m[1]) {
      /* Kapanış: açığı varsa ona kadar kapat; yetim kapanış yok sayılır. */
      const i = yigin.map((o) => o.ad).lastIndexOf(ad);
      if (i > 0) yigin.length = i;
      continue;
    }
    const oz: Record<string, string> = {};
    OZNITELIK.lastIndex = 0;
    for (let a = OZNITELIK.exec(m[3]); a; a = OZNITELIK.exec(m[3])) {
      oz[a[1].toLowerCase()] = varlikCoz(a[2] ?? a[3] ?? a[4] ?? '');
    }
    const oge: Oge = { ad, oz, cocuklar: [] };
    ekle(oge);
    if (!m[4] && !BOS_ETIKETLER.has(ad)) yigin.push(oge);
  }
  if (son < html.length) ekle(varlikCoz(html.slice(son)));
  return kok;
}

/* ---------- Satır içi tampon ---------- */

/*
  Boşluk sadeleştirme parça sınırlarını aşıyor: "<strong>a</strong> b"
  içindeki boşluk korunuyor, satır başı ve sonu boşlukları atılıyor.
  '\n' satır ayıracı; ardışık ayıraçlar teke iniyor.
*/
class Tampon {
  parcalar: Parca[] = [];

  private sonKarakter(): string {
    const p = this.parcalar[this.parcalar.length - 1];
    return p ? p.metin[p.metin.length - 1] ?? '' : '';
  }

  private it(metin: string, stil: Stil) {
    const son = this.parcalar[this.parcalar.length - 1];
    const kalin = stil.kalin || undefined;
    const adres = stil.adres;
    if (son && son.kalin === kalin && son.adres === adres) son.metin += metin;
    else this.parcalar.push(kalin || adres ? { metin, ...(kalin ? { kalin } : {}), ...(adres ? { adres } : {}) } : { metin });
  }

  metin(ham: string, stil: Stil) {
    let s = ham.replace(/\s+/g, ' ');
    const son = this.sonKarakter();
    if (son === '' || son === ' ' || son === '\n') s = s.replace(/^ +/, '');
    if (s) this.it(s, stil);
  }

  /** pre içi gibi boşluğu korunan metin. */
  ham(s: string, stil: Stil) {
    if (s) this.it(s, stil);
  }

  private sonBosluklariAt() {
    while (this.parcalar.length) {
      const p = this.parcalar[this.parcalar.length - 1];
      p.metin = p.metin.replace(/ +$/, '');
      if (p.metin) return;
      this.parcalar.pop();
    }
  }

  ayir(ayrac: ' ' | '\n') {
    const son = this.sonKarakter();
    if (son === '' || son === '\n') return;
    if (ayrac === ' ') {
      if (son !== ' ') this.it(' ', {});
      return;
    }
    this.sonBosluklariAt();
    if (this.parcalar.length) this.it('\n', {});
  }

  bos(): boolean {
    return this.parcalar.every((p) => !p.metin.trim());
  }

  al(): Parca[] {
    while (this.parcalar.length) {
      const p = this.parcalar[this.parcalar.length - 1];
      p.metin = p.metin.replace(/[ \n]+$/, '');
      if (p.metin) break;
      this.parcalar.pop();
    }
    const sonuc = this.parcalar;
    this.parcalar = [];
    return sonuc;
  }
}

type Stil = { kalin?: boolean; adres?: string };

/* ---------- Sınıf adından yerleşim ---------- */

const BLOK_ETIKETLER = new Set([
  'address', 'article', 'aside', 'blockquote', 'caption', 'dd', 'details', 'dialog', 'div', 'dl', 'dt',
  'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header',
  'hr', 'li', 'main', 'nav', 'ol', 'option', 'p', 'pre', 'section', 'summary', 'table', 'tbody', 'td',
  'tfoot', 'th', 'thead', 'tr', 'ul', 'select', 'label', 'picture',
]);

/* Kırılım önekli sınıflar (sm:block) telefonda geçerli değil; yalnız taban sınıf okunuyor. */
const siniflar = (o: Oge) => (o.oz.class ?? '').split(/\s+/).filter((c) => c && !c.includes(':'));

function satirlik(o: Oge): boolean {
  if (BLOK_ETIKETLER.has(o.ad)) return true;
  const s = siniflar(o);
  return s.includes('block') || s.includes('flex') || s.includes('grid') || s.includes('table');
}

/** Çocuklar arasına konacak ayraç: yatay flex → boşluk, sütun/ızgara → satır. */
function cocukAyraci(o: Oge): ' ' | '\n' | null {
  const s = siniflar(o);
  if (s.includes('grid') || s.includes('flex-col')) return '\n';
  if (s.includes('flex') || s.includes('inline-flex')) return ' ';
  return null;
}

/** Etiketsiz düz metin (pre, seçenek, Kopyala denetimi). */
function duzMetin(d: Dugum): string {
  return typeof d === 'string' ? d : d.cocuklar.map(duzMetin).join('');
}

function atlanir(o: Oge): boolean {
  if (o.oz['aria-hidden'] === 'true') return true;
  if (o.ad === 'svg' || o.ad === 'source' || o.ad === 'script' || o.ad === 'style' || o.ad === 'template') return true;
  return o.ad === 'button' && duzMetin(o).trim() === 'Kopyala';
}

function stilUygula(o: Oge, stil: Stil): Stil {
  let s = stil;
  if (o.ad === 'strong' || o.ad === 'b' || o.ad === 'th' || o.ad === 'dt') s = { ...s, kalin: true };
  else if (!s.kalin && siniflar(o).some((c) => c === 'font-bold' || c === 'font-extrabold')) s = { ...s, kalin: true };
  if (o.ad === 'a' && o.oz.href && !s.adres) s = { ...s, adres: o.oz.href };
  return s;
}

/* ---------- Görsel ---------- */

function gorselBlogu(o: Oge): Blok | null {
  const src = (o.oz.src ?? '').trim();
  const alt = (o.oz.alt ?? '').replace(/\s+/g, ' ').trim();
  let adres: string | null = null;
  if (/^https:\/\//i.test(src)) adres = src;
  else if (src.startsWith('/') && !src.startsWith('//')) adres = SITE + src;
  if (!adres) return alt ? { tur: 'paragraf', parcalar: [{ metin: alt }] } : null;
  const en = Number(o.oz.width);
  const boy = Number(o.oz.height);
  const oran = en > 0 && boy > 0 ? en / boy : null;
  if (/\.svg(?:[?#]|$)/i.test(adres)) {
    const yol = adres.startsWith(SITE) ? adres.slice(SITE.length).split(/[?#]/)[0] : '';
    return { tur: 'sema', adres, yol, oran, alt };
  }
  return { tur: 'gorsel', adres, alt, oran };
}

/* ---------- Etkileşimli araç ---------- */

/*
  ETKİLEŞİMLİ ARAÇ (kullanıcı kararı, B6-3): web'in burs çakışma aracı
  (src/data/rehber-yazilari/burs.tsx · BursCakismaMatrisi) mobilde
  yeniden yazılmıyor; yerine tek bilgi satırı ve web bağlantısı. Yalnız
  aracın kendisi düşüyor, çevresindeki metin kalıyor. Tanım HTML'in
  yapısından, rehber adından değil:
    · seçim kartı: içinde select olan ve kendi başlığını (h2…) taşıyan en
      içteki kap
      — seçiciler, varsayılan çiftin sonuç kartı ve kartın başlığı;
    · matris: içinde düğme olan tablo ve onu doğrudan saran kap (altındaki
      "Bir kutuya tıkla…" yönergesi aynı kapta). Hemen önündeki başlık
      ("Tüm matris") yalnız bu tabloyu adlandırdığı için onunla düşüyor.
  Kapı bulunamayan tekil select de bilgi satırına dönüşür (seçenek
  listesi yazılmaz).
*/
function icerir(o: Oge, kosul: (c: Oge) => boolean): boolean {
  return o.cocuklar.some((c) => typeof c !== 'string' && (kosul(c) || icerir(c, kosul)));
}
const baslikMi = (c: Dugum) => typeof c !== 'string' && /^h\d$/.test(c.ad);
const dugmeliTablo = (o: Oge) => o.ad === 'table' && icerir(o, (c) => c.ad === 'button');

const kartAdayi = (o: Oge) => o.cocuklar.some(baslikMi) && icerir(o, (c) => c.ad === 'select');
/* En içteki aday: dıştaki bölüm (section) de başlık ve select taşıyor ama aracın kendisi değil. */
function secimKarti(o: Oge): boolean {
  return kartAdayi(o) && !icerir(o, kartAdayi);
}

function matrisKabi(o: Oge): boolean {
  return dugmeliTablo(o) || o.cocuklar.some((c) => typeof c !== 'string' && dugmeliTablo(c));
}

/* ---------- Dönüştürücü ---------- */

class Donusturucu {
  bloklar: Blok[] = [];
  private anonim = new Tampon();
  /* Satır içinde rastlanan görsel; içinde bulunduğu blok bittikten sonra yazılır. */
  private bekleyen: Blok[] = [];
  private sekil = 0;
  private etkilesimYazildi = false;

  private yaz(b: Blok) {
    this.bloklar.push(b);
  }

  private bosalt() {
    if (!this.anonim.bos()) {
      const parcalar = this.anonim.al();
      if (parcalar.length) this.yaz({ tur: this.sekil > 0 ? 'not' : 'paragraf', parcalar });
    } else this.anonim.al();
    for (const b of this.bekleyen.splice(0)) this.yaz(b);
  }

  private etkilesim() {
    if (this.etkilesimYazildi) return;
    this.etkilesimYazildi = true;
    this.yaz({ tur: 'etkilesim' });
  }

  /** Öğeyi satır içi metne toplar; içindeki blok öğeler satır ayıracı olur. */
  topla(o: Oge, stil: Stil): Parca[] {
    const t = new Tampon();
    this.cocuklar(o, stilUygula(o, stil), t);
    return t.al();
  }

  private cocuklar(o: Oge, stil: Stil, t: Tampon | null) {
    const ayrac = cocukAyraci(o);
    o.cocuklar.forEach((c, i) => {
      if (ayrac && i > 0) (t ?? this.anonim).ayir(ayrac);
      this.dugum(c, stil, t);
    });
  }

  /** t null → blok kipi (blok öğeler blok üretir); t dolu → satır kipi. */
  dugum(d: Dugum, stil: Stil, t: Tampon | null) {
    const hedef = t ?? this.anonim;
    if (typeof d === 'string') {
      hedef.metin(d, stil);
      return;
    }
    if (atlanir(d)) return;
    const s = stilUygula(d, stil);
    const blok = t === null;

    if (secimKarti(d) || matrisKabi(d) || d.ad === 'select') {
      if (!blok) return;
      this.bosalt();
      if (matrisKabi(d) && this.bloklar[this.bloklar.length - 1]?.tur === 'baslik') this.bloklar.pop();
      this.etkilesim();
      return;
    }

    switch (d.ad) {
      case 'br':
        hedef.ayir('\n');
        return;
      case 'img': {
        const g = gorselBlogu(d);
        if (!g) return;
        if (blok) {
          this.bosalt();
          this.yaz(g);
        } else this.bekleyen.push(g);
        return;
      }
      case 'pre': {
        const metin = duzMetin(d).replace(/^\n/, '').replace(/\s+$/, '');
        if (blok) {
          this.bosalt();
          if (metin) this.yaz({ tur: 'kod', metin });
        } else {
          hedef.ayir('\n');
          hedef.ham(metin, s);
          hedef.ayir('\n');
        }
        return;
      }
      case 'table':
        if (blok) {
          this.bosalt();
          this.tablo(d, s);
          return;
        }
        break;
      case 'dl':
        if (blok) {
          this.bosalt();
          this.tanim(d, s);
          return;
        }
        break;
      case 'ul':
      case 'ol':
        if (blok) {
          this.bosalt();
          this.liste(d, s);
          return;
        }
        break;
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
      case 'p':
      case 'figcaption':
      case 'caption':
      case 'label':
        if (blok) {
          this.bosalt();
          const parcalar = this.topla(d, stil);
          const tur = /^h\d$/.test(d.ad) ? 'baslik' : d.ad === 'p' || d.ad === 'label' ? 'paragraf' : 'not';
          if (parcalar.length) this.yaz({ tur, parcalar });
          for (const b of this.bekleyen.splice(0)) this.yaz(b);
          return;
        }
        break;
      case 'figure':
        if (blok) {
          this.bosalt();
          this.sekil += 1;
          this.cocuklar(d, s, null);
          this.bosalt();
          this.sekil -= 1;
          return;
        }
        break;
    }

    /* Genel: blok öğe blok kipinde kapsayıcı, satır kipinde satır ayıracı; satır içi öğe akışa karışır. */
    const satir = satirlik(d);
    if (blok && satir) {
      this.bosalt();
      this.cocuklar(d, s, null);
      this.bosalt();
      return;
    }
    if (satir) hedef.ayir('\n');
    this.cocuklar(d, s, t);
    if (satir) hedef.ayir('\n');
  }

  private liste(o: Oge, stil: Stil) {
    const sirali = o.ad === 'ol';
    const baslangic = Number.parseInt(o.oz.start ?? '1', 10);
    const maddeler: Madde[] = [];
    for (const c of o.cocuklar) {
      if (typeof c === 'string') {
        /* li dışına düşmüş metin kaybolmasın: ayrı madde. */
        const t = new Tampon();
        t.metin(c, stil);
        const parcalar = t.al();
        if (parcalar.length) maddeler.push({ numara: null, parcalar });
        continue;
      }
      if (atlanir(c)) continue;
      let parcalar = this.topla(c, stil);
      if (!parcalar.length) continue;
      let numara: string | null = null;
      if (sirali) {
        /* Web'in numaralı adım kartı numarayı kendi metninde taşıyor ("1"); ikinci kez yazılmıyor. */
        const m = /^(\d+)[.)]?\n/.exec(duz(parcalar));
        if (m) {
          numara = m[1];
          parcalar = bastanKes(parcalar, m[0].length);
        } else numara = String((Number.isFinite(baslangic) ? baslangic : 1) + maddeler.length);
      }
      if (parcalar.length) maddeler.push({ numara, parcalar });
    }
    if (maddeler.length) this.yaz({ tur: 'liste', sirali, maddeler });
    for (const b of this.bekleyen.splice(0)) this.yaz(b);
  }

  private tablo(o: Oge, stil: Stil) {
    let baslik: Parca[] = [];
    const satirlar: Oge[][] = [];
    const basliklar: Oge[][] = [];
    const dolas = (d: Oge, bolum: string) => {
      for (const c of d.cocuklar) {
        if (typeof c === 'string') continue;
        if (atlanir(c)) continue;
        if (c.ad === 'caption') baslik = this.topla(c, stil);
        else if (c.ad === 'tr') {
          const hucreler = c.cocuklar.filter((h): h is Oge => typeof h !== 'string' && (h.ad === 'td' || h.ad === 'th') && !atlanir(h));
          (bolum === 'thead' ? basliklar : satirlar).push(hucreler);
        } else dolas(c, c.ad === 'thead' || c.ad === 'tbody' || c.ad === 'tfoot' ? c.ad : bolum);
      }
    };
    dolas(o, 'tbody');
    /* thead yoksa ve ilk satırın tamamı th ise başlık o satır. */
    if (!basliklar.length && satirlar.length > 1 && satirlar[0].every((h) => h.ad === 'th')) basliklar.push(satirlar.shift()!);
    const sutunlar = (basliklar[basliklar.length - 1] ?? []).map((h) => duz(this.topla(h, stil)));
    /* Birden çok başlık satırı varsa öncekiler kaybolmasın: satır olarak kalır. */
    const tumSatirlar = [...basliklar.slice(0, -1), ...satirlar];
    const kartlar: Hucre[][] = tumSatirlar.map((hucreler) =>
      hucreler.map((h, i) => ({
        etiket: sutunlar[i] || (h.oz['data-etiket'] ?? '').replace(/\s+/g, ' ').trim().replace(/:$/, '').trim(),
        parcalar: this.topla(h, stil),
      })),
    );
    this.yaz({ tur: 'tablo', baslik, sutunlar, satirlar: kartlar });
    for (const b of this.bekleyen.splice(0)) this.yaz(b);
  }

  private tanim(o: Oge, stil: Stil) {
    const ogeler: Array<{ terim: Parca[]; tanim: Parca[] }> = [];
    const dolas = (d: Oge) => {
      for (const c of d.cocuklar) {
        if (typeof c === 'string') {
          if (c.trim()) ogeler.push({ terim: [], tanim: [{ metin: c.replace(/\s+/g, ' ').trim() }] });
          continue;
        }
        if (atlanir(c)) continue;
        if (c.ad === 'dt') ogeler.push({ terim: this.topla(c, stil), tanim: [] });
        else if (c.ad === 'dd') {
          const tanim = this.topla(c, stil);
          const son = ogeler[ogeler.length - 1];
          if (son && !son.tanim.length) son.tanim = tanim;
          else if (son) son.tanim = [...son.tanim, { metin: '\n' }, ...tanim];
          else ogeler.push({ terim: [], tanim });
        } else dolas(c);
      }
    };
    dolas(o);
    if (ogeler.length) this.yaz({ tur: 'tanim', ogeler });
  }


  bitir(): Blok[] {
    this.bosalt();
    return this.bloklar;
  }
}

function duz(parcalar: Parca[]): string {
  return parcalar.map((p) => p.metin).join('');
}

/** Parça dizisinin başından n karakter atar (parça sınırlarını aşarak). */
function bastanKes(parcalar: Parca[], n: number): Parca[] {
  const sonuc: Parca[] = [];
  let kalan = n;
  for (const p of parcalar) {
    if (kalan >= p.metin.length) {
      kalan -= p.metin.length;
      continue;
    }
    sonuc.push(kalan > 0 ? { ...p, metin: p.metin.slice(kalan) } : p);
    kalan = 0;
  }
  return sonuc;
}

/** Rehber gövdesi → bloklar. Boş ya da geçersiz girdi boş dizi. */
export function rehberBloklari(html: unknown): Blok[] {
  if (typeof html !== 'string' || !html.trim()) return [];
  const d = new Donusturucu();
  const kok = agac(html);
  for (const c of kok.cocuklar) d.dugum(c, {}, null);
  return d.bitir();
}

/** Parçaların düz metni (erişilebilirlik etiketi, test). */
export const parcaMetni = duz;

/*
  KISA CEVAP VE SSS: düz metin, içinde web'in `[metin](/adres)` yazımı
  (src/data/rehber-govde.tsx · metniCiz). Web aynı yazımı bağlantıya
  çeviriyor; mobilde ham köşeli parantez kalmasın diye aynı kural.
*/
export function metinParcalari(metin: unknown): Parca[] {
  if (typeof metin !== 'string' || !metin) return [];
  const sonuc: Parca[] = [];
  const BAG = /\[([^\]]+)\]\(([^)]+)\)/g;
  let son = 0;
  for (let m = BAG.exec(metin); m; m = BAG.exec(metin)) {
    if (m.index > son) sonuc.push({ metin: metin.slice(son, m.index) });
    sonuc.push({ metin: m[1], adres: m[2] });
    son = m.index + m[0].length;
  }
  if (son < metin.length) sonuc.push({ metin: metin.slice(son) });
  return sonuc;
}

export type BaglantiHedefi = { tur: 'rehber'; slug: string } | { tur: 'dis'; adres: string };

/**
 * Bağlantının gideceği yer. /rehber/<slug> → uygulama içi aday (ekran
 * slug'ın öğrenci rehberi olduğunu ayrıca denetler); öteki göreli yollar
 * stajimvar.com'da; https dış adres olduğu gibi. Başka şema (http,
 * mailto, javascript, #çapa) açılmaz → null.
 */
export function baglantiHedefi(href: unknown): BaglantiHedefi | null {
  if (typeof href !== 'string') return null;
  const a = href.trim();
  const rehber = /^\/rehber\/([a-z0-9-]+)\/?(?:[?#].*)?$/i.exec(a);
  if (rehber) return { tur: 'rehber', slug: rehber[1] };
  if (a.startsWith('/') && !a.startsWith('//')) return { tur: 'dis', adres: SITE + a };
  if (/^https:\/\/[^\s/]+/i.test(a)) return { tur: 'dis', adres: a };
  return null;
}

export type BolumFotografi = { adres: string; alt: string; oran: number | null; baslik: string; ozet: string };

/**
 * Web'de öğrenci rehberinin bölüm fotoğrafları kısa cevabın altında kart
 * olarak duruyor, gövdede tekrar edilmiyor (GuidePages · gorselUstte). Gövde
 * HTML'inde aynı kart: fotoğraf, "Temsili görsel" notu, kalın başlık ve özet.
 * Kalıba uymayan görsel gövdede kalır.
 */
export function govdeyiAyir(bloklar: Blok[]): { fotograflar: BolumFotografi[]; govde: Blok[] } {
  const fotograflar: BolumFotografi[] = [];
  const govde: Blok[] = [];
  for (let i = 0; i < bloklar.length; i += 1) {
    const b = bloklar[i];
    const not = bloklar[i + 1];
    const yaziBlogu = bloklar[i + 2];
    if (b.tur === 'gorsel' && b.adres.includes('/rehber-gorselleri/ogrenci/') && not?.tur === 'not' && yaziBlogu?.tur === 'not' && yaziBlogu.parcalar[0]?.kalin) {
      const [ilk, ...gerisi] = yaziBlogu.parcalar;
      fotograflar.push({ adres: b.adres, alt: b.alt, oran: b.oran, baslik: ilk.metin.trim(), ozet: parcaMetni(gerisi).trim() });
      i += 2;
    } else govde.push(b);
  }
  return { fotograflar, govde };
}
