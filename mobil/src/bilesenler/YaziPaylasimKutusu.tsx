import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import {
  olusturmaAnahtari,
  PAYLASIM_CUMLELERI,
  PAYLASIM_TURLERI,
  SosyalHata,
  topluluklariGetir,
  yaziPaylas,
  YAZI_EN_FAZLA,
  type PaylasimKitlesi,
  type PaylasimTuru,
} from '../veri/topluluk';
import { KarsiGorseli } from './KarsiGorseli';
import { SecimPenceresi } from './SecimPenceresi';
import { Simge } from './Simge';

/*
  HIZLI PAYLAŞIM — web YaziPaylasimKutusu'nun telefon (`siki`) hâli:
  Topluluk akışının ve kendi profilinin üstünde. Kapalıyken tek satır
  (avatar, alan, fotoğraf); odakta tür, kitle ve Paylaş satırı açılıyor.
  Odak kalkınca kapanmıyor: seçim penceresi açılınca da odak kalkıyor ve
  kutu kapansaydı yazı ile seçim gözden kaybolurdu. Paylaşınca kapanıyor.

  Ön koşul (profil yayında + alan) sağlanmıyorsa alan yazdırmıyor, sebebi
  yazıyor. Alan grubu üyeliği yalnız kitle penceresi ilk açıldığında
  okunuyor: akış açılırken fazladan istek atılmasın.
*/
export function YaziPaylasimKutusu({
  ad,
  avatarYolu,
  izin,
  sirketMi = false,
  onTamamlandi,
  yerTutucu = 'Ne düşünüyorsun?',
}: {
  ad: string;
  avatarYolu: string | null;
  /** Web'in paylasabilirMi kapısı; undefined: henüz okunmadı. */
  izin: boolean | undefined;
  /** Şirket sayfasının kitlesi ayrı; yazı paylaşımının kitleleri ona kapalı. */
  sirketMi?: boolean;
  onTamamlandi: () => void;
  yerTutucu?: string;
}) {
  const [acik, setAcik] = useState(false);
  const [metin, setMetin] = useState('');
  const [tur, setTur] = useState<PaylasimTuru | ''>('');
  const [kitle, setKitle] = useState<PaylasimKitlesi>('baglantilarim');
  const [pencere, setPencere] = useState<'tur' | 'kitle' | null>(null);
  const [uyelik, setUyelik] = useState<'bilinmiyor' | 'uye' | 'uye-degil' | 'hata'>('bilinmiyor');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  /* Aynı metnin tekrar denemesi ikinci taslak açmasın; başarıdan sonra yeni anahtar. */
  const anahtar = useRef(olusturmaAnahtari());

  const izinli = izin === true && !sirketMi;
  const engel = acik && izin !== undefined && !izinli;
  const bos = metin.trim() === '';

  const kitleAc = () => {
    setPencere('kitle');
    if (uyelik === 'uye' || uyelik === 'uye-degil') return;
    topluluklariGetir().then(
      (l) => setUyelik(l.some((t) => t.uyeMiyim) ? 'uye' : 'uye-degil'),
      () => setUyelik('hata'),
    );
  };

  const gonder = async () => {
    if (gonderiliyor || bos || !izinli) return;
    setGonderiliyor(true);
    setHata(null);
    try {
      await yaziPaylas({ istemciAnahtari: anahtar.current, metin, kitle, tur: tur || null });
      anahtar.current = olusturmaAnahtari();
      setMetin('');
      setTur('');
      setAcik(false);
      onTamamlandi();
    } catch (e) {
      setHata(e instanceof SosyalHata ? e.message : 'Paylaşım tamamlanamadı. Bağlantını kontrol edip yeniden dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <View style={s.kutu}>
      <View style={s.satir}>
        <KarsiGorseli ad={ad} logo={null} yol={avatarYolu} boyut={44} />
        <TextInput
          value={metin}
          onChangeText={setMetin}
          onFocus={() => setAcik(true)}
          editable={!gonderiliyor}
          multiline
          maxLength={YAZI_EN_FAZLA}
          placeholder={yerTutucu}
          placeholderTextColor={renk.soluk}
          accessibilityLabel="Paylaşım metni"
          style={[s.alan, acik && s.alanAcik]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fotoğraf paylaş"
          onPress={() => router.push('/paylasim-olustur')}
          style={({ pressed }) => [s.foto, pressed && s.basili]}
        >
          <Simge ad="image" boyut={24} renk={renk.vurgu} />
        </Pressable>
      </View>
      {engel ? (
        <Text style={s.not} accessibilityLiveRegion="polite">
          {sirketMi ? 'Şirket sayfasından yalnız fotoğraflı paylaşım yapılabiliyor; fotoğraf düğmesini kullan.' : PAYLASIM_CUMLELERI['toplulukta-degil']}
        </Text>
      ) : null}
      {acik && !engel ? (
        <>
          <View style={s.eylemler}>
            <Secici etiket={`Tür: ${PAYLASIM_TURLERI.find((t) => t.deger === tur)?.etiket ?? 'Genel'}`} ac={() => setPencere('tur')} />
            <Secici etiket={kitle === 'alan-toplulugum' ? 'Alan grubum' : 'Bağlantılarım'} okuyucu={`Kimler görebilir: ${kitle === 'alan-toplulugum' ? 'Alan grubum' : 'Bağlantılarım'}`} ac={kitleAc} />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: bos || gonderiliyor || !izinli, busy: gonderiliyor }}
              accessibilityLabel="Paylaş"
              disabled={bos || gonderiliyor || !izinli}
              onPress={() => void gonder()}
              style={({ pressed }) => [s.paylas, (bos || !izinli) && s.sonuk, pressed && s.basili]}
            >
              {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.paylasMetni}>Paylaş</Text>}
            </Pressable>
          </View>
          <Text style={s.sayac}>
            {metin.length}/{YAZI_EN_FAZLA}
          </Text>
        </>
      ) : null}
      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}

      <SecimPenceresi<PaylasimTuru | ''>
        acik={pencere === 'tur'}
        kapat={() => setPencere(null)}
        baslik="Paylaşım türü"
        secili={tur}
        onSec={setTur}
        secenekler={[{ deger: '', ad: 'Genel' }, ...PAYLASIM_TURLERI.map((t) => ({ deger: t.deger, ad: t.etiket }))]}
      />
      <SecimPenceresi<PaylasimKitlesi>
        acik={pencere === 'kitle'}
        kapat={() => setPencere(null)}
        baslik="Kimler görebilir?"
        secili={kitle}
        onSec={setKitle}
        secenekler={[
          { deger: 'baglantilarim', ad: 'Bağlantılarım' },
          {
            deger: 'alan-toplulugum',
            ad: 'Alan grubum',
            kapali:
              uyelik === 'uye'
                ? undefined
                : uyelik === 'bilinmiyor'
                  ? 'Grup üyeliğin okunuyor…'
                  : uyelik === 'hata'
                    ? 'Grup üyeliğin okunamadı.'
                    : 'Bölümünün kulübüne katılınca açılıyor.',
          },
        ]}
      />
    </View>
  );
}

function Secici({ etiket, okuyucu, ac }: { etiket: string; okuyucu?: string; ac: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={okuyucu ?? etiket}
      accessibilityHint="Seçenekleri açar"
      onPress={ac}
      style={({ pressed }) => [s.secici, pressed && s.basili]}
    >
      <Text style={s.seciciMetni} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {etiket}
      </Text>
      <Simge ad="chevron-down" boyut={16} renk={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  kutu: { gap: bosluk.s, paddingHorizontal: bosluk.l, paddingVertical: bosluk.m, backgroundColor: renk.yuzey, borderBottomWidth: 1, borderBottomColor: renk.griKenar },
  satir: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  alan: {
    flex: 1, minWidth: 0, minHeight: 44, maxHeight: 140, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10,
    borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.zemin,
    fontSize: 16, lineHeight: 22, color: renk.metin, textAlignVertical: 'top',
  },
  alanAcik: { minHeight: 72, backgroundColor: renk.yuzey },
  foto: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  eylemler: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  secici: {
    flexShrink: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 12, paddingRight: 8,
    borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  seciciMetni: { flexShrink: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.metinKoyu },
  paylas: { marginLeft: 'auto', minHeight: 44, minWidth: 84, paddingHorizontal: bosluk.l, borderRadius: kose.tam, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  paylasMetni: { color: renk.vurguMetin, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  sonuk: { opacity: 0.5 },
  sayac: { alignSelf: 'flex-end', fontSize: 12, lineHeight: 16, color: renk.soluk },
  not: { fontSize: 13, lineHeight: 18, color: renk.ikincil },
  hata: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#C70036' },
  basili: { opacity: 0.7 },
});
