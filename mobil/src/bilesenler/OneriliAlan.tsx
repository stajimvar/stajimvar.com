import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { katla } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { s } from './HesapFormu';

/*
  ÖNERİLİ METİN ALANI — web AutocompleteField'in karşılığı. Kapalı liste
  değil: listede olmayan bölüm yazılabilir (okulda liste zorunlu; kural
  veri/profil.ts'te).

  Öneriler alanın altında, akışın içinde: üste binen liste Android'de kabın
  dışına taşınca dokunuş almıyor. Klavye açıkken ilk dokunuşta seçilmesi için
  saran ScrollView'de keyboardShouldPersistTaps="handled" gerekli.
*/
export const ONERI_SINIRI = 6;

/** Baştan eşleşenler önce, sonra içinde geçenler; Türkçe harf ve büyük/küçük farkı yok sayılır (web kuralı). */
export function onerileriBul(aranan: string, secenekler: readonly string[], enFazla = ONERI_SINIRI): string[] {
  const a = katla(aranan);
  if (!a) return secenekler.slice(0, enFazla);
  const bas: string[] = [];
  const ic: string[] = [];
  for (const x of secenekler) {
    const y = katla(x);
    if (y.startsWith(a)) bas.push(x);
    else if (y.includes(a)) ic.push(x);
    if (bas.length >= enFazla) break;
  }
  return [...bas, ...ic].slice(0, enFazla);
}

export function OneriliAlan(p: {
  etiket: string;
  deger: string;
  degis: (d: string) => void;
  secenekler: readonly string[];
  hata?: string;
  uyari?: string | null;
  onOdak?: () => void;
  /** Özel eşleştirme (okul): 10 bin adı her tuşta katlamamak için hazır anahtarlarla arıyor. */
  eslestir?: (aranan: string, enFazla: number) => string[];
}) {
  const [odakta, setOdakta] = useState(false);
  /* Seçince kapanıyor, yazınca yeniden açılıyor; odak alanda kalıyor. */
  const [acik, setAcik] = useState(false);
  const goster = odakta && acik;
  const oneriler = useMemo(() => (goster ? (p.eslestir?.(p.deger, ONERI_SINIRI) ?? onerileriBul(p.deger, p.secenekler)).filter((x) => x !== p.deger) : []), [goster, p.deger, p.secenekler, p.eslestir]);

  return (
    <View style={s.alan}>
      <Text style={[yazi.ikincil, s.etiket]}>{p.etiket}</Text>
      <TextInput
        value={p.deger}
        onChangeText={(d) => {
          p.degis(d);
          setAcik(true);
        }}
        onFocus={() => {
          setOdakta(true);
          setAcik(true);
          p.onOdak?.();
        }}
        onBlur={() => setOdakta(false)}
        autoComplete="off"
        autoCapitalize="words"
        autoCorrect={false}
        style={s.girdi}
        accessibilityLabel={p.etiket}
        accessibilityHint="Yazdıkça altında öneriler çıkar"
      />
      {oneriler.length ? (
        <View style={k.liste}>
          {oneriler.map((x) => (
            <Pressable
              key={x}
              accessibilityRole="button"
              accessibilityLabel={`${x}, öneri`}
              onPress={() => {
                p.degis(x);
                setAcik(false);
              }}
              style={({ pressed }) => [k.oneri, pressed && k.basili]}
            >
              <Text style={k.metin}>{x}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {p.hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {p.hata}
        </Text>
      ) : null}
      {/* Yazarken değil, alandan çıkınca: yarım kelime zaten listede yok. */}
      {p.uyari && !odakta ? <Text style={yazi.ikincil}>{p.uyari}</Text> : null}
    </View>
  );
}

const k = StyleSheet.create({
  liste: { borderWidth: 1, borderColor: renk.griKenar, borderRadius: kose.m, backgroundColor: renk.yuzey, overflow: 'hidden' },
  oneri: { minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.m, paddingVertical: bosluk.s },
  basili: { backgroundColor: renk.vurguZemin },
  metin: { fontSize: 15, lineHeight: 20, color: renk.metin },
});
