import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { adSatirlari, SIRALAMA_SECENEKLERI, sirketUclusu, UCLU, VARSAYILAN_SIRALAMA, type SiralamaDegeri } from '../ortak/ortak';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { sayiMetni } from '../veri/ilan-bicimi';
import { BOLGELER, type Bolge, type SeritSirketi } from '../veri/ilan-karti';
import { Simge } from './Simge';
import { SirketLogosu } from './SirketLogosu';

/*
  İLANLARIN SÜZGEÇ SATIRLARI — web MobilIlanSeridi: bölge hapları, şirket
  üçlüsü ve ok, sayı ve sıralama. Yatay kayan satır yok (kullanıcı kuralı):
  haplar genişliğe yayılıyor, şirketleri ok ilerletiyor. Süzme burada değil;
  durum ekrandan geliyor.
*/
export function IlanSeridi({
  bolge,
  onBolge,
  uygun,
  sirketler,
  secili,
  onSec,
  adet,
  siralama,
  onSiralama,
}: {
  bolge: Bolge;
  onBolge: (b: Bolge) => void;
  /** Yalnız girişli öğrencide. */
  uygun?: { acik: boolean; onDegis: () => void };
  sirketler: SeritSirketi[];
  secili: string[];
  onSec: (ad: string) => void;
  /** null: henüz bilinmiyor · undefined: ölçülemiyor, satırda sayı yok. */
  adet: number | null | undefined;
  siralama: SiralamaDegeri;
  onSiralama: (d: SiralamaDegeri) => void;
}) {
  const [secimAcik, setSecimAcik] = useState(false);
  /* "Senin İçin" açıkken "En yeni" seçeneği gerçekte uygunluk sırası. */
  const varsayilanAdi = uygun?.acik ? 'Sana uygun' : null;
  const secenek = SIRALAMA_SECENEKLERI.find((x) => x.deger === siralama) ?? SIRALAMA_SECENEKLERI[0];
  const adi = (x: (typeof SIRALAMA_SECENEKLERI)[number], kisa: boolean) =>
    x.deger === VARSAYILAN_SIRALAMA && varsayilanAdi ? varsayilanAdi : kisa ? x.kisa : x.etiket;

  return (
    <View style={s.kap}>
      <View style={s.satir}>
        {BOLGELER.map((b) => {
          const aktif = bolge === b.id && (b.id !== 'tumu' || secili.length === 0);
          return (
            <Pressable
              key={b.id}
              accessibilityRole="button"
              accessibilityState={{ selected: aktif }}
              onPress={() => onBolge(b.id)}
              style={({ pressed }) => [s.hap, s.bolge, aktif && s.hapEtkin, pressed && s.basili]}
            >
              <Text style={[s.bolgeMetni, aktif && s.beyaz]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {b.etiket}
              </Text>
            </Pressable>
          );
        })}
        {uygun ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: uygun.acik }}
            accessibilityLabel="Senin İçin: profiline uygun ilanlar"
            onPress={uygun.onDegis}
            style={({ pressed }) => [s.hap, s.bolge, uygun.acik && s.hapEtkin, pressed && s.basili]}
          >
            <Simge ad="parilti" boyut={16} renk={uygun.acik ? renk.vurguMetin : renk.vurgu} />
            <Text style={[s.bolgeMetni, uygun.acik && s.beyaz]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              Senin İçin
            </Text>
          </Pressable>
        ) : null}
      </View>

      {sirketler.length > 0 ? <Uclu sirketler={sirketler} secili={secili} onSec={onSec} /> : null}

      <View style={s.altSatir}>
        <Text style={s.adet} accessibilityLiveRegion="polite">
          {adet === null ? (
            'İlan sayısı yükleniyor…'
          ) : adet === undefined ? null : (
            <>
              <Text style={s.adetSayi}>{sayiMetni(adet)}</Text> ilan listeleniyor
            </>
          )}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sıralama: ${adi(secenek, false)}`}
          accessibilityHint="Sıralama seçeneklerini açar"
          onPress={() => setSecimAcik(true)}
          style={({ pressed }) => [s.hap, s.siralama, pressed && s.basili]}
        >
          <Text style={s.siralamaMetni} maxFontSizeMultiplier={1.2}>
            Sıralama: <Text style={s.adetSayi}>{adi(secenek, true)}</Text>
          </Text>
          <Simge ad="chevron-down" boyut={16} renk={renk.soluk} />
        </Pressable>
      </View>

      <SiralamaSecimi
        acik={secimAcik}
        kapat={() => setSecimAcik(false)}
        secili={secenek.deger}
        secenekler={SIRALAMA_SECENEKLERI.map((x) => ({ deger: x.deger, ad: adi(x, false) }))}
        onSec={onSiralama}
      />
    </View>
  );
}

/*
  ŞİRKET ÜÇLÜSÜ. Üç mü iki mi: haplar daralmıyor (flexShrink 0); üçüncüsü
  satırın dışına taşarsa o üçlüde iki hap çiziliyor. Ölçü onLayout'tan, web'in
  yaptığı gibi yazının gerçek genişliğinden; harf sayısından tahmin değil.
*/
function Uclu({ sirketler, secili, onSec }: { sirketler: SeritSirketi[]; secili: string[]; onSec: (ad: string) => void }) {
  const [baslangic, setBaslangic] = useState(0);
  const [en, setEn] = useState(0);
  const [ikili, setIkili] = useState<string | null>(null);
  const anahtar = `${en}|${sirketUclusu(sirketler, secili, baslangic)
    .gorunen.map((x) => x.ad)
    .join('|')}`;
  const { gorunen, sonraki, okVar } = sirketUclusu(sirketler, secili, baslangic, ikili === anahtar ? UCLU - 1 : UCLU);
  const olc = (e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    if (en > 0 && x + width > en + 1) setIkili(anahtar);
  };
  return (
    <View style={s.satir}>
      {/* `en` anahtarda: genişlik ilk kez ölçülünce haplar yeniden bağlanıp ölçülüyor. */}
      <View key={en} style={s.uclu} onLayout={(e) => setEn(Math.floor(e.nativeEvent.layout.width))}>
        {gorunen.map((x, i) => {
          const aktif = secili.includes(x.ad);
          return (
            <Pressable
              key={x.ad}
              accessibilityRole="button"
              accessibilityState={{ selected: aktif }}
              accessibilityLabel={x.ad}
              onPress={() => onSec(x.ad)}
              onLayout={i === gorunen.length - 1 ? olc : undefined}
              style={({ pressed }) => [s.hap, s.sirket, gorunen.length < UCLU && s.daralir, aktif && s.hapEtkin, pressed && s.basili]}
            >
              <SirketLogosu ad={x.ad} adres={x.logo} boyut={22} yuvarlak />
              <View style={s.daralir}>
                {adSatirlari(x.ad).map((satir) => (
                  <Text key={satir} style={[s.sirketAdi, aktif && s.beyaz]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                    {satir}
                  </Text>
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
      {okVar ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Sonraki şirketler" onPress={() => setBaslangic(sonraki)} style={({ pressed }) => [s.hap, s.ok, pressed && s.basili]}>
          <Simge ad="chevron-right" boyut={20} renk={renk.ikincil} />
        </Pressable>
      ) : null}
    </View>
  );
}

/*
  Webde telefonun kendi seçim kutusu açılıyor; React Native çekirdeğinde
  karşılığı yok (paket istiyor). Alttan açılan basit liste: Android geri
  tuşu ve dışına dokunma kapatıyor.
*/
function SiralamaSecimi({
  acik,
  kapat,
  secili,
  secenekler,
  onSec,
}: {
  acik: boolean;
  kapat: () => void;
  secili: SiralamaDegeri;
  secenekler: Array<{ deger: SiralamaDegeri; ad: string }>;
  onSec: (d: SiralamaDegeri) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={acik} transparent animationType="fade" onRequestClose={kapat} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={s.perde} onPress={kapat} accessibilityRole="button" accessibilityLabel="Sıralamayı kapat" />
      <View style={[s.secim, { paddingBottom: bottom + bosluk.m }]} accessibilityViewIsModal>
        <Text style={s.secimBasligi} accessibilityRole="header">
          İlanları sırala
        </Text>
        {secenekler.map((x) => (
          <Pressable
            key={x.deger}
            accessibilityRole="radio"
            accessibilityState={{ checked: x.deger === secili }}
            onPress={() => {
              onSec(x.deger);
              kapat();
            }}
            style={({ pressed }) => [s.secimSatiri, pressed && s.basili]}
          >
            <Text style={[s.secimMetni, x.deger === secili && s.secimEtkin]}>{x.ad}</Text>
            {x.deger === secili ? <Simge ad="check" boyut={20} renk={renk.vurgu} /> : null}
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  kap: { gap: bosluk.s },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hap: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: kose.tam,
    borderWidth: 1,
    borderColor: renk.griKenar,
    backgroundColor: renk.yuzey,
  },
  hapEtkin: { borderColor: renk.vurgu, backgroundColor: renk.vurgu },
  basili: { opacity: 0.7 },
  beyaz: { color: renk.vurguMetin },
  bolge: { flexGrow: 1, flexShrink: 1, gap: 4, paddingHorizontal: 8 },
  bolgeMetni: { flexShrink: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.metinKoyu },
  uclu: { flex: 1, flexDirection: 'row', gap: 4, overflow: 'hidden' },
  sirket: { flexGrow: 1, flexShrink: 0, gap: 4, paddingHorizontal: 5 },
  daralir: { flexShrink: 1, minWidth: 0 },
  sirketAdi: { fontSize: 11, lineHeight: 14, letterSpacing: -0.2, fontWeight: '600', color: renk.metinKoyu },
  ok: { width: 44 },
  altSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44 },
  adet: { flexShrink: 1, fontSize: 13, lineHeight: 20, color: renk.ikincil },
  adetSayi: { fontWeight: '700', color: renk.metin },
  siralama: { gap: 4, paddingLeft: 14, paddingRight: 10 },
  siralamaMetni: { fontSize: 13, lineHeight: 18, color: renk.ikincil },
  perde: { flex: 1, backgroundColor: 'rgba(15, 23, 43, 0.45)' },
  secim: { paddingTop: bosluk.l, paddingHorizontal: bosluk.l, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: renk.yuzey },
  secimBasligi: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin, marginBottom: 4 },
  secimSatiri: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m },
  secimMetni: { flexShrink: 1, fontSize: 15, lineHeight: 21, color: renk.metin },
  secimEtkin: { fontWeight: '700', color: renk.vurguKoyu },
});
