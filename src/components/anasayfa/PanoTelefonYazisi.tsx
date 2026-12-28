import * as React from 'react';
import { ArrowRight } from 'lucide-react';
import { PANO_TEL } from '../../lib/lcp-gorselleri.mjs';

/**
 * Telefon afişinin yazısı ve fotoğrafa geçişi (yalnız `sm` altı).
 *
 * "Düğme" gerçek düğme değil: afişin tamamı tek bağlantı, içine ikinci bir
 * etkileşimli öğe giremez. Ön render'daki eşi `panoIlkGorselHtml`.
 */
export const PanoTelefonYazisi: React.FC<{ banner: { telBaslik: string; telDugme: string } }> = ({ banner }) => (
  <>
    <span className={PANO_TEL.gecis} />
    <span className={PANO_TEL.yazi}>
      <span className={PANO_TEL.baslik}>{banner.telBaslik}</span>
      <span className={PANO_TEL.dugme}>
        {banner.telDugme}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </span>
  </>
);
