import { fetchListingByIdPrefix } from './queries';
import { ilanBellegiKur } from './ilan-bellek';

/** Uygulamanın tek ilan belleği (kurallar lib/ilan-bellek). */
export const ilanBellegi = ilanBellegiKur({ getir: fetchListingByIdPrefix });
