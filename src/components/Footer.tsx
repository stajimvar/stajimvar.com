import { Fragment, type MouseEvent, type ReactNode } from "react";
import { ALT_BILGI_SUTUNLARI, ALT_BILGI_YASAL } from "../lib/alt-bilgi-baglantilari.mjs";
import { SAYFA_GENISLIGI } from "../lib/duzen";
import { useGenisEkran } from "./sosyal/useGenisEkran";
import "./footer.css";

/* ------------------------------------------------------------------
   StajımVar — Site alt bilgisi (footer)

   Bağlantılar lib/alt-bilgi-baglantilari.mjs'te; ön render aynı listeyi
   kullanıyor.

   Site React Router kullanmıyor; kendi `navigate` işlevi var. İç
   bağlantılar gerçek <a href> olarak kalıyor (tarayıcı ve arama motoru
   adresi görsün), tıklama uygulama içinde `onNavigate` ile yapılıyor.
------------------------------------------------------------------- */

/* Hesap adresini yaz; boş bırakılan hesap footer'da görünmez. */
const SOCIALS: { name: string; href: string; icon: ReactNode }[] = [
  { name: "Instagram", href: "https://www.instagram.com/stajimvar/", icon: <IconInstagram /> },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/stajimvar/", icon: <IconLinkedin /> },
  { name: "X", href: "https://x.com/StajimVar", icon: <IconX /> },
  { name: "TikTok", href: "https://www.tiktok.com/@stajimvar", icon: <IconTiktok /> },
  { name: "YouTube", href: "https://www.youtube.com/@stajimvar", icon: <IconYoutube /> },
  { name: "Telegram", href: "https://t.me/stajimvar", icon: <IconTelegram /> },
];

type FooterProps = {
  /** Uygulamanın kendi yönlendiricisi (App.tsx `navigate`). */
  onNavigate: (to: string) => void;
  /** Çerez tercihleri penceresini açar; verilmezse düğme görünmez. */
  onCookiePreferences?: () => void;
};

export default function Footer({ onNavigate, onCookiePreferences }: FooterProps) {
  const activeSocials = SOCIALS.filter((s) => s.href);
  const year = new Date().getFullYear();
  const genis = useGenisEkran();

  /*
    Ctrl/⌘/orta tık yeni sekme açsın diye tarayıcıya bırakılıyor; düz
    tıklama sayfayı yeniden yüklemeden uygulama içinde gidiyor.
  */
  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(href);
  };

  /* Üst menüyle (Header) aynı kap: iki kenar aynı hizada. */
  const kap = `${SAYFA_GENISLIGI} mx-auto px-4 sm:px-6 lg:px-8 xl:px-10`;

  const marka = (
    <a href="/" onClick={(e) => go(e, "/")} className="sv-footer__brand" aria-label="StajımVar ana sayfa">
      Stajım<span>Var</span>
    </a>
  );
  /*
    21 Ekim 2026 verisiyle örtüşüyor: yayındaki 175 ilanın 76'sı yurt
    dışında, 172'si resmî kariyer sayfalarından, 3'ü işverenin kendi
    ilanı. Ödeme/üyelik ücreti yok (Hakkımızda › Ücret).
  */
  const tanitim = (
    <p className="sv-footer__about">
      Türkiye'den ve yurt dışından staj ilanları tek listede. İlanların çoğu şirketlerin kendi
      kariyer sayfalarından derlenir, bir kısmını işverenler doğrudan StajımVar'da yayımlar.
      Öğrencilerden hiçbir ad altında ücret alınmaz.
    </p>
  );
  const telif = <p className="sv-footer__copy">© {year} StajımVar. Tüm hakları saklıdır.</p>;

  const ulasim = (
    <div>
      <a className="sv-footer__mail" href="mailto:iletisim@stajimvar.com">
        <IconMail />
        <span>iletisim@stajimvar.com</span>
      </a>
      <p className="sv-footer__note">Yanıt süremiz genellikle 2 iş günü.</p>
    </div>
  );
  const sosyal = activeSocials.length > 0 && (
    <ul className="sv-footer__socials" aria-label="Sosyal medya hesaplarımız">
      {activeSocials.map((s) => (
        <li key={s.name}>
          <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
            {s.icon}
          </a>
        </li>
      ))}
    </ul>
  );

  const sutunlar = ALT_BILGI_SUTUNLARI.map((col) => (
    <nav key={col.title} className="sv-footer__col" aria-label={col.title}>
      <h2 className="sv-footer__title">{col.title}</h2>
      <ul>
        {col.links.map((l) => (
          <li key={l.href} className={l.highlight ? "is-last" : undefined}>
            <a
              href={l.href}
              onClick={(e) => go(e, l.href)}
              className={l.highlight ? "is-highlight" : undefined}
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  ));

  const yasal = (
    <ul className="sv-footer__barlinks">
      {ALT_BILGI_YASAL.map((l) => (
        <Fragment key={l.href}>
          <li>
            <a href={l.href} onClick={(e) => go(e, l.href)}>{l.label}</a>
          </li>
          {l.href === "/cerez-politikasi" && onCookiePreferences && (
            <li>
              <button type="button" className="sv-footer__linkbtn" onClick={onCookiePreferences}>
                Çerez tercihleri
              </button>
            </li>
          )}
        </Fragment>
      ))}
    </ul>
  );

  /*
    İki düzen, çünkü sıra farklı: geniş ekranda marka ve iletişim en üstte,
    telefonda en altta. CSS `order` ile çevrilseydi klavye ve ekran okuyucu
    ekranda görünenden başka bir sırayla gezerdi.
  */
  return (
    <footer className="sv-footer">
      {genis ? (
        <div className={kap}>
          <div className="sv-footer__top">
            <div>
              {marka}
              {tanitim}
            </div>
            <div className="sv-footer__contact">
              {ulasim}
              {sosyal}
            </div>
          </div>
          <div className="sv-footer__grid">{sutunlar}</div>
          <div className="sv-footer__bottom">
            {telif}
            {yasal}
          </div>
        </div>
      ) : (
        <>
          <div className={kap}>
            <div className="sv-footer__grid">{sutunlar}</div>
            <div className="sv-footer__contact">
              {sosyal}
              {ulasim}
            </div>
          </div>
          <div className="sv-footer__bar">
            <div className={kap}>{yasal}</div>
          </div>
          <div className={`${kap} sv-footer__legal`}>
            {marka}
            <div>
              {tanitim}
              {telif}
            </div>
          </div>
        </>
      )}
    </footer>
  );
}

/* ---------------- İkonlar (dış bağımlılık yok) ---------------- */
function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
function IconInstagram() {
  return (<Svg><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></Svg>);
}
function IconLinkedin() {
  return (<Svg><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></Svg>);
}
function IconX() {
  return (<Svg><path d="M4 4l11.7 16H20L8.3 4z" /><path d="M4 20l6.8-7.4M20 4l-6.8 7.4" /></Svg>);
}
function IconTiktok() {
  return (<Svg><path d="M9 12a4 4 0 1 0 4 4V3a5 5 0 0 0 5 5" /></Svg>);
}
function IconYoutube() {
  return (<Svg><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3z" /></Svg>);
}
function IconTelegram() {
  return (<Svg><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></Svg>);
}
function IconMail() {
  return (<Svg><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7" /></Svg>);
}
