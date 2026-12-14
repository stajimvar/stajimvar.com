import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { basHarfler, cvDosyaAdi, temelBilgilerEksik } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import type { Rol } from '../veri/hesap';
import { cvAdresi, cvSil, cvYukle, profilOku, type Profil } from '../veri/profil';
import { ProfilTamamlama } from './ProfilTamamlama';

/*
  PROFİL KARTI (mobil B4-2): ad, okul, bölüm, sınıf, şehir ve CV durumu.
  Temel bilgiler eksikse web'deki kuralla (temelBilgilerEksik) uyarı ve
  düzenleme bağlantısı. Ekrana her dönüşte yeniden okunur.
  CV (B4-4c): PDF seç → yükle/değiştir; silmeden önce onay sorulur.

  Profil v2 tasarımı: yalnız ÇİZİM ikiye ayrıldı — açık mavi başlık kartı
  (baş harf, ad, rol, e-posta, eğitim, şehir, Profili Düzenle, tamamlama)
  ve ayrı "CV'm" kartı. Durum ve CV işlevleri (cvAc, cvSec, cvKaldir)
  aynen duruyor; iki kart aynı profil okumasını paylaştığı için ayrı
  bileşenlere bölünmedi (bölünse profil iki kez okunurdu ya da durum
  yukarı taşınırdı). Olmayan alanın satırı çizilmez; yer tutucu yok.
*/
export function ProfilKarti({
  kullaniciId,
  eposta,
  rol,
  yedekAd,
}: {
  kullaniciId: string;
  eposta: string;
  rol: Rol | null;
  /** profiles.full_name (oturumdan); öğrenci profilinde ad yoksa kullanılır. */
  yedekAd?: string;
}) {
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
  /* Ad önce öğrenci profilinden; şirket/yönetici hesabında orada satır yok, profiles.full_name'e düşer. */
  const ad = profil?.ad || yedekAd || '';
  const rolMetni = rol ? ROL_METNI[rol] : null;

  return (
    <>
      <View style={s.baslik}>
        <View style={s.kimlik}>
          {/*
            Profil fotoğrafı çizilmiyor (KarsiGorseli.tsx başlığındaki gerekçe:
            mobilde özel kovadan oturumla indirme yolu yok). Baş harfler addan;
            ad yoksa "?" yerine kişi simgesi. Dekoratif: ad hemen yanında yazılı.
          */}
          <View style={s.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {ad ? <Text style={s.avatarHarf}>{basHarfler(ad)}</Text> : <Ionicons name="person-outline" size={30} color={renk.vurgu} />}
          </View>
          <View style={s.kimlikMetin}>
            <Text style={yazi.ekranBasligi} numberOfLines={2} accessibilityRole="header">
              {ad || 'Hesabın'}
            </Text>
            {rolMetni ? <Text style={s.rol}>{rolMetni}</Text> : null}
            {eposta ? (
              <Text style={yazi.ikincil} numberOfLines={1}>
                {eposta}
              </Text>
            ) : null}
          </View>
        </View>
        {!profil && !hata ? <ActivityIndicator color={renk.vurgu} accessibilityLabel="Profil yükleniyor" /> : null}
        {egitim ? (
          <View style={s.bilgiSatiri}>
            <Ionicons name="school-outline" size={18} color={renk.ikincil} />
            <Text style={[yazi.govde, s.esnek]}>{egitim}</Text>
          </View>
        ) : null}
        {profil?.sehir ? (
          <View style={s.bilgiSatiri}>
            <Ionicons name="location-outline" size={18} color={renk.ikincil} />
            <Text style={[yazi.govde, s.esnek]}>{profil.sehir}</Text>
          </View>
        ) : null}
        {/* Şirket/yönetici: panel mobilde yok; bilgi başlık kartında, rol satırının hemen bağlamında. */}
        {rol === 'company' || rol === 'admin' ? (
          <View style={s.ic}>
            <Text style={yazi.govde}>İşveren ve yönetim paneli şu an yalnız stajimvar.com'da.</Text>
          </View>
        ) : null}
        {eksik ? (
          <View style={s.uyari}>
            <Text style={yazi.govde}>Başvuru yapabilmek için okulunu, bölümünü ve şehrini ekle.</Text>
          </View>
        ) : null}
        {profil ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={eksik ? 'Profili Düzenle: temel bilgileri ekle' : 'Profili Düzenle'}
            onPress={() => router.push('/profil/temel-bilgiler')}
            style={({ pressed }) => [s.duzenle, pressed && s.basili]}
          >
            <Ionicons name="create-outline" size={18} color={renk.vurgu} />
            <Text style={s.duzenleMetni}>Profili Düzenle</Text>
          </Pressable>
        ) : null}
        {/* Ana sayfadaki gibi yalnız öğrenci; rol okunamadıysa (null) öğrenci sayılmaz. */}
        {rol === 'student' ? <ProfilTamamlama kullaniciId={kullaniciId} /> : null}
      </View>

      {profil ? (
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
    </>
  );
}

const ROL_METNI: Record<Rol, string> = { student: 'Öğrenci', company: 'İşveren hesabı', admin: 'Yönetici hesabı' };

const s = StyleSheet.create({
  /* Görseldeki açık mavi başlık: gradyan paketi yok (yeni paket kurulmuyor), web'in vurguZemin'i düz zemin. */
  baslik: { backgroundColor: renk.vurguZemin, borderRadius: kose.l, padding: bosluk.l, gap: bosluk.m },
  kimlik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: renk.yuzey,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarHarf: { fontSize: 22, fontWeight: '800', color: renk.vurgu },
  kimlikMetin: { flex: 1, minWidth: 0, gap: 2 },
  rol: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.vurguKoyu },
  bilgiSatiri: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.s },
  esnek: { flex: 1, minWidth: 0 },
  ic: { backgroundColor: renk.yuzey, borderRadius: kose.m, padding: bosluk.m },
  uyari: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.m },
  duzenle: {
    minHeight: 44,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    backgroundColor: renk.yuzey,
    borderRadius: kose.tam,
    paddingHorizontal: bosluk.l,
  },
  duzenleMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  cvUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  simgeKutusu: { width: 44, height: 44, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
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
