/**
 * MESAJLAŞMA (mobil B6-4) — web'in src/lib/queries/mesajlasma.ts ince kopyası.
 *
 * Web dosyası tarayıcı istemcisine bağlı, içe alınamıyor. Tipler,
 * dönüştürücüler ve CUMLELER sözlüğü aynı alan adları ve aynı metinlerle;
 * web'deki bir değişiklik buraya da elle taşınmalı.
 *
 * YAZMA YALNIZ RPC'DEN: mesajlar / sohbetler / sohbet_okumalari tablolarına
 * istemcinin yazma yetkisi yok (sunucu 42501 döner); bu dosya da tabloya
 * insert/update/delete göndermiyor. Kim kime yazar, istek sınırı, okundu
 * gizliliği ve davet yetkisi sunucuda; burada ikinci bir kopyası yok.
 *
 * Şikâyet ve engelleme bu aşamada yok (B6-4 kapsamı dışında).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { uygunsuzMetinMi } from '../ortak/ortak';
import { tarihDuzelt } from './bildirim';
import { supabaseAl } from './istemci';
import { hataTuru } from './katalog';

/** Sunucudaki `metin` kısıtının istemci tarafı. */
export const MESAJ_EN_UZUN = 2000;
/** Kabul edilmemiş istekte başlatanın yazabileceği mesaj sayısı (sunucuda 3). */
export const ISTEK_MESAJ_SINIRI = 3;
/** Bir sohbette tek seferde okunan mesaj (web'in SAYFA'sı). */
export const MESAJ_SAYFASI = 50;
export const MESAJ_SECIMI = 'id, sohbet_id, gonderen, metin, created_at, davet_ilan_id, davet_durumu, davet_yanit_at';

export type SohbetDurumu = 'istek' | 'acik';
export type SohbetKutusu = 'gelen' | 'istekler';

export interface SohbetOzeti {
  sohbetId: string;
  karsiId: string;
  karsiKullaniciAdi: string | null;
  karsiGorunenAd: string | null;
  /** Depolama YOLU (sosyal-avatar, özel kova); KarsiGorseli oturumla indiriyor, imzalı adres yok. */
  karsiAvatarYolu: string | null;
  karsiLogoAdresi: string | null;
  karsiResmiMi: boolean;
  durum: SohbetDurumu;
  benBaslattim: boolean;
  sonMesaj: string | null;
  sonMesajBenim: boolean;
  sonMesajAni: string;
  okunmamis: number;
  /** YALNIZ AÇIK sohbette dolu; istekte sunucu vermiyor. */
  karsiOkunduAni: string | null;
}

export type DavetDurumu = 'bekliyor' | 'kabul' | 'red';

export interface Mesaj {
  id: string;
  sohbetId: string;
  gonderen: string;
  metin: string;
  /**
   * Sunucunun damgası OLDUĞU GİBİ: yukarı sayfa `.lt('created_at', …)` bu
   * değerle soruluyor. Milisaniyeye kırpılsaydı aynı milisaniyedeki daha
   * eski mesajlar sayfadan düşerdi. Ekranda ve sıralamada `anDamgasi` ile okunur.
   */
  olusturmaAni: string;
  davetIlanId?: string | null;
  davetDurumu?: DavetDurumu | null;
  davetYanitAni?: string | null;
}

export interface MesajSayaclari {
  okunmamisSohbet: number;
  bekleyenIstek: number;
}

/*
  Postgres damgası mikro saniyeli gelebiliyor; Hermes'in Date'i okuyamayabiliyor
  (bildirim.ts'teki aynı gerekçe). Ekrana ve karşılaştırmaya giden her damga
  bundan geçer; sorguya giden ham kalır.
*/
export const anDamgasi = (s: string | null | undefined): string => tarihDuzelt(String(s ?? ''));

export function sohbetCevir(s: any): SohbetOzeti {
  return {
    sohbetId: s.sohbet_id,
    karsiId: s.karsi_id,
    karsiKullaniciAdi: s.karsi_kullanici_adi ?? null,
    karsiGorunenAd: s.karsi_gorunen_ad ?? null,
    karsiAvatarYolu: s.karsi_avatar_path ?? null,
    karsiLogoAdresi: s.karsi_logo_url ?? null,
    karsiResmiMi: s.karsi_resmi_mi === true,
    durum: s.durum,
    benBaslattim: s.ben_baslattim === true,
    sonMesaj: s.son_mesaj ?? null,
    sonMesajBenim: s.son_mesaj_benim === true,
    sonMesajAni: s.son_mesaj_at,
    okunmamis: Number(s.okunmamis ?? 0),
    karsiOkunduAni: s.karsi_okundu_at ?? null,
  };
}

export function mesajCevir(m: any): Mesaj {
  return {
    id: m.id,
    sohbetId: m.sohbet_id,
    gonderen: m.gonderen,
    metin: m.metin,
    olusturmaAni: m.created_at,
    davetIlanId: m.davet_ilan_id ?? null,
    davetDurumu: m.davet_durumu ?? null,
    davetYanitAni: m.davet_yanit_at ?? null,
  };
}

/** Web'deki SosyalHata'nın karşılığı: cümle + sunucu kodu. */
export class MesajHatasi extends Error {
  kod: string;
  constructor(mesaj: string, kod: string) {
    super(mesaj);
    this.name = 'MesajHatasi';
    this.kod = kod;
  }
}

/* SUNUCU KODLARI → KULLANICI CÜMLESİ (web'le aynı metinler). */
export const CUMLELER: Record<string, string> = {
  'oturum-yok': 'Oturumun kapanmış görünüyor. Yeniden giriş yap.',
  'kendine-mesaj-yok': 'Kendine mesaj gönderemezsin.',
  'mesaj-bos': 'Boş mesaj gönderilemez.',
  'mesaj-cok-uzun': `Mesaj en fazla ${MESAJ_EN_UZUN} karakter olabilir.`,
  'yalniz-ogrenciler': 'Mesajlaşma şimdilik yalnız öğrenciler arasında açık.',
  engel: 'Bu kişiyle mesajlaşamazsın.',
  'profil-gorunmuyor': 'Bu profil şu anda mesaj almıyor.',
  'farkli-alan':
    'Bu kişiye yazmak için aynı ya da yakın alanda olmanız ya da ortak bir kulübünüz olması gerekiyor.',
  'istek-reddedildi': 'Bu kişiye şu anda yeni bir mesaj isteği gönderemezsin.',
  'istek-siniri': 'Bugün çok fazla yeni mesaj isteği gönderdin. Yarın yeniden deneyebilirsin.',
  'istek-bekliyor': `İsteğin kabul edilene kadar en çok ${ISTEK_MESAJ_SINIRI} mesaj gönderebilirsin.`,
  'mesaj-uygunsuz': 'Mesajında uygunsuz bir ifade var. Düzeltip yeniden gönder.',
  'cok-hizli': 'Çok hızlı mesaj gönderiyorsun. Biraz bekleyip yeniden dene.',
  'istek-yok': 'Bu istek artık yok ya da zaten kabul edilmiş.',
  'davet-ilan-yok': 'Bu ilan yayında değil; davet yalnız yayındaki ilanlar için gönderilebilir.',
  'davet-yetki-yok': 'Davet göndermek için doğrulanmış bir şirketin üyesi olmalısın.',
  'davet-zaten-var': 'Bu ilan için bu adaya gönderilmiş ve yanıt bekleyen bir davet zaten var.',
  'davet-yok': 'Bu davet artık yanıt beklemiyor.',
};

type SunucuHatasi = { code?: string; message?: string; details?: string };

/*
  Web'le aynı sıra: önce tanınan kod, sonra 42501 → oturum, sonra genel
  cümle. Tek fark: genel dalda ağ hatası `baglanti` koduyla ayrılıyor; liste
  ekranı "İnternet bağlantısı yok" ile "yüklenemedi"yi ayrı yazıyor.
  Ham sunucu metni ekrana basılmıyor.
*/
export function mesajHatasi(baglam: string, error: SunucuHatasi): MesajHatasi {
  for (const alan of [error?.message, error?.details]) {
    const kod = (alan ?? '').trim();
    if (CUMLELER[kod]) return new MesajHatasi(CUMLELER[kod], kod);
  }
  if (error?.code === '42501') return new MesajHatasi(CUMLELER['oturum-yok'], 'oturum-yok');
  const ag = hataTuru(new Error(error?.message ?? '')) === 'baglanti';
  return new MesajHatasi(`${baglam}. Bağlantını kontrol edip yeniden dene.`, ag ? 'baglanti' : 'sunucu');
}

/** Sohbet listesi: 'gelen' (açık + benim isteklerim) ya da 'istekler'. */
export async function sohbetlerimiGetir(kutu: SohbetKutusu = 'gelen', istemci: SupabaseClient = supabaseAl()): Promise<SohbetOzeti[]> {
  const { data, error } = await istemci.rpc('sohbetlerim', { p_kutu: kutu });
  if (error) throw mesajHatasi('Sohbetler alınamadı', error);
  return ((data ?? []) as unknown[]).map(sohbetCevir);
}

/** Sekme rozeti ve "İstekler (n)". Alınamazsa null: sayı yazılmaz, 0 uydurulmaz. */
export async function mesajSayaclariniGetir(istemci: SupabaseClient = supabaseAl()): Promise<MesajSayaclari | null> {
  const { data, error } = await istemci.rpc('mesaj_sayaclari', {});
  if (error || !Array.isArray(data) || data.length === 0) return null;
  return {
    okunmamisSohbet: Number(data[0].okunmamis_sohbet ?? 0),
    bekleyenIstek: Number(data[0].bekleyen_istek ?? 0),
  };
}

/** Açık bir sohbetin özeti: iki kutuda, sohbet kimliğiyle (web'in ozetGetir'i). Yoksa null. */
export async function sohbetOzetiGetir(sohbetId: string, istemci: SupabaseClient = supabaseAl()): Promise<SohbetOzeti | null> {
  const [gelen, istekler] = await Promise.all([sohbetlerimiGetir('gelen', istemci), sohbetlerimiGetir('istekler', istemci)]);
  return [...gelen, ...istekler].find((x) => x.sohbetId === sohbetId) ?? null;
}

/** Bir sohbetin mesajları, eskiden yeniye; `onceki` verilirse o andan ESKİ sayfa. */
export async function mesajlariGetir(
  sohbetId: string,
  onceki?: string,
  sayfa = MESAJ_SAYFASI,
  istemci: SupabaseClient = supabaseAl(),
): Promise<Mesaj[]> {
  let sorgu = istemci
    .from('mesajlar')
    .select(MESAJ_SECIMI)
    .eq('sohbet_id', sohbetId)
    .order('created_at', { ascending: false })
    .limit(sayfa);
  if (onceki) sorgu = sorgu.lt('created_at', onceki);
  const { data, error } = await sorgu;
  if (error) throw mesajHatasi('Mesajlar alınamadı', error);
  return ((data ?? []) as unknown[]).map(mesajCevir).reverse();
}

/** Bu kişiyle açılmış sohbetin kimliği; yoksa null (web sohbetKimligiGetir). */
export async function sohbetKimligiGetir(karsiId: string, istemci: SupabaseClient = supabaseAl()): Promise<string | null> {
  const { data, error } = await istemci.rpc('sohbet_kimligi', { p_karsi: karsiId });
  if (error) throw mesajHatasi('Sohbet bulunamadı', error);
  return (data as string | null) ?? null;
}

/** Dönen satır EKRANA EKLENECEK OLANIN KENDİSİ; iyimser kopya yok. */
export async function mesajGonder(aliciId: string, metin: string, istemci: SupabaseClient = supabaseAl()): Promise<Mesaj> {
  /* Web'le aynı küfür süzgeci; sunucu aynı kuralla ayrıca reddediyor. */
  if (uygunsuzMetinMi(metin)) throw new MesajHatasi(CUMLELER['mesaj-uygunsuz'], 'mesaj-uygunsuz');
  const { data, error } = await istemci.rpc('mesaj_gonder', { p_alici: aliciId, p_metin: metin });
  if (error) throw mesajHatasi('Mesaj gönderilemedi', error);
  return mesajCevir(Array.isArray(data) ? data[0] : data);
}

export async function istegiKabulEt(sohbetId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.rpc('sohbet_istegini_kabul_et', { p_sohbet: sohbetId });
  if (error) throw mesajHatasi('İstek kabul edilemedi', error);
}

/** İsteği sil — sohbet mesajlarıyla gider; gönderene bildirim gitmez. */
export async function istegiSil(sohbetId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.rpc('sohbet_istegini_sil', { p_sohbet: sohbetId });
  if (error) throw mesajHatasi('İstek silinemedi', error);
}

/** Öğrencinin davete yanıtı; dönen satırla balon güncellenir. */
export async function gorusmeDavetineYanit(mesajId: string, kabul: boolean, istemci: SupabaseClient = supabaseAl()): Promise<Mesaj> {
  const { data, error } = await istemci.rpc('gorusme_davetine_yanit', { p_mesaj: mesajId, p_kabul: kabul });
  if (error) throw mesajHatasi('Yanıt kaydedilemedi', error);
  return mesajCevir(Array.isArray(data) ? data[0] : data);
}

/** Okundu işareti; hata sessiz — rozet bir sonraki okumada düzelir. */
export async function okunduIsaretle(sohbetId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  try {
    await istemci.rpc('sohbet_okundu', { p_sohbet: sohbetId });
  } catch {
    /* sessiz */
  }
}

/*
  KANAL ADI HER ABONELİKTE TEKİL (web'deki gerekçe: realtime-js aynı adla
  ikinci kanalda hata veriyor, biri kapanınca öteki susuyor). Web
  crypto.randomUUID kullanıyor; Hermes'te garantisi yok. Ad gizli bir şey
  değil, yalnız çakışmasın: zaman + sayaç + rastgele ek yetiyor.
*/
let kanalSayaci = 0;
export function tekilAd(): string {
  kanalSayaci += 1;
  return `${Date.now()}-${kanalSayaci}-${Math.random().toString(36).slice(2)}`;
}

/**
 * BİR SOHBETİ DİNLE — yeni mesaj, satır güncellemesi (davet durumu), okuma.
 * Olaylar abonenin RLS'inden geçiyor; süzgeç yalnız trafiği azaltıyor.
 * Dönen fonksiyon kanalı kapatır; ekran sökülünce / odak gidince çağrılmalı.
 */
export function sohbetiDinle(
  sohbetId: string,
  olaylar: {
    mesaj?: (m: Mesaj) => void;
    okuma?: (profilId: string, an: string) => void;
    guncelleme?: (m: Mesaj) => void;
  },
  istemci: SupabaseClient = supabaseAl(),
): () => void {
  const suzgec = `sohbet_id=eq.${sohbetId}`;
  const kanal = istemci
    .channel(`sohbet:${sohbetId}:${tekilAd()}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mesajlar', filter: suzgec }, (yuk: any) =>
      olaylar.mesaj?.(mesajCevir(yuk.new)),
    )
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'mesajlar', filter: suzgec }, (yuk: any) =>
      olaylar.guncelleme?.(mesajCevir(yuk.new)),
    )
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sohbet_okumalari', filter: suzgec }, (yuk: any) => {
      const satir = yuk.new;
      if (satir?.profil_id && satir?.okundu_at) olaylar.okuma?.(satir.profil_id, satir.okundu_at);
    })
    .subscribe();
  return () => {
    void istemci.removeChannel(kanal);
  };
}

/**
 * GELEN KUTUSUNU DİNLE — herhangi bir sohbette yeni mesaj ya da durum
 * değişikliği. Çağıran liste ve sayaçları SUNUCUDAN yeniden okur; olay
 * yükünden sayı hesaplanmaz.
 */
export function gelenKutusunuDinle(degisti: () => void, istemci: SupabaseClient = supabaseAl()): () => void {
  const kanal = istemci
    .channel(`gelen-kutusu:${tekilAd()}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mesajlar' }, () => degisti())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sohbetler' }, () => degisti())
    .subscribe();
  return () => {
    void istemci.removeChannel(kanal);
  };
}

/*
  UYGULAMA ÖN PLANDA MI: arka plandayken Realtime kanalı açık kalmasın
  (istemci.ts'teki token yenilemesiyle aynı AppState düzeni). Yalnız
  'background' kapatıyor: iOS'ta bildirim merkezi açılınca kısa süren
  'inactive' her seferinde kanalı yıkıp kurmasın. Ön plana dönüşte ekran
  sunucudan yeniden okur; arada kaçan olay o okumayla kapanır.
*/
export function useOnPlanda(): boolean {
  const [onde, setOnde] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const abonelik = AppState.addEventListener('change', (d) => setOnde(d !== 'background'));
    return () => abonelik.remove();
  }, []);
  return onde;
}

/** Rozet metni: 0 ya da bilinmiyorsa null (çizilmez), 99'dan sonra "99+". */
export function rozetMetni(sayi: number | null | undefined): string | null {
  if (!sayi || sayi <= 0) return null;
  return sayi > 99 ? '99+' : String(sayi);
}

/** Karşı tarafın adı: görünen ad, yoksa @kullanıcı adı, o da yoksa null (web'deki sıra). */
export function karsiAdi(x: { karsiGorunenAd: string | null; karsiKullaniciAdi: string | null }): string | null {
  return x.karsiGorunenAd ?? (x.karsiKullaniciAdi ? `@${x.karsiKullaniciAdi}` : null);
}
