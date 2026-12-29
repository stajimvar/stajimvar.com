import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KULUP_GORSELI_OLANLAR, KULUP_KURALLARI } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { SITE_ADRESI } from '../veri/ilan-bicimi';
import { SosyalHata, toplulugaKatil, type AlanToplulugu } from '../veri/topluluk';
import { Simge } from './Simge';
import { giriseGit } from './yonlendirme';

/*
  KULÜP PARÇALARI — kulüp listesi (app/topluluklar) ve kulüp ekranı
  (app/kulup/[slug]) ortak kullanıyor: görsel, misafir kapısı ve katılma.
*/
export const kulupGorselAdresi = (ad: string) => `${SITE_ADRESI}/kulup-gorselleri/${ad}.webp`;

/* Görsel ad taşıdığı için dekoratif: kulübün adı yanında yazılı. */
export function KulupGorseli({ kulup, stil }: { kulup: Pick<AlanToplulugu, 'slug'>; stil: object }) {
  const [bozuk, setBozuk] = useState(false);
  return (
    <View style={[s.gorsel, stil]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {KULUP_GORSELI_OLANLAR.has(kulup.slug) && !bozuk ? (
        <Image source={{ uri: kulupGorselAdresi(`kart-${kulup.slug}`) }} resizeMode="cover" onError={() => setBozuk(true)} style={s.tam} />
      ) : (
        <Simge ad="users" boyut={24} renk={renk.vurguMetin} />
      )}
    </View>
  );
}

export function KulupBekle() {
  return (
    <View style={s.orta}>
      <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
    </View>
  );
}

export function KulupMisafir() {
  return (
    <View style={s.misafir}>
      <Text style={yazi.bolumBasligi} accessibilityRole="header">
        Kulüpler için giriş gerekiyor
      </Text>
      <Text style={yazi.ikincil}>Giriş yapan her öğrenci istediği kulübe katılabilir.</Text>
      <Pressable accessibilityRole="button" onPress={giriseGit} style={({ pressed }) => [s.genisDugme, pressed && s.basili]}>
        <Text style={s.maviMetin}>Giriş yap</Text>
      </Pressable>
    </View>
  );
}

/** Madde işaretli kural satırları. */
export function KuralListesi({ kurallar }: { kurallar: readonly string[] }) {
  return (
    <View style={s.kurallar}>
      {kurallar.map((k) => (
        <View key={k} style={s.kural}>
          <Text style={s.kuralMetni} accessible={false}>
            •
          </Text>
          <Text style={[s.kuralMetni, s.esnek]}>{k}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * KATILMA — listedeki ve kulüp ekranındaki bütün "katıl" düğmeleri bu
 * kancadan geçiyor: biri doğrudan katsaydı kural onayı o girişten
 * atlanırdı. İyimser güncelleme yok; `onKatildi` listeyi sunucudan yeniden
 * okuyor. Hata açık kalan pencerede yazıyor (web).
 */
export function useKulubeKatil(onKatildi: () => Promise<void> | void) {
  const [secilen, setSecilen] = useState<AlanToplulugu | null>(null);
  const [islemdeki, setIslemdeki] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const ac = useCallback((k: AlanToplulugu) => {
    setHata(null);
    setSecilen(k);
  }, []);

  const katil = async () => {
    if (!secilen || islemdeki) return;
    setIslemdeki(secilen.sektorId);
    setHata(null);
    try {
      await toplulugaKatil(secilen.sektorId);
      if (canli.current) setSecilen(null);
      await onKatildi();
    } catch (e) {
      if (canli.current) setHata(e instanceof SosyalHata ? e.message : 'İşlem tamamlanamadı. Yeniden deneyebilirsin.');
    } finally {
      if (canli.current) setIslemdeki(null);
    }
  };

  const katman = secilen ? (
    <KatilPenceresi key={secilen.sektorId} kulupAdi={secilen.ad} islemde={islemdeki !== null} hata={hata} onKatil={() => void katil()} onKapat={() => setSecilen(null)} />
  ) : null;
  return { ac, islemdeki, katman };
}

/*
  KURAL ONAYI (web KulupKatilPenceresi). Kutu işaretsiz açılıyor ve
  işaretlenmeden istek gitmiyor. Kabulün saklandığı bir alan yok, bu yüzden
  ekran "kabulün kaydedildi" demiyor.
*/
function KatilPenceresi({ kulupAdi, islemde, hata, onKatil, onKapat }: { kulupAdi: string; islemde: boolean; hata: string | null; onKatil: () => void; onKapat: () => void }) {
  const [kabul, setKabul] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const kapat = () => {
    if (!islemde) onKapat();
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={kapat} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={s.perde} onPress={kapat} accessibilityRole="button" accessibilityLabel="Vazgeç" />
      <View style={s.pencere} accessibilityViewIsModal>
        {/* Büyük yazı boyutunda kurallar ekrana sığmayabiliyor: pencerenin içi kayıyor. */}
        <ScrollView contentContainerStyle={[s.pencereIci, { paddingBottom: bottom + bosluk.l }]}>
          <View>
            <Text style={yazi.bolumBasligi} accessibilityRole="header">
              Kulübe katıl
            </Text>
            <Text style={yazi.ikincil}>{kulupAdi}</Text>
          </View>
          <KuralListesi kurallar={KULUP_KURALLARI} />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: kabul, disabled: islemde }}
            disabled={islemde}
            onPress={() => setKabul((k) => !k)}
            style={({ pressed }) => [s.onay, pressed && s.basili]}
          >
            <View style={[s.kutucuk, kabul && s.kutucukDolu]}>{kabul ? <Simge ad="check" boyut={16} renk={renk.vurguMetin} /> : null}</View>
            <Text style={s.onayMetni}>Kulüp kurallarını okudum, kabul ediyorum.</Text>
          </Pressable>
          {hata ? (
            <Text style={s.hata} accessibilityLiveRegion="polite">
              {hata}
            </Text>
          ) : null}
          <View style={s.dugmeler}>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: islemde }} disabled={islemde} onPress={kapat} style={({ pressed }) => [s.dugme, s.sade, pressed && s.basili]}>
              <Text style={s.sadeMetin}>Vazgeç</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !kabul || islemde, busy: islemde }}
              disabled={!kabul || islemde}
              onPress={onKatil}
              style={({ pressed }) => [s.dugme, s.mavi, (!kabul || islemde) && s.sonuk, pressed && s.basili]}
            >
              <Text style={s.maviMetin}>{islemde ? 'Katılıyor…' : 'Katıl'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  esnek: { flex: 1, minWidth: 0 },
  tam: { width: '100%', height: '100%' },
  basili: { opacity: 0.6 },
  sonuk: { opacity: 0.4 },
  gorsel: { aspectRatio: 32 / 17, overflow: 'hidden', backgroundColor: '#1D293D', alignItems: 'center', justifyContent: 'center' },
  misafir: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  genisDugme: { marginTop: bosluk.s, minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  maviMetin: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },
  kurallar: { gap: 6 },
  kural: { flexDirection: 'row', gap: bosluk.s },
  kuralMetni: { fontSize: 15, lineHeight: 22, color: renk.metinKoyu },
  perde: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(2,6,23,0.45)' },
  pencere: { marginTop: 'auto', maxHeight: '90%', borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: renk.yuzey },
  pencereIci: { padding: 20, gap: bosluk.l },
  onay: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingHorizontal: bosluk.m, paddingVertical: bosluk.s,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar,
  },
  kutucuk: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: renk.soluk, alignItems: 'center', justifyContent: 'center' },
  kutucukDolu: { borderColor: renk.vurgu, backgroundColor: renk.vurgu },
  onayMetni: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 21, fontWeight: '600', color: renk.metin },
  hata: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: '#C70036' },
  dugmeler: { flexDirection: 'row', justifyContent: 'flex-end', gap: bosluk.s },
  dugme: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, borderRadius: kose.tam },
  mavi: { backgroundColor: renk.vurgu },
  sade: { backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.griKenar },
  sadeMetin: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metinKoyu },
});
