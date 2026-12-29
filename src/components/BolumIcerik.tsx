import React from 'react';
import { BOLUMLER, BOLUM_GRUPLARI, OKUL_YERLESTIRIR, type Bolum } from '../data/bolumler';
import { BolumKapagi } from './BolumGorseli';
import { STAJ_PROGRAMLARI } from '../data/stajProgramlari';
import { dizini, uygunIsverenler } from '../lib/isveren-dizini.mjs';
import { ILAN_KAYNAGI_KISA } from '../lib/urun-metni';
import { tarihMetni } from '../lib/tarih.mjs';
import { isverenLogoAdresi } from '../lib/isveren-logolari.mjs';

/**
 * Bölüm sayfasının İÇERİĞİ — kabuğu değil.
 *
 * NEDEN AYRI DOSYA
 * ----------------
 * Bu ağaç iki yerde birden çiziliyor:
 *   1. tarayıcıda, BolumPage içinde (kullanıcının gördüğü sayfa)
 *   2. derleme sırasında, scripts/onrender.mjs içinde React'in sunucu
 *      çizicisiyle (tarayıcıların gördüğü statik HTML)
 *
 * Tek kaynak olması şart. Ön render ayrı bir "özet" üretseydi iki metin
 * zamanla birbirinden ayrılırdı ve fark, Google'ın gizleme (cloaking)
 * dediği şeye dönerdi. Aynı bileşeni çalıştırınca ikisi tanım gereği aynı.
 *
 * Bu yüzden burada hiçbir şey etkileşimli değil: durum yok, olay yok.
 * Düğme gibi görünen tek şey gerçek bir `<a href>` — tarayıcı bağlantı
 * olarak sayıyor, BolumPage tıklamayı yakalayıp uygulama içinde açıyor.
 *
 * İkon KULLANILIYOR ama yalnızca çizim olarak: lucide ikonları durumu
 * olmayan saf SVG bileşenleri, sunucu çizicisinde de aynı işaretlemeyi
 * üretiyorlar. Sayfa kapağı önce BolumPage içindeydi — ölçüldü, statik
 * HTML'de hiç görünmüyordu. Tarayıcıda olup ön render'da olmayan içerik
 * tam da kaçındığımız ayrım, o yüzden buraya taşındı.
 *
 * Kabuk (başlık çubuğu, geri düğmesi, yan sütun) BolumPage'de kalıyor.
 */

const Blok: React.FC<{ baslik: string; maddeler: string[] }> = ({ baslik, maddeler }) => (
  <section className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-2">
    <h2 className="font-bold text-gray-900">{baslik}</h2>
    <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-gray-600 leading-relaxed">
      {maddeler.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  </section>
);

export const BolumIcerik: React.FC<{ bolum: Bolum }> = ({ bolum }) => {
  const okulYerlestirir = OKUL_YERLESTIRIR.includes(bolum.grup);
  /*
    KANONİK BÖLÜM PARAMETRESİ — SERBEST `q` METNİ DEĞİL

    Bağlantı `/?q=<ilk arama kelimesi>` üretiyordu: yaklaşık bir metin
    araması. "Makine" yazan bir `q`, başlığında "makine öğrenmesi" geçen
    yazılım ilanını da getiriyordu ve bölüm sayfasından gelen öğrenci
    kendi bölümünün ilanı sanıyordu.

    Kayıtlı arama sözleşmesindeki `bolum` parametresi kullanılıyor
    (`lib/kayitli-arama`): liste onu AÇIK BÖLÜM FİLTRESİ olarak
    uyguluyor — eleme, yaklaşık eşleşme değil. Aynı sözlük liste, bölüm
    sayfası ve sıralama tarafından paylaşılıyor.

    Geçersiz slug güvenli varsayılana düşüyor: `bolum.slug` bu bileşene
    yalnız geçerli bir bölüm kaydıyla geliyor (yol çözümü
    `BOLUMLER`den buluyor), bulunamazsa sayfa hiç çizilmiyor.
  */
  /*
    HEDEF `/`, `/staj-ilanlari` DEĞİL — ÖLÇÜLDÜ

    Bir ara `/staj-ilanlari?bolum=...` yazmıştım ve tarayıcıda gördüm:
    o adres STATİK SEO sayfası (`StajIlanlariSayfasi`) ve filtre
    parametrelerini hiç okumuyor. Bağlantı çalışıyor gibi görünüp
    filtresiz bir sayfa açıyordu.

    Etkileşimli liste `/` yolunda (`MatchedInternshipsView`) ve
    `?bolum=` orada uygulanıyor.
  */
  const aramaYolu = `/?bolum=${encodeURIComponent(bolum.slug)}`;
  const digerleri = BOLUMLER.filter((b) => b.slug !== bolum.slug && b.grup === bolum.grup);

  return (
    <div className="space-y-4">
      {/* Grup rengi + bölüm ikonu; ayrıntısı BolumGorseli.tsx içinde. */}
      <BolumKapagi bolum={bolum} grupAdi={BOLUM_GRUPLARI[bolum.grup]} />

      {/*
        Açılış paragrafı özetin yerine değil, önüne geçiyor: özet liste
        satırında da kullanılıyor ve tek cümle. Girişi olmayan bölümlerde
        sayfa eskisi gibi özetle başlıyor.
      */}
      {bolum.giris ? (
        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{bolum.giris}</p>
      ) : (
        <p className="text-gray-600 leading-relaxed">{bolum.ozet}</p>
      )}

      <Blok
        baslik={okulYerlestirir ? 'Klinik uygulama nerede yapılıyor' : `${bolum.ad} stajı nerede yapılır`}
        maddeler={bolum.nerede}
      />

      {/*
        BAŞLIKLAR SAĞLIK BÖLÜMLERİNDE FARKLI.

        "Bu bölümde staj ararken dikkat et" başlığı hemşirelik öğrencisine
        yanlış bir şey söylüyor: o öğrenci staj aramıyor, okul yerleştiriyor.
        Aynı içeriği aynı başlıkla vermek, sayfanın kime seslendiğini
        bilmediğini gösteriyor.
      */}
      {bolum.pozisyonlar && bolum.pozisyonlar.length > 0 && (
        <Blok
          baslik={
            okulYerlestirir
              ? 'Hangi birimlerde uygulama yapılıyor'
              : 'Sık karşılaşılan staj alanları'
          }
          maddeler={bolum.pozisyonlar}
        />
      )}

      <Blok
        baslik={okulYerlestirir ? 'Öğrenci ne yapıyor' : `${bolum.ad} stajyeri ne iş yapar`}
        maddeler={bolum.isler}
      />

      {bolum.dikkat && bolum.dikkat.length > 0 && (
        <Blok
          baslik={
            okulYerlestirir
              ? 'Klinik uygulamada dikkat edilmesi gerekenler'
              : 'Bu bölümde staj ararken dikkat et'
          }
          maddeler={bolum.dikkat}
        />
      )}

      <Blok
        baslik={okulYerlestirir ? 'Uygulamaya başlamadan önce öğren' : 'Başvurmadan önce öğren'}
        maddeler={bolum.hazirlik}
      />
      <Blok
        baslik={okulYerlestirir ? 'Kurumun beklediği şeyler' : 'İlanlarda ne aranıyor'}
        maddeler={bolum.aranan}
      />

      {bolum.cvIpucu && (
        <section className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 space-y-2">
          <h2 className="font-bold text-gray-900">
            {okulYerlestirir ? 'Mezuniyet sonrası için CV' : 'CV ve başvuru'}
          </h2>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{bolum.cvIpucu}</p>
          <p className="text-sm text-gray-600 leading-relaxed">
            Genel kurallar için{' '}
            <a
              href="/rehber/staj-cv-nasil-yazilir"
              className="text-blue-600 hover:underline font-semibold"
            >
              staj CV'si rehberine
            </a>{' '}
            ve{' '}
            <a
              href="/rehber/staj-basvuru-epostasi"
              className="text-blue-600 hover:underline font-semibold"
            >
              başvuru e-postası rehberine
            </a>{' '}
            bak.
          </p>
        </section>
      )}

      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 sm:p-5">
        <p className="text-sm font-bold text-blue-900 mb-1">Püf nokta</p>
        <p className="text-sm text-blue-900/90 leading-relaxed">{bolum.ipucu}</p>
      </div>

      {/*
        SIK SORULANLAR

        Aynı liste ön render'da FAQPage yapısal verisine çevriliyor. Burada
        görünmesi şart: yapısal veride olup sayfada olmayan soru, Google'ın
        kurallarına aykırı ve elle ceza sebebi.
      */}
      {bolum.sss && bolum.sss.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-bold text-gray-900">Sık sorulanlar</h2>
          <div className="rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100">
            {bolum.sss.map((s) => (
              <details key={s.soru} className="group px-4 py-3.5">
                <summary className="cursor-pointer list-none font-semibold text-gray-900 text-sm sm:text-base">
                  {s.soru}
                </summary>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">{s.cevap}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/*
        Sayfanın sonu boş kalmasın: okuyan kişi burada ilanlara geçiyor.
        Bölümün kendi arama kelimesiyle gidiyor, boş listeye düşmesin diye.

        Sağlık bölümlerinde bu düğme yanlış olurdu: hemşirelik ve fizyoterapi
        stajı okulun anlaşmalı hastanesinde yapılıyor, öğrenci ilan aramıyor.
        Orada onun yerine ne yapması gerektiğini söylüyoruz.
      */}
      {okulYerlestirir ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 space-y-2">
          <h2 className="font-bold text-gray-900">Bu bölümde staj yeri aranmıyor</h2>
          <p className="text-sm text-gray-600 leading-relaxed">
            Klinik uygulamanı okulun anlaşmalı olduğu kuruma yerleştiriyor. Yapman gereken,
            okulunun staj birimiyle takvimi ve belgeleri konuşmak. Yine de sektörde ne
            olduğunu görmek istersen ilanlara göz atabilirsin.
          </p>
          <a
            href={aramaYolu}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 bg-white border border-gray-200 hover:border-gray-300"
          >
            Sağlık alanındaki ilanlara bak
          </a>
        </section>
      ) : (
        <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 space-y-2">
          <h2 className="font-bold text-gray-900">StajımVar'da bu bölüm için ne yapabilirsin</h2>
          {/*
            İlk cümle ./lib/urun-metni dosyasından. Burada elle yazılıyken
            "her ilanda şirketin kendi başvuru bağlantısı var" diyordu ve
            şirketlerin doğrudan burada açtığı ilanlar için bu artık doğru
            değil.
          */}
          <p className="text-sm text-gray-600 leading-relaxed">
            {ILAN_KAYNAGI_KISA} Aşağıdaki bağlantı seni doğrudan bu bölüme uyan ilanlara
            götürüyor. İlan yoksa da boşuna bekleme: bu bölümde stajın çoğu, ilan açmamış
            şirkete doğrudan yazarak bulunuyor.
          </p>
          <a
            href={aramaYolu}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700"
          >
            {bolum.ad} staj ilanlarına bak
          </a>
        </section>
      )}

      {/*
        BU BÖLÜMDE STAJ ALAN BÜYÜK İŞVERENLER

        Dizin (/staj-programlari) önce tek yönlüydü: dizinden bölüme
        bağlantı vardı, bölümden dizine yoktu. Yani "makine mühendisliği
        stajı" arayıp bu sayfaya düşen kişi, Tofaş'ın ve Erdemir'in
        başvuru sayfalarının sitede durduğunu hiç öğrenmiyordu.

        Liste uydurulmuyor: eşleştirme stajProgramlari.ts içinde yazılı ve
        o kayıtların hepsi doğrulanmış adres. Eşleşme yoksa blok hiç
        çizilmiyor — boş başlık göstermek, olmayan bir şey vaat etmek olur.
      */}
      {(() => {
        /*
          ORTAK MODÜL — AYNI BÖLÜM EŞLEŞMESİ, AYNI ŞİRKET VERİSİ

          Eskiden `bolumeGoreProgramlar` çağrılıyordu: aynı eşleşmeyi
          yapıyordu ama AYRI bir yoldan. Üç yüzeyin aynı bölüm için
          farklı şirket listesi göstermesi mümkündü. Artık dizin
          sayfası, boş sonuç ekranı ve bu sayfa tek sözleşmeden
          geçiyor.

          ÖLÇÜM YOK, KASITLI: bu ağaç ön render tarafından da çiziliyor
          ve orada ağ isteği atılamıyor. Bağlantılar şirketin
          StajımVar sayfasına (`/sirket/...`) gidiyor — dışa giden
          kariyer adresi burada hiç kullanılmıyor, yani genel kariyer
          sayfasını açık program gibi gösterme riski de yok.

          SINIR YOK: `uygunIsverenler` varsayılan olarak 6 kayıtla
          kesiyor; bölüm sayfasında bütün eşleşmeler görünmeli.
        */
        const isverenler = uygunIsverenler(
          dizini(STAJ_PROGRAMLARI),
          { country: 'TR', departments: [bolum.slug] },
          Number.MAX_SAFE_INTEGER
        );
        /* Eşleşme yoksa blok hiç çizilmiyor. */
        if (isverenler.length === 0) return null;
        return (
          <section className="space-y-2 pt-1">
            <h2 className="text-lg font-bold text-gray-900">
              Bu bölümde staj alan büyük işverenler
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Aşağıdaki işverenler staj başvurusunu ilan sitelerinden değil kendi kariyer
              sayfalarından alıyor. Başvuru adresleri{' '}
              <a href="/staj-programlari" className="font-semibold text-blue-600 hover:underline">
                büyük işverenler dizininde
              </a>
              .
            </p>
            {/*
              Logo ve doğrudan bağlantı. Önce adlar düz metindi ve hepsi
              dizinin BAŞINA gidiyordu; kişi 44 kartın içinde aradığı
              şirketi yeniden aramak zorunda kalıyordu. Şimdi bağlantı o
              işverenin kartına iniyor.
            */}
            <div className="flex flex-wrap gap-2">
              {isverenler.map((i) => {
                /*
                  Dosyası olmayan işverende görsel yok (lib/isveren-logolari):
                  ön render'da onError çalışmıyor, kırık görsel ve 404 kalıyordu.
                */
                const logo = isverenLogoAdresi(i.slug);
                return (
                <a
                  key={i.slug}
                  href={`/sirket/${i.slug}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 hover:border-blue-300 hover:text-blue-700"
                >
                  {logo && (
                    <img
                      src={logo}
                      alt=""
                      aria-hidden="true"
                      width={20}
                      height={20}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-5 w-5 object-contain"
                    />
                  )}
                  {i.isveren}
                </a>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/*
        AYNI GRUPTAKİ DİĞER BÖLÜMLER

        Bu liste önce BolumPage içindeydi, yani yalnızca tarayıcıda çizilen
        kısımdaydı ve ön render çıktısına hiç girmiyordu. Sonuç: otuz dört
        bölüm sayfası birbirine hiç bağlanmıyordu; tarayıcı için hepsi ayrı
        birer adaydı ve aralarında sinyal taşınmıyordu.

        İçeriğin parçası olduğu için buraya taşındı: hem kullanıcı hem
        tarayıcı aynı bağlantıları görüyor.
      */}
      {digerleri.length > 0 && (
        <section className="pt-2 space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-600">
            Aynı gruptaki diğer bölümler
          </h2>
          <ul className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {digerleri.map((b) => (
              <li key={b.slug} className="border-b border-gray-100 last:border-b-0">
                <a
                  href={`/bolum/${b.slug}`}
                  className="block px-4 py-3.5 hover:bg-blue-50/60 transition-colors"
                >
                  <span className="block font-bold text-gray-900 text-sm">{b.ad}</span>
                  <span className="block text-[13px] leading-[18px] text-gray-500 mt-0.5">{b.ozet}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/*
        İLGİLİ REHBERLER

        Bölüm sayfasından rehberlere giden bağlantılar önce düğmeydi;
        tarayıcı görmüyordu. Artık gerçek bağlantı ve içeriğin parçası.
      */}
      <section className="pt-1 flex flex-wrap gap-2">
        {[
          ['/rehber/staj-cv-nasil-yazilir', "Staj CV'si nasıl yazılır"],
          ['/rehber/zorunlu-staj-rehberi', 'Zorunlu staj rehberi'],
          ['/rehber/staj-nasil-bulunur', 'Staj nasıl bulunur'],
          ['/bolumler', 'Tüm bölümler'],
        ].map(([yol, etiket]) => (
          <a
            key={yol}
            href={yol}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-700 bg-white border border-gray-200 hover:border-gray-300"
          >
            {etiket}
          </a>
        ))}
      </section>

      {bolum.guncelleme && (
        <p className="text-[13px] leading-[18px] text-gray-600">
          Son gözden geçirme:{' '}
          {tarihMetni(bolum.guncelleme)}
        </p>
      )}
    </div>
  );
};
