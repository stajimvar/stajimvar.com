import { ayniKokenAdresi } from '../lib/ayni-koken.mjs';
import * as React from 'react';
import { fetchPublishedListingsCatalog, type PublishedListingsCatalogPage } from '../lib/queries';
import { ilkKatalogOku } from '../lib/ilk-katalog';
import { yurtdisiKataloguOku, yurtdisiUlkeleri } from '../lib/yurtdisi-katalogu.mjs';
import type { InternshipListing } from '../types';
import { normalizeCountryCode, readCountryQuery, resolveListingCountry, writeCountryQuery } from '../lib/global-preferences.mjs';

const STORAGE_KEY='stajimvar_listing_country_v1';

/** Adres Yurtdışı görünümünü mü söylüyor (`?bolge=yurtdisi`). */
export const yurtdisiAdreste=()=>new URLSearchParams(window.location.search).get('bolge')==='yurtdisi';

export type YurtdisiKatalogu={durum:'bekliyor'|'hazir'|'hata';ilanlar:InternshipListing[]};
/*
  YURTDIŞI LİSTESİ OTURUM BELLEĞİNDE: ikinci dönüş anında, tazeleme arkada.
  Veri herkese açık katalog; hesapla ilgisi yok, o yüzden sahibe bağlı
  `oturum-bellegi` değil düz modül değişkeni (misafirde de çalışıyor).
*/
const TAZE_MS=5*60_000;
let yurtdisiBellegi:{ilanlar:InternshipListing[];an:number}|null=null;

export function useGlobalListingPreferences(accountCountries: string[] = []) {
  const initial=()=>resolveListingCountry({
    /* `?bolge=yurtdisi` ülkesiz paylaşılırsa kayıtlı ülke (çoğunlukla TR) listeyi boş bırakırdı. */
    urlCountry:readCountryQuery(window.location.search)??(yurtdisiAdreste()?'all':null),
    browserCountry:window.localStorage.getItem(STORAGE_KEY),
    accountCountries,
    locale:navigator.language,
    cloudflareCountry:null,
  });
  const [country,setCountryState]=React.useState(initial);
  /*
    AÇILIŞ TOHUMU: İLK EKRAN AĞI BEKLEMİYOR.

    Sayfa `loading` ile açılıp RPC dönene kadar iskelet gösteriyordu.
    Oysa aynı veri HTML'in içinde geliyor (bkz. lib/ilk-katalog.ts):
    ön render hattı onu zaten okumuş durumda. Tohum ziyaretçinin
    ülkesiyle eşleşiyorsa ilk çizimde ilanlar ekranda oluyor.

    Tohum yine de TAZE DEĞİL — HTML önbellekten gelmiş olabilir. Bu
    yüzden aşağıdaki `load` etkisi kaldırılmadı: sayfa açılır açılmaz
    gerçek çağrı yapılıyor ve sonuç yerine geçiyor. Fark: bu bekleme
    artık ekranın arkasında.
  */
  const tohum=React.useRef<PublishedListingsCatalogPage|null>(null);
  if(tohum.current===null)tohum.current=ilkKatalogOku(country);
  const [page,setPage]=React.useState<PublishedListingsCatalogPage|null>(tohum.current);
  const [phase,setPhase]=React.useState<'loading'|'ready'|'error'>(tohum.current?'ready':'loading');
  /* Ekrandaki sayfa HANGİ ülkeye ait; sayfa yoksa `null`. */
  const sayfaUlkesi=React.useRef<string|null>(tohum.current?country:null);
  const [error,setError]=React.useState<string|null>(null);
  const requestVersion=React.useRef(0);
  /* Devam sayfası okunamadı: liste "aranıyor"da asılı kalmasın, görünüm yeniden denetsin. */
  const [devamHatasi,setDevamHatasi]=React.useState(false);
  /*
    SON OKUNAN SAYFA, ülkesi ne olursa olsun. Yurtdışı'na geçerken görünüm
    bununla ayakta kalıyor: ülke dağılımı (`facets.countries`) sunucuda
    ülke süzgecinden önce sayıldığı için her sayfada aynı ve sayı hemen kesin.
  */
  const sonSayfa=React.useRef<{sayfa:PublishedListingsCatalogPage;an:number}|null>(tohum.current?{sayfa:tohum.current,an:0}:null);
  const [yurtdisi,setYurtdisi]=React.useState<YurtdisiKatalogu>(()=>yurtdisiBellegi?{durum:'hazir',ilanlar:yurtdisiBellegi.ilanlar}:{durum:'bekliyor',ilanlar:[]});
  const yurtdisiOkunuyor=React.useRef(false);
  /* Ülke `all` olurken katalog ile Yurtdışı aynı anda ilk sayfayı isteyebiliyor: tek istek. */
  const tumIstegi=React.useRef<Promise<PublishedListingsCatalogPage>|null>(null);
  const ilkSayfayiGetir=React.useCallback((selected:string)=>{
    if(selected!=='all')return fetchPublishedListingsCatalog(selected);
    tumIstegi.current??=fetchPublishedListingsCatalog('all').finally(()=>{tumIstegi.current=null;});
    return tumIstegi.current;
  },[]);
  const yurtdisiOku=React.useCallback(async()=>{
    /* Tek istek takımı: hem görünüm hem katalog yüklemesi çağırıyor, yanıtlar yarışmıyor. */
    if(yurtdisiOkunuyor.current)return;
    if(yurtdisiBellegi&&Date.now()-yurtdisiBellegi.an<TAZE_MS)return;
    yurtdisiOkunuyor.current=true;
    if(!yurtdisiBellegi)setYurtdisi({durum:'bekliyor',ilanlar:[]});
    try{
      let kaynak=sonSayfa.current;
      /*
        Dağılım ile ilanlar aynı anlık görüntüden okunuyor. Elde sayfa yoksa
        ya da eskiyse (açılış tohumu HTML önbelleğinden gelebilir) önce taze
        bir sayfa: eski dağılımda yeni bir ülke eksik olurdu.
      */
      if(!kaynak||Date.now()-kaynak.an>TAZE_MS){
        kaynak={sayfa:await ilkSayfayiGetir('all'),an:Date.now()};
        sonSayfa.current=kaynak;
      }
      const ilanlar=await yurtdisiKataloguOku({
        ulkeler:yurtdisiUlkeleri(kaynak.sayfa.facets.countries),
        snapshot:kaynak.sayfa.snapshot,
        sayfaGetir:(ulke,imlec,an)=>fetchPublishedListingsCatalog(ulke,imlec,an),
      });
      yurtdisiBellegi={ilanlar,an:Date.now()};
      setYurtdisi({durum:'hazir',ilanlar});
    }catch{
      /* Arkadaki tazeleme düştüyse eldeki liste kalıyor; hiç liste yoksa hata yazılıyor. */
      if(!yurtdisiBellegi)setYurtdisi({durum:'hata',ilanlar:[]});
    }finally{
      yurtdisiOkunuyor.current=false;
    }
  },[ilkSayfayiGetir]);

  const load=React.useCallback(async(selected:string)=>{
    const version=++requestVersion.current;
    /*
      AYNI ÜLKEYİ TAZELERKEN ekran iskelete DÜŞMÜYOR.

      Tohumla açılan sayfa arka plan tazelemesi sırasında iskelete
      dönseydi, ziyaretçi ilanları görüp hemen kaybederdi — sıçramanın
      ta kendisi.

      BAŞKA BİR ÜLKEYE geçildiğinde ise ekrandaki liste siliniyor:
      Almanya seçilmişken Türkiye ilanlarını göstermeye devam etmek
      yanlış listeyi göstermek olurdu. O durumda eski davranış aynen
      sürüyor.
    */
    if(sayfaUlkesi.current!==selected){ setPage(null); sayfaUlkesi.current=null; setPhase('loading'); }
    setError(null);
    setDevamHatasi(false);
    try {
      const result=await ilkSayfayiGetir(selected);
      if(version!==requestVersion.current)return;
      sonSayfa.current={sayfa:result,an:Date.now()};
      setPage(result); sayfaUlkesi.current=selected; setPhase('ready');
      /* Yurtdışı adresiyle doğrudan açılışta ülkeler görünümün parçası inmeden istenmeye başlıyor. */
      if(selected==='all'&&yurtdisiAdreste())void yurtdisiOku();
    }
    catch(e){
      if(version!==requestVersion.current)return;
      setError(e instanceof Error?e.message:'İlanlar yüklenemedi');
      /*
        Tazeleme başarısızsa ekrandaki tohum sayfası KALIYOR. Eldeki
        gerçek ilanları silip hata ekranı çizmek, kullanıcıya elimizde
        olan bilgiyi vermemek olurdu. Hiç sayfa yoksa hata durumu
        eskisi gibi çiziliyor.
      */
      if(sayfaUlkesi.current===null)setPhase('error');
    }
  },[ilkSayfayiGetir,yurtdisiOku]);

  React.useEffect(()=>{ void load(country); },[country,load]);
  /* Ziyaretçi ülkesi (Cloudflare) artık varsayılanı değiştirmiyor: ilk ziyaret Türkiye. */
  React.useEffect(()=>{
    if(readCountryQuery(window.location.search)||window.localStorage.getItem(STORAGE_KEY)||!accountCountries.length)return;
    setCountryState(initial());
  },[accountCountries.join('|')]);
  React.useEffect(()=>{
    const onPop=()=>setCountryState(initial());
    window.addEventListener('popstate',onPop);
    return()=>window.removeEventListener('popstate',onPop);
  },[accountCountries.join('|')]);

  /*
    `degistir`: yeni bir geçmiş kaydı açmadan. Sayfa geçişiyle birlikte
    ülke de değişiyorsa iki kayıt oluşuyor ve geri tuşu gelinen sayfaya
    değil aradaki kayda düşüyordu (Profil > Kaydedilenler, ölçüldü).
    `yurtdisi`: bölge ile ülke AYNI kayda yazılıyor; ayrı yazılınca geri
    tuşu önceki ülkeyi yanlış bölgeyle açıyordu.
  */
  const setCountry=(value:string,secenek?:{degistir?:boolean;yurtdisi?:boolean})=>{
    const selected=value==='all'||value==='remote'?value:normalizeCountryCode(value);
    if(!selected)return;
    window.localStorage.setItem(STORAGE_KEY,selected);
    const sorgu=new URLSearchParams(window.location.search);
    if(secenek?.yurtdisi===true)sorgu.set('bolge','yurtdisi');
    if(secenek?.yurtdisi===false)sorgu.delete('bolge');
    const adres=ayniKokenAdresi(writeCountryQuery(window.location.pathname,sorgu.size?`?${sorgu}`:'',selected));
    if(secenek?.degistir)window.history.replaceState(window.history.state,'',adres);
    else window.history.pushState({},'',adres);
    setCountryState(selected);
  };
  const loadMore=async()=>{
    if(!page?.hasMore||!page.nextCursor)return;
    const selectedCountry=country;
    const version=requestVersion.current;
    setDevamHatasi(false);
    try{
      const next=await fetchPublishedListingsCatalog(selectedCountry,page.nextCursor,page.snapshot);
      if(version!==requestVersion.current||selectedCountry!==country)return;
      setPage(current=>current?{...next,listings:[...current.listings,...next.listings]}:next);
    }catch(e){
      if(version!==requestVersion.current)return;
      setError(e instanceof Error?e.message:'Daha fazla ilan yüklenemedi');
      setDevamHatasi(true);
    }
  };
  /*
    Ülke değiştiği ilk çizimde ekrandaki sayfa hâlâ ESKİ ülkenin (etki
    çizimden sonra koşuyor). O tek karede Türkiye sayfası "bütün katalog"
    sanılıp "0 ilan, açık ilan yok" çıkıyordu (1440'ta ölçüldü).
  */
  const guncelSayfa=page!==null&&sayfaUlkesi.current===country?page:null;
  return {country,setCountry,phase:phase==='ready'&&!guncelSayfa?'loading' as const:phase,error,page:guncelSayfa,sonSayfa:sonSayfa.current?.sayfa??null,yurtdisi,yurtdisiOku,loadMore,devamHatasi,retry:()=>load(country)};
}
