/**
 * STAJ BELGELERİ ŞABLONLARI (27 Aralık 2026) — /staj-belgeleri
 *
 * Veri: data/staj-belgeleri.json. Sayfa bileşeni (StajBelgeleri.tsx), ön
 * render ve Word dosyaları (scripts/staj-belgeleri-docx.py) aynı dosyadan;
 * ekranda görünen metin, arama motorunun okuduğu metin ve indirilen dosya
 * aynı.
 *
 * Neden: "staj kabul yazısı örneği", "staj dilekçesi" gibi aramalarda
 * sonuçları üniversitelerin dağınık PDF'leri dolduruyor. Okulun kendi formu
 * her zaman önce gelir; sayfa bunu her şablonda söylüyor.
 */

export const BELGELER_YOLU = '/staj-belgeleri';
export const BELGELER_BASLIGI = 'Staj belgeleri: dilekçe, kabul yazısı, staj defteri şablonları (Word) | StajımVar';
export const BELGELER_H1 = 'Staj belgeleri şablonları';
export const BELGELER_OZETI =
  'Staj başvuru dilekçesi, staj kabul yazısı, staj defteri sayfası, stajyer değerlendirme formu ve referans mektubu e-postası: ücretsiz, üyeliksiz Word şablonları ve kopyalanabilir metinler.';
export const BELGELER_UYARISI =
  'Okulunun kendi formu ya da şablonu varsa her zaman onu kullan; staj birimi başka biçimdeki belgeyi geri çevirebilir.';

/** Word dosyasının adresi. */
export const docxYolu = (slug) => `${BELGELER_YOLU}/${slug}.docx`;

/** Kopyalanacak düz metin. */
export function belgeMetni(belge) {
  return (belge.metin || []).join('\n');
}

/** Tablonun satırları (boş satırlı tabloda boş hücreler). */
export function tabloSatirlari(tablo) {
  if (!tablo) return [];
  const n = tablo.sutunlar.length;
  const satirlar = tablo.satirlar ?? Array.from({ length: tablo.bosSatir ?? 5 }, () => []);
  return satirlar.map((s) => Array.from({ length: n }, (_, i) => s[i] ?? ''));
}

/**
 * Python'un json.dumps(sort_keys=True, ensure_ascii=False) çıktısıyla aynı
 * biçim: Word dosyasının özeti (scripts/staj-belgeleri-docx.py) ile
 * karşılaştırmak için.
 */
export function kararliJson(v) {
  if (v === undefined || v === null) return 'null';
  if (Array.isArray(v)) return '[' + v.map(kararliJson).join(', ') + ']';
  if (typeof v === 'object') {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ': ' + kararliJson(v[k])).join(', ') + '}';
  }
  return JSON.stringify(v);
}

const kacir = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Ön render gövdesi; bileşenin çizdiği metnin aynısı. */
export function belgelerHtml(belgeler) {
  let html = `<p>${kacir(BELGELER_UYARISI)}</p><ul>`;
  html += belgeler.map((b) => `<li><a href="#${kacir(b.slug)}">${kacir(b.baslik)}</a></li>`).join('');
  html += '</ul>';
  for (const b of belgeler) {
    html += `<section id="${kacir(b.slug)}"><h2>${kacir(b.baslik)}</h2>`;
    html += `<p><strong>Kim doldurur:</strong> ${kacir(b.kim)}</p><p>${kacir(b.ne)}</p>`;
    if (b.metin?.length) html += `<pre style="white-space:pre-wrap;font-family:inherit">${kacir(belgeMetni(b))}</pre>`;
    if (b.tablo) {
      html +=
        '<table><thead><tr>' +
        b.tablo.sutunlar.map((s) => `<th>${kacir(s)}</th>`).join('') +
        '</tr></thead><tbody>' +
        tabloSatirlari(b.tablo)
          .map((r) => '<tr>' + r.map((h) => `<td>${kacir(h)}</td>`).join('') + '</tr>')
          .join('') +
        '</tbody></table>';
    }
    if (b.ipuclari?.length) html += '<ul>' + b.ipuclari.map((i) => `<li>${kacir(i)}</li>`).join('') + '</ul>';
    html +=
      `<p><a href="${kacir(docxYolu(b.slug))}" download>Word olarak indir</a>` +
      (b.rehber ? ` · <a href="${kacir(b.rehber.yol)}">${kacir(b.rehber.etiket)}</a>` : '') +
      '</p></section>';
  }
  return html;
}
