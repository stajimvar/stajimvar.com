/**
 * ARAMA MOTORU TANIMI (20270215010000)
 *
 * Ziyaret kaynağı (yönlendiren alan adı ya da Android uygulama kimliği)
 * arama motoru mu? Veritabanındaki `arama_motoru_mu` ile AYNI kural;
 * tests/kontrol-merkezi-sistem.test.mjs ikisini aynı örneklerle sınıyor.
 *
 * Gmail uygulaması (com.google.android.gm), accounts.google.com ve
 * gemini.google.com eskiden "aramadan gelen" sayılıyordu; değiller.
 */
export function aramaMotoruMu(kaynak) {
  if (!kaynak) return false;
  const k = String(kaynak).toLowerCase();
  if (k === 'com.google.android.googlequicksearchbox') return true;
  if (k.startsWith('com.')) return false;
  if (/^(accounts|mail|gemini|docs|drive|play|support|myaccount|translate)\./.test(k)) return false;
  return (
    /(^|\.)(google|bing|yandex|duckduckgo|ecosia|baidu|startpage|qwant)\.[a-z.]+$/.test(k) ||
    /(^|\.)search\.(yahoo|brave)\.[a-z.]+$/.test(k)
  );
}
