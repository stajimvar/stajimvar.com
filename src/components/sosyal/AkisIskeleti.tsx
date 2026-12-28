import React from 'react';
import { YUZEY } from '../../ui/tokens';

/**
 * Akış okunurken iki kart. Dış ölçüler gerçek kartla (AkisKarti) aynı:
 * başlık satırı, yazı ve görsel yeri; veri gelince kart yer değiştirmiyor.
 */
export const AkisIskeleti: React.FC = () => (
  <div aria-busy="true" className="space-y-3 sm:space-y-4">
    {[0, 1].map((i) => (
      <div key={i} className={`bg-white ${YUZEY.kabuk} overflow-hidden max-lg:mx-2.5 max-lg:rounded-2xl max-lg:border`}>
        <div className="flex items-center gap-3 px-4 py-2.5 max-lg:px-3.5">
          <span className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-gray-100" />
          <span className="space-y-1.5">
            <span className="block h-3.5 w-32 animate-pulse rounded bg-gray-100" />
            <span className="block h-3 w-20 animate-pulse rounded bg-gray-100" />
          </span>
        </div>
        <span className="mx-4 mb-3 block h-4 w-2/3 animate-pulse rounded bg-gray-100 max-lg:mx-3.5" />
        <div className="aspect-[4/3] w-full animate-pulse bg-gray-100 lg:aspect-[16/9]" />
        <div className="h-14" />
      </div>
    ))}
  </div>
);
