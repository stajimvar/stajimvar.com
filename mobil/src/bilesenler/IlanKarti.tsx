import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { bosluk, golge, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { kartHaplari } from '../veri/ilan-karti';
import type { IlanOzeti } from '../veri/katalog';
import type { KayitGorunumu } from './ilan-durumu';
import { KaydetDugmesi } from './KaydetDugmesi';
import { Simge } from './Simge';
import { SirketLogosu } from './SirketLogosu';

/*
  İLAN KARTI (İlanlar ve Kaydedilenler) — web InternshipCard'ın telefon
  hali: solda logo, başlık, şirket, altında gri bilgi hapları. Düğme yok,
  kartın tamamı dokunulur. Haplar yalnız dolu alanlardan (ilan-karti.ts);
  tik onaylı şirketten, "Başvuruldu" öğrencinin kendi kaydından.
  Kaydet yalnız `kayit` verilince çizilir (Kaydedilenler'de liste zaten kayıt).
*/
export function IlanKarti({
  ilan,
  simdi,
  onPress,
  onayli = false,
  basvuruldu = false,
  kayit,
  onKaydet,
}: {
  ilan: IlanOzeti;
  simdi?: Date;
  onPress?: () => void;
  onayli?: boolean;
  basvuruldu?: boolean;
  kayit?: KayitGorunumu;
  onKaydet?: () => void;
}) {
  const { width } = useWindowDimensions();
  const haplar = kartHaplari(ilan, simdi);
  return (
    <View>
      <Pressable
        style={({ pressed }) => [s.kart, pressed && s.basili]}
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={[ilan.baslik, onayli ? `${ilan.sirket} (onaylı şirket)` : ilan.sirket, ...haplar.map((h) => h.metin), basvuruldu ? 'Başvuruldu' : null]
          .filter(Boolean)
          .join(', ')}
      >
        <SirketLogosu ad={ilan.sirket} adres={ilan.logo} boyut={width < 380 ? 52 : 60} />
        <View style={s.metinler}>
          <Text style={[s.baslik, kayit && s.kaydetPayi]} numberOfLines={2}>
            {ilan.baslik}
          </Text>
          <View style={[s.sirketSatiri, kayit && s.kaydetPayi]}>
            <Text style={s.sirket}>{ilan.sirket}</Text>
            {onayli ? <Simge ad="onayli" boyut={16} renk={renk.vurgu} /> : null}
          </View>
          {haplar.length > 0 || basvuruldu ? (
            <View style={s.haplar}>
              {haplar.map((h) => (
                <View key={h.simge} style={s.hap}>
                  <Simge ad={h.simge} boyut={14} renk={renk.soluk} />
                  <Text style={s.hapMetni}>{h.metin}</Text>
                </View>
              ))}
              {basvuruldu ? (
                <View style={[s.hap, s.basvuruldu]}>
                  <Simge ad="check" boyut={14} renk={renk.basari} />
                  <Text style={[s.hapMetni, s.basvurulduMetni]}>Başvuruldu</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>
      {kayit && onKaydet ? <KaydetDugmesi baslik={ilan.baslik} durum={kayit} onPress={onKaydet} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  kart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.griKenar,
    ...golge,
  },
  metinler: { flex: 1, minWidth: 0 },
  kaydetPayi: { paddingRight: 36 },
  baslik: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.metin },
  sirketSatiri: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  sirket: { flexShrink: 1, fontSize: 13, lineHeight: 20, color: renk.ikincil },
  haplar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  hap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.xs,
    maxWidth: '100%',
    paddingHorizontal: bosluk.s,
    paddingVertical: bosluk.xs,
    borderRadius: kose.s,
    backgroundColor: renk.gri,
  },
  hapMetni: { flexShrink: 1, fontSize: 12, lineHeight: 16, color: renk.metinKoyu },
  basvuruldu: { marginLeft: 'auto', backgroundColor: renk.basariZemin },
  basvurulduMetni: { color: renk.basari, fontWeight: '600' },
  basili: { backgroundColor: renk.zemin },
});
