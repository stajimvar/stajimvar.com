import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { SITE_ADRESI } from '../veri/ilan-bicimi';
import { WEB_NOTU } from './AyarSatiri';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  "NE ARIYORSUN?" (Profil v3) — web'in ArayisKartlari'nın mobil karşılığı.
  Yalnız öğrenci hesabında çağrılır (web'de de yalnız öğrenci profilinde).

  ANAHTARLAR GERÇEKTEN YAZIYOR: web'le aynı güncelleme (veri/arayis.ts
  başlığındaki RLS ve sütun izni). İyimser çevirme yok — web'deki gibi
  anahtar sunucu onaylayana kadar eski hâlinde, "meşgul" durumda kalır;
  hata olursa eski hâl korunur ve sebep yazılır.

  Web'den aynen alınanlar: 30. günde "Hâlâ … arıyor musun?" şeridi
  (arayisi_onayla), 45 gün onaysız kapanma notu, ve NE PAYLAŞILDIĞI
  metni — anahtar rıza olduğu için açıkken de kapalıyken de yazar.

  TERCİHLER: mobilde tercih formu yok; "Staj tercihlerin" / "İş
  tercihlerin" web'deki gerçek düzenleme yerine (/profil → CV ekranı,
  ArayisKartlari) dış bağlantı. Web'deki gibi yalnız o arayış açıkken.
  Kayıtlı tercih varsa web'in özet satırları (stajOzeti/isOzeti) alt
  açıklamada; yoksa web'in "İsteğe bağlı" etiketi.

  Yerleşim: görseldeki iki yan yana kutu 360 dp'de sığmıyor (kart içi
  ~296 dp; simge + metin + 48 dp anahtar + iç boşluklar), bu yüzden
  anahtarlar alt alta, her biri tam genişlik.
*/
export function ArayisKarti({ kullaniciId, ilk }: { kullaniciId: string; ilk: ArayisDurumu }) {
  const [d, setD] = useState(ilk);
  const [bekliyor, setBekliyor] = useState<ArayisTuru | null>(null);
  const [onayBekliyor, setOnayBekliyor] = useState<ArayisTuru | null>(null);
  const [hata, setHata] = useState<string | null>(null);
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
    const tercihler = staj ? d.stajTercihleri : d.isTercihleri;
    return (
      <View style={s.bolum}>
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
        {acik ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${staj ? 'Staj tercihlerin' : 'İş tercihlerin'}. ${WEB_NOTU}`}
            onPress={() => Linking.openURL(`${SITE_ADRESI}/profil`).catch(() => undefined)}
            style={({ pressed }) => [s.tercih, pressed && s.basili]}
          >
            <View style={s.esnek}>
              <Text style={s.tercihBaslik}>{staj ? 'Staj tercihlerin' : 'İş tercihlerin'}</Text>
              <Text style={yazi.ikincil} numberOfLines={2}>
                {[tercihler.length ? tercihler.join(' · ') : 'İsteğe bağlı', WEB_NOTU].join(' · ')}
              </Text>
            </View>
            <Ionicons name="open-outline" size={20} color={renk.soluk} />
          </Pressable>
        ) : null}
      </View>
    );
  };

  const acikVar = d.stajArayan || d.isArayan;
  return (
    <View style={s.kart} accessibilityLabel="Arayış durumu">
      <Text style={yazi.bolumBasligi} accessibilityRole="header">
        Ne arıyorsun?
      </Text>
      {bolum('staj')}
      {bolum('is')}
      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}
      <Text style={[yazi.ikincil, s.riza]}>
        {acikVar ? 'Şu an' : 'Açarsan'} yalnızca <Text style={s.kalin}>StajımVar'ın doğruladığı şirketler</Text> seni ilgili listede görebilir ve{' '}
        {PAYLASILAN} onlara görünür. Aynı şirketler sana <Text style={s.kalin}>StajımVar üzerinden mesaj</Text> da gönderebilir; mesajları Mesajlar
        kutunda görür, yanıtlamak zorunda kalmadan silebilir ya da göndereni engelleyebilirsin. İstediğin an kapatabilirsin; kapattığın anda
        listeden düşersin ve yeni mesaj almazsın (başlamış bir yazışma sürer, onu engelleyerek bitirebilirsin). Listede güncel kalman için 30 günde
        bir hâlâ arayıp aramadığını sorarız; 45 gün yanıt vermezsen arayışın kendiliğinden kapanır.
      </Text>
    </View>
  );
}

/*
  Web'deki gibi tek dokunuş alanı: metin solda, anahtar sağda; durum
  yalnız anahtarda (rol 'switch', checked). Platform Switch'i yerine çizim:
  iki platformda aynı görünsün ve meşgulken gösterge anahtarın yerinde dursun.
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
      <Ionicons name={p.simge} size={22} color={renk.vurgu} />
      <View style={s.esnek}>
        <Text style={yazi.kartBasligi} numberOfLines={2}>
          {p.baslik}
        </Text>
        <Text style={yazi.ikincil} numberOfLines={2}>
          {p.aciklama}
        </Text>
      </View>
      {p.bekliyor ? (
        <View style={s.yuva}>
          <ActivityIndicator color={renk.vurgu} />
        </View>
      ) : (
        <View style={[s.yuva, s.ray, p.acik && s.rayAcik]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={s.top} />
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  bolum: { gap: bosluk.s },
  anahtar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    borderRadius: kose.m,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.m,
    paddingVertical: bosluk.s,
  },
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
  tercih: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, borderRadius: kose.m, backgroundColor: renk.zemin, paddingHorizontal: bosluk.m, paddingVertical: bosluk.s },
  tercihBaslik: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  hata: { color: '#B91C1C', fontSize: 14 },
  riza: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m },
  kalin: { fontWeight: '700', color: renk.metin },
  basili: { opacity: 0.7 },
});
