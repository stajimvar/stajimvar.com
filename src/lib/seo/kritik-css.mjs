/**
 * İLK BOYAMA STİLİ (23 Aralık 2026)
 *
 * SORUN: ön render gövdesinin düzeni zaten satır içi (`.sv-…`, index.html),
 * ama ekrana çizilmesi 34 KB'lık tam stil dosyasını bekliyordu. Yavaş ağda
 * o dosya 300 KB JavaScript'le aynı hattı paylaşıyor; canlıda (150 ms, 200
 * KB/sn) HTML 433 ms'de hazırken ilk boyama 1948 ms'deydi.
 *
 * ÇÖZÜM: tam stil gövdenin SONUNA iniyor (üstündeki içeriğin boyanmasını
 * engellemiyor, ama modül betiği hâlâ onu bekliyor: React stilsiz çizmiyor).
 * JavaScript inmeden ekranda duran HTML'in Tailwind sınıfları (çerez bandı)
 * ve temel katman buradan satır içine alınıyor. Rehber, bölüm ve kurumsal
 * sayfaların gövdesi uygulamanın kendi bileşenlerinden basılıyor (Tailwind):
 * onların kuralları sayfa yazılırken ekleniyor (`sayfaKritigi`). Ölçüldü:
 * eklenmeyince /rehber önce biçimsiz çiziliyordu (CLS 0,67).
 *
 * Kurallar kendi `@layer`ları içinde kopyalanıyor: tam dosya gelince aynı
 * kural aynı katmana ikinci kez giriyor, hiçbir şey değişmiyor.
 */

/** CSS → [{ bas, govde | cocuk }]; dizgi ve kaçış içindeki `{` `}` `;` sayılmıyor. */
export function cssAyristir(css) {
  const c = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let i = 0;
  const oku = () => {
    const kurallar = [];
    let bas = i;
    while (i < c.length) {
      const k = c[i];
      if (k === '\\') { i += 2; continue; }
      if (k === '"' || k === "'") {
        i += 1;
        while (i < c.length && c[i] !== k) i += c[i] === '\\' ? 2 : 1;
        i += 1;
        continue;
      }
      if (k === ';') {
        const ifade = c.slice(bas, i).trim();
        if (ifade) kurallar.push({ bas: ifade });
        i += 1;
        bas = i;
        continue;
      }
      if (k === '}') {
        const ifade = c.slice(bas, i).trim();
        if (ifade) kurallar.push({ bas: ifade });
        return kurallar;
      }
      if (k === '{') {
        const baslik = c.slice(bas, i).trim();
        i += 1;
        const cocuk = oku();
        i += 1;
        kurallar.push({ bas: baslik, cocuk });
        bas = i;
        continue;
      }
      i += 1;
    }
    return kurallar;
  };
  return oku();
}

const yaz = (kurallar) =>
  kurallar.map((k) => (k.cocuk ? `${k.bas}{${yaz(k.cocuk)}}` : `${k.bas};`)).join('');

/** Seçicideki sınıf adları, kaçışları çözülmüş (`.sm\:p-5` → `sm:p-5`). `:not(.x)` şart değil. */
const siniflar = (secici) =>
  [...secici.replace(/:not\([^()]*\)/g, '').matchAll(/\.((?:\\.|[\w-]|[^\x00-\x7f])+)/g)].map((m) =>
    m[1].replace(/\\(.)/g, '$1'),
  );

/** Seçici listesini en dıştaki virgüllerden böler (`:is(a,b)` ve `\,` bölünmüyor). */
function seciciler(liste) {
  const parca = [''];
  let derinlik = 0;
  for (const [e] of liste.matchAll(/\\.|[^\\]/gs)) {
    if (e === '(' || e === '[') derinlik += 1;
    else if (e === ')' || e === ']') derinlik -= 1;
    if (e === ',' && derinlik === 0) parca.push('');
    else parca[parca.length - 1] += e;
  }
  return parca;
}

/** Aynı stil 889 sayfa için ayrıştırılmasın. */
let sonAyristirma = { css: null, agac: null };
function agacGetir(css) {
  if (sonAyristirma.css !== css) sonAyristirma = { css, agac: cssAyristir(css) };
  return sonAyristirma.agac;
}

/**
 * @param {string} css   derlenmiş tam stil
 * @param {string} html  JavaScript'ten önce ekranda olan işaretleme
 */
export function kritikCss(css, html) {
  const coz = (s) =>
    s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const var_ = new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => coz(m[1]).split(/\s+/)).filter(Boolean));

  /*
    Sınıf taşıyan kural ancak bütün sınıfları HTML'de varsa; `@media` gibi
    kaplar boşalınca düşüyor. `etiketDe`: katmansız kurallarda sınıfsız
    seçici de alınıyor (telefonda 16px form alanı).
  */
  const suz = (kurallar, etiketDe = false) =>
    kurallar.flatMap((k) => {
      if (!k.cocuk) return [k];
      if (/^@(media|supports|layer|container)/.test(k.bas)) {
        const cocuk = suz(k.cocuk, etiketDe);
        return cocuk.length ? [{ ...k, cocuk }] : [];
      }
      if (k.bas.startsWith('@')) return [];
      return seciciler(k.bas).some((s) => {
        const adlar = siniflar(s);
        return adlar.length ? adlar.every((a) => var_.has(a)) : etiketDe;
      })
        ? [k]
        : [];
    });

  const agac = agacGetir(css);
  const secilen = [];
  for (const k of agac) {
    if (!k.cocuk) {
      if (k.bas.startsWith('@layer')) secilen.push(k);
    } else if (/^@layer (base|theme|properties)$/.test(k.bas)) secilen.push(k);
    else if (/^@layer (utilities|components)$/.test(k.bas)) secilen.push(...suz([k]));
    else if (!k.bas.startsWith('@layer')) secilen.push(...suz([k], true));
  }

  /* Tema ve `@property`: yalnız seçilen kuralların kullandığı değişkenler (zincirleme). */
  const temasiz = yaz(secilen.filter((k) => k.bas !== '@layer theme' && k.bas !== '@layer properties'));
  const kullanilan = new Set();
  const temaKurallari = agac.filter((k) => k.bas === '@layer theme').flatMap((k) => k.cocuk).flatMap((k) => k.cocuk ?? []);
  const ekle = (metin) => {
    for (const [, ad] of metin.matchAll(/(--[\w-]+)/g)) {
      if (kullanilan.has(ad)) continue;
      kullanilan.add(ad);
      for (const t of temaKurallari) if (t.bas.startsWith(`${ad}:`)) ekle(t.bas.slice(ad.length));
    }
  };
  ekle(temasiz);
  const ayikla = (kurallar) =>
    kurallar.flatMap((k) => {
      if (k.cocuk) {
        const cocuk = ayikla(k.cocuk);
        return cocuk.length ? [{ ...k, cocuk }] : [];
      }
      const ad = k.bas.match(/^(--[\w-]+)\s*:/)?.[1];
      return ad && !kullanilan.has(ad) ? [] : [k];
    });

  const sonuc = secilen.flatMap((k) => (/^@layer (theme|properties)$/.test(k.bas) ? ayikla([k]) : [k]));
  for (const k of agac) {
    const ad = k.bas.match(/^@property (--[\w-]+)$/)?.[1];
    if (ad && kullanilan.has(ad)) sonuc.push(k);
    const canlandirma = k.bas.match(/^@keyframes ([\w-]+)$/)?.[1];
    if (canlandirma && new RegExp(`animation[^;]*\\b${canlandirma}\\b|--animate-[\\w-]+:${canlandirma}\\b`).test(yaz(sonuc))) sonuc.push(k);
  }
  return yaz(sonuc);
}

const KRITIK = /<style data-kritik>[\s\S]*?<\/style>/;

/**
 * Yazılacak sayfanın satır içi stilini kendi gövdesine göre yeniler.
 *
 * @param {string} html  bitmiş sayfa
 * @param {string} css   derlenmiş tam stil
 */
export const sayfaKritigi = (html, css) =>
  html.replace(KRITIK, () => `<style data-kritik>${kritikCss(css, html.slice(html.indexOf('<body')))}</style>`);

/**
 * HTML yorumlarını ve ardındaki boşluğu atar; dönen metinde `<!--` kalmıyor.
 *
 * Her silmeden sonra baştan aranıyor: silinen yorumun iki yanı birleşip yeni
 * bir `<!--` oluşturabilir, tek geçişli değiştirme onu kaçırır. Kapanmamış
 * yorum sayfanın kalanını yutardı; sessizce bırakmak yerine derleme duruyor.
 *
 * @param {string} html
 */
export function yorumsuz(html) {
  let sonuc = html;
  for (let bas = sonuc.indexOf('<!--'); bas !== -1; bas = sonuc.indexOf('<!--')) {
    const son = sonuc.indexOf('-->', bas + 4);
    if (son === -1) throw new Error('kabukta kapanmamış HTML yorumu var');
    sonuc = sonuc.slice(0, bas) + sonuc.slice(son + 3).trimStart();
  }
  return sonuc;
}

/**
 * Derlenmiş kabuğu ilk boyama sırasına sokar: satır içi stil başta; tam
 * stil, modül betiği ve önyüklemeleri gövdenin sonunda (bu sırayla).
 *
 * Modül betiği yoksa null: kabuk derlenmemiş demektir.
 *
 * @param {string} html   dist/index.html
 * @param {(adres: string) => string} cssOku  "/assets/x.css" → içerik
 * @param {string} [ek]  stilin önüne konacak etiket (rota önyüklemesi)
 */
export function ilkBoyamaSirasi(html, cssOku, ek = '') {
  const stiller = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/g) ?? [];
  const betikler = html.match(/[ \t]*<(?:script type="module"[^>]*><\/script>|link rel="modulepreload"[^>]*>)\n?/g);
  if (!betikler) return null;
  let sonuc = html;
  for (const e of [...stiller, ...betikler]) sonuc = sonuc.replace(e, () => '');
  const css = stiller.map((s) => cssOku(s.match(/href="([^"]+)"/)[1])).join('\n');
  const govde = sonuc.slice(sonuc.indexOf('<body'));
  /* Yorumlar ziyaretçiye gitmiyor: kaynakta kalıyorlar, HTML'in beşte biri onlardı. */
  sonuc = yorumsuz(sonuc)
    .replace(/<style>[\s\S]*?<\/style>/g, (s) => s.replace(/\/\*[\s\S]*?\*\/\s*/g, () => ''));
  sonuc = sonuc.replace('</head>', () => `  <style data-kritik>${kritikCss(css, govde)}</style>\n  </head>`);
  /* `ek` stilden ÖNCE: satır içi betik, üstündeki stil dosyası inene kadar çalışmaz (1,2 sn gecikiyordu). */
  const son = (ek ? `    ${ek}\n` : '') + [...stiller, ...betikler].map((e) => `    ${e.trim()}\n`).join('');
  return sonuc.replace(/[ \t]*<\/body>/, () => `${son}  </body>`);
}
