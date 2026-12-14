import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import {
  arayisGuncelligi,
  arayisiCevir,
  arayisiOnayla,
  gunAyYil,
  PAYLASILAN,
  type ArayisDurumu,
  type ArayisTuru,
} from '../veri/arayis';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  "NE ARIYORSUN?" (Profil v3/v4) — web'in ArayisKartlari'nın mobil karşılığı.
  Rolle değil veriyle çağrılır (v4, 14 Aralık 2026): Profil sekmesi kartı
  yalnız oturum sahibinin kendi `student_profiles` satırı okunduysa çizer
  — yönetici hesabında da; satırı olmayan şirket hesabında çizilmez.

  ANAHTARLAR GERÇEKTEN YAZIYOR: web'le aynı güncelleme (veri/arayis.ts
  başlığındaki RLS ve sütun izni). İyimser çevirme yok — web'deki gibi
  anahtar sunucu onaylayana kadar eski hâlinde, "meşgul" durumda kalır;
  hata olursa eski hâl korunur ve sebep yazılır.

  Web'den aynen alınanlar: 30. günde "Hâlâ … arıyor musun?" şeridi
  (arayisi_onayla), 45 gün onaysız kapanma notu, ve NE PAYLAŞILDIĞI
  metni — anahtar rıza olduğu için açıkken de kapalıyken de yazar.

  TERCİHLER (14 Aralık 2026, kullanıcı isteği: "siteye yönlendirilmeden
  … profil kısmında çok yer kaplamasın"): "Staj tercihleri" / "İş
  tercihleri" artık uygulama içi ekrana gidiyor (tercihler/[tur].tsx,
  web'le aynı sütunlar); dış bağlantı ve "stajimvar.com'da açılır" notu
  kalktı. Web'deki gibi yalnız o arayış açıkken. Kayıtlı tercihlerin
  özeti karttan çıktı — satır tek başlık + "Tercihlerini düzenle"; özet
  düzenleme ekranının kendisinde zaten görünüyor.

  GÖRÜNÜRLÜK METNİ KATLANIYOR, KALKMIYOR: rıza metni (PAYLASILAN dahil,
  harfi harfine aynı) kartın en altındaki "Görünürlük hakkında" satırının
  arkasında; dokununca aynı kartın içinde açılır/kapanır (expanded
  durumu okunur). Önceki sürümde her zaman açıktı ve kartın yarısını
  kaplıyordu.

  YERLEŞİM (v4): görseldeki gibi iki sütun yan yana — her sütunda kutu
  (simge ve anahtar üstte, başlık ve kısa açıklama altta); tercih
  satırları 14 Aralık'tan beri sütunların ALTINDA, tam genişlik. v3'te simge + metin + anahtar TEK satırdaydı ve 360
  dp'de iki sütuna sığmıyordu; simge ile anahtar üst satıra alınınca
  metin sütunun tam genişliğini kullanıyor. Hesap (cihazda ölçülmedi):
  360 dp'de kart içi 360 − 2×16 − 2×16 − 2 = 294 dp → sütun (294 − 8) / 2
  = 143 dp; en az sütun EN_AZ_SUTUN × yazı ölçeği. İkisi sığmazsa
  (büyük yazı tipi, dar ekran) flexWrap ikinci sütunu alta indirir ve
  sütunlar tam genişliğe uzar — sabit bir kırılma noktası yok.
*/
const EN_AZ_SUTUN = 136;

export function ArayisKarti({ kullaniciId, ilk }: { kullaniciId: string; ilk: ArayisDurumu }) {
  const { fontScale } = useWindowDimensions();
  const sutunTabani = Math.ceil(EN_AZ_SUTUN * Math.max(fontScale, 1));
  const [d, setD] = useState(ilk);
  const [bekliyor, setBekliyor] = useState<ArayisTuru | null>(null);
  const [onayBekliyor, setOnayBekliyor] = useState<ArayisTuru | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  /* Görünürlük metni kapalı başlar: kartın yer kaplamaması isteğin kendisi. */
  const [rizaAcik, setRizaAcik] = useState(false);
  /* Ekrana dönüşte profil yeniden okununca sunucunun son hâli geçerli. */
  useEffect(() => setD(ilk), [ilk]);

  const cevir = async (hangi: ArayisTuru) => {
    if (bekliyor) return;
    setBekliyor(hangi);
    setHata(null);
    const sonuc = await arayisiCevir(kullaniciId, d, hangi);
    setD(sonuc.durum);
    setHata(sonuc.hata);
    setBekliyor(null);
  };

  const onayla = async (tur: ArayisTuru) => {
    if (onayBekliyor) return;
    setOnayBekliyor(tur);
    setHata(null);
    try {
      const an = await arayisiOnayla(tur);
      setD((x) => (tur === 'staj' ? { ...x, stajOnayAt: an } : { ...x, isOnayAt: an }));
    } catch {
      setHata('Onay kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setOnayBekliyor(null);
    }
  };

  const bolum = (tur: ArayisTuru) => {
    const staj = tur === 'staj';
    const acik = staj ? d.stajArayan : d.isArayan;
    const g = arayisGuncelligi(acik, staj ? d.stajOnayAt : d.isOnayAt);
    const kapandi = !acik ? (staj ? d.stajOtomatikPasifAt : d.isOtomatikPasifAt) : null;
    const kapanmaGunu = kapandi ? gunAyYil(new Date(kapandi)) : '';
    return (
      <View style={[s.bolum, { flexBasis: sutunTabani }]}>
        <Anahtar
          acik={acik}
          bekliyor={bekliyor === tur}
          baslik={staj ? 'Staj arıyorum' : 'İş arıyorum'}
          aciklama={staj ? 'Staj arayan öğrenciler listesinde görünürsün.' : 'İş arayan öğrenciler listesinde görünürsün.'}
          simge={staj ? 'school-outline' : 'briefcase-outline'}
          degistir={() => void cevir(tur)}
        />
        {acik && g.durum === 'soru' ? (
          <View style={s.serit} accessibilityLiveRegion="polite">
            <Text style={s.seritBaslik}>{staj ? 'Hâlâ staj arıyor musun?' : 'Hâlâ iş arıyor musun?'}</Text>
            <Text style={yazi.ikincil}>
              {g.sonGun ? `${gunAyYil(g.sonGun)} tarihine kadar onaylamazsan listeden çıkarılırsın.` : 'Onaylamazsan bir süre sonra listeden çıkarılırsın.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: onayBekliyor === tur, busy: onayBekliyor === tur }}
              disabled={onayBekliyor === tur}
              onPress={() => void onayla(tur)}
              style={({ pressed }) => [s.onay, (pressed || onayBekliyor === tur) && s.basili]}
            >
              {onayBekliyor === tur ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.onayMetni}>Evet, hâlâ arıyorum</Text>}
            </Pressable>
          </View>
        ) : null}
        {kapanmaGunu ? (
          <Text style={[yazi.ikincil, s.not]}>
            {staj ? 'Staj' : 'İş'} arayışın 45 gün onaylanmadığı için {kapanmaGunu} tarihinde kapatıldı. Hâlâ arıyorsan yeniden açabilirsin.
          </Text>
        ) : null}
      </View>
    );
  };

  const acikVar = d.stajArayan || d.isArayan;
  const tercihSatirlari = (['staj', 'is'] as const).filter((x) => (x === 'staj' ? d.stajArayan : d.isArayan));
  return (
    <View style={s.kart} accessibilityLabel="Arayış durumu">
      <Text style={yazi.bolumBasligi} accessibilityRole="header">
        Ne arıyorsun?
      </Text>
      <View style={s.sutunlar}>
        {bolum('staj')}
        {bolum('is')}
      </View>
      {tercihSatirlari.length ? (
        <View style={s.tercihler}>
          {tercihSatirlari.map((tur, i) => (
            <TercihSatiri key={tur} tur={tur} ayrac={i > 0} />
          ))}
        </View>
      ) : null}
      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Görünürlük hakkında"
        accessibilityHint={rizaAcik ? 'Açıklamayı gizler' : 'Kimlerin seni görebileceğini açıklar'}
        accessibilityState={{ expanded: rizaAcik }}
        onPress={() => setRizaAcik((x) => !x)}
        style={({ pressed }) => [s.gorunurluk, pressed && s.basili]}
      >
        <Ionicons name="information-circle-outline" size={20} color={renk.ikincil} />
        <Text style={s.gorunurlukMetni}>Görünürlük hakkında</Text>
        <Ionicons name={rizaAcik ? 'chevron-up' : 'chevron-forward'} size={18} color={renk.soluk} />
      </Pressable>
      {rizaAcik ? (
        <Text style={[yazi.ikincil, s.riza]}>
          {acikVar ? 'Şu an' : 'Açarsan'} yalnızca <Text style={s.kalin}>StajımVar'ın doğruladığı şirketler</Text> seni ilgili listede görebilir ve{' '}
          {PAYLASILAN} onlara görünür. Aynı şirketler sana <Text style={s.kalin}>StajımVar üzerinden mesaj</Text> da gönderebilir; mesajları Mesajlar
          kutunda görür, yanıtlamak zorunda kalmadan silebilir ya da göndereni engelleyebilirsin. İstediğin an kapatabilirsin; kapattığın anda
          listeden düşersin ve yeni mesaj almazsın (başlamış bir yazışma sürer, onu engelleyerek bitirebilirsin). Listede güncel kalman için 30 günde
          bir hâlâ arayıp aramadığını sorarız; 45 gün yanıt vermezsen arayışın kendiliğinden kapanır.
        </Text>
      ) : null}
    </View>
  );
}

/*
  Tercih satırı: tek satır başlık + "Tercihlerini düzenle", sağda chevron
  (uygulama içi hedef — AyarSatiri'nin işaret kuralı). 44 dp'den yüksek.
*/
function TercihSatiri({ tur, ayrac }: { tur: ArayisTuru; ayrac: boolean }) {
  const baslik = tur === 'staj' ? 'Staj tercihleri' : 'İş tercihleri';
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${baslik}. Tercihlerini düzenle`}
      onPress={() => router.push(tur === 'staj' ? '/tercihler/staj' : '/tercihler/is')}
      style={({ pressed }) => [s.tercih, ayrac && s.tercihAyrac, pressed && s.basiliZemin]}
    >
      <Ionicons name={tur === 'staj' ? 'school-outline' : 'briefcase-outline'} size={20} color={renk.vurgu} />
      <View style={s.esnek}>
        <Text style={s.tercihBaslik} numberOfLines={1}>
          {baslik}
        </Text>
        <Text style={s.kucukMetin} numberOfLines={1}>
          Tercihlerini düzenle
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={renk.soluk} />
    </Pressable>
  );
}

/*
  Web'deki gibi tek dokunuş alanı (kutunun tamamı, 44 dp'den yüksek):
  üstte simge solda ve anahtar sağda, altında başlık ve kısa açıklama;
  durum yalnız anahtarda (rol 'switch', checked). Platform Switch'i yerine
  çizim: iki platformda aynı görünsün ve meşgulken gösterge anahtarın
  yerinde dursun.
*/
function Anahtar(p: { acik: boolean; bekliyor: boolean; baslik: string; aciklama: string; simge: SimgeAdi; degistir: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={p.baslik}
      accessibilityHint={p.aciklama}
      accessibilityState={{ checked: p.acik, disabled: p.bekliyor, busy: p.bekliyor }}
      disabled={p.bekliyor}
      onPress={p.degistir}
      style={({ pressed }) => [s.anahtar, (pressed || p.bekliyor) && s.basili]}
    >
      <View style={s.anahtarUst}>
        <Ionicons name={p.simge} size={22} color={renk.vurgu} />
        {p.bekliyor ? (
          <View style={s.yuva}>
            <ActivityIndicator color={renk.vurgu} />
          </View>
        ) : (
          <View style={[s.yuva, s.ray, p.acik && s.rayAcik]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={s.top} />
          </View>
        )}
      </View>
      <Text style={s.anahtarBaslik} numberOfLines={2}>
        {p.baslik}
      </Text>
      <Text style={s.kucukMetin} numberOfLines={3}>
        {p.aciklama}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  sutunlar: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  bolum: { flexGrow: 1, flexShrink: 1, minWidth: 0, gap: bosluk.s },
  anahtar: {
    minHeight: 56,
    gap: bosluk.xs,
    borderRadius: kose.m,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.m,
    paddingVertical: bosluk.m,
  },
  anahtarUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  anahtarBaslik: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  /* 13 dp ikincil renk: soluk (#8592A8) beyaz zeminde 4.5:1'in altında kalıyordu (renk değerlerinden hesap). */
  kucukMetin: { fontSize: 13, lineHeight: 17, color: renk.ikincil },
  esnek: { flex: 1, minWidth: 0 },
  yuva: { width: 48, height: 28, alignItems: 'center', justifyContent: 'center' },
  ray: { borderRadius: kose.tam, backgroundColor: '#D1D5DB', padding: 2, alignItems: 'flex-start' },
  rayAcik: { backgroundColor: renk.vurgu, alignItems: 'flex-end' },
  top: { width: 24, height: 24, borderRadius: 12, backgroundColor: renk.yuzey },
  serit: { backgroundColor: renk.vurguZemin, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.xs },
  seritBaslik: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  onay: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: kose.m, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.l, marginTop: bosluk.xs },
  onayMetni: { color: renk.vurguMetin, fontSize: 14, fontWeight: '700' },
  not: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m },
  tercihler: { borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, overflow: 'hidden' },
  tercih: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: bosluk.s, paddingHorizontal: bosluk.m, paddingVertical: bosluk.s },
  tercihAyrac: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: renk.kenar },
  tercihBaslik: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  /* Katlanır satır: 44 dp dokunma hedefi, kartın alt kenarına yaslı. */
  gorunurluk: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.s, marginTop: -bosluk.xs },
  gorunurlukMetni: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 19, fontWeight: '600', color: renk.ikincil },
  hata: { color: '#B91C1C', fontSize: 14 },
  riza: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m },
  kalin: { fontWeight: '700', color: renk.metin },
  basili: { opacity: 0.7 },
  basiliZemin: { backgroundColor: renk.zemin },
});
