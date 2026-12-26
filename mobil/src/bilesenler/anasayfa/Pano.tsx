import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ANASAYFA_PANO_ARALIGI, ANASAYFA_PANOSU } from '../../ortak/ortak';
import { bosluk, kose } from '../../tema/olcu';
import { renk } from '../../tema/renkler';
import { SITE_ADRESI } from '../../veri/ilan-bicimi';
import { webAdresineGit } from '../yonlendirme';

/*
  DÖNÜŞÜMLÜ PANO — web AnaSayfaPanosu'nun telefon hali: 20:7, 6 sn'de bir
  sonraki, parmakla kaydırılır, noktalar görselin altında.

  GÖRSELLER CANLI ADRESTEN: beş dosya 235 KB; uygulamaya gömülseydi
  sitede değişen görsel uygulamada yeni sürüme kadar eski kalırdı. Yer
  oranla baştan ayrılıyor, gelene kadar koyu mavi zemin duruyor.

  Dönmediği anlar: hareketi azalt açık, ekran okuyucu açık, sekme odakta
  değil, parmak panonun üstünde. Görünmeyen görsel ancak sırası yaklaşınca
  bağlanıyor.
*/
export type PanoBanneri = { id: string; alt: string; href: string; gorsel: string };
const ANA_SAYFA: PanoBanneri[] = ANASAYFA_PANOSU.map((b) => ({ ...b, gorsel: `${SITE_ADRESI}/anasayfa-gorselleri/pano-${b.id}-1000.webp` }));

/* Rehber de aynı panoyu kendi bannerları ve 3:1 oranıyla kullanıyor. */
export function Pano({
  bannerlar = ANA_SAYFA,
  oran = 20 / 7,
  aralik = ANASAYFA_PANO_ARALIGI,
  git: ac = webAdresineGit,
}: { bannerlar?: PanoBanneri[]; oran?: number; aralik?: number; git?: (href: string) => void } = {}) {
  const ADET = bannerlar.length;
  const { width } = useWindowDimensions();
  const en = width - 2 * bosluk.l;
  const [sira, setSira] = useState(0);
  const [enIleri, setEnIleri] = useState(1);
  const [tutuluyor, setTutuluyor] = useState(false);
  const [sabit, setSabit] = useState(true);
  const odakta = useIsFocused();
  const serit = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    let canli = true;
    Promise.all([AccessibilityInfo.isReduceMotionEnabled(), AccessibilityInfo.isScreenReaderEnabled()]).then(
      ([az, okuyucu]) => canli && setSabit(az || okuyucu),
      () => undefined,
    );
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => v && setSabit(true));
    const b = AccessibilityInfo.addEventListener('screenReaderChanged', (v) => v && setSabit(true));
    return () => {
      canli = false;
      a.remove();
      b.remove();
    };
  }, []);

  const git = (i: number) => {
    /* Sondan başa dönüş canlandırmasız: dört görseli geri sarmak göz yoruyor. */
    serit.current?.scrollTo({ x: i * en, animated: !sabit && i !== 0 });
    setSira(i);
    setEnIleri((o) => Math.max(o, i + 1));
  };
  const gitRef = useRef(git);
  gitRef.current = git;

  useEffect(() => {
    if (sabit || tutuluyor || !odakta) return;
    if (ADET < 2) return;
    const t = setTimeout(() => gitRef.current((sira + 1) % ADET), aralik);
    return () => clearTimeout(t);
  }, [sabit, tutuluyor, odakta, sira, ADET, aralik]);

  if (ADET === 0) return null;

  return (
    <View>
      <ScrollView
        ref={serit}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={[s.serit, { width: en, height: en / oran }]}
        onScrollBeginDrag={() => setTutuluyor(true)}
        onMomentumScrollEnd={(e) => {
          const i = Math.max(0, Math.min(ADET - 1, Math.round(e.nativeEvent.contentOffset.x / en)));
          setTutuluyor(false);
          setSira(i);
          setEnIleri((o) => Math.max(o, i + 1));
        }}
      >
        {bannerlar.map((b, i) => (
          <Pressable key={b.id} accessibilityRole="link" accessibilityLabel={`${i + 1} / ${ADET}: ${b.alt}`} onPress={() => ac(b.href)} style={{ width: en }}>
            {i <= enIleri ? (
              <Image
                source={{ uri: b.gorsel }}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
                style={s.gorsel}
              />
            ) : null}
          </Pressable>
        ))}
      </ScrollView>
      {/* Noktalar 24 dp; yatayda ve dikeyde hitSlop ile büyüyor, asıl gezinme kaydırmayla. */}
      <View style={s.noktalar}>
        {bannerlar.map((b, i) => (
          <Pressable
            key={b.id}
            accessibilityRole="button"
            accessibilityLabel={`${i + 1}. banner`}
            accessibilityState={{ selected: i === sira }}
            hitSlop={{ top: 10, bottom: 10, left: 2, right: 2 }}
            onPress={() => git(i)}
            style={s.noktaKutusu}
          >
            <View style={[s.nokta, i === sira && s.noktaEtkin]} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  serit: { flexGrow: 0, borderRadius: kose.l, overflow: 'hidden', backgroundColor: '#1C398E' },
  gorsel: { width: '100%', height: '100%' },
  noktalar: { flexDirection: 'row', justifyContent: 'center', gap: 4, marginTop: 8 },
  noktaKutusu: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: renk.nokta },
  noktaEtkin: { width: 20, backgroundColor: renk.vurgu },
});
