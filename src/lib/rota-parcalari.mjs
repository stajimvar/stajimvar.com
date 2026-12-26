/**
 * İLK ROTANIN PARÇALARI (23 Aralık 2026)
 *
 * Bu adreslerin ekranı ayrı parçada. Parça ancak uygulama çalışınca
 * istenseydi araya bir gidiş-dönüş girerdi; ön render HTML'e küçük bir betik
 * koyuyor (lib/seo/rota-onyukleme) ve parça ana paketle birlikte iniyor.
 * Kenarda çizilen sayfalar da aynı kabuğu kullandığı için kapsamda.
 *
 * Rehber ve bölüm sayfaları yok: onların parçaları burada ele alınmadı.
 *
 * @type {{ desen: string, moduller: string[] }[]}
 */
export const ROTA_PARCALARI = [
  { desen: '^/$', moduller: ['AnaSayfaVitrini'] },
  { desen: '^/staj-ilanlari$', moduller: ['MatchedInternshipsView'] },
  { desen: '^/ilan/', moduller: ['ListingPage'] },
  { desen: '^/firsatlar$', moduller: ['OpportunitiesPage'] },
  { desen: '^/firsatlar/', moduller: ['OpportunityDetailPage'] },
];
