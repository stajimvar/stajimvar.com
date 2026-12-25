import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { basvurulduMu, calculateInternshipMatch, gosterilecekUyum, seninIcinSec, type StudentProfile } from '../../ortak/ortak';
import { bosluk } from '../../tema/olcu';
import { renk } from '../../tema/renkler';
import { ONE_CIKAN_ADEDI, type AnaSayfaVerisi, type TembelDurum } from '../../veri/ana-sayfa';
import type { IlanOzeti, YuklemeSonucu } from '../../veri/katalog';
import { BaglantiHatasi } from '../BaglantiHatasi';
import { useBasvurular, useKayitlar, useOnayliSirketler } from '../ilan-durumu';
import { IlanKartiIskeleti } from '../Iskelet';
import { Simge } from '../Simge';
import { ilanlaraGit, ilaniAc } from '../yonlendirme';
import { BolumBasligi } from './Bolumler';
import { VitrinKarti } from './VitrinKarti';

/*
  ÖNE ÇIKAN İLANLAR — web'deki dört sekme: Senin İçin, Yeni İlanlar, Popüler,
  Son Başvuru. İlk ikisi zaten inen katalog sayfasından ve iki ilanı yoksa
  çizilmiyor. Popüler ile Son Başvuru ilk dokunuşta okunuyor: içleri baştan
  bilinmediği için sekme hep duruyor, boşsa altında yazıyor.
  `ogrenciBekleniyor`: öğrencide profil gelmeden çizilseydi varsayılan sekme
  bir an "Yeni İlanlar" görünüp "Senin İçin"e sıçrardı.
*/
export type TembelSekme = 'populer' | 'son-basvuru';
type SekmeId = 'senin-icin' | 'yeni' | TembelSekme;
const tembelMi = (id: SekmeId): id is TembelSekme => id === 'populer' || id === 'son-basvuru';
const BOS_SEKME: Record<TembelSekme, string> = {
  populer: 'Henüz başvuru alan ilan yok.',
  'son-basvuru': 'Son başvuru tarihi yaklaşan ilan yok.',
};

export function OneCikanIlanlar({
  durum,
  populer,
  sonBasvuru,
  ogrenci,
  ogrenciBekleniyor,
  kullaniciId,
  onTekrar,
  onSekme,
  onSekmeTekrar,
}: {
  durum: YuklemeSonucu<AnaSayfaVerisi> | { durum: 'yukleniyor' };
  populer: TembelDurum<IlanOzeti[]>;
  sonBasvuru: TembelDurum<IlanOzeti[]>;
  ogrenci: StudentProfile | null;
  ogrenciBekleniyor: boolean;
  kullaniciId: string | null;
  onTekrar: () => void;
  onSekme: (id: TembelSekme) => void;
  onSekmeTekrar: (id: TembelSekme) => void;
}) {
  const kayitlar = useKayitlar(kullaniciId);
  const basvurular = useBasvurular(ogrenci?.id ?? null);
  const onaylilar = useOnayliSirketler();
  const [secili, setSecili] = useState<SekmeId | null>(null);
  const katalog = durum.durum === 'veri' ? durum.veri.ilanlar : null;
  const seninIcin = useMemo(
    () =>
      katalog && ogrenci
        ? ((seninIcinSec(katalog, ogrenci, { adet: ONE_CIKAN_ADEDI, ilanOf: (k: IlanOzeti) => k.ham })?.kayitlar ?? []) as IlanOzeti[])
        : [],
    [katalog, ogrenci],
  );
  const listesi = (d: TembelDurum<IlanOzeti[]>) => (d?.durum === 'veri' ? d.veri : []);
  const sekmeler = (
    [
      { id: 'senin-icin', etiket: 'Senin İçin', ilanlar: seninIcin },
      { id: 'yeni', etiket: 'Yeni İlanlar', ilanlar: katalog?.slice(0, ONE_CIKAN_ADEDI) ?? [] },
      { id: 'populer', etiket: 'Popüler', ilanlar: listesi(populer) },
      { id: 'son-basvuru', etiket: 'Son Başvuru', ilanlar: listesi(sonBasvuru) },
    ] as Array<{ id: SekmeId; etiket: string; ilanlar: IlanOzeti[] }>
  ).filter((x) => tembelMi(x.id) || x.ilanlar.length >= 2);
  const aktif = sekmeler.find((x) => x.id === secili) ?? sekmeler[0];
  const tembel = !tembelMi(aktif.id) ? null : { id: aktif.id, durum: aktif.id === 'populer' ? populer : sonBasvuru };

  const sekmeSec = (id: SekmeId) => {
    setSecili(id);
    if (tembelMi(id)) onSekme(id);
  };
  const iskelet = (
    <View style={s.kartlar} accessible accessibilityLabel="İlanlar yükleniyor">
      {[0, 1, 2].map((i) => (
        <IlanKartiIskeleti key={i} />
      ))}
    </View>
  );

  return (
    <View style={s.bolum}>
      <BolumBasligi
        baslik="Öne Çıkan İlanlar"
        sag={
          <Pressable accessibilityRole="link" onPress={() => ilanlaraGit()} style={({ pressed }) => [s.tumu, pressed && s.basili]}>
            <Text style={s.tumuMetni}>Tüm İlanları Gör</Text>
            <Simge ad="arrow-right" boyut={16} renk={renk.vurguKoyu} />
          </Pressable>
        }
      />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={onTekrar} />
      ) : durum.durum === 'yukleniyor' || ogrenciBekleniyor ? (
        iskelet
      ) : katalog?.length === 0 ? (
        <Text style={s.bos}>Şu an yayında ilan yok.</Text>
      ) : (
        <>
          <View style={s.sekmeler} accessibilityRole="tablist">
            {sekmeler.map((x) => {
              const etkin = x.id === aktif.id;
              return (
                <Pressable key={x.id} accessibilityRole="tab" accessibilityState={{ selected: etkin }} onPress={() => sekmeSec(x.id)} style={[s.sekme, etkin && s.sekmeEtkin]}>
                  <Text style={[s.sekmeMetni, etkin && s.sekmeMetniEtkin]} maxFontSizeMultiplier={1.2}>
                    {x.etiket}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {tembel?.durum?.durum === 'hata' ? (
            <BaglantiHatasi tur={tembel.durum.tur} onTekrar={() => onSekmeTekrar(tembel.id)} />
          ) : tembel && tembel.durum?.durum !== 'veri' ? (
            iskelet
          ) : tembel && aktif.ilanlar.length === 0 ? (
            <Text style={s.bos}>{BOS_SEKME[tembel.id]}</Text>
          ) : (
            <View style={s.kartlar}>
              {aktif.ilanlar.slice(0, ONE_CIKAN_ADEDI).map((ilan, i) => (
                <VitrinKarti
                  key={ilan.id}
                  ilan={ilan}
                  onPress={() => ilaniAc(ilan.id)}
                  kayit={kayitlar.gorunum(ilan.id)}
                  onKaydet={() => kayitlar.degistir(ilan.id)}
                  onayli={onaylilar.has(ilan.ham.companyId ?? '')}
                  uyum={gosterilecekUyum(ogrenci, ilan.ham, calculateInternshipMatch)}
                  vurgulu={i === 0 && ilan.ham.featured === true}
                  basvuruldu={basvurulduMu(ilan.ham, ogrenci?.id, basvurular)}
                />
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bolum: { marginTop: -4 },
  tumu: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  tumuMetni: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.vurguKoyu },
  sekmeler: { flexDirection: 'row', justifyContent: 'space-between', gap: 4, borderBottomWidth: 1, borderBottomColor: renk.kenar },
  sekme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, marginBottom: -1, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  sekmeEtkin: { borderBottomColor: renk.vurgu },
  sekmeMetni: { fontSize: 13, lineHeight: 18, fontWeight: '500', color: renk.ikincil },
  sekmeMetniEtkin: { fontWeight: '700', color: renk.metin },
  kartlar: { marginTop: bosluk.m, gap: 10 },
  bos: { fontSize: 14, lineHeight: 20, color: renk.ikincil, paddingVertical: bosluk.m },
  basili: { opacity: 0.6 },
});
