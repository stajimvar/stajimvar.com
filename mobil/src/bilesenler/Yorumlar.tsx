import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { etkilesimDuyur } from '../veri/etkilesim-yayini';
import { yazarHedefi } from '../veri/kisi';
import { kilitliCalistir } from '../veri/tek-islem';
import { paylasimZamani, SosyalHata } from '../veri/topluluk';
import { paylasimYorumlariGetir, YORUM_EN_FAZLA, yorumBegeniDegistir, yorumSil, yorumYaz, yorumYazari, type PaylasimYorumu } from '../veri/yorum';
import { KarsiGorseli } from './KarsiGorseli';

/*
  YORUMLAR (paylaşım ayrıntısı, 25 Aralık 2026) — web YorumBolumu.
  Eskiden yeniye; yanıtlar üst yorumun altında, tek seviye. Beğenenlerin
  kimliği yok, yalnız sayı. "Sil" yalnız sunucunun `silebilir` dediğinde.

  Web'den tek yerleşim farkı: yazma kutusu listenin içinde değil ekranın
  altında sabit. Klavye açılınca kutu görünür kalıyor; yanıtta kime
  yazıldığı kutunun üstünde. Metin, sunucu kabul edene kadar silinmiyor.
*/
export interface YanitHedefi {
  ustId: string;
  ad: string;
}

const cumle = (e: unknown, yedek: string) => (e instanceof SosyalHata ? e.message : yedek);

export function useYorumlar(postId: string | null) {
  const [yorumlar, setYorumlar] = useState<PaylasimYorumu[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [eylemHatasi, setEylemHatasi] = useState<string | null>(null);
  const [yanit, setYanit] = useState<YanitHedefi | null>(null);
  const sira = useRef(0);
  const silKilidi = useRef(false);
  const begeniKilitleri = useRef(new Map<string, { current: boolean }>());

  const yenile = useCallback(async () => {
    if (!postId) return;
    const benim = ++sira.current;
    try {
      const l = await paylasimYorumlariGetir(postId);
      if (benim !== sira.current) return;
      setYorumlar(l);
      setHata(null);
      /* Akış ve profil kartındaki sayı da aynı listeden doğrulanıyor. */
      etkilesimDuyur({ postId, yorumAdedi: l.length });
    } catch (e) {
      if (benim === sira.current) setHata(cumle(e, 'Yorumlar alınamadı.'));
    }
  }, [postId]);

  const begen = (y: PaylasimYorumu) => {
    const kilitler = begeniKilitleri.current;
    const kilit = kilitler.get(y.id) ?? { current: false };
    kilitler.set(y.id, kilit);
    void kilitliCalistir(kilit, async () => {
      const yeni = !y.begendim;
      setYorumlar((l) => l?.map((x) => (x.id === y.id ? { ...x, begendim: yeni, begeniAdedi: Math.max(x.begeniAdedi + (yeni ? 1 : -1), 0) } : x)) ?? l);
      try {
        await yorumBegeniDegistir(y.id, yeni);
      } catch {
        /* Web'deki gibi: iyimser görünüm sunucudan yeniden okunarak düzelir. */
        await yenile();
      }
    });
  };

  const sil = (y: PaylasimYorumu) =>
    Alert.alert('Yorum silinsin mi?', 'Yanıtlarıyla birlikte kaldırılır.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () =>
          void kilitliCalistir(silKilidi, async () => {
            setEylemHatasi(null);
            try {
              await yorumSil(y.id);
              setYanit((h) => (h?.ustId === y.id ? null : h));
            } catch (e) {
              setEylemHatasi(cumle(e, 'Yorum silinemedi. Yeniden deneyebilirsin.'));
            }
            await yenile();
          }),
      },
    ]);

  return { yorumlar, hata, eylemHatasi, yanit, setYanit, yenile, begen, sil };
}

export function YorumSatiri({
  yorum: y,
  benimMi,
  onBegen,
  onYanitla,
  onSil,
}: {
  yorum: PaylasimYorumu;
  benimMi: boolean;
  onBegen: () => void;
  onYanitla: () => void;
  onSil: () => void;
}) {
  const ad = yorumYazari(y);
  const hedef = y.kullaniciAdi ? yazarHedefi(benimMi, y.kullaniciAdi) : null;
  return (
    <View style={[s.satir, y.ustId ? s.yanitSatiri : null]}>
      <KarsiGorseli ad={ad} logo={null} yol={y.avatarYolu} boyut={y.ustId ? 28 : 32} />
      <View style={s.govde}>
        <View style={s.balon}>
          <Text
            style={s.ad}
            accessibilityRole={hedef ? 'link' : undefined}
            suppressHighlighting
            onPress={
              hedef
                ? () => (hedef.tur === 'kendi' ? router.navigate('/profil') : router.push({ pathname: '/kisi/[kullaniciAdi]', params: { kullaniciAdi: hedef.kullaniciAdi } }))
                : undefined
            }
          >
            {ad}
          </Text>
          <Text style={s.metin} selectable>
            {y.metin}
          </Text>
        </View>
        <View style={s.eylemler}>
          <Text style={s.eylemMetni}>{paylasimZamani(y.olusturmaAni)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${y.begendim ? 'Yorum beğenisini kaldır' : 'Yorumu beğen'}${y.begeniAdedi > 0 ? `, ${y.begeniAdedi} beğeni` : ''}`}
            accessibilityState={{ selected: y.begendim }}
            onPress={onBegen}
            style={({ pressed }) => [s.eylem, pressed && s.basili]}
          >
            <Ionicons name={y.begendim ? 'heart' : 'heart-outline'} size={15} color={y.begendim ? '#EC003F' : renk.soluk} />
            <Text style={[s.eylemMetni, y.begendim && s.begenildi]}>{y.begeniAdedi > 0 ? y.begeniAdedi : 'Beğen'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${ad}: yanıtla`} onPress={onYanitla} style={({ pressed }) => [s.eylem, pressed && s.basili]}>
            <Text style={s.eylemMetni}>Yanıtla</Text>
          </Pressable>
          {y.silebilir ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${ad}: yorumu sil`} onPress={onSil} style={({ pressed }) => [s.eylem, pressed && s.basili]}>
              <Text style={s.eylemMetni}>Sil</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/* Yorum ve yanıt taslağı ayrı: "Yanıtla"ya basmak yarım yazılmış yorumu silmez (web'de iki ayrı kutu). */
export function YorumYazma({
  postId,
  yanit,
  onVazgec,
  onGonderildi,
  altBosluk,
}: {
  postId: string;
  yanit: YanitHedefi | null;
  onVazgec: () => void;
  onGonderildi: () => void;
  altBosluk: number;
}) {
  const [yorumMetni, setYorumMetni] = useState('');
  const [yanitMetni, setYanitMetni] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const kilit = useRef(false);
  const girdi = useRef<ComponentRef<typeof TextInput>>(null);
  const metin = yanit ? yanitMetni : yorumMetni;
  const yaz = yanit ? setYanitMetni : setYorumMetni;

  useEffect(() => {
    setHata(null);
    if (!yanit) return;
    setYanitMetni(yanit.ad ? `@${yanit.ad} ` : '');
    girdi.current?.focus();
  }, [yanit]);

  const bos = !metin.trim();
  const gonder = () => {
    if (bos) return;
    void kilitliCalistir(kilit, async () => {
      setGonderiliyor(true);
      setHata(null);
      try {
        await yorumYaz(postId, metin, yanit?.ustId ?? null);
        yaz('');
        onGonderildi();
      } catch (e) {
        setHata(cumle(e, 'Yorum gönderilemedi.'));
      } finally {
        setGonderiliyor(false);
      }
    });
  };

  const yerTutucu = yanit ? 'Yanıt yaz…' : 'Yorum yaz…';
  return (
    <View style={[s.yazma, { paddingBottom: bosluk.s + altBosluk }]}>
      {yanit ? (
        <View style={s.yanitBandi}>
          <Text style={s.yanitMetni} numberOfLines={1}>
            {yanit.ad ? `@${yanit.ad} kişisine yanıt` : 'Yanıt yazıyorsun'}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Yanıttan vazgeç" disabled={gonderiliyor} onPress={onVazgec} style={({ pressed }) => [s.vazgec, pressed && s.basili]}>
            <Text style={s.vazgecMetni}>Vazgeç</Text>
          </Pressable>
        </View>
      ) : null}
      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}
      <View style={s.yazmaSatiri}>
        <TextInput
          ref={girdi}
          value={metin}
          onChangeText={yaz}
          multiline
          maxLength={YORUM_EN_FAZLA}
          editable={!gonderiliyor}
          placeholder={yerTutucu}
          placeholderTextColor={renk.soluk}
          accessibilityLabel={yanit ? 'Yanıt' : 'Yorum'}
          style={s.girdi}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={gonderiliyor ? 'Gönderiliyor' : 'Gönder'}
          accessibilityState={{ disabled: gonderiliyor || bos, busy: gonderiliyor }}
          disabled={gonderiliyor || bos}
          onPress={gonder}
          style={({ pressed }) => [s.gonder, (gonderiliyor || bos) && s.kapali, pressed && s.basili]}
        >
          {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.gonderMetni}>Gönder</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  satir: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingTop: bosluk.m },
  /* Yanıt, üst yorumun metniyle aynı hizadan başlıyor: 14 + 32 + 10. */
  yanitSatiri: { paddingLeft: 56, paddingTop: bosluk.s },
  govde: { flex: 1, minWidth: 0 },
  balon: { alignSelf: 'flex-start', maxWidth: '100%', borderRadius: kose.l, backgroundColor: renk.gri, paddingHorizontal: bosluk.m, paddingVertical: bosluk.s },
  ad: { alignSelf: 'flex-start', fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  metin: { fontSize: 14, lineHeight: 21, color: renk.metinKoyu },
  eylemler: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: bosluk.xs, paddingLeft: bosluk.s },
  eylem: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bosluk.xs, paddingHorizontal: bosluk.xs },
  eylemMetni: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.soluk },
  begenildi: { color: '#EC003F' },
  yazma: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, paddingHorizontal: bosluk.m, paddingTop: bosluk.s, gap: bosluk.xs },
  yazmaSatiri: { flexDirection: 'row', alignItems: 'flex-end', gap: bosluk.s },
  yanitBandi: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  yanitMetni: { flex: 1, fontSize: 13, lineHeight: 18, color: renk.ikincil },
  vazgec: { minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.s },
  vazgecMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.vurguKoyu },
  girdi: {
    flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.zemin,
    paddingHorizontal: bosluk.l, paddingTop: 11, paddingBottom: 11, fontSize: 14, lineHeight: 20, color: renk.metin,
  },
  gonder: { minHeight: 44, minWidth: 76, borderRadius: kose.tam, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center', paddingHorizontal: bosluk.l },
  gonderMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },
  kapali: { opacity: 0.4 },
  hata: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#B91C1C' },
  basili: { opacity: 0.6 },
});
