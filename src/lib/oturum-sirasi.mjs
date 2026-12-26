/**
 * EKRANDAKİ OTURUM = SON OTURUM (26 Aralık 2026)
 *
 * Canlıda iki hesap karıştı: A açıkken B'nin onay bağlantısı açıldı, A'nın
 * geç dönen profil yanıtı B'nin üstüne yazıldı. Ekran A, belirteç B kaldı.
 *
 * Kural yalnız burada. Kimlik değişince sıra numarası ilerliyor; dönen yanıt
 * numarası eskiyse atılıyor. Numara tek başına yetmiyor: öteki sekmenin eski
 * olayı geç de gelebiliyor, o yüzden yayımlamadan önce depodaki oturuma da
 * bakılıyor.
 *
 * `olay` hiçbir şeyi BEKLETMİYOR: auth-js geri çağrıların sözünü bekliyor,
 * içeride supabase çağrısı beklenirse oturum kilidi açılmıyor.
 *
 * @template {{ id: string }} K  oturumdaki kullanıcı
 * @template S  uygulamaya verilen hesap
 * @param {{
 *   oturumKullanicisi: () => Promise<K | null>,
 *   hesabiOku: (kullanici: K) => Promise<S | null>,
 *   yayimla: (hesap: S | null, bilgi: { giris: boolean }) => void,
 * }} bag  `oturumKullanicisi` okuyamazsa FIRLATMALI (oturum yok ≠ okunamadı).
 */
export function oturumSirasi({ oturumKullanicisi, hesabiOku, yayimla }) {
  let sira = 0;
  /** Okunmakta olan kimlik; yoksa null. */
  let okunan = null;
  /** Ekrandaki kimlik; null = misafir. */
  let ekrandaki = null;
  /** Okunan kimlik için giriş olayı da geldi mi (OAuth ad tamamlaması buna bakıyor). */
  let giris = false;
  let kapali = false;

  const yaz = (kimlik, hesap) => {
    const bilgi = { giris };
    okunan = null;
    giris = false;
    /* Hesap satırı yoksa kimlik tutulmuyor: sonraki olay yeniden denesin (OAuth dönüşünde satır az sonra oluşuyor). */
    ekrandaki = hesap ? kimlik : null;
    yayimla(hesap, bilgi);
  };

  const misafir = () => {
    sira += 1;
    giris = false;
    yaz(null, null);
  };

  /** @param {K} kullanici */
  const kimlikGeldi = async (kullanici) => {
    const no = ++sira;
    okunan = kullanici.id;
    let hesap = null;
    try {
      hesap = await hesabiOku(kullanici);
    } catch {
      /* Okunamadı: aşağıda misafir sayılıyor, sonraki olay yeniden deniyor. */
    }
    if (kapali || no !== sira) return;

    let guncel = kullanici;
    try {
      guncel = await oturumKullanicisi();
    } catch {
      /* Depo okunamadı: elde yeni bilgi yok, olayın kimliği geçerli. */
    }
    if (kapali || no !== sira) return;
    if (guncel?.id === kullanici.id) return yaz(kullanici.id, hesap);
    gecis(guncel);
  };

  /** Depodaki oturuma geçer. @param {K | null} guncel */
  const gecis = (guncel) => {
    if (!guncel) return misafir();
    if (guncel.id === okunan) return;
    if (guncel.id === ekrandaki) {
      /* Ekran zaten doğru: yanlış kimlik için süren okuma düşüyor. */
      sira += 1;
      okunan = null;
      return;
    }
    void kimlikGeldi(guncel);
  };

  /** Olay yeni bir şey söylemiyor ya da eski olabilir: sözü depo söylüyor. */
  const depoyaGoreGec = async () => {
    const no = sira;
    let guncel = null;
    try {
      guncel = await oturumKullanicisi();
    } catch {
      /* Okunamadı: eldeki durum kalıyor. */
    }
    if (!kapali && no === sira && guncel) gecis(guncel);
  };

  return {
    /** Sayfa açılışındaki ilk okuma; bu arada bir olay geldiyse söz onun. */
    async baslat() {
      const no = sira;
      let kullanici = null;
      try {
        kullanici = await oturumKullanicisi();
      } catch {
        /* Oturum okunamadı: misafir; istemci toparlanınca olayla geliyor. */
      }
      if (kapali || no !== sira) return;
      gecis(kullanici);
    },

    /** @param {string} ad @param {K | null} kullanici */
    olay(ad, kullanici) {
      if (kapali) return;
      if (ad === 'SIGNED_OUT') {
        misafir();
        /* Eski hesabın çıkış olayı geç geldiyse depoda yeni oturum duruyor. */
        void depoyaGoreGec();
        return;
      }
      /* INITIAL_SESSION okuma hatasında da boş geliyor; hüküm `baslat`ın. */
      if (!kullanici) return;
      if (kullanici.id === ekrandaki) {
        /* Ekrandaki kişinin olayı, B okunurken geldiyse: gerçekten geri mi dönüldü, eski olay mı? */
        if (okunan !== null) void depoyaGoreGec();
        return;
      }
      gecis(kullanici);
      if (ad === 'SIGNED_IN' && okunan === kullanici.id) giris = true;
    },

    /**
     * Güncel oturum bu kişinin mi? Değilse ekran da güncel oturuma geçiyor.
     * Oturum okunamazsa fırlatır: "değil" demek yanlış olurdu.
     * @param {string} kimlik
     */
    async guncelMi(kimlik) {
      const kullanici = await oturumKullanicisi();
      if (kullanici?.id === kimlik) return true;
      if (!kapali) gecis(kullanici);
      return false;
    },

    kapat() {
      kapali = true;
    },
  };
}
