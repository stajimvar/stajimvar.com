import * as Linking from 'expo-linking';
import { router, Stack, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { ProfilFotografi } from '../../src/bilesenler/ProfilParcalari';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import { SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { ogrenciVeIlerleme } from '../../src/veri/profil';
import { profilBasligiOku, type ProfilBasligi } from '../../src/veri/profil-ozeti';

/*
  PROFİLİ DÜZENLE — webin telefon düzenleme görünümü (ProfilDuzenleme,
  25 Aralık 2026): foto ve ad, bölüm satırları, "Profil Tamamlama".
  Tanıtım cümlesi yok: kullanıcı buraya zaten "Profili düzenle" ile geliyor.

  Uygulamanın yazabildiği bölümler (okul/bölüm/şehir, CV, tercihler) kendi
  ekranına gider. Ötekiler yalnız web profilinde yazılabiliyor; ayrı kartta
  ve dış bağlantı simgesiyle duruyorlar ki dokunan nereye gittiğini bilsin.
  Halka yerine çubuk: SVG paketi yok, yüzdeyi göstermeyen bir halka yanıltırdı.
*/
type Veri = { profil: NonNullable<Awaited<ReturnType<typeof ogrenciVeIlerleme>>>; baslik: ProfilBasligi };
type Durum = { durum: 'yukleniyor' } | { durum: 'hata' } | { durum: 'yok' } | ({ durum: 'veri'; kullaniciId: string } & Veri);

const ozetle = (liste: string[], ek = 3) => liste.slice(0, ek).join(', ') + (liste.length > ek ? ` +${liste.length - ek}` : '');

export default function ProfilDuzenleEkrani() {
  const oturum = useOturum();
  const alt = useSafeAreaInsets().bottom;
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [d, setD] = useState<Durum>({ durum: 'yukleniyor' });
  const [deneme, setDeneme] = useState(0);

  /* Alt ekrandan dönünce kaydedilen değer görünsün: her odakta yeniden okunur, eldeki veri ekranda kalır. */
  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
      let canli = true;
      Promise.all([ogrenciVeIlerleme(kullaniciId), profilBasligiOku(kullaniciId)]).then(
        ([profil, baslik]) => canli && setD(profil ? { durum: 'veri', kullaniciId, profil, baslik } : { durum: 'yok' }),
        () => canli && setD((x) => (x.durum === 'veri' && x.kullaniciId === kullaniciId ? x : { durum: 'hata' })),
      );
      return () => {
        canli = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kullaniciId, deneme]),
  );

  let govde;
  if (oturum.durum === 'misafir') {
    govde = <Text style={yazi.govde}>Profilini düzenlemek için giriş yap.</Text>;
  } else if (d.durum === 'hata') {
    govde = (
      <View style={s.orta}>
        <Text style={yazi.govde}>Profil yüklenemedi.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setD({ durum: 'yukleniyor' });
            setDeneme((n) => n + 1);
          }}
          style={({ pressed }) => [s.tekrar, pressed && s.basili]}
        >
          <Text style={s.tekrarMetni}>Tekrar dene</Text>
        </Pressable>
      </View>
    );
  } else if (d.durum === 'yok') {
    govde = <Text style={yazi.govde}>Bu hesapta öğrenci profili yok.</Text>;
  } else if (d.durum !== 'veri' || d.kullaniciId !== kullaniciId) {
    govde = <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />;
  } else {
    const o = d.profil.ogrenci;
    const { oran, adimlar, tamam } = d.profil.ilerleme;
    const ad = o.fullName.trim() || d.baslik.kullaniciAdi || 'Profilin';
    const sehir = o.city?.trim();
    const temel = [o.university.trim(), o.department.trim(), sehir].filter(Boolean).join(' · ');
    const say = (n: number | undefined, tek: string, bos: string) => (n ? `${n} ${tek}` : bos);
    govde = (
      <>
        <View style={s.kart}>
          <View style={s.kimlik}>
            <ProfilFotografi ad={ad} yol={d.baslik.avatarYolu} boyut={64} />
            <View style={s.esnek}>
              <Text style={s.ad} numberOfLines={2}>
                {ad}
              </Text>
              {d.baslik.kullaniciAdi ? (
                <Text style={yazi.ikincil} numberOfLines={1}>
                  @{d.baslik.kullaniciAdi}
                </Text>
              ) : null}
            </View>
          </View>
          <Satir simge="kep" baslik="Okul, bölüm ve şehir" ozet={temel || 'Okulunu, bölümünü ve şehrini ekle'} hedef="/profil/temel-bilgiler" />
          <Satir simge="file-text" baslik="CV" ozet={o.cvPath ? 'CV yüklü' : 'CV yüklenmemiş'} hedef="/profil/cv" />
          <Satir simge="target" baslik="Tercihler" ozet="Staj ve iş tercihlerin" hedef="/calisma-tercihleri" />
        </View>

        {tamam ? null : (
          <View style={s.tamamlama}>
            <View style={s.tamamlamaUst}>
              <Text style={[yazi.kartBasligi, s.esnek]} accessibilityRole="header">
                Profil Tamamlama
              </Text>
              <Text style={s.oran}>%{oran}</Text>
            </View>
            <View style={s.cubuk} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <View style={[s.dolu, { width: `${oran}%` as const }]} />
            </View>
            <View style={s.adimlar}>
              {adimlar.map((a) => (
                <View key={a.anahtar} style={s.adim} accessible accessibilityLabel={`${a.etiket}: ${a.tamam ? 'tamam' : 'eksik'}`}>
                  <Simge ad={a.tamam ? 'check-circle' : 'circle'} boyut={16} renk={a.tamam ? renk.vurgu : renk.soluk} />
                  <Text style={s.adimMetni}>{a.etiket}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={s.kart}>
          <Text style={s.webBasligi} accessibilityRole="header">
            stajimvar.com'da düzenlenenler
          </Text>
          <Satir simge="user" baslik="Kişisel Bilgiler" ozet="Ad soyad, hakkında, telefon, e-posta" />
          <Satir simge="briefcase" baslik="Deneyim" ozet={say(o.experiences?.length, 'deneyim eklendi', 'İsteğe bağlı')} />
          <Satir simge="globe" baslik="Diller" ozet={ozetle((o.languages ?? []).map((l) => l.language).filter(Boolean)) || 'Bildiğin dilleri ekle'} />
          <Satir simge="bar-chart-2" baslik="Yetenekler" ozet={ozetle(o.skills.map((y) => y.name).filter(Boolean)) || 'İsteğe bağlı'} />
          <Satir simge="layers" baslik="Projeler" ozet={say(o.projects.length, 'proje', 'İsteğe bağlı')} />
          <Satir simge="award" baslik="Eğitim ve sertifikalar" ozet="Okulların, eğitimlerin ve belgelerin" />
          <Satir simge="link-2" baslik="Bağlantılar" ozet="LinkedIn, portföy, GitHub" />
          <Satir simge="at-sign" baslik="Sosyal Profil" ozet="Kullanıcı adı, biyografi, fotoğraf ve kapak" />
        </View>
      </>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Profili düzenle')} />
      <ScrollView contentContainerStyle={[s.icerik, { paddingBottom: bosluk.l + alt }]}>{govde}</ScrollView>
    </View>
  );
}

/* Hedefi olan satır uygulama içinde, olmayan web profilinde açılır. */
function Satir({ simge, baslik, ozet, hedef }: { simge: SimgeAdi; baslik: string; ozet: string; hedef?: Href }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${baslik}. ${ozet}${hedef ? '' : ". stajimvar.com'da açılır"}`}
      onPress={() => {
        if (hedef) router.push(hedef);
        /* Tarayıcı açılamazsa sessiz kalır; satır uygulamayı çökertmez. */
        else Linking.openURL(`${SITE_ADRESI}/profil`).catch(() => undefined);
      }}
      style={({ pressed }) => [s.satir, pressed && s.satirBasili]}
    >
      <View style={s.simge}>
        <Simge ad={simge} boyut={20} renk={renk.vurgu} />
      </View>
      <View style={s.esnek}>
        <Text style={s.satirBaslik} numberOfLines={1}>
          {baslik}
        </Text>
        <Text style={yazi.ikincil} numberOfLines={1}>
          {ozet}
        </Text>
      </View>
      <Simge ad={hedef ? 'chevron-right' : 'external-link'} boyut={hedef ? 20 : 16} renk={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.m, gap: bosluk.m },
  orta: { alignItems: 'center', gap: bosluk.m },
  esnek: { flex: 1, minWidth: 0 },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, overflow: 'hidden', paddingBottom: bosluk.s },
  kimlik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.m, marginBottom: bosluk.xs, backgroundImage: `linear-gradient(to bottom, ${renk.vurguKenar}, ${renk.yuzey})` },
  ad: { fontSize: 18, lineHeight: 23, fontWeight: '800', color: renk.metin },
  satir: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingHorizontal: 20, paddingVertical: bosluk.s },
  satirBasili: { backgroundColor: renk.zemin },
  simge: { width: 40, height: 40, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  satirBaslik: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.metin },
  webBasligi: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.ikincil, paddingHorizontal: 20, paddingTop: 14, paddingBottom: bosluk.xs },
  tamamlama: { borderRadius: kose.l, borderWidth: 1, borderColor: renk.vurguKenar, padding: 14, gap: 10, backgroundImage: `linear-gradient(to bottom right, ${renk.vurguZemin}, ${renk.vurguKenar})` },
  tamamlamaUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  oran: { fontSize: 18, lineHeight: 23, fontWeight: '800', color: renk.vurguKoyu },
  cubuk: { height: 6, borderRadius: kose.tam, backgroundColor: renk.yuzey, overflow: 'hidden' },
  dolu: { height: 6, borderRadius: kose.tam, backgroundColor: renk.vurgu },
  /* İki sütun; büyük yazı ölçeğinde taban sığmayınca tek sütuna iner. */
  adimlar: { flexDirection: 'row', flexWrap: 'wrap', columnGap: bosluk.m, rowGap: bosluk.s },
  adim: { flexGrow: 1, flexBasis: 130, flexDirection: 'row', alignItems: 'center', gap: 6 },
  adimMetni: { flex: 1, minWidth: 0, fontSize: 13, lineHeight: 18, color: renk.metinKoyu },
  tekrar: { minHeight: 44, justifyContent: 'center', borderRadius: kose.tam, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.xl },
  tekrarMetni: { color: renk.vurguMetin, fontSize: 14, fontWeight: '700' },
  basili: { opacity: 0.8 },
});
