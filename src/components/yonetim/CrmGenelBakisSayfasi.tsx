import React from 'react';
import { Building2, CalendarClock, DatabaseZap, Handshake, MailX, RefreshCw, Scale, ShieldCheck, UserCheck } from 'lucide-react';
import { ASAMALAR, ASAMA_ADI } from '../../lib/crm.mjs';
import { fetchCrmGenelBakis } from '../../lib/queries/crm';
import { fetchVeriGenelBakis } from '../../lib/queries/crm-veri';
import { VERI_ALAN_ADI, VERI_DURUMLARI } from '../../lib/crm-veri.mjs';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { CubukGrafik, DagilimListesi } from './Grafikler';
import { KmBaglanti, KmBos, KmDugme, KmIskelet, KmKart, KmSayfaBasligi, KmStat, KmBant } from './km';
import { UyumNotu, useCrmYukle } from './CrmOrtak';
import type { YonetimSayfaKimlik } from './YonetimKabuk';

/**
 * CRM GENEL BAKIŞ — /yonetim/crm (20270221010000)
 *
 * Bütün sayılar `crm_genel_bakis()` ucundan, crm_* tablolarından
 * sayılıyor; örnek ya da tahmini değer yok. E-posta gönderim modülü
 * yazılmadığı için "gönderilen e-posta", "açılma" gibi kutular YOK:
 * sıfır yazan bir kutu, ölçülmeyen bir şeyi ölçülmüş gibi gösterirdi.
 */

const AY = new Intl.DateTimeFormat('tr-TR', { month: 'short', timeZone: 'UTC' });
const HAFTA = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const CrmGenelBakisSayfasi: React.FC<{ git: (k: YonetimSayfaKimlik) => void; onNavigate: (y: string) => void }> = ({ git, onNavigate }) => {
  const { veri: v, hata, yukle: genelYukle } = useCrmYukle(fetchCrmGenelBakis);
  const { veri: z, hata: zHata, yukle: zYukle } = useCrmYukle(fetchVeriGenelBakis);
  const yukle = () => { genelYukle(); zYukle(); };

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="CRM Genel Bakış"
        aciklama="Şirket ilişkileri, iletişim aşamaları ve hukuki uyum kayıtları."
        sag={<KmDugme kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}
      />
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!v && !hata && <KmIskelet yukseklik="h-64" />}
      {v && (
        <>
          {v.toplam === 0 && (
            <KmBant ton="vurgu">
              CRM’de henüz şirket yok. Platformdaki şirketleri “Şirketler” ekranından aktarabilir ya da CSV dosyası
              içe aktarabilirsin.
            </KmBant>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KmStat etiket="Toplam şirket" deger={sayi(v.toplam)} alt={`${sayi(v.arsiv)} arşivde`} ikon={Building2} onClick={() => git('crmsirketler')} />
            <KmStat etiket="Son 30 günde eklenen" deger={sayi(v.yeni30)} alt="CRM’e eklenme tarihine göre" />
            <KmStat etiket="İletişime geçilen" deger={sayi(v.iletisimeGecilen)} alt="İlk e-posta aşaması ve sonrası" />
            <KmStat etiket="Olumlu dönüş" deger={sayi(v.olumlu)} alt={`${sayi(v.gorusmede)} görüşmede`} ikon={Handshake} ton="vurgu" />
            <KmStat etiket="Platforma kayıt olan" deger={sayi(v.platformaKayitli)} alt="Aşaması kayıt ya da ilan" ikon={UserCheck} ton="iyi" />
            <KmStat etiket="İlan yayınlayan" deger={sayi(v.ilanYayinlayan)} alt="Aşaması “İlan yayınladı”" ton="iyi" />
            <KmStat etiket="Açık görev" deger={sayi(v.gorevler.acik)} alt={`${sayi(v.gorevler.geciken)} gecikmiş`}
              ikon={CalendarClock} ton={v.gorevler.geciken > 0 ? 'uyari' : 'notr'} onClick={() => git('crmgorevler')} />
            <KmStat etiket="Ret bildiren" deger={sayi(v.uyum.retBildiren)} alt={`${sayi(v.uyum.engelListesi)} adres engel listesinde`} ikon={MailX} onClick={() => git('crmuyum')} />
          </div>

          <KmKart
            baslik="Hukuki Uyum"
            aciklama="Alıcı kayıtlarının kontrol durumu. Kurumsal adresler ve kişiler birlikte sayılıyor."
            sag={<KmDugme kucuk ikon={Scale} onClick={() => git('crmuyum')}>Uyum ekranı</KmDugme>}
          >
            <div className="space-y-4">
              <UyumNotu />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <KmStat etiket="Alıcı kaydı" deger={sayi(v.uyum.toplamAlici)} alt="E-posta adresi olan şirket ve kişiler" />
                <KmStat etiket="Kontrolleri tamam" deger={sayi(v.uyum.kontrolleriTamam)} alt="Girilen kayıtlar eksiksiz; garanti değil" ikon={ShieldCheck} ton="iyi" />
                <KmStat etiket="Hukuki kontrol bekleyen" deger={sayi(v.uyum.hukukiKontrolBekleyen)} alt="Statü doğrulanmadı ya da kanıtı yok" ton={v.uyum.hukukiKontrolBekleyen ? 'uyari' : 'notr'} />
                <KmStat etiket="İYS kontrolü bekleyen" deger={sayi(v.uyum.iysBekleyen)} alt="Elle İYS değerlendirmesi girilmedi" ton={v.uyum.iysBekleyen ? 'uyari' : 'notr'} />
                <KmStat etiket="Onay gerekli" deger={sayi(v.uyum.onayGereken)} alt="Onay kanıtı olmayan kişi adresleri" ton={v.uyum.onayGereken ? 'uyari' : 'notr'} />
                <KmStat etiket="KVKK bilgisi eksik" deger={sayi(v.uyum.kvkkEksik)} alt="Aydınlatma ya da hukuki dayanak eksik" ton={v.uyum.kvkkEksik ? 'uyari' : 'notr'} />
                <KmStat etiket="Gönderim engelli" deger={sayi(v.uyum.engelli)} alt="Ret, itiraz ya da engel listesi" ton={v.uyum.engelli ? 'kritik' : 'notr'} />
                <KmStat
                  etiket="İşlenmemiş ret"
                  deger={sayi(v.uyum.retIslenmemis)}
                  alt={v.uyum.retGeciken ? `${sayi(v.uyum.retGeciken)} tanesi 3 iş gününü geçti` : '3 iş günü içinde işlenmeli'}
                  ton={v.uyum.retGeciken ? 'kritik' : v.uyum.retIslenmemis ? 'uyari' : 'notr'}
                />
                <KmStat etiket="Açık KVKK talebi" deger={sayi(v.uyum.kvkkAcik)}
                  alt={v.uyum.kvkkGeciken ? `${sayi(v.uyum.kvkkGeciken)} tanesi 30 günü geçti` : 'Silme, düzeltme, itiraz'}
                  ton={v.uyum.kvkkGeciken ? 'kritik' : v.uyum.kvkkAcik ? 'uyari' : 'notr'} />
                <KmStat etiket="Saklama süresi dolan" deger={sayi(v.uyum.saklamaSuresiDolan)} alt="24 aydır işlem görmeyen kişi kaydı" ton={v.uyum.saklamaSuresiDolan ? 'uyari' : 'notr'} />
              </div>
              <KmBant ton="notr">
                Ticari e-posta gönderimi: <strong>kapalı</strong>. Gönderim modülü yazılmadı; yazıldığında da kontroller
                tamamlanmadan ve yönetici onayı olmadan toplu gönderim yapılmayacak.
              </KmBant>
            </div>
          </KmKart>

          <KmKart
            baslik="Veri zenginleştirme"
            aciklama="Şirket kayıtlarındaki 9 alanın doluluğu ve zenginleştirme kayıtlarının durumu."
            sag={<KmDugme kucuk ikon={DatabaseZap} onClick={() => git('crmveri')}>Araştırma kuyruğu</KmDugme>}
          >
            {zHata && <KmBant ton="kritik" rol="alert">{zHata}</KmBant>}
            {!z && !zHata && <KmIskelet />}
            {z && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <KmStat etiket="Eksik bilgi" deger={sayi(z.eksikHucre)} alt={`${sayi(z.toplamSirket)} şirket × 9 alan içinde bulunmamış ya da doğrulanmamış`} />
                  <KmStat etiket="Doğrulanan bilgi" deger={sayi(z.durumlar.dogrulandi ?? 0)} alt="Kaynak URL’siyle doğrulandı" ton="iyi" />
                  <KmStat etiket="Son 7 gün" deger={sayi(z.son7)} alt={`Kontrol edilen alan · son 30 gün ${sayi(z.son30)}`} />
                  <KmStat etiket="Takılı araştırma" deger={sayi(z.takili)} alt="7 günden uzun “araştırılıyor”" ton={z.takili ? 'uyari' : 'notr'} />
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-[var(--km-ikincil)]">Alanlara göre doluluk (şirket kaydında dolu)</p>
                    <DagilimListesi veri={z.alanlar.map((a) => ({ ad: `${VERI_ALAN_ADI[a.alan]} · ${sayi(a.dogrulandi)} doğrulandı`, adet: a.dolu }))} toplam={z.toplamSirket} sinir={9} />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <p className="mb-2 text-xs font-semibold text-[var(--km-ikincil)]">Zenginleştirme kayıtlarının durumu</p>
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                        {VERI_DURUMLARI.filter(([k]: string[]) => k !== 'eksik').map(([k, ad]: string[]) => (
                          <div key={k} className="flex justify-between gap-2"><dt className="text-[var(--km-ikincil)]">{ad}</dt><dd className="font-semibold tabular-nums">{sayi(z.durumlar[k] ?? 0)}</dd></div>
                        ))}
                      </dl>
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-semibold text-[var(--km-ikincil)]">Araştırma kuyruğunun başı</p>
                      {z.kuyruk.length === 0 ? <KmBos mesaj="Eksik alanı olan şirket yok." /> : (
                        <ol className="space-y-1 text-sm">
                          {z.kuyruk.map((s) => (
                            <li key={s.id} className="flex flex-wrap justify-between gap-2">
                              <KmBaglanti yol={`/yonetim/crmsirketler/${s.id}/veri`} onNavigate={onNavigate}>{s.ad}</KmBaglanti>
                              <span className="text-xs tabular-nums text-[var(--km-ikincil)]">%{s.doluluk} dolu · öncelik {s.oncelik}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </KmKart>

          <div className="grid gap-4 lg:grid-cols-2">
            <KmKart baslik="Aşamalara göre şirketler" aciklama="Arşivdekiler hariç">
              {v.toplam === 0 ? <KmBos mesaj="Kayıt yok" /> : (
                <DagilimListesi
                  veri={ASAMALAR.map(([k]) => ({ ad: ASAMA_ADI[k], adet: v.asamalar[k] ?? 0 })).filter((x) => x.adet > 0)}
                  toplam={v.toplam}
                  sinir={13}
                />
              )}
            </KmKart>
            <KmKart baslik="Sektör dağılımı" aciklama="En çok şirket olan 10 sektör">
              <DagilimListesi veri={v.sektorler} toplam={v.toplam} sinir={10} />
            </KmKart>
            <KmKart baslik="Aylık eklenen şirket" aciklama="Son 12 ay, CRM’e eklenme tarihine göre">
              <CubukGrafik
                baslik="Aylık eklenen şirket"
                birincilEtiket="Eklenen"
                veri={v.aylik.map((a) => ({ etiket: AY.format(new Date(`${a.ay}-01T00:00:00Z`)), deger: a.adet }))}
              />
            </KmKart>
            <KmKart baslik="Haftalık CRM etkinliği" aciklama="İşlem geçmişine düşen kayıtlar (son 8 hafta)">
              <CubukGrafik
                baslik="Haftalık CRM etkinliği"
                birincilEtiket="İşlem"
                veri={v.haftalikEtkilesim.map((h) => ({ etiket: HAFTA.format(new Date(`${h.hafta}T00:00:00Z`)), deger: h.adet }))}
              />
            </KmKart>
          </div>
        </>
      )}
    </div>
  );
};
