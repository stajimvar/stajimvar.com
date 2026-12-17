import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import { Children, Fragment, isValidElement, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  HESAP VE AYARLAR SATIRI (Profil v3). Beyaz yuvarlak köşeli grup kartı
  içinde ince ayraçlı satır: mavi çizgi simge, başlık, isteğe bağlı gri
  alt açıklama, sağda hedefin türünü söyleyen işaret.

  DÖRT HEDEF TÜRÜ, DÖRT AYRI İŞARET — kullanıcı dokunmadan ne olacağını
  görsün:
  · hedef      → uygulama içi ekran, chevron, rol 'link'.
  · webAdresi  → stajimvar.com, open-outline + "stajimvar.com'da açılır",
                 rol 'link'. Tarayıcı açılamazsa sessiz kalır, çökmez.
  · yakinda    → gerçek hedefi YOK: dokunulamaz (disabled), sağda açıkça
                 "Yakında" yazar. Kullanıcı kararı (14 Aralık 2026):
                 hazır olmayan bölüm görünür ama çalışıyormuş gibi
                 davranmaz; bu yüzden ne chevron ne dokunma geri bildirimi var.
  · eylem      → ekrandaki bir işlem (Çıkış Yap); rol 'button', meşgulken
                 dönen gösterge ve disabled.
  Simge dekoratif; erişilebilirlik etiketi başlık + açıklamadan kuruluyor.
  Metin bloğu flex:1, sağ işaret sabit: 360 dp'de uzun başlık iki satıra
  kırılır, işareti itmez.
*/
type Ortak = { metin: string; aciklama?: string; simge: SimgeAdi; tehlike?: boolean };
type Hedefler =
  | { hedef: Href; webAdresi?: never; yakinda?: never; eylem?: never }
  | { webAdresi: string; hedef?: never; yakinda?: never; eylem?: never }
  | { yakinda: true; hedef?: never; webAdresi?: never; eylem?: never }
  | { eylem: () => void; mesgul?: boolean; hedef?: never; webAdresi?: never; yakinda?: never };

export const WEB_NOTU = "stajimvar.com'da açılır";

export function AyarSatiri(p: Ortak & Hedefler) {
  const { metin, simge, tehlike } = p;
  const web = 'webAdresi' in p && p.webAdresi ? p.webAdresi : null;
  const yakinda = 'yakinda' in p && p.yakinda === true;
  const eylem = 'eylem' in p && p.eylem ? p.eylem : null;
  const mesgul = 'mesgul' in p && p.mesgul === true;
  const alt = web ? [p.aciklama, WEB_NOTU].filter(Boolean).join(' · ') : p.aciklama;
  const renkMetin = tehlike ? KIRMIZI : renk.metin;
  const renkSimge = tehlike ? KIRMIZI : yakinda ? renk.soluk : renk.vurgu;

  const git = () => {
    if (yakinda || mesgul) return;
    if (eylem) eylem();
    else if (web) Linking.openURL(web).catch(() => undefined);
    else if ('hedef' in p && p.hedef) router.push(p.hedef);
  };

  return (
    <Pressable
      accessibilityRole={eylem ? 'button' : 'link'}
      accessibilityLabel={[metin, alt, yakinda ? 'Yakında' : null].filter(Boolean).join('. ')}
      accessibilityState={{ disabled: yakinda || mesgul, busy: mesgul }}
      disabled={yakinda || mesgul}
      onPress={git}
      style={({ pressed }) => [s.satir, pressed && !yakinda && s.basili]}
    >
      <View style={s.simge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {mesgul ? <ActivityIndicator color={renkSimge} /> : <Ionicons name={simge} size={22} color={renkSimge} />}
      </View>
      <View style={s.metinler}>
        <Text style={[s.baslik, { color: yakinda ? renk.ikincil : renkMetin }]} numberOfLines={2}>
          {metin}
        </Text>
        {alt ? (
          /* kucuk'un soluk rengi beyazda ~3,2:1 (WCAG formülüyle hesaplandı, cihazda ölçülmedi); küçük alt satırda ikincil renk. */
          <Text style={[yazi.kucuk, s.alt]} numberOfLines={2}>
            {alt}
          </Text>
        ) : null}
      </View>
      {yakinda ? (
        <View style={s.yakinda}>
          <Text style={s.yakindaMetni}>Yakında</Text>
        </View>
      ) : eylem ? null : (
        <Ionicons name={web ? 'open-outline' : 'chevron-forward'} size={20} color={renk.soluk} />
      )}
    </Pressable>
  );
}

/** Grup kartı: satırlar arasına ince ayraç koyar (ilkinin üstüne değil). */
export function AyarGrubu({ children, etiket }: { children: ReactNode; etiket?: string }) {
  const satirlar = Children.toArray(children).filter(isValidElement);
  return (
    <View style={s.grup} accessibilityLabel={etiket}>
      {satirlar.map((c, i) => (
        <Fragment key={c.key ?? i}>
          {i > 0 ? <View style={s.ayrac} /> : null}
          {c}
        </Fragment>
      ))}
    </View>
  );
}

/* Ekranın önceki çıkış/silme kırmızısı (web'in red-700'ü); yeni renk belirteci eklenmedi. */
export const KIRMIZI = '#B91C1C';

const s = StyleSheet.create({
  grup: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, overflow: 'hidden' },
  ayrac: { height: StyleSheet.hairlineWidth, backgroundColor: renk.kenar, marginLeft: bosluk.l + 28 + bosluk.m },
  satir: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    paddingHorizontal: bosluk.l,
    paddingVertical: bosluk.m,
  },
  simge: { width: 28, alignItems: 'center' },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  baslik: { fontSize: 16, lineHeight: 21, fontWeight: '600' },
  alt: { color: renk.ikincil, fontSize: 13, lineHeight: 17 },
  yakinda: { borderRadius: kose.tam, backgroundColor: renk.iskelet, paddingHorizontal: bosluk.s, paddingVertical: 2 },
  yakindaMetni: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.ikincil },
  basili: { backgroundColor: renk.zemin },
});
