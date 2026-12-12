import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { cvDosyaAdi, temelBilgilerEksik } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { cvAdresi, profilOku, type Profil } from '../veri/profil';

/*
  PROFİL KARTI (mobil B4-2): ad, okul, bölüm, sınıf, şehir ve CV durumu.
  Temel bilgiler eksikse web'deki kuralla (temelBilgilerEksik) uyarı ve
  düzenleme bağlantısı. Ekrana her dönüşte yeniden okunur.
*/
export function ProfilKarti({ kullaniciId, eposta }: { kullaniciId: string; eposta: string }) {
  const [profil, setProfil] = useState<Profil | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [cvAciliyor, setCvAciliyor] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let canli = true;
      profilOku(kullaniciId).then(
        (p) => canli && (setProfil(p), setHata(null)),
        (e) => canli && setHata(e instanceof Error ? e.message : 'Profil yüklenemedi.'),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId]),
  );

  const cvAc = async () => {
    if (!profil?.cvYolu || cvAciliyor) return;
    setCvAciliyor(true);
    try {
      await Linking.openURL(await cvAdresi(profil.cvYolu));
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'CV açılamadı.');
    } finally {
      setCvAciliyor(false);
    }
  };

  const eksik = profil ? temelBilgilerEksik({ university: profil.okul, department: profil.bolum, city: profil.sehir }) : false;
  const egitim = profil ? [profil.okul, profil.bolum, profil.sinif].filter(Boolean).join(' · ') : '';

  return (
    <View style={s.kart}>
      <Text style={yazi.ekranBasligi}>{profil?.ad || 'Hesabın'}</Text>
      <Text style={yazi.ikincil}>{eposta}</Text>
      {!profil && !hata ? <ActivityIndicator color={renk.vurgu} style={s.bosluk} /> : null}
      {profil ? (
        <>
          {egitim ? <Text style={[yazi.govde, s.bosluk]}>{egitim}</Text> : null}
          {profil.sehir ? <Text style={yazi.ikincil}>{profil.sehir}</Text> : null}
          {eksik ? (
            <View style={s.uyari}>
              <Text style={yazi.govde}>Başvuru yapabilmek için okulunu, bölümünü ve şehrini ekle.</Text>
            </View>
          ) : null}
          <Pressable accessibilityRole="link" onPress={() => router.push('/profil/temel-bilgiler')} hitSlop={8}>
            <Text style={s.baglanti}>{eksik ? 'Temel bilgileri ekle' : 'Temel bilgileri düzenle'}</Text>
          </Pressable>
          <View style={s.cv}>
            <Text style={yazi.kartBasligi}>CV</Text>
            {profil.cvYolu ? (
              <>
                <Text style={yazi.ikincil} numberOfLines={1}>{cvDosyaAdi(profil.cvYolu)}</Text>
                <Pressable accessibilityRole="button" onPress={cvAc} disabled={cvAciliyor} hitSlop={8}>
                  {cvAciliyor ? <ActivityIndicator color={renk.vurgu} /> : <Text style={s.baglanti}>CV'yi görüntüle</Text>}
                </Pressable>
              </>
            ) : (
              <Text style={yazi.ikincil}>CV yüklenmemiş. CV'ni şimdilik stajimvar.com'dan, aynı hesapla yükleyebilirsin.</Text>
            )}
          </View>
        </>
      ) : null}
      {hata ? <Text style={s.hata}>{hata}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.s },
  bosluk: { marginTop: bosluk.s },
  uyari: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.m },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  cv: { borderTopWidth: 1, borderTopColor: renk.kenar, marginTop: bosluk.s, paddingTop: bosluk.m, gap: bosluk.xs },
  hata: { color: '#B91C1C', fontSize: 14 },
});
