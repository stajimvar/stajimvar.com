/**
 * İLANLAR SAYFASINDA SEÇİLİ İLAN (27 Aralık 2026)
 *
 * NEDEN REACT DURUMU DEĞİL: seçim liste bileşeninde durum olsaydı her
 * tıklama süzgeçleri, sayaçları ve yüzlerce kartı yeniden çizerdi. Kartlar
 * bu depoya abone; yalnız eski ve yeni seçili kart ile sağ kutu çiziliyor.
 *
 * İSTENEN / SEÇİLİ AYRI: `istenen` kullanıcının bastığı ilan, `oku()` ise
 * listede gerçekten duran. İstenen ilan süzgeçle listeden düşerse listenin
 * ilki seçili oluyor ve istenen unutuluyor: süzgeç temizlenince seçim ekranda
 * görünmeyen eski karta sıçramasın. Listeye HENÜZ girmemiş istenen ise
 * bekleniyor; katalog parça parça geliyor, yenilemede sonradan girebiliyor.
 */
export function ilanSecimiKur(istenen = null) {
  let idler = [];
  let secili = null;
  const aboneler = new Set();

  const yenile = () => {
    const listede = istenen !== null && idler.includes(istenen);
    if (!listede && istenen !== null && secili === istenen) istenen = null;
    const yeni = listede ? istenen : (idler[0] ?? null);
    if (yeni === secili) return;
    secili = yeni;
    for (const haber of aboneler) haber();
  };

  return {
    /** Ekrandaki listenin kimlikleri, sırasıyla. */
    listeyiYaz(yeniIdler) {
      idler = yeniIdler;
      yenile();
    },
    sec(id) {
      istenen = id;
      yenile();
    },
    oku: () => secili,
    abone(haber) {
      aboneler.add(haber);
      return () => {
        aboneler.delete(haber);
      };
    },
  };
}

/**
 * Seçim geçmiş kaydında (`history.state`) duruyor, adreste değil: canonical
 * ve paylaşılan adres değişmesin, ama ilan sayfasından geri dönünce aynı
 * ilan seçili olsun. `ust`: kartın ekrandaki yeri; yalnız ilan sayfasına
 * giderken yazılıyor.
 */
export function secimKaydiOku(durum) {
  const kayit = durum && typeof durum === 'object' ? durum.ilanSecimi : null;
  if (!kayit || typeof kayit.id !== 'string') return null;
  return { id: kayit.id, ust: Number.isFinite(kayit.ust) ? kayit.ust : null };
}

export function secimKaydiEkle(durum, id, ust = null) {
  return { ...(durum && typeof durum === 'object' ? durum : {}), ilanSecimi: ust === null ? { id } : { id, ust } };
}

/**
 * İlan metninin ilk bölümü. Metin değiştirilmiyor, yalnız kesiliyor: sınırın
 * ikinci yarısındaki son cümle ya da satır sonunda; yoksa son kelimede "…".
 */
export function metninBasi(metin, enCok = 600) {
  const t = String(metin ?? '').trim();
  if (t.length <= enCok) return t;
  const parca = t.slice(0, enCok);
  let son = -1;
  for (const m of parca.matchAll(/[.!?](?=\s)|\n/g)) son = m.index + (m[0] === '\n' ? 0 : 1);
  if (son >= enCok / 2) return parca.slice(0, son).trim();
  const bosluk = parca.lastIndexOf(' ');
  return `${parca.slice(0, bosluk > 0 ? bosluk : enCok).trim()}…`;
}
