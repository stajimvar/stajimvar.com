import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { KULUP_GORSELI_OLANLAR } from '../ortak/ortak';
import { bosluk, golge, kose } from '../tema/olcu';
import { renk, ton } from '../tema/renkler';
import { SITE_ADRESI } from '../veri/ilan-bicimi';
import { ortakKuluplerGetir, type OrtakKulup } from '../veri/kisi';
import { Simge } from './Simge';
import { webAdresineGit } from './yonlendirme';

/*
  BAŞKASININ PROFİLİNDE "HAKKINDA" — web ZiyaretciYanSutun: şehir ve ortak
  kulüpler. LinkedIn, CV gibi alanlar başkasına açık değil, yazılmıyor.
  Kulüp üyeliği yalnız aynı kulübün üyesine okunuyor (RLS): liste "bütün
  kulüpleri" değil, ORTAK olanlar.

  Kulüpler sekme ilk açılınca bir kez okunuyor (`etkin`); durum ekranda
  duruyor, sekmeler arasında gidip gelmek yeniden sormuyor.
*/
/** undefined: yükleniyor, null: okunamadı (kart çizilmez, web). */
export function useOrtakKulupler(profilId: string, etkin: boolean): OrtakKulup[] | null | undefined {
  const [kulupler, setKulupler] = useState<OrtakKulup[] | null | undefined>(undefined);
  const istendi = useRef(false);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);
  useEffect(() => {
    if (!etkin || istendi.current) return;
    istendi.current = true;
    ortakKuluplerGetir(profilId).then(
      (x) => canli.current && setKulupler(x),
      () => canli.current && setKulupler(null),
    );
  }, [etkin, profilId]);
  return kulupler;
}

export function KisiHakkinda({ sehir, kulupler }: { sehir: string | null; kulupler: OrtakKulup[] | null | undefined }) {
  return (
    <View style={s.kap}>
      <View style={s.kart}>
        <Text style={s.baslik} accessibilityRole="header">
          Hakkında
        </Text>
        {sehir ? (
          <View style={s.bilgi} accessible accessibilityLabel={`Şehir: ${sehir}`}>
            <Simge ad="map-pin" boyut={18} renk={renk.soluk} />
            <Text style={s.metin}>{sehir}</Text>
          </View>
        ) : (
          <Text style={s.ikincil}>Henüz bilgi eklenmemiş.</Text>
        )}
      </View>
      {kulupler === undefined ? (
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Ortak kulüpler yükleniyor" />
      ) : kulupler === null ? null : (
        <View style={s.kart}>
          <View style={s.ust}>
            <Text style={s.baslik} accessibilityRole="header">
              Ortak kulüpler
            </Text>
            <Pressable accessibilityRole="link" accessibilityLabel="Kulüpler: tümünü gör" onPress={() => webAdresineGit('/topluluklar')} style={({ pressed }) => [s.tumu, pressed && s.basili]}>
              <Text style={s.tumuMetni}>Tümünü Gör</Text>
              <Simge ad="chevron-right" boyut={16} renk={renk.vurguKoyu} />
            </Pressable>
          </View>
          {kulupler.length === 0 ? <Text style={s.ikincil}>Ortak bir kulübünüz yok.</Text> : null}
          {kulupler.map((k) => (
            <Pressable
              key={k.sektorId}
              accessibilityRole="link"
              accessibilityLabel={`${k.ad}, ${k.kurucuMu ? 'Kurucu' : 'Üye'}`}
              accessibilityHint="stajimvar.com'da açılır"
              onPress={() => webAdresineGit(`/topluluklar/${k.slug}`)}
              style={({ pressed }) => [s.kulup, pressed && s.basili]}
            >
              <View style={s.gorsel}>
                {KULUP_GORSELI_OLANLAR.has(k.slug) ? (
                  <Image source={{ uri: `${SITE_ADRESI}/kulup-gorselleri/kart-${k.slug}.webp` }} resizeMode="cover" style={s.tam} accessible={false} />
                ) : (
                  <Simge ad="users" boyut={20} renk={renk.vurguMetin} />
                )}
              </View>
              <View style={s.kulupMetni}>
                <Text style={s.kulupAdi}>{k.ad}</Text>
                <Text style={k.kurucuMu ? s.kurucu : s.uye}>{k.kurucuMu ? 'Kurucu' : 'Üye'}</Text>
              </View>
              <Simge ad="external-link" boyut={16} renk={renk.silik} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  kap: { gap: 10, marginHorizontal: 10 },
  kart: { padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge },
  /* 44'lük dokunma alanı başlığı aşağı itmesin: iki kart aynı üst payda başlıyor. */
  ust: { marginVertical: -10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  baslik: { fontSize: 18, lineHeight: 24, fontWeight: '800', color: renk.metin },
  tumu: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  tumuMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  bilgi: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  metin: { flex: 1, fontSize: 14, lineHeight: 20, color: renk.metinKoyu },
  ikincil: { fontSize: 14, lineHeight: 20, color: renk.ikincil },
  kulup: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  gorsel: { width: 48, height: 48, borderRadius: kose.m, overflow: 'hidden', backgroundColor: renk.metinKoyu, alignItems: 'center', justifyContent: 'center' },
  tam: { width: '100%', height: '100%' },
  kulupMetni: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 2 },
  kulupAdi: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  uye: { fontSize: 12, lineHeight: 16, color: renk.soluk },
  kurucu: { overflow: 'hidden', borderRadius: 10, paddingHorizontal: bosluk.s, paddingVertical: 2, fontSize: 12, lineHeight: 16, fontWeight: '700', color: ton.amber.metin, backgroundColor: ton.amber.zemin },
  basili: { opacity: 0.6 },
});
