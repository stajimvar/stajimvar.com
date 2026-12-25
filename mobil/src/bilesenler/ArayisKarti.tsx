import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { Simge } from './Simge';
import {
  arayisGuncelligi,
  arayisiCevir,
  arayisiOnayla,
  gunAyYil,
  PAYLASILAN,
  type ArayisDurumu,
  type ArayisTuru,
} from '../veri/arayis';

/*
  ARAYIŞ ANAHTARLARI — web ArayisKartlari'nın `kompakt` hâli (25 Aralık
  2026): iki eşit hap anahtar, altında rızanın özü tek cümle, tercihler ve
  rıza metninin tamamı "Tercihler ve gizlilik"in arkasında. Başlıksız:
  haplar ne olduğunu kendileri söylüyor.
  Yalnız oturum sahibinin kendi `student_profiles` satırı okunduysa çizilir.

  ANAHTARLAR GERÇEKTEN YAZIYOR: web'le aynı güncelleme (veri/arayis.ts
  başlığındaki RLS ve sütun izni). İyimser çevirme yok — anahtar sunucu
  onaylayana kadar eski hâlinde, "meşgul" durumda kalır; hata olursa eski
  hâl korunur ve sebep yazılır.

  Her zaman görünenler: 30. günde "Hâlâ … arıyor musun?" şeridi
  (arayisi_onayla), 45 gün onaysız kapanma notu, hata ve rızanın özü —
  anahtar rızanın kendisi, öğrenci çevirmeden önce okuyabilmeli.
  Tercihler uygulama içi ekranda (tercihler/[tur].tsx) ve web'deki gibi
  yalnız o arayış açıkken.
*/
export function ArayisKarti({ kullaniciId, ilk }: { kullaniciId: string; ilk: ArayisDurumu }) {
  const [d, setD] = useState(ilk);
  const [bekliyor, setBekliyor] = useState<ArayisTuru | null>(null);
  const [onayBekliyor, setOnayBekliyor] = useState<ArayisTuru | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  /* Kapalı başlar: bölümün az yer kaplaması isteğin kendisi. */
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

  const anahtar = (tur: ArayisTuru) => (
    <Anahtar
      acik={tur === 'staj' ? d.stajArayan : d.isArayan}
      bekliyor={bekliyor === tur}
      baslik={tur === 'staj' ? 'Staj arıyorum' : 'İş arıyorum'}
      degistir={() => void cevir(tur)}
    />
  );

  /* Güncellik sorusu ve otomatik kapanma notu: yalnız gerektiğinde, hapların altında tam genişlikte. */
  const uyarilar = (tur: ArayisTuru) => {
    const staj = tur === 'staj';
    const acik = staj ? d.stajArayan : d.isArayan;
    const g = arayisGuncelligi(acik, staj ? d.stajOnayAt : d.isOnayAt);
    const kapandi = !acik ? (staj ? d.stajOtomatikPasifAt : d.isOtomatikPasifAt) : null;
    const kapanmaGunu = kapandi ? gunAyYil(new Date(kapandi)) : '';
    return (
      <>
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
      </>
    );
  };

  const acikVar = d.stajArayan || d.isArayan;
  return (
    <View style={s.kart} accessibilityLabel="Arayış durumu">
      <View style={s.haplar}>
        {anahtar('staj')}
        {anahtar('is')}
      </View>
      {uyarilar('staj')}
      {uyarilar('is')}
      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}
      <Text style={s.oz}>
        {acikVar ? 'Açık: ' : 'Açarsan '}yalnız StajımVar’ın doğruladığı şirketler seni ilgili listede görür ve sana mesaj atabilir.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: rizaAcik }}
        onPress={() => setRizaAcik((x) => !x)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={({ pressed }) => [s.ayrinti, pressed && s.basili]}
      >
        <Text style={s.ayrintiMetni}>{rizaAcik ? 'Tercihleri gizle' : 'Tercihler ve gizlilik'}</Text>
        <Simge ad={rizaAcik ? 'chevron-up' : 'chevron-down'} boyut={14} renk={renk.vurguKoyu} />
      </Pressable>
      {rizaAcik ? (
        <View style={s.riza}>
          {d.stajArayan ? <TercihBaglantisi tur="staj" /> : null}
          {d.isArayan ? <TercihBaglantisi tur="is" /> : null}
          <Text style={yazi.ikincil}>
            "Staj arıyorum" açıksa staj arayan, "İş arıyorum" açıksa iş arayan öğrenciler listesinde görünürsün.
          </Text>
          <Text style={yazi.ikincil}>
          {acikVar ? 'Şu an' : 'Açarsan'} yalnızca <Text style={s.kalin}>StajımVar'ın doğruladığı şirketler</Text> seni ilgili listede görebilir ve{' '}
          {PAYLASILAN} onlara görünür. Aynı şirketler sana <Text style={s.kalin}>StajımVar üzerinden mesaj</Text> da gönderebilir; mesajları Mesajlar
          kutunda görür, yanıtlamak zorunda kalmadan silebilir ya da göndereni engelleyebilirsin. İstediğin an kapatabilirsin; kapattığın anda
          listeden düşersin ve yeni mesaj almazsın (başlamış bir yazışma sürer, onu engelleyerek bitirebilirsin). Listede güncel kalman için 30 günde
          bir hâlâ arayıp aramadığını sorarız; 45 gün yanıt vermezsen arayışın kendiliğinden kapanır.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/* Uygulama içi tercih ekranına giden satır; 44 dp. */
function TercihBaglantisi({ tur }: { tur: ArayisTuru }) {
  const baslik = tur === 'staj' ? 'Staj tercihleri' : 'İş tercihleri';
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={baslik}
      accessibilityHint="Tercihlerini düzenle"
      onPress={() => router.push(tur === 'staj' ? '/tercihler/staj' : '/tercihler/is')}
      style={({ pressed }) => [s.tercih, pressed && s.basili]}
    >
      <Text style={s.tercihMetni}>{baslik}</Text>
      <Simge ad="chevron-right" boyut={16} renk={renk.vurguKoyu} />
    </Pressable>
  );
}

/*
  Hap anahtar: web'deki gibi hapın tamamı anahtar, rol 'switch'. 36 dp
  görünür, hitSlop ile 44. Platform Switch'i yerine çizim: iki platformda
  aynı görünsün ve meşgulken gösterge rayın yerinde dursun.
*/
function Anahtar(p: { acik: boolean; bekliyor: boolean; baslik: string; degistir: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={p.baslik}
      accessibilityState={{ checked: p.acik, disabled: p.bekliyor, busy: p.bekliyor }}
      disabled={p.bekliyor}
      onPress={p.degistir}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => [s.hap, p.acik && s.hapAcik, (pressed || p.bekliyor) && s.basili]}
    >
      <Text style={[s.hapMetni, p.acik && s.hapMetniAcik]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {p.baslik}
      </Text>
      {p.bekliyor ? (
        <View style={s.yuva}>
          <ActivityIndicator size="small" color={renk.vurgu} />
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
  kart: { gap: bosluk.s },
  /* Eşit iki sütun; büyük yazı ölçeğinde taban sığmayınca alt alta düşer. */
  haplar: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  hap: { flexGrow: 1, flexBasis: 140, minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, paddingHorizontal: bosluk.m },
  hapAcik: { borderColor: '#BEDBFF', backgroundColor: renk.vurguZemin },
  hapMetni: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.metinKoyu },
  hapMetniAcik: { color: '#193CB8' },
  yuva: { width: 36, height: 20, alignItems: 'center', justifyContent: 'center' },
  ray: { borderRadius: kose.tam, backgroundColor: renk.nokta, padding: 2, alignItems: 'flex-start' },
  rayAcik: { backgroundColor: renk.vurgu, alignItems: 'flex-end' },
  top: { width: 16, height: 16, borderRadius: 8, backgroundColor: renk.yuzey },
  oz: { fontSize: 12, lineHeight: 17, color: renk.ikincil },
  tercih: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s },
  tercihMetni: { flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '600', color: renk.vurguKoyu },
  serit: { backgroundColor: renk.vurguZemin, borderRadius: kose.s, padding: bosluk.s, gap: bosluk.xs },
  seritBaslik: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: renk.metin },
  onay: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: kose.m, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.l },
  onayMetni: { color: renk.vurguMetin, fontSize: 14, fontWeight: '700' },
  not: { backgroundColor: renk.zemin, borderRadius: kose.s, padding: bosluk.s },
  /* Görünen yükseklik 28, hitSlop (8 + 8) ile 44 dp dokunma hedefi. */
  ayrinti: { minHeight: 28, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ayrintiMetni: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.vurguKoyu },
  hata: { color: '#B91C1C', fontSize: 14 },
  riza: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.s },
  kalin: { fontWeight: '700', color: renk.metin },
  basili: { opacity: 0.7 },
});
