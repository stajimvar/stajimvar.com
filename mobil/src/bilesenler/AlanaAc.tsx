import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { SosyalHata } from '../veri/topluluk';
import { Simge } from './Simge';

/*
  "ALANINDAKİLERE DE AÇ" (web AlanaAc) — yalnız sahibinde, yalnız eski
  "bağlantılarım" paylaşımında. Eski paylaşımlar kendi kendine açılmıyor;
  sahibi tek tek ve onaylayarak açıyor. Kitle seçimi kalktığı için geri
  daraltma yok, onay cümlesi bunu söylüyor.
*/
export function AlanaAc({ onAc, fotografli = false }: { onAc: () => Promise<void>; fotografli?: boolean }) {
  const [asama, setAsama] = useState<'kapali' | 'soruluyor' | 'gonderiliyor'>('kapali');
  const [hata, setHata] = useState<string | null>(null);
  const suruyor = asama === 'gonderiliyor';

  const ac = async () => {
    if (suruyor) return;
    setAsama('gonderiliyor');
    setHata(null);
    try {
      await onAc();
    } catch (e) {
      setHata(e instanceof SosyalHata ? e.message : 'Paylaşım açılamadı. Yeniden deneyebilirsin.');
      setAsama('soruluyor');
    }
  };

  if (asama === 'kapali') {
    return (
      <Pressable accessibilityRole="button" onPress={() => setAsama('soruluyor')} style={({ pressed }) => [s.ac, pressed && s.basili]}>
        <Simge ad="users" boyut={16} renk={renk.vurguKoyu} />
        <Text style={s.acMetni}>Alanındakilere de aç</Text>
      </Pressable>
    );
  }
  return (
    <View style={s.kutu}>
      <Text style={s.metin} accessibilityLiveRegion="polite">
        Bu paylaşımı şu an yalnız bağlantıların görüyor. Açarsan alanındaki öğrenciler de görür; sonra yeniden daraltamazsın.
        {/* Açınca kitle 'profil' oluyor; şirketlerin gördüğü de o kitle. */}
        {fotografli ? ' Fotoğraflarını, başvurduğun ve kaydettiğin şirketler de görebilir.' : null}
      </Text>
      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}
      <View style={s.dugmeler}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: suruyor, busy: suruyor }}
          disabled={suruyor}
          onPress={() => void ac()}
          style={({ pressed }) => [s.dugme, s.mavi, (pressed || suruyor) && s.basili]}
        >
          <Text style={[s.dugmeMetni, { color: renk.vurguMetin }]}>{suruyor ? 'Açılıyor…' : 'Evet, aç'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: suruyor }}
          disabled={suruyor}
          onPress={() => {
            setAsama('kapali');
            setHata(null);
          }}
          style={({ pressed }) => [s.dugme, s.sade, (pressed || suruyor) && s.basili]}
        >
          <Text style={[s.dugmeMetni, { color: renk.metinKoyu }]}>Vazgeç</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ac: { alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14 },
  acMetni: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.vurguKoyu },
  kutu: { gap: bosluk.s, marginHorizontal: 14, marginBottom: bosluk.m, padding: bosluk.m, borderRadius: kose.m, backgroundColor: renk.vurguZemin },
  metin: { fontSize: 13, lineHeight: 20, color: renk.metinKoyu },
  hata: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#C70036' },
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  dugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.l, borderRadius: kose.tam },
  dugmeMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  mavi: { backgroundColor: renk.vurgu },
  sade: { backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.nokta },
  basili: { opacity: 0.6 },
});
