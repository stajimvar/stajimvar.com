import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import {
  kullaniciyiEngelle,
  paylasimiArsivle,
  paylasimiSikayetEt,
  paylasimMenusu,
  resmiSessizeAl,
  SIKAYET_ACIKLAMA_SINIRI,
  SIKAYET_SEBEPLERI,
  SosyalHata,
  yazarAdi,
  type AkisPaylasimi,
} from '../veri/topluluk';

/** Engel onayı ve yazımı: paylaşım menüsü ile başkasının profilindeki ⋯ ortak kullanıyor. */
export function engelOnayi(benId: string, hedefId: string, ad: string, onEngellendi: () => void) {
  Alert.alert(
    `${ad} engellensin mi?`,
    'Birbirinizin profilini göremez ve mesajlaşamazsınız. Bağlantınız varsa kalkar; engeli kaldırsan da geri gelmez. Karşı tarafa bildirim gitmez. Engelini Profil › Engellediklerim’den kaldırabilirsin.',
    [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Engelle',
        style: 'destructive',
        onPress: () => {
          kullaniciyiEngelle(benId, hedefId).then(onEngellendi, (e) =>
            Alert.alert('Engellenemedi', e instanceof SosyalHata ? e.message : 'Engellenemedi. Yeniden deneyebilirsin.'),
          );
        },
      },
    ],
  );
}

/*
  PAYLAŞIM ⋯ MENÜSÜ (mobil B6-5): "Şikâyet et" ve "Kullanıcıyı engelle".

  · BAŞKASININ paylaşımında açılır. Tek istisna kendi KULÜP gönderin: orada
    yalnız "Kulüpten kaldır" var (web KulupPaylasimMenusu). Kulüp gönderisi
    profilde görünmediği için kaldırmanın başka yolu yok; geri alma da yok,
    onay cümlesi bunu söylüyor.
  · Şikâyet kısa bir form (Alert değil): web'in tek şikâyet formundaki
    sebepler (MesajSikayet.tsx) + isteğe bağlı açıklama (500).
  · Engel onaylı (Alert): onay cümlesi web EngelMenusu'nun cümlesi; tek
    fark kaldırma yeri (mobilde Profil › Engellediklerim).
  · Resmî paylaşımda (kitle 'resmi') engel yerine "Sessize al": sunucu o
    dalda engeli tanımıyor (paylasimMenusu'daki gerekçe). Web'deki gibi
    onaysız; hata olursa cümle Alert ile.
  · Şikâyet sonrası kart bu oturumda listeden gizleniyor (çağıranın işi);
    kalıcı bir gizleme iddiası yok, sunucuda öyle bir kayıt yok.
*/
export function usePaylasimEylemleri({
  kullaniciId,
  onEngellendi,
  onSikayetEdildi,
  onSessizeAlindi,
  onKaldirildi,
}: {
  kullaniciId: string | null;
  onEngellendi: (yazarId: string) => void;
  onSikayetEdildi?: (postId: string) => void;
  onSessizeAlindi?: () => void;
  /** Sunucu kaldırmayı KABUL ETTİKTEN sonra. */
  onKaldirildi?: (p: AkisPaylasimi) => void;
}) {
  const [menu, setMenu] = useState<AkisPaylasimi | null>(null);
  const [sikayet, setSikayet] = useState<AkisPaylasimi | null>(null);

  const engelle = (p: AkisPaylasimi) => {
    if (kullaniciId) engelOnayi(kullaniciId, p.yazarId, yazarAdi(p.yazar), () => onEngellendi(p.yazarId));
  };

  const sessizeAl = () => {
    if (!kullaniciId) return;
    resmiSessizeAl(kullaniciId).then(
      () => onSessizeAlindi?.(),
      (e) => Alert.alert('Sessize alınamadı', e instanceof SosyalHata ? e.message : 'Sessize alınamadı. Yeniden deneyebilirsin.'),
    );
  };

  const kaldir = (p: AkisPaylasimi) =>
    Alert.alert('Paylaşımı kulüpten kaldır?', 'Kulüpte kimse göremez ve geri getiremezsin.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Kaldır',
        style: 'destructive',
        onPress: () => {
          paylasimiArsivle(p.id).then(
            () => onKaldirildi?.(p),
            (e) => Alert.alert('Kaldırılamadı', e instanceof SosyalHata && e.kod === 'satir-yok' ? e.message : 'Paylaşım kaldırılamadı. Yeniden deneyebilirsin.'),
          );
        },
      },
    ]);

  const benimMi = menu !== null && menu.yazarId === kullaniciId;
  const secenekler = menu && !benimMi ? paylasimMenusu(menu) : [];

  const katman = (
    <>
      <Modal visible={menu !== null} transparent animationType="fade" onRequestClose={() => setMenu(null)}>
        <Pressable style={s.perde} onPress={() => setMenu(null)} accessibilityLabel="Menüyü kapat">
          <Pressable style={s.tabaka} onPress={() => undefined}>
            {benimMi && menu?.kitle === 'kulup' ? (
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [s.menuSatiri, pressed && s.basili]}
                onPress={() => {
                  const p = menu;
                  setMenu(null);
                  kaldir(p);
                }}
              >
                <Text style={[yazi.govde, s.tehlike]}>Kulüpten kaldır</Text>
              </Pressable>
            ) : null}
            {secenekler.includes('sikayet') ? (
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [s.menuSatiri, pressed && s.basili]}
                onPress={() => {
                  const p = menu;
                  setMenu(null);
                  if (p) setSikayet(p);
                }}
              >
                <Text style={yazi.govde}>Şikâyet et</Text>
              </Pressable>
            ) : null}
            {secenekler.includes('engelle') ? (
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [s.menuSatiri, pressed && s.basili]}
                onPress={() => {
                  const p = menu;
                  setMenu(null);
                  if (p) engelle(p);
                }}
              >
                <Text style={[yazi.govde, s.tehlike]}>Kullanıcıyı engelle</Text>
              </Pressable>
            ) : null}
            {secenekler.includes('sessiz') ? (
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [s.menuSatiri, pressed && s.basili]}
                onPress={() => {
                  setMenu(null);
                  sessizeAl();
                }}
              >
                <Text style={yazi.govde}>Sessize al</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" style={({ pressed }) => [s.menuSatiri, pressed && s.basili]} onPress={() => setMenu(null)}>
              <Text style={[yazi.govde, s.vazgec]}>Vazgeç</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      {sikayet && kullaniciId ? (
        <SikayetPenceresi
          kullaniciId={kullaniciId}
          postId={sikayet.id}
          onKapat={(gonderildi) => {
            const id = sikayet.id;
            setSikayet(null);
            if (gonderildi) onSikayetEdildi?.(id);
          }}
        />
      ) : null}
    </>
  );

  return { menuyuAc: (p: AkisPaylasimi) => setMenu(p), katman };
}

function SikayetPenceresi({ kullaniciId, postId, onKapat }: { kullaniciId: string; postId: string; onKapat: (gonderildi: boolean) => void }) {
  const [sebep, setSebep] = useState<string | null>(null);
  const [aciklama, setAciklama] = useState('');
  const [durum, setDurum] = useState<'form' | 'gonderiliyor' | 'tamam'>('form');
  const [hata, setHata] = useState<string | null>(null);

  const gonder = async () => {
    if (!sebep || durum === 'gonderiliyor') return;
    setDurum('gonderiliyor');
    setHata(null);
    try {
      await paylasimiSikayetEt(kullaniciId, postId, sebep, aciklama);
      setDurum('tamam');
    } catch (e) {
      setHata(e instanceof SosyalHata ? e.message : 'Şikâyet gönderilemedi. Yeniden deneyebilirsin.');
      setDurum('form');
    }
  };

  const kapat = () => {
    if (durum !== 'gonderiliyor') onKapat(durum === 'tamam');
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={kapat}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.perde}>
        <View style={s.tabaka} accessibilityViewIsModal>
          <Text style={yazi.bolumBasligi} accessibilityRole="header">
            Paylaşımı şikâyet et
          </Text>
          {durum === 'tamam' ? (
            <>
              <Text style={yazi.govde} accessibilityLiveRegion="polite">
                Şikâyetin alındı.
              </Text>
              <Pressable accessibilityRole="button" onPress={kapat} style={({ pressed }) => [s.anaDugme, pressed && s.basili]}>
                <Text style={s.anaDugmeMetni}>Kapat</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={yazi.ikincil}>Neden şikâyet ediyorsun?</Text>
              <View accessibilityRole="radiogroup">
                {SIKAYET_SEBEPLERI.map((x) => {
                  const secili = sebep === x.deger;
                  return (
                    <Pressable
                      key={x.deger}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: secili }}
                      onPress={() => setSebep(x.deger)}
                      style={({ pressed }) => [s.secenek, pressed && s.basili]}
                    >
                      <View style={[s.radyo, secili && s.radyoSecili]}>{secili ? <View style={s.radyoIci} /> : null}</View>
                      <Text style={[yazi.govde, s.secenekMetni]}>{x.etiket}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={yazi.ikincil}>Açıklama (isteğe bağlı)</Text>
              <TextInput
                value={aciklama}
                onChangeText={setAciklama}
                multiline
                maxLength={SIKAYET_ACIKLAMA_SINIRI}
                accessibilityLabel="Açıklama (isteğe bağlı)"
                style={s.girdi}
                placeholderTextColor={renk.soluk}
              />
              {hata ? (
                <Text style={s.hata} accessibilityLiveRegion="polite">
                  {hata}
                </Text>
              ) : null}
              <View style={s.dugmeler}>
                <Pressable accessibilityRole="button" onPress={kapat} disabled={durum === 'gonderiliyor'} style={({ pressed }) => [s.ikinciDugme, pressed && s.basili]}>
                  <Text style={s.ikinciDugmeMetni}>Vazgeç</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !sebep || durum === 'gonderiliyor' }}
                  onPress={gonder}
                  disabled={!sebep || durum === 'gonderiliyor'}
                  style={({ pressed }) => [s.anaDugme, s.esnek, (!sebep || pressed) && s.basili]}
                >
                  {durum === 'gonderiliyor' ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.anaDugmeMetni}>Gönder</Text>}
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const s = StyleSheet.create({
  perde: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(2,6,23,0.45)' },
  tabaka: {
    backgroundColor: renk.yuzey,
    borderTopLeftRadius: kose.l + 8,
    borderTopRightRadius: kose.l + 8,
    padding: bosluk.xl,
    paddingBottom: bosluk.xxl,
    gap: bosluk.m,
  },
  menuSatiri: { minHeight: 48, justifyContent: 'center', paddingHorizontal: bosluk.s, borderRadius: kose.m },
  tehlike: { color: '#B91C1C', fontWeight: '600' },
  vazgec: { color: renk.ikincil },
  basili: { opacity: 0.6 },
  secenek: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingHorizontal: bosluk.xs },
  secenekMetni: { fontWeight: '600' },
  radyo: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: renk.soluk, alignItems: 'center', justifyContent: 'center' },
  radyoSecili: { borderColor: renk.vurgu },
  radyoIci: { width: 10, height: 10, borderRadius: 5, backgroundColor: renk.vurgu },
  girdi: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
    padding: bosluk.m,
    fontSize: 15,
    color: renk.metin,
    textAlignVertical: 'top',
  },
  hata: { color: '#B91C1C', fontSize: 14, fontWeight: '600' },
  dugmeler: { flexDirection: 'row', gap: bosluk.m },
  esnek: { flex: 1 },
  anaDugme: { minHeight: 48, paddingHorizontal: bosluk.xl, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 48, paddingHorizontal: bosluk.xl, borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
});
