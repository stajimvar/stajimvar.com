import * as DocumentPicker from 'expo-document-picker';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { cvDosyaAdi, temelBilgilerEksik } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { cvAdresi, cvSil, cvYukle, profilOku, type Profil } from '../veri/profil';

/*
  PROFİL KARTI (mobil B4-2): ad, okul, bölüm, sınıf, şehir ve CV durumu.
  Temel bilgiler eksikse web'deki kuralla (temelBilgilerEksik) uyarı ve
  düzenleme bağlantısı. Ekrana her dönüşte yeniden okunur.
  CV (B4-4c): PDF seç → yükle/değiştir; silmeden önce onay sorulur.
*/
export function ProfilKarti({ kullaniciId, eposta }: { kullaniciId: string; eposta: string }) {
  const [profil, setProfil] = useState<Profil | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [cvAciliyor, setCvAciliyor] = useState(false);
  const [cvIslem, setCvIslem] = useState<'yukleniyor' | 'siliniyor' | null>(null);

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

  const cvSec = async () => {
    if (!profil || cvIslem) return;
    const secim = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
    if (secim.canceled || !secim.assets?.[0]) return;
    setHata(null);
    setCvIslem('yukleniyor');
    try {
      const yol = await cvYukle(kullaniciId, secim.assets[0], profil.cvYolu);
      setProfil((p) => (p ? { ...p, cvYolu: yol } : p));
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'CV yüklenemedi.');
    } finally {
      setCvIslem(null);
    }
  };

  const cvKaldir = () => {
    const yol = profil?.cvYolu;
    if (!yol || cvIslem) return;
    Alert.alert("CV'yi sil", "Profilindeki CV silinecek. Önceki başvurularına eklenen kopyalar değişmez.", [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          setHata(null);
          setCvIslem('siliniyor');
          try {
            await cvSil(yol);
            setProfil((p) => (p ? { ...p, cvYolu: null } : p));
          } catch (e) {
            setHata(e instanceof Error ? e.message : 'CV silinemedi.');
          } finally {
            setCvIslem(null);
          }
        },
      },
    ]);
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
            {cvIslem ? (
              <View style={s.satir}>
                <ActivityIndicator color={renk.vurgu} />
                <Text style={yazi.ikincil}>{cvIslem === 'yukleniyor' ? 'CV yükleniyor…' : 'CV siliniyor…'}</Text>
              </View>
            ) : profil.cvYolu ? (
              <>
                <Text style={yazi.ikincil} numberOfLines={1}>{cvDosyaAdi(profil.cvYolu)}</Text>
                <View style={s.satir}>
                  <Pressable accessibilityRole="button" onPress={cvAc} disabled={cvAciliyor} hitSlop={8}>
                    {cvAciliyor ? <ActivityIndicator color={renk.vurgu} /> : <Text style={s.baglanti}>CV'yi görüntüle</Text>}
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={cvSec} hitSlop={8}>
                    <Text style={s.baglanti}>Değiştir</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={cvKaldir} hitSlop={8}>
                    <Text style={s.silMetni}>Sil</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <Text style={yazi.ikincil}>CV yüklenmemiş. PDF, en fazla 5 MB.</Text>
                <Pressable accessibilityRole="button" onPress={cvSec} hitSlop={8}>
                  <Text style={s.baglanti}>CV yükle</Text>
                </Pressable>
              </>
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
  satir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.l },
  silMetni: { color: '#B91C1C', fontSize: 15, fontWeight: '700' },
  hata: { color: '#B91C1C', fontSize: 14 },
});
