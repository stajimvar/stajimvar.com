import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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

/*
  "NE ARIYORSUN?" (Profil v3–v5) — web'in ArayisKartlari'nın mobil karşılığı.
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
  özeti karttan çıktı; düzenleme ekranının kendisinde zaten görünüyor.
  v5'ten beri ayrı satır değil, arayış satırının içinde "Tercihler ›".

  GÖRÜNÜRLÜK METNİ KATLANIYOR, KALKMIYOR: rıza metni (PAYLASILAN dahil,
  harfi harfine aynı) kartın altındaki küçük "Görünürlük hakkında" bağlantısının
  arkasında; dokununca aynı kartın içinde açılır/kapanır (expanded
  durumu okunur). Önceki sürümde her zaman açıktı ve kartın yarısını
  kaplıyordu.

  KOMPAKT YERLEŞİM (v5, 14 Aralık 2026, kullanıcı: "bu kısmı daha az yer
  kaplayacak şekilde"): v4'teki iki kutu + iki tercih satırı + tam
  genişlik "Görünürlük hakkında" satırı cihazda ~400 dp tutuyordu. Şimdi
  her arayış TEK satır (simge, başlık, açıkken "Tercihler ›", sağda
  anahtar), iki satır ince ayraçla tek grupta; "…listesinde görünürsün"
  cümleleri satırdan çıkıp Görünürlük metninin başına taşındı (anlam
  kaybolmasın; rıza metni ayrı Text, harfi harfine aynı). Hesap (cihazda
  ölçülmedi, iki arayış kapalı, şerit/not yok): üst 12 + başlık 21 + 8 +
  grup (2 × 48 + ayraç + 2 kenar ≈ 99) + 8 + bağlantı 28 + alt 12 ≈ 188 dp.
  360 dp'de satırın esnek alanı: 360 − 2×16 (ekran) − 2×12 (kart) − 2
  (grup kenarı) − 2×12 (satır) − 28 (simge+ara) − 56 (anahtar+ara) ≈
  194 dp; "Staj arıyorum" + "Tercihler ›" buna yaklaşık sığıyor, sığmazsa
  (büyük yazı ölçeği) flexWrap "Tercihler ›"i satırın içinde alta indirir
  — anahtar esnek alanın dışında olduğu için hep sağda kalır.
*/
export function ArayisKarti({ kullaniciId, ilk }: { kullaniciId: string; ilk: ArayisDurumu }) {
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
      <View style={[s.bolum, tur === 'is' && s.ayrac]}>
        <View style={s.satir}>
          <Ionicons name={staj ? 'school-outline' : 'briefcase-outline'} size={20} color={renk.vurgu} />
          <View style={s.satirMetni}>
            {/*
              Başlık dokunulmaz: anahtar rızaya bağlı görünürlüğü açıyor,
              yazıya yanlışlıkla dokunup açılmasın — tek değiştirme noktası
              anahtar. Ekran okuyucu başlığı anahtarın etiketinden alır.
            */}
            <Text style={s.satirBaslik} accessible={false}>
              {staj ? 'Staj arıyorum' : 'İş arıyorum'}
            </Text>
            {/* Web'deki gibi yalnız o arayış açıkken. */}
            {acik ? <TercihBaglantisi tur={tur} /> : null}
          </View>
          <Anahtar acik={acik} bekliyor={bekliyor === tur} baslik={staj ? 'Staj arıyorum' : 'İş arıyorum'} degistir={() => void cevir(tur)} />
        </View>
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
  return (
    <View style={s.kart} accessibilityLabel="Arayış durumu">
      <Text style={yazi.kartBasligi} accessibilityRole="header">
        Ne arıyorsun?
      </Text>
      <View style={s.grup}>
        {bolum('staj')}
        {bolum('is')}
      </View>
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
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        style={({ pressed }) => [s.gorunurluk, pressed && s.basili]}
      >
        <Ionicons name="information-circle-outline" size={16} color={renk.ikincil} />
        <Text style={s.gorunurlukMetni}>Görünürlük hakkında</Text>
        <Ionicons name={rizaAcik ? 'chevron-up' : 'chevron-forward'} size={14} color={renk.ikincil} />
      </Pressable>
      {rizaAcik ? (
        <View style={s.riza}>
          {/* Satırlardan çıkan açıklama; rıza metninin dışında, ayrı Text. */}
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

/*
  Tercih bağlantısı: satırın içinde küçük mavi "Tercihler ›" (uygulama içi
  hedef, chevron AyarSatiri'nin işaret kuralı). Anahtardan ayrı dokunma
  alanı, 44 dp yükseklik; etiket hangi tercihin açıldığını söyler.
*/
function TercihBaglantisi({ tur }: { tur: ArayisTuru }) {
  const baslik = tur === 'staj' ? 'Staj tercihleri' : 'İş tercihleri';
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={baslik}
      accessibilityHint="Tercihlerini düzenle"
      hitSlop={{ left: 4, right: 4 }}
      onPress={() => router.push(tur === 'staj' ? '/tercihler/staj' : '/tercihler/is')}
      style={({ pressed }) => [s.tercih, pressed && s.basili]}
    >
      <Text style={s.tercihMetni}>Tercihler</Text>
      <Ionicons name="chevron-forward" size={14} color={renk.vurgu} />
    </Pressable>
  );
}

/*
  Anahtar yalnız sağdaki ray: rol 'switch', durum checked; 48 × 48 dokunma
  alanı. Platform Switch'i yerine çizim: iki platformda aynı görünsün ve
  meşgulken gösterge anahtarın yerinde dursun.
*/
function Anahtar(p: { acik: boolean; bekliyor: boolean; baslik: string; degistir: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={p.baslik}
      accessibilityState={{ checked: p.acik, disabled: p.bekliyor, busy: p.bekliyor }}
      disabled={p.bekliyor}
      onPress={p.degistir}
      hitSlop={{ left: 8 }}
      style={({ pressed }) => [s.anahtar, (pressed || p.bekliyor) && s.basili]}
    >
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
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, paddingHorizontal: bosluk.m, paddingVertical: bosluk.m, gap: bosluk.s },
  /* İki arayış tek grupta; ayraç ikinci satırın üst kenarı. */
  grup: { borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, overflow: 'hidden' },
  bolum: { paddingHorizontal: bosluk.m },
  ayrac: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: renk.kenar },
  satir: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  /* Esnek alan: sığmazsa "Tercihler ›" aynı satır grubunda alta iner; anahtar bu alanın dışında. */
  satirMetni: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: bosluk.s },
  satirBaslik: { flexShrink: 1, fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.metin, paddingVertical: bosluk.xs },
  tercih: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  /* Vurgu mavisi (#2563EB) beyazda ~5.2:1 — 14 dp yarı kalın için 4.5:1 üstü (renk değerlerinden hesap). */
  tercihMetni: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: renk.vurgu },
  anahtar: { minWidth: 48, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center' },
  yuva: { width: 44, height: 26, alignItems: 'center', justifyContent: 'center' },
  ray: { borderRadius: kose.tam, backgroundColor: '#D1D5DB', padding: 2, alignItems: 'flex-start' },
  rayAcik: { backgroundColor: renk.vurgu, alignItems: 'flex-end' },
  top: { width: 22, height: 22, borderRadius: 11, backgroundColor: renk.yuzey },
  /* Şerit ve not ilgili satırın hemen altında, satırın iç boşluğuyla hizalı. */
  serit: { backgroundColor: renk.vurguZemin, borderRadius: kose.s, padding: bosluk.s, gap: bosluk.xs, marginBottom: bosluk.m },
  seritBaslik: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: renk.metin },
  onay: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', borderRadius: kose.m, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.l },
  onayMetni: { color: renk.vurguMetin, fontSize: 14, fontWeight: '700' },
  not: { backgroundColor: renk.zemin, borderRadius: kose.s, padding: bosluk.s, marginBottom: bosluk.m },
  /* Küçük ikincil bağlantı: görünen yükseklik 28, hitSlop (8 + 8) ile 44 dp dokunma hedefi. */
  gorunurluk: { minHeight: 28, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  /* 13 dp ikincil renk: soluk (#8592A8) beyaz zeminde 4.5:1'in altında kalıyordu (renk değerlerinden hesap). */
  gorunurlukMetni: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: renk.ikincil },
  hata: { color: '#B91C1C', fontSize: 14 },
  riza: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.s },
  kalin: { fontWeight: '700', color: renk.metin },
  basili: { opacity: 0.7 },
});
