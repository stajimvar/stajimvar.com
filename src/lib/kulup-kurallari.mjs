/**
 * KULÜP KURALLARI VE GÖRÜNÜRLÜK CÜMLELERİ — tek kaynak.
 *
 * Kurallar kulüp sayfasında ve katılma onayında AYNI liste: kişi okuduğundan
 * başka bir şeyi kabul etmiş olmasın. Görünürlük cümleleri yazı kutusunda ve
 * fotoğraflı paylaşımda aynı; sunucudaki kural `paylasim_gorunur`
 * (20270412010000).
 */
export const KULUP_KURALLARI = [
  'Saygılı ol, kimseyi rahatsız etme.',
  'Kulüpte yazılan kulüpte kalır, profilinde çıkmaz.',
  'Rahatsız eden paylaşımı şikâyet et, StajımVar inceler.',
];

export const PROFIL_GORUNURLUK_NOTU = 'Alanındakiler ve bağlantıların görür.';
/**
 * ŞİRKET YALNIZ FOTOĞRAFLARI GÖRÜR (29 Aralık 2026, kullanıcı kararı): ayar
 * yok, kural bu iki cümleyle baştan söyleniyor. Sunucudaki kural
 * `sirkete_acik_paylasim` (20270419010000).
 */
export const YAZI_GORUNURLUK_NOTU = `${PROFIL_GORUNURLUK_NOTU} Şirketler görmez.`;
export const FOTOGRAF_SIRKET_NOTU = "Fotoğraflarını, StajımVar'dan başvurduğun ve kaydettiğin şirketler de görebilir. Yazdıklarını göremezler.";
export const KULUP_GORUNURLUK_NOTU = 'Yalnız kulüp üyeleri görür.';
