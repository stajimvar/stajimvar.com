import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { KapsamSecici } from '../src/bilesenler/KapsamSecici';
import { KarsiGorseli } from '../src/bilesenler/KarsiGorseli';
import { ayniGunMu, gunAyraci, saatMetni, sonMesajOnizlemesi } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';
import {
  anDamgasi,
  gelenKutusunuDinle,
  karsiAdi,
  MesajHatasi,
  mesajSayaclariniGetir,
  rozetMetni,
  sohbetlerimiGetir,
  useOnPlanda,
  type SohbetKutusu,
  type SohbetOzeti,
} from '../src/veri/mesaj';

/*
  MESAJLAR (mobil B6-4): web'in SohbetListesi'nin karşılığı.
  · Kutu ve okunmamış sayısı sunucudan (`sohbetlerim`, `mesaj_sayaclari`);
    hangi sohbetin hangi kutuda durduğu burada hesaplanmıyor.
  · Gelen kutusu olayı (Realtime) liste ve sayacı SUNUCUDAN yeniden okutur;
    olay yükünden satır ya da sayı üretilmez. Kanal yalnız ekran odaktayken
    ve uygulama ön plandayken açık.
  · İlk okumada iskelet; olay ve aşağı çekme tazelemesinde liste yerinde
    kalır (web'deki gerekçe: her yeni mesajda liste yanıp sönmesin).
  · ?kutu=istekler (bildirimden) istekler kutusunu açar.
  · Metinler web'le aynı (sekme adları, boş durum, "İstek gönderildi").
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; sohbetler: SohbetOzeti[] };

const BOS: Record<SohbetKutusu, { baslik: string; metin: string }> = {
  gelen: { baslik: 'Henüz sohbetin yok.', metin: 'Bir öğrencinin profilinde "Mesaj"a basarak yazışma başlatabilirsin.' },
  istekler: {
    baslik: 'Mesaj isteğin yok.',
    metin: 'Bağlantın olmayan biri yazarsa isteği burada görürsün; kabul edene kadar sohbetlerine karışmaz.',
  },
};

const kutuyaCevir = (k: unknown): SohbetKutusu => (k === 'istekler' ? 'istekler' : 'gelen');

/*
  Sekme değil yığın ekranı (25 Aralık 2026): web telefonda olduğu gibi
  Topluluk başlığındaki simgeden, bildirimden ya da sohbetten açılıyor.
  Başlık ve geri düğmesi oturum durumundan bağımsız her zaman var.
*/
export default function MesajlarEkrani() {
  return (
    <>
      <Stack.Screen options={BASLIK('Mesajlar')} />
      <MesajlarIcerigi />
    </>
  );
}

function MesajlarIcerigi() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const parametre = useLocalSearchParams<{ kutu?: string }>();
  const [kutu, setKutu] = useState<SohbetKutusu>(kutuyaCevir(parametre.kutu));
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [bekleyenIstek, setBekleyenIstek] = useState<number | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);
  const onPlanda = useOnPlanda();

  /* Bildirimden her gelişte kutu yeniden uygulanır. */
  useEffect(() => {
    setKutu(kutuyaCevir(parametre.kutu));
  }, [parametre.kutu]);

  /*
    Sıra numarası: üst üste gelen okumalarda yalnız EN SON isteğin sonucu
    yazılır; eski kutunun geç gelen yanıtı yeni kutunun listesini ezmez.
  */
  const sira = useRef(0);
  const kutuRef = useRef(kutu);
  kutuRef.current = kutu;

  const yukle = useCallback(
    (bicim: 'ilk' | 'sessiz' | 'cekme') => {
      if (!kullaniciId) return;
      const benim = ++sira.current;
      if (bicim === 'ilk') setDurum({ durum: 'yukleniyor' });
      if (bicim === 'cekme') setYenileniyor(true);
      mesajSayaclariniGetir().then((x) => {
        if (benim === sira.current) setBekleyenIstek(x ? x.bekleyenIstek : null);
      });
      sohbetlerimiGetir(kutuRef.current)
        .then(
          (sohbetler) => {
            if (benim === sira.current) setDurum({ durum: 'veri', sohbetler });
          },
          (e) => {
            if (benim !== sira.current) return;
            const tur: KatalogHataTuru = e instanceof MesajHatasi ? (e.kod === 'baglanti' ? 'baglanti' : 'sunucu') : hataTuru(e);
            /* Tazelemede liste varsa yerinde kalır; ilk okumada hata ekranı. */
            setDurum((d) => (bicim !== 'ilk' && d.durum === 'veri' ? d : { durum: 'hata', tur }));
          },
        )
        .finally(() => {
          if (bicim === 'cekme') setYenileniyor(false);
        });
    },
    [kullaniciId],
  );

  /* Kutu değişti (seçici ya da bildirim) ya da oturum geldi: başka bir liste, iskelet. */
  useEffect(() => {
    yukle('ilk');
  }, [kutu, yukle]);

  /*
    Odak + ön plan: dönüşte (sohbetten, arka plandan) sunucudan yeniden oku
    ve gelen kutusunu dinle. Odak gidince ya da uygulama arka plana geçince
    temizleyici kanalı kapatır. İlk odakta okuma yukarıdaki etkide; burada
    tekrar istek atılmaz.
  */
  const ilkOdak = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId || !onPlanda) return;
      if (ilkOdak.current) ilkOdak.current = false;
      else yukle('sessiz');
      const kapat = gelenKutusunuDinle(() => yukle('sessiz'));
      return () => kapat();
    }, [kullaniciId, onPlanda, yukle]),
  );

  if (oturum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }

  if (oturum.durum === 'misafir') {
    return (
      <ScrollView contentContainerStyle={s.misafir}>
        <Text style={yazi.ekranBasligi}>Mesajlar</Text>
        <Text style={yazi.govde}>Mesajlarını görmek ve yanıtlamak için giriş yap.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const secenekler: { id: SohbetKutusu; etiket: string }[] = [
    { id: 'gelen', etiket: 'Sohbetler' },
    { id: 'istekler', etiket: bekleyenIstek !== null && bekleyenIstek > 0 ? `İstekler (${bekleyenIstek})` : 'İstekler' },
  ];

  return (
    <View style={s.sayfa}>
      <View style={s.secici}>
        <KapsamSecici<SohbetKutusu> secili={kutu} onSec={setKutu} secenekler={secenekler} />
      </View>
      {durum.durum === 'yukleniyor' ? (
        <View style={s.icerik} accessible accessibilityLabel="Yükleniyor">
          {[0, 1, 2].map((i) => (
            <SatirIskeleti key={i} />
          ))}
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle('ilk')} sunucuMetni="Mesajlar şu an yüklenemedi." />
      ) : (
        <FlatList
          data={durum.sohbetler}
          keyExtractor={(x) => x.sohbetId}
          contentContainerStyle={s.icerik}
          renderItem={({ item }) => <SohbetSatiri sohbet={item} />}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.s }} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle('cekme')} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={
            <View style={s.bos}>
              <Text style={[yazi.govde, s.bosBaslik]}>{BOS[kutu].baslik}</Text>
              <Text style={[yazi.ikincil, s.bosMetin]}>{BOS[kutu].metin}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

/** Listedeki zaman: bugünse saat ("14:05"), değilse "Dün" ya da takvim tarihi. */
function listeZamani(damga: string): string {
  const an = anDamgasi(damga);
  return ayniGunMu(an, new Date()) ? saatMetni(an) : gunAyraci(an);
}

function SohbetSatiri({ sohbet }: { sohbet: SohbetOzeti }) {
  const ad = karsiAdi(sohbet);
  const gorunenAd = ad ?? 'Bu profil şu anda görüntülenemiyor';
  const okunmamis = rozetMetni(sohbet.okunmamis);
  const onizleme = sonMesajOnizlemesi(sohbet.sonMesaj, sohbet.sonMesajBenim);
  /* Benim açtığım ve henüz kabul edilmemiş istek (web'deki etiket). */
  const istekGonderildi = sohbet.durum === 'istek' && sohbet.benBaslattim;
  const zaman = listeZamani(sohbet.sonMesajAni);
  const etiket = [
    gorunenAd,
    sohbet.karsiResmiMi ? 'resmî hesap' : null,
    okunmamis ? `${okunmamis} okunmamış mesaj` : null,
    istekGonderildi ? 'İstek gönderildi' : null,
    onizleme,
    zaman,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={etiket}
      onPress={() => router.push({ pathname: '/sohbet/[id]', params: { id: sohbet.sohbetId } })}
      style={({ pressed }) => [s.satir, pressed && s.basili]}
    >
      <KarsiGorseli ad={ad ?? '?'} logo={sohbet.karsiLogoAdresi} boyut={48} />
      <View style={s.metinler}>
        <View style={s.ustSatir}>
          <Text style={[s.ad, okunmamis ? s.adOkunmamis : null]} numberOfLines={1}>
            {gorunenAd}
          </Text>
          {sohbet.karsiResmiMi ? (
            <Ionicons name="checkmark-circle" size={16} color={renk.vurgu} accessibilityElementsHidden importantForAccessibility="no" />
          ) : null}
          <Text style={s.zaman}>{zaman}</Text>
        </View>
        <View style={s.altSatir}>
          {istekGonderildi ? (
            <View style={s.istekEtiketi}>
              <Text style={s.istekEtiketiMetni}>İstek gönderildi</Text>
            </View>
          ) : null}
          <Text style={[s.onizleme, okunmamis ? s.onizlemeOkunmamis : null]} numberOfLines={1}>
            {onizleme ?? ''}
          </Text>
          {okunmamis ? (
            <View style={s.rozet}>
              <Text style={s.rozetMetni}>{okunmamis}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/* Gerçek satırla aynı ölçü; sahte metin yok, sabit (Iskelet.tsx'teki gerekçe). */
function SatirIskeleti() {
  return (
    <View style={[s.satir, s.iskeletAraligi]} importantForAccessibility="no-hide-descendants">
      <View style={s.iskeletDaire} />
      <View style={[s.metinler, { gap: bosluk.s }]}>
        <View style={[s.iskeletCubuk, { width: '45%', height: 14 }]} />
        <View style={[s.iskeletCubuk, { width: '75%' }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  misafir: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  secici: { paddingHorizontal: bosluk.l, paddingTop: bosluk.l },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl, flexGrow: 1 },
  satir: {
    minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.m,
    borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar,
  },
  basili: { opacity: 0.7 },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  ustSatir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ad: { ...yazi.kartBasligi, fontSize: 15, flexShrink: 1 },
  adOkunmamis: { fontWeight: '800' },
  zaman: { ...yazi.kucuk, color: renk.ikincil, marginLeft: 'auto', paddingLeft: bosluk.s },
  altSatir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  onizleme: { ...yazi.ikincil, flex: 1 },
  onizlemeOkunmamis: { color: renk.metin, fontWeight: '700' },
  istekEtiketi: { borderWidth: 1, borderColor: renk.kenar, borderRadius: kose.tam, paddingHorizontal: bosluk.s, paddingVertical: 2 },
  istekEtiketiMetni: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: renk.ikincil },
  rozet: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  rozetMetni: { color: renk.vurguMetin, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  bos: { paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l, gap: bosluk.xs },
  bosBaslik: { textAlign: 'center', fontWeight: '700' },
  bosMetin: { textAlign: 'center' },
  iskeletAraligi: { marginBottom: bosluk.s },
  iskeletDaire: { width: 48, height: 48, borderRadius: 24, backgroundColor: renk.iskelet },
  iskeletCubuk: { height: 12, borderRadius: 6, backgroundColor: renk.iskelet },
});
