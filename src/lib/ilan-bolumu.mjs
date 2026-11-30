import { katla } from './il-bul.mjs';

/**
 * İLANIN BÖLÜMÜ — YALNIZ METİNDE YAZIYORSA (30 Kasım 2026)
 *
 * Ölçüldü: açık 147 Türkiye ilanının hiçbirinde `department` ya da
 * `department_tags` dolu değil. Bölüm süzgeci ilanı başlıktan tahmin
 * edilen ALANA göre eliyordu; öğrenci bölümünü seçince bölüm yazmayan
 * ilanlar listeden düşüyordu.
 *
 * KURAL
 *   - İlanın başlığında ya da açıklamasında bölüm ADI açıkça geçiyorsa
 *     ilan o bölüme bağlanır ("Makine Mühendisliği", "Mechanical
 *     Engineering", "Endüstri Mühendisliği bölümlerinde okuyan").
 *   - Genel kelimeler (işletme, ekonomi, hukuk, lojistik...) ancak AYNI
 *     CÜMLEDE bölüm/öğrenci/mezun/department/degree gibi bir bağlam
 *     varsa sayılır: "işletme" bir bölüm adı kadar bir şirket türü de.
 *   - Bölüm yazmayan ilan "bölüm kaynakta yok": bölüm süzgecinde
 *     ELENMİYOR, bölümü yazan ilanlardan SONRA geliyor. Başka bir bölümü
 *     açıkça yazan ilan eleniyor.
 *   - Başlıktan alan tahmini bölüm sayılmıyor ("Software Intern" bir
 *     bölüm adı değil).
 */

export const BOLUM_YOK = 'Bölüm kaynakta yok';

/*
  Her bölüm için katlanmış (küçük, Türkçe harfsiz) kalıplar. `genel`
  kalıplar yalnız bağlam kelimesiyle aynı cümlede sayılıyor.
*/
const SOZLUK = {
  'bilgisayar-muhendisligi': { acik: ['bilgisayar muhendisligi', 'computer engineering', 'computer science', 'bilgisayar bilimleri'] },
  'makine-muhendisligi': { acik: ['makine muhendisligi', 'makina muhendisligi', 'mechanical engineering'] },
  'elektrik-elektronik-muhendisligi': {
    acik: ['elektrik elektronik muhendisligi', 'elektrik-elektronik muhendisligi', 'elektronik muhendisligi', 'elektrik muhendisligi',
      'electrical engineering', 'electronics engineering', 'electrical and electronics engineering', 'electrical & electronics engineering',
      'elektronik ve haberlesme muhendisligi'],
  },
  'endustri-muhendisligi': { acik: ['endustri muhendisligi', 'industrial engineering'] },
  'insaat-muhendisligi': { acik: ['insaat muhendisligi', 'civil engineering'] },
  'gida-muhendisligi': { acik: ['gida muhendisligi', 'food engineering'] },
  'bilgisayar-programciligi': { acik: ['bilgisayar programciligi'] },
  'muhasebe-ve-vergi-uygulamalari': { acik: ['muhasebe ve vergi uygulamalari'] },
  'giyim-uretim-teknolojisi': { acik: ['giyim uretim teknolojisi', 'tekstil muhendisligi', 'textile engineering'] },
  mekatronik: { acik: ['elektronik teknolojisi'] },
  isletme: { acik: ['business administration'], genel: ['isletme'] },
  iktisat: { acik: ['iktisat'], genel: ['ekonomi', 'economics'] },
  'grafik-tasarim': { acik: ['grafik tasarim', 'graphic design'] },
  'halkla-iliskiler-ve-pazarlama': { acik: ['halkla iliskiler'], genel: ['public relations'] },
  'moda-tasarimi': { acik: ['moda tasarimi', 'fashion design'] },
  'ic-mimarlik': { acik: ['ic mimarlik', 'interior architecture', 'interior design'] },
  'radyo-televizyon-ve-sinema': { acik: ['radyo televizyon', 'radyo, televizyon', 'radio television', 'radio-television'] },
  mimarlik: { acik: ['(?<!ic )mimarlik'], genel: ['(?<!interior )architecture'] },
  'kimya-muhendisligi': { acik: ['kimya muhendisligi', 'chemical engineering'] },
  'cevre-muhendisligi': { acik: ['cevre muhendisligi', 'environmental engineering'] },
  'harita-ve-geomatik-muhendisligi': { acik: ['harita muhendisligi', 'geomatik', 'geomatics'] },
  'metalurji-ve-malzeme-muhendisligi': { acik: ['metalurji', 'malzeme muhendisligi', 'materials engineering', 'metallurgical'] },
  'ziraat-muhendisligi': { acik: ['ziraat', 'agricultural engineering'] },
  lojistik: { genel: ['lojistik', 'logistics'] },
  'is-sagligi-ve-guvenligi': { acik: ['is sagligi ve guvenligi', 'occupational health and safety'] },
  'cocuk-gelisimi': { acik: ['cocuk gelisimi', 'child development'] },
  'yazilim-muhendisligi': { acik: ['yazilim muhendisligi', 'software engineering'] },
  'mekatronik-muhendisligi': { acik: ['mekatronik', 'mechatronics'] },
  'uluslararasi-iliskiler': { acik: ['uluslararasi iliskiler', 'international relations'] },
  iletisim: { acik: ['iletisim fakultesi', 'iletisim bolumu'], genel: ['communications', 'communication studies'] },
  hukuk: { acik: ['hukuk fakultesi', 'hukuk bolumu', 'hukuk ogrencisi', 'faculty of law', 'law school', 'law student', 'law degree'] },
  psikoloji: { acik: ['psikoloji', 'psychology'] },
  'uluslararasi-ticaret': { acik: ['uluslararasi ticaret', 'international trade', 'international business'] },
  sosyoloji: { acik: ['sosyoloji', 'sociology'] },
  'siyaset-bilimi': { acik: ['siyaset bilimi', 'kamu yonetimi', 'political science', 'public administration'] },
  eczacilik: { acik: ['eczacilik', 'pharmacy'] },
  tip: { acik: ['tip fakultesi', 'medical school'], genel: ['medicine'] },
  hemsirelik: { acik: ['hemsirelik', 'nursing'] },
  'fizyoterapi-ve-rehabilitasyon': { acik: ['fizyoterapi', 'physiotherapy', 'physical therapy'] },
  'tibbi-laboratuvar-teknikleri': { acik: ['tibbi laboratuvar', 'medical laboratory'] },
  'turizm-ve-otel-yoneticiligi': { acik: ['otel yoneticiligi', 'turizm isletmeciligi', 'tourism management', 'hospitality management'], genel: ['turizm', 'tourism'] },
  'gastronomi-ve-mutfak': { acik: ['gastronomi', 'mutfak sanatlari', 'culinary arts'] },
};

/* Bağlam: genel kelime yalnız bunlardan biriyle aynı cümlede bölüm sayılır. */
const BAGLAM = /(^|[^a-z0-9])(bolum\w*|fakulte\w*|ogrenci\w*|mezun\w*|okuyan|lisans\w*|department\w*|degree\w*|major\w*|students?|graduates?|studying|discipline\w*)([^a-z0-9]|$)/;

const desen = (k) => new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`);
const DERLI = Object.fromEntries(
  Object.entries(SOZLUK).map(([slug, { acik = [], genel = [] }]) => [slug, { acik: acik.map(desen), genel: genel.map(desen) }]),
);

/** Sözlükteki bölüm kimlikleri — testler ve ön render tanımayı denetliyor. */
export const BOLUM_SLUGLARI = Object.freeze(Object.keys(SOZLUK));

/**
 * İlan metninde açıkça adı geçen bölümler (slug), sözlük sırasıyla.
 * @param {{ title?: string, description?: string, department?: string, departments?: string[] }} ilan
 * @returns {string[]}
 */
export function metindekiBolumler(ilan) {
  const i = ilan && typeof ilan === 'object' ? ilan : {};
  /* Ham satır `department`, normalize kayıt (lib/kayitli-arama) `departments` taşıyor. */
  const bolumAlani = Array.isArray(i.departments) ? i.departments.join(', ') : i.department;
  const ham = [i.title, bolumAlani, i.description].filter(Boolean).join('\n');
  if (!ham.trim()) return [];
  const metin = katla(ham.replace(/<[^>]+>/g, ' '));
  const cumleler = metin.split(/[.!?;\n•]+/);
  /* Bölüm alanı slug ya da bölüm adı taşıyorsa doğrudan bağlı (department_tags). */
  const etiketler = (Array.isArray(i.departments) ? i.departments : [i.department])
    .map((x) => bolumSlugu(x))
    .filter(Boolean);
  const bulunan = [];
  for (const [slug, { acik, genel }] of Object.entries(DERLI)) {
    if (etiketler.includes(slug)) {
      bulunan.push(slug);
      continue;
    }
    if (acik.some((d) => d.test(metin))) bulunan.push(slug);
    else if (genel.length && cumleler.some((c) => BAGLAM.test(c) && genel.some((d) => d.test(c)))) bulunan.push(slug);
  }
  return bulunan;
}

/** Seçim değeri → bölüm slug'ı: slug ise kendisi, bölüm adıysa ("Makine Mühendisliği") eşleşen slug. */
export function bolumSlugu(deger) {
  const d = String(deger ?? '').trim();
  if (SOZLUK[d]) return d;
  const k = katla(d);
  if (!k) return null;
  return Object.keys(DERLI).find((slug) => DERLI[slug].acik.some((r) => r.test(k))) ?? null;
}

/**
 * Seçili bölümlerle ilanın ilişkisi:
 *   'eslesti' — ilan seçili bölümlerden birini yazıyor
 *   'yok'     — ilan hiçbir bölüm yazmıyor ("bölüm kaynakta yok")
 *   'baska'   — ilan yalnız başka bölümleri yazıyor (elenir)
 * Seçili değerlerden hiçbiri tanınmazsa 'eslesti' (eleme yok).
 * @param {object} ilan
 * @param {string[]} secili bölüm slug'ları
 */
export function bolumEslesmesi(ilan, secili) {
  const istenen = (Array.isArray(secili) ? secili : []).map(bolumSlugu).filter(Boolean);
  if (!istenen.length) return 'eslesti';
  const yazan = metindekiBolumler(ilan);
  if (!yazan.length) return 'yok';
  return yazan.some((s) => istenen.includes(s)) ? 'eslesti' : 'baska';
}

/**
 * Bölüm seçiliyken sıra: bölümü yazanlar önce, "bölüm kaynakta yok" sonra;
 * kendi içlerinde sıra korunuyor. Başka bölümü yazanlar çıkıyor.
 * @template T
 * @param {T[]} kayitlar
 * @param {string[]} secili
 * @param {(k: T) => object} [ilanOf]
 * @returns {{ eslesen: T[], bolumsuz: T[] }}
 */
export function bolumeGoreAyir(kayitlar, secili, ilanOf = (k) => k) {
  const eslesen = [];
  const bolumsuz = [];
  for (const k of Array.isArray(kayitlar) ? kayitlar : []) {
    const d = bolumEslesmesi(ilanOf(k), secili);
    if (d === 'eslesti') eslesen.push(k);
    else if (d === 'yok') bolumsuz.push(k);
  }
  return { eslesen, bolumsuz };
}
