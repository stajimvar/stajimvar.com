import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import * as Linking from 'expo-linking';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { cvDosyaAdi } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import { cvAdresi, cvSil, cvYukle, profilOku, type Profil } from '../../src/veri/profil';

/*
  ÖZGEÇMİŞ (CV) — Profil v3. Profil sekmesindeki "CV'm" kartı buraya
  taşındı; DAVRANIŞ AYNI (B4-4c): PDF seç → yükle/değiştir, kısa ömürlü
  imzalı adresle görüntüle, silmeden önce onay. Veri fonksiyonları
  değişmedi (veri/profil.ts: cvYukle, cvSil, cvAdresi). Ekrana her
  dönüşte profil yeniden okunur.
*/
export default function CvEkrani() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [profil, setProfil] = useState<Profil | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [cvAciliyor, setCvAciliyor] = useState(false);
  const [cvIslem, setCvIslem] = useState<'yukleniyor' | 'siliniyor' | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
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
    if (!profil || !kullaniciId || cvIslem) return;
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

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Özgeçmiş (CV)')} />
      <ScrollView contentContainerStyle={s.icerik}>
        {oturum.durum === 'misafir' ? (
          <Text style={yazi.govde}>CV'ni yönetmek için giriş yap.</Text>
        ) : !profil && !hata ? (
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
        ) : profil ? (
          <View style={s.kart}>
            <View style={s.cvUst}>
              <View style={s.simgeKutusu}>
                <Ionicons name="document-text-outline" size={22} color={renk.vurgu} />
              </View>
              <View style={s.esnek}>
                <Text style={yazi.kartBasligi}>CV'm</Text>
                {cvIslem ? null : profil.cvYolu ? (
                  <Text style={yazi.ikincil} numberOfLines={1}>
                    {cvDosyaAdi(profil.cvYolu)}
                  </Text>
                ) : (
                  <Text style={yazi.ikincil}>CV yüklenmemiş. PDF, en fazla 5 MB.</Text>
                )}
              </View>
            </View>
            {cvIslem ? (
              <View style={s.satir}>
                <ActivityIndicator color={renk.vurgu} />
                <Text style={yazi.ikincil}>{cvIslem === 'yukleniyor' ? 'CV yükleniyor…' : 'CV siliniyor…'}</Text>
              </View>
            ) : profil.cvYolu ? (
              <View style={s.dugmeler}>
                <Pressable accessibilityRole="button" onPress={cvAc} disabled={cvAciliyor} style={({ pressed }) => [s.hap, pressed && s.basili]}>
                  {cvAciliyor ? <ActivityIndicator color={renk.vurgu} /> : <Text style={s.hapMetni}>CV'yi görüntüle</Text>}
                </Pressable>
                <Pressable accessibilityRole="button" onPress={cvSec} style={({ pressed }) => [s.hap, pressed && s.basili]}>
                  <Text style={s.hapMetni}>Değiştir</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={cvKaldir} style={({ pressed }) => [s.hap, s.silHap, pressed && s.basili]}>
                  <Text style={s.silMetni}>Sil</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable accessibilityRole="button" onPress={cvSec} style={({ pressed }) => [s.yukle, pressed && s.basili]}>
                <Ionicons name="cloud-upload-outline" size={20} color={renk.vurguMetin} />
                <Text style={s.yukleMetni}>CV yükle</Text>
              </Pressable>
            )}
          </View>
        ) : null}
        {hata ? <Text style={s.hata}>{hata}</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, gap: bosluk.m },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  cvUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  simgeKutusu: { width: 44, height: 44, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  esnek: { flex: 1, minWidth: 0 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m, minHeight: 44 },
  /* 360 dp'de üç hap tek satıra sığmazsa alta kayar; metin kırpılmaz. */
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  hap: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: kose.tam,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.l,
  },
  hapMetni: { color: renk.vurgu, fontSize: 14, fontWeight: '700' },
  silHap: { borderColor: '#FECACA' },
  silMetni: { color: '#B91C1C', fontSize: 14, fontWeight: '700' },
  yukle: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: bosluk.s,
    borderRadius: kose.m,
    backgroundColor: renk.vurgu,
  },
  yukleMetni: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  basili: { opacity: 0.8 },
  hata: { color: '#B91C1C', fontSize: 14 },
});
