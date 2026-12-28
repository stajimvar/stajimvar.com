import { metinRehberi } from '../rehber-govde';
import type { Rehber } from '../rehberler';
import { YIL as ASGARI_YIL, NET_KURUS, ORAN, ONCEKI } from '../../lib/asgari-ucret.mjs';
import { yuzdeKurus, kurusBicim } from '../../lib/para.mjs';

/* Staj ücreti rehberindeki tutarlar lib/asgari-ucret.mjs'ten hesaplanıyor; rakam elle yazılmıyor. */
const UCRET = {
  net: kurusBicim(NET_KURUS),
  kucuk: kurusBicim(yuzdeKurus(NET_KURUS, ORAN.kucukIsyeri)),
  buyuk: kurusBicim(yuzdeKurus(NET_KURUS, ORAN.buyukIsyeri)),
  oncekiNet: kurusBicim(ONCEKI.netKurus),
  oncekiKucuk: kurusBicim(yuzdeKurus(ONCEKI.netKurus, ORAN.kucukIsyeri)),
  oncekiBuyuk: kurusBicim(yuzdeKurus(ONCEKI.netKurus, ORAN.buyukIsyeri)),
};

/**
 * Staj ve stajyerlik rehberleri.
 *
 * İÇERİK KURALI
 * -------------
 * Yıldan yıla değişen oran ve tutar YAZILMIYOR. Asgari ücrete endeksli
 * ödemeler, prim oranları ve destek üst sınırları her yıl güncelleniyor;
 * sabit bir rakam bırakmak bir süre sonra okuyucuyu yanlış yönlendirmek
 * olur. Mekanizma anlatılıyor, güncel rakam için resmî kaynağa
 * yönlendiriliyor.
 *
 * Okuldan okula değişen konularda kesin ve evrensel ifade kullanılmıyor:
 * "uygulama üniversiteye göre değişebilir, kendi yönergene bak" cümlesi
 * yazının içinde duruyor.
 */

export const STAJ_REHBERLERI: Rehber[] = [
  metinRehberi({
    slug: 'staj-sigortasi-kim-yapar',
    baslik: 'Staj sigortasını kim yapar?',
    ozet: 'Zorunlu stajda okul, gönüllü stajda işyeri — ama istisnaları var.',
    konu: 'staj',
    etiketler: ['sigorta', 'sgk', 'iş kazası', 'zorunlu staj', 'gönüllü staj'],
    oneCikan: true,
    seoBaslik: 'Staj sigortasını kim yapar? Zorunlu ve gönüllü stajda',
    aciklama: 'Zorunlu stajda sigortayı genellikle okul yapar ve primi okul öder. Gönüllü stajda yükümlülük işyerine geçebilir. İş güvenliği ve dikkat edilecekler.',
    hizliCevap:
      'Zorunlu stajda sigorta girişini genellikle öğrencinin okulu yapar ve prim okul tarafından ödenir; ' +
      'yani işyerine bu primin MALİYETİ çıkmaz. Ama işverenin iş sağlığı ve güvenliği yükümlülükleri ' +
      'aynen sürüyor: 6331 sayılı Kanun stajyerleri de kapsıyor. Gönüllü (isteğe bağlı) stajda okulun böyle bir zorunluluğu ' +
      'olmadığı için sigorta yükümlülüğü işyerine geçebilir. Kesin cevap kendi okulunun staj yönergesinde ' +
      've işyeriyle yaptığın yazılı anlaşmadadır.',
    bloklar: [
      {
        paragraflar: [
          'Staj başvurularında en sık takılan yer sigorta. Küçük işletmeler stajyer almaktan çekiniyor çünkü ' +
            '"bir de sigorta masrafı çıkar" diye düşünüyorlar. Çoğu zorunlu staj durumunda bu doğru değil ve ' +
            'bunu tek cümleyle söylemek başvurunun kabul edilme ihtimalini artırıyor.',
        ],
      },
      {
        figur: {
          kaynak: '/rehber-gorseller/staj-sigortasi-karar-agaci.svg',
          alt:
            'Staj sigortası karar ağacı. Soru: okulun bu staj için zorunlu staj formu düzenliyor mu? ' +
            'Evet ise zorunlu staj — sigorta girişini genellikle okul yapıyor; hayır ise gönüllü staj — ' +
            'yükümlülük işyerine geçebiliyor. İki durumda da kesin cevap okulun staj yönergesinde.',
          aciklama:
            'Şema bir karar değil, soru sırası: hangi dalda olduğunu belirledikten sonra bile ' +
            'bağlayıcı cevap okulunun yönergesinden ve işyeriyle yaptığın yazılı anlaşmadan geliyor.',
          genislik: 400,
          yukseklik: 520,
        },
      },
      {
        bolumFotografi: {
          dosya: '045-staj-sigortasi-kim-yapar-1',
          baslik: 'Staj türünü doğrula',
          ozet: 'Okul zorunlu staj formu veriyorsa staj müfredatın parçası; sigorta girişini genellikle okul yapıyor.',
          gorselAlt: 'Öğrenci ve danışman masadaki iki ayrı dosyayı inceleyerek staj türünü konuşuyor.',
        },
        bolumFotografi2: {
          dosya: '046-staj-sigortasi-kim-yapar-2',
          baslik: 'Okuldan teyit al',
          ozet: 'Uygulama üniversiteden üniversiteye değişebiliyor; başlamadan önce okulunun staj birimine sor ve yönergeyi oku.',
          gorselAlt: 'Danışman kalemle bir kontrol listesini gösteriyor; sırt çantalı öğrenci dikkatle bakıyor.',
        },
        baslik: 'Zorunlu stajda yükümlülük kimde',
        paragraflar: [
          'Zorunlu staj, müfredatın parçası olan stajdır: okul senden belirli sayıda iş günü staj yapmanı ister ve ' +
            'karşılığında bir "zorunlu staj formu" verir. Bu formun anlamı şudur: öğrenci bizim öğrencimiz, staj ' +
            'bizim programımızın parçası.',
          'Bu durumda iş kazası ve meslek hastalığı sigortası girişi genellikle okul tarafından yapılır ve primi okul öder. ' +
            'İşyerinin evrak tarafında yapması gereken şey formu imzalamak, stajın başlangıç ve bitiş tarihlerini doğrulamak ve ' +
            'staj bitince değerlendirme bölümünü doldurmaktır.',
          'Buradaki ayrımı karıştırmamak gerekiyor: primi okulun ödemesi işverenin SORUMLULUĞUNU kaldırmıyor, yalnızca o ' +
            'primin maliyetini kaldırıyor. 6331 sayılı İş Sağlığı ve Güvenliği Kanunu kapsamını sayarken "çırak ve stajyerler ' +
            'de dâhil olmak üzere tüm çalışanlar" diyor; yani işverenin risk değerlendirmesi, İSG eğitimi, gözetim ve gerekli ' +
            'donanımı sağlama yükümlülükleri stajyer için de aynen geçerli. 3308 sayılı Kanun da işyerinin kusuru hâlinde ' +
            'meydana gelen iş kazası ve meslek hastalığından işvereni sorumlu tutuyor.',
        ],
        uyari:
          'Uygulama üniversiteden üniversiteye değişebiliyor; bazı okullar primi öğrenciden istiyor, bazıları belirli ' +
          'bölümler için farklı işletiyor. Başlamadan önce [okulunun staj birimine](/rehber/universite-staj-birimi) sor ve ' +
          'yönergeyi oku.',
      },
      {
        baslik: 'Gönüllü stajda ne değişiyor',
        paragraflar: [
          'Gönüllü staj, okulun zorunlu tutmadığı, öğrencinin kendi isteğiyle yaptığı stajdır. Okul zorunlu staj formu ' +
            'vermediğinde stajın okulla resmî bir bağı kalmaz — sigorta yükümlülüğü de okulda olmaz.',
          'Bu durumda iki yol vardır: bazı okullar gönüllü staj için de form düzenler ve sigorta girişini yapar; ' +
            'düzenlemiyorsa yükümlülük işyerine geçer. Hangisi olduğunu stajı kabul ettirmeden önce netleştir — ' +
            'işe başladıktan sonra sorulan soru, işvereni hazırlıksız yakalıyor.',
          'Ayrıntısı için: [gönüllü staj ile zorunlu stajın farkı](/rehber/gonullu-staj-rehberi).',
        ],
      },
      {
        baslik: 'Sigorta neyi kapsıyor',
        paragraflar: [
          'Staj sigortası tam kapsamlı bir sigorta değil. Genel sağlık sigortası ya da emeklilik primi anlamına gelmiyor; ' +
            'kapsamı iş kazası ve meslek hastalığıdır. Yani stajda çalışırken başına gelen bir kaza karşılanır, ' +
            'stajın emeklilik gününe sayılması ayrı bir konudur: [staj sigortası emekliliğe sayılır mı](/rehber/staj-sigortasi-emeklilige-sayilir-mi).',
        ],
        liste: [
          'Kapsam: staj süresince, staj yerinde ve staja bağlı işlerde meydana gelen iş kazası ve meslek hastalığı.',
          'Kapsam dışı: staj dışındaki zamanlar ve staj yerine gidiş gelişin genel sağlık sigortası tarafı.',
          'Prim oranı ve tabanı her yıl değişiyor; güncel rakam için resmî kaynağa bak.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '047-staj-sigortasi-kim-yapar-3',
          baslik: 'İşyerine doğru bilgiyi ilet',
          ozet: 'Başvuru e-postana tek net cümle ekle: işverenin sorduğu şey, ona ne yükümlülük çıktığı.',
          gorselAlt: 'Öğrenci, masada oturan işyeri temsilcisine düz bir dosya uzatıyor.',
        },
        baslik: 'İşverene nasıl anlatmalı',
        paragraflar: [
          'Başvuru e-postana tek cümle eklemek çoğu tereddüdü kaldırıyor. Rakam vermeye, mevzuat maddesi saymaya gerek yok; ' +
            'söylenmesi gereken şey işverenin sorduğu şey: "bana ne yükümlülük çıkıyor".',
        ],
        karsilastirma: {
          kotuBaslik: 'Belirsiz',
          iyiBaslik: 'Net',
          kotu: [
            'Sigorta işlemleri için gerekeni yaparız.',
            'Staj konusunda okulla görüşeceğim.',
            'Sigorta sorununu hallederim.',
          ],
          iyi: [
            'Zorunlu staj sigortam okulum tarafından karşılanıyor; gerekli belgeyi paylaşabilirim.',
            'Okulumun zorunlu staj formunu ekte gönderiyorum; sizden yalnızca imza ve tarih onayı gerekiyor.',
            'Staj bitiminde değerlendirme formunu doldurmanız yeterli.',
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '048-staj-sigortasi-kim-yapar-4',
          baslik: 'Başlamadan önce kontrol et',
          ozet: 'Sigorta girişi stajın ilk gününden önce yapılmalı; işe başladıktan sonra sorma.',
          gorselAlt: 'Öğrenci ve danışman masada bir kâğıdı birlikte inceliyor.',
        },
        baslik: 'Sık yapılan hatalar',
        liste: [
          'Sigortayı işe başladıktan sonra sormak. Giriş stajın ilk gününden önce yapılmalı; sonradan tarih geriye çekmek çoğu zaman mümkün olmuyor.',
          'Formu okula geç teslim etmek. Okulların çoğunda son teslim tarihi stajın başlangıcından haftalar önce.',
          'Gönüllü stajı zorunlu staj gibi anlatmak. İşveren formu bekliyor, form gelmiyor ve staj başlamadan tıkanıyor.',
          'Staj tarihlerini işverenle sözlü konuşup okula başka tarih yazdırmak. Sigorta girişi yazılı tarihe göre yapılıyor.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Zorunlu stajda sigorta primini kim öder?',
        cevap:
          'Genellikle öğrencinin okulu öder ve işyerine bu primin maliyeti çıkmaz. Bu, işverenin iş sağlığı ve güvenliği yükümlülüklerini kaldırmıyor: 6331 sayılı Kanun stajyerleri de kapsıyor ve 3308 sayılı Kanun işyerinin kusuru hâlindeki iş kazasından işvereni sorumlu tutuyor. Bazı üniversiteler primi farklı uyguluyor; kesin cevap için kendi okulunun staj yönergesine bak.',
      },
      {
        soru: 'Gönüllü stajda sigorta zorunlu mu?',
        cevap:
          'Okul zorunlu staj formu düzenlemiyorsa stajın okulla resmî bağı olmaz ve sigorta yükümlülüğü işyerine geçebilir. Staja başlamadan önce bunu yazılı olarak netleştirmek gerekiyor.',
      },
      {
        soru: 'Primi okul ödüyorsa işverenin hiçbir sorumluluğu kalmıyor mu?',
        cevap:
          'Hayır. Primi okulun ödemesi yalnızca o ödemenin maliyetini kaldırır. 6331 sayılı İş Sağlığı ve Güvenliği Kanunu çırak ve stajyerler de dâhil tüm çalışanları kapsıyor; risk değerlendirmesi, İSG eğitimi ve gözetim yükümlülükleri stajyer için de sürüyor. 3308 sayılı Kanun ayrıca işyerinin kusuru hâlinde meydana gelen iş kazası ve meslek hastalığından işvereni sorumlu tutuyor.',
      },
      {
        soru: 'Staj sigortası emekliliğe sayılır mı?',
        cevap:
          'Staj sigortasının kapsamı iş kazası ve meslek hastalığıdır; uzun vadeli sigorta kolları (emeklilik) bu kapsamda değildir. Bu yüzden staj süresi doğrudan emeklilik gün sayısına eklenmez.',
      },
      {
        soru: 'Sigorta girişi yapılmadan staja başlarsam ne olur?',
        cevap:
          'Bir kaza durumunda güvencesiz kalırsın ve okul stajı geçersiz sayabilir. Sigorta girişinin ilk günden önce yapıldığını okul biriminden yazılı olarak teyit et.',
      },
    ],
    kaynaklar: [
      { etiket: '6331 sayılı İş Sağlığı ve Güvenliği Kanunu, madde 2 (kapsam)', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.6331.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'Kanunun "çırak ve stajyerler de dâhil olmak üzere tüm çalışanlara" uygulandığı; işverenin İSG yükümlülüklerinin stajyer için de sürdüğü.' },
      { etiket: '3308 sayılı Mesleki Eğitim Kanunu, madde 25', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3308.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'İşyerinin kusuru hâlinde meydana gelen iş kazası ve meslek hastalığından işverenin sorumlu olduğu.' },
      { etiket: '5510 sayılı Kanun — sigortalılık ve kısa vadeli sigorta kolları', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.5510.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'Staj sigortasının kapsamının iş kazası ve meslek hastalığı ile sınırlı olduğu.' },
      { etiket: 'e-Devlet — SGK tescil ve hizmet dökümü', adres: 'https://www.turkiye.gov.tr/sgk-tescil-ve-hizmet-dokumu', kurum: 'Cumhurbaşkanlığı Dijital Dönüşüm Ofisi', tur: 'belge', destekledigi: 'Sigorta girişinin yapılıp yapılmadığını hizmet dökümünden görme.' },
    ],
    guncelleme: '2026-12-11',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Açık staj ilanlarına bak',
      yol: '/',
      aciklama: 'Sigorta tarafını netleştirdiysen sıradaki adım başvuru.',
    },
  }),

  metinRehberi({
    slug: 'staj-ucreti-nasil-hesaplanir',
    baslik: 'Staj ücreti nasıl hesaplanır?',
    seoBaslik: `Staj ücreti ${ASGARI_YIL}: zorunlu stajda en az ne kadar ödenir?`,
    ozet: `${ASGARI_YIL} alt sınırı, neye göre belirlendiği ve devlet desteğinin nasıl işlediği.`,
    konu: 'staj',
    etiketler: ['staj ücreti', 'maaş', 'asgari ücret', 'devlet desteği', 'staj ücreti 2027'],
    oneCikan: true,
    aciklama:
      `${ASGARI_YIL} staj ücreti: zorunlu stajda en az ${UCRET.buyuk} TL (20 ve üzeri çalışan) ya da ${UCRET.kucuk} TL (20'den az). ` +
      'Hesabın dayanağı, işletme büyüklüğüne göre oran ve devlet katkısı.',
    hizliCevap:
      `${ASGARI_YIL}'de [zorunlu stajda](/rehber/zorunlu-staj-rehberi) ödenecek en düşük aylık staj ücreti, 20 ve üzeri çalışanı olan ` +
      `işyerinde ${UCRET.buyuk} TL, 20'den az çalışanı olan işyerinde ${UCRET.kucuk} TL. Bu tutarlar, 1 Ocak ${ASGARI_YIL}'den ` +
      `itibaren geçerli net asgari ücretin (${UCRET.net} TL) yüzde 30'u ve yüzde 15'i (3308 sayılı Kanun m.25). İşveren daha ` +
      'fazlasını ödeyebilir; kendi durumunu [staj ücreti hesaplama aracıyla](/araclar/staj-ucreti-hesaplama) gör.',
    bloklar: [
      {
        paragraflar: [
          'Staj ücreti öğrencinin en çok merak ettiği ama en az sorduğu konu. Sormaktan çekinmenin sebebi genellikle ' +
            '"ücret istersem beni almazlar" korkusu; oysa zorunlu stajda ücret çoğu durumda işverenin tercihine bırakılmış ' +
            'bir şey değil, kurallı bir ödeme.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '049-staj-ucreti-nasil-hesaplanir-1',
          baslik: 'Stajın kapsamını belirle',
          ozet: 'Zorunlu stajda alt sınır yürürlükteki asgari ücrete ve işletmedeki çalışan sayısına bağlı.',
          gorselAlt: 'Öğrenci ve danışman masada defter ve dizüstü bilgisayarla staj planını konuşuyor.',
        },
        baslik: 'Ücret neye göre belirleniyor',
        paragraflar: [
          'Zorunlu stajda ödenecek asgari tutar iki şeye bağlı: yürürlükteki asgari ücret ve işletmenin büyüklüğü. ' +
            'Belirli bir çalışan sayısının altındaki işletmeler için oran daha düşük, üstündekiler için daha yüksek uygulanıyor.',
          'İşveren bu asgari tutarın üstünde ödeme yapmakta serbest; kanun yalnızca alt sınırı belirliyor, üst sınır koymuyor. ' +
            'Şirketlerin fiilen ne ödediğine dair elimizde doğrulanmış bir veri yok, o yüzden bir ortalama söylemiyoruz — ' +
            'ilanda yazan tutara ve işverene sorduğun cevaba bak.',
        ],
        liste: [
          'Hesabın tabanı: yürürlükteki asgari ücretin NET tutarı. 3308 sayılı Kanun m.25 böyle diyor; brüt üzerinden hesaplamak tutarı olduğundan yüksek gösterir.',
          'Çarpan: işletmedeki çalışan sayısına göre değişen oran.',
          'Süre: fiilen staj yapılan gün sayısı. Devamsız geçen gün ödenmiyor.',
          'Oran: yirmiden az personel çalıştıran işyerinde net asgari ücretin yüzde 15’i, yirmi ve üzerinde yüzde 30’u (3308 m.25).',
          'Kapsam dışı: staj yapacak işletme bulunamadığı için stajını kendi okulunda ya da üniversitesinde yapan öğrenciler bu alt sınıra dayanamıyor.',
          'Üst sınır yok: işveren daha fazlasını ödeyebilir.',
        ],
      },
      {
        baslik: `${ASGARI_YIL} staj ücreti alt sınırı`,
        paragraflar: [
          `${ASGARI_YIL} net asgari ücreti ${UCRET.net} TL olarak belirlendi ve 1 Ocak ${ASGARI_YIL}'de yürürlüğe giriyor. ` +
            'Zorunlu stajda ödenecek en düşük tutar bunun yüzde 15\'i ya da yüzde 30\'u. Tablodaki tutarlar tam bir ay için; ' +
            'ay içinde daha az gün staj yaptıysan tutar gün sayısına göre azalır.',
        ],
        tablo: {
          sutunlar: ['İşyeri', `${ONCEKI.yil} (aylık)`, `${ASGARI_YIL} (aylık)`],
          satirlar: [
            ['20 ve üzeri çalışan (yüzde 30)', `${UCRET.oncekiBuyuk} TL`, `${UCRET.buyuk} TL`],
            ['20\'den az çalışan (yüzde 15)', `${UCRET.oncekiKucuk} TL`, `${UCRET.kucuk} TL`],
            ['Net asgari ücret (hesabın tabanı)', `${UCRET.oncekiNet} TL`, `${UCRET.net} TL`],
          ],
        },
        uyari:
          `${ONCEKI.yil} yılının aralık ayındaki staj günleri için eski tutar (${UCRET.oncekiNet} TL), 1 Ocak ${ASGARI_YIL} ve sonrası için ` +
          'yeni tutar geçerli. Stajını kendi okulunda ya da üniversitesinde yapıyorsan bu alt sınır uygulanmıyor.',
      },
      {
        bolumFotografi: {
          dosya: '050-staj-ucreti-nasil-hesaplanir-2',
          baslik: 'Güncel koşulları sor',
          ozet: 'Oranlar, üst sınırlar ve başvuru koşulları her yıl güncelleniyor; güncel tutar için resmî kaynağa bak.',
          gorselAlt: 'Sırt çantalı öğrenci, ofisteki danışmanla konuşuyor.',
          konum: 'son',
        },
        baslik: 'Devlet katkısı nasıl işliyor',
        paragraflar: [
          'Ödenen staj ücretinin bir kısmı, koşullar sağlandığında devlet tarafından karşılanabiliyor. Mekanizma şu: ' +
            'işveren ücreti öğrenciye öder, sonra belirlenen kısmı için başvurur ve geri alır. Yani öğrenciye ödeme ' +
            'yine işverenden gider; katkı işverenin maliyetini düşürür.',
          'Bu, küçük işletmelere staj teklif ederken söylenebilecek en işe yarar cümlelerden biri. Ayrıntısını bilmen ' +
            'gerekmiyor; "bir kısmının devlet katkısıyla karşılanabildiğini biliyorum, isterseniz kaynağını göndereyim" ' +
            'demek yetiyor.',
        ],
        uyari:
          'Devlet katkısının oranı, üst sınırı ve başvuru koşulları her yıl güncelleniyor; işverenin başvuracağı ' +
          'güncel koşul için resmî kaynağa bak.',
      },
      {
        bolumFotografi: {
          dosya: '052-staj-ucreti-nasil-hesaplanir-4',
          baslik: 'Belirsizliği netleştir',
          ozet: 'Ücreti görüşmeye çağrıldığında, pazarlık gibi değil bilgi sorusu gibi sor.',
          gorselAlt: 'Öğrenci toplantı masasında sorumlusuna nazikçe bir soru soruyor.',
        },
        baslik: 'Ücreti nasıl sorarsın',
        paragraflar: [
          'Ücreti ilk e-postada sormak gerekmiyor; görüşmeye çağrıldığında sormak hem doğal hem de zamanı. ' +
            'Soruyu pazarlık gibi değil, bilgi sorusu gibi kur.',
        ],
        karsilastirma: {
          kotuBaslik: 'Böyle sorma',
          iyiBaslik: 'Böyle sor',
          kotu: [
            'Ne kadar ödüyorsunuz?',
            'Ücretsiz staj yapmam.',
            'Başka yer daha fazla veriyor.',
          ],
          iyi: [
            'Staj ücreti ve ödeme dönemi konusunda bilgi alabilir miyim?',
            'Zorunlu staj kapsamında ücret uygulamanız nasıl işliyor?',
            'Yol ve yemek desteği veriyor musunuz?',
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '051-staj-ucreti-nasil-hesaplanir-3',
          baslik: 'Teklifin ayrıntılarını sor',
          ozet: 'Yol ve yemek desteğini, ödeme gününü ve devamsız günün nasıl işlendiğini de öğren.',
          gorselAlt: 'Öğrenci ve işyeri temsilcisi masada bir sayfayı birlikte okuyor; sayfada tutar görünmüyor.',
        },
        baslik: 'Ücret dışında sorulacaklar',
        liste: [
          'Yol ve yemek desteği var mı, ayrı mı ödeniyor.',
          'Ödeme hangi gün yapılıyor ve ilk ödeme ne zaman.',
          'Devamsız geçen gün nasıl işleniyor.',
          'Staj süresi uzarsa ödeme devam ediyor mu.',
        ],
      },
      {
        baslik: 'Ödeme yapılmazsa',
        paragraflar: [
          'Zorunlu stajda ödeme yapılmıyorsa önce işyerindeki sorumluna, sonra okulun staj birimine söyle. ' +
            'Okul stajı onaylayan taraf olduğu için işyeriyle konuşma ağırlığı sende değil onlarda. ' +
            'Yazışmaları ve staj formunun bir kopyasını sakla.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Zorunlu stajda ücret ödemek zorunlu mu?',
        cevap:
          'Evet. 3308 sayılı Kanun m.25\'e göre zorunlu staj yapan öğrenciye net asgari ücretin en az yüzde 15\'i (yirmiden az personel) ya da yüzde 30\'u (yirmi ve üzeri personel) ödeniyor. Tutar o ay yürürlükteki net asgari ücrete göre hesaplanıyor.',
      },
      {
        soru: `${ASGARI_YIL} staj ücreti ne kadar?`,
        cevap:
          `Zorunlu stajda en az ${UCRET.buyuk} TL (20 ve üzeri çalışanı olan işyeri) ya da ${UCRET.kucuk} TL (20'den az çalışanı olan işyeri). ` +
          `Bu tutarlar ${ASGARI_YIL} net asgari ücretinin (${UCRET.net} TL) yüzde 30'u ve yüzde 15'i; 1 Ocak ${ASGARI_YIL}'den itibaren geçerli.`,
      },
      {
        soru: 'Gönüllü stajda ücret ödenir mi?',
        cevap:
          'Gönüllü stajda ücret tarafların anlaşmasına bağlıdır; zorunlu stajdaki gibi kurallı bir alt sınır işlemez. Anlaşmayı staja başlamadan yazılı hale getirmek gerekiyor.',
      },
      {
        soru: 'Staj ücretinden vergi kesilir mi?',
        cevap:
          'Staj ödemelerinin vergilendirilmesi normal ücretten farklı işliyor ve kurallar değişebiliyor. Net tutarı öğrenmek için işverenin bordro biriminden yazılı bilgi iste.',
      },
      {
        soru: 'Devamsız geçen gün için ücret alınır mı?',
        cevap:
          'Ödeme fiilen staj yapılan güne göre hesaplandığı için devamsız geçen gün genellikle ödenmez ve o gün stajın gün sayısına da sayılmaz.',
      },
    ],
    kaynaklar: [
      { etiket: '3308 sayılı Mesleki Eğitim Kanunu, madde 25', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3308.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'Ücretin asgari ücretin NET tutarı üzerinden hesaplandığı; yirmiden az personelde %15, yirmi ve üzerinde %30 alt sınırı; okulda yapılan stajların kapsam dışı olduğu.' },
      { etiket: 'Asgari Ücret Tespit Komisyonu Kararı (2025/1) — Resmî Gazete, 26/12/2025', adres: 'https://www.resmigazete.gov.tr/eskiler/2025/12/20251226-6.pdf', kurum: 'Resmî Gazete', tur: 'belge', destekledigi: '2026 yılı net asgari ücretin 28.075,50 TL olarak belirlendiği.' },
      { etiket: 'Asgari Ücret Tespit Komisyonu Kararı (2026/1) — Resmî Gazete, 25/12/2026, sayı 33471', adres: 'https://www.resmigazete.gov.tr/eskiler/2026/12/20261225-6-1.pdf', kurum: 'Resmî Gazete', tur: 'belge', destekledigi: '2027 yılı brüt asgari ücretin günlük 1.432,20 TL, aylık 42.966 TL olarak belirlendiği; 1 Ocak 2027\'den itibaren uygulanacağı.' },
      { etiket: 'Çalışma ve Sosyal Güvenlik Bakanlığı — 2027 asgari ücret duyurusu (22.12.2026)', adres: 'https://csgb.gov.tr/cgm/haberler/22122026/', kurum: 'Çalışma ve Sosyal Güvenlik Bakanlığı', tur: 'belge', destekledigi: '2027 yılı net asgari ücretin 36.521,10 TL olduğu.' },
      { etiket: 'Çalışma ve Sosyal Güvenlik Bakanlığı — 2026 asgari ücret duyurusu', adres: 'https://www.csgb.gov.tr/cgm/haberler/23122025/', kurum: 'Çalışma ve Sosyal Güvenlik Bakanlığı', tur: 'belge', destekledigi: '2026 net ve brüt asgari ücret tutarlarının resmî duyurusu.' },
    ],
    guncelleme: '2026-12-26',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj ücretini hesapla',
      yol: '/araclar/staj-ucreti-hesaplama',
      aciklama: 'Güncel asgari ücret ve işletme büyüklüğüyle tutarı gör.',
    },
  }),

  metinRehberi({
    slug: 'staj-basvurusu-gerekli-belgeler',
    guncelleme: '2026-09-01',
    baslik: 'Staj başvurusunda gerekli belgeler',
    ozet: 'Hangi belge nereden alınır, hangi sırayla toplanır.',
    konu: 'staj',
    etiketler: ['belge', 'evrak', 'öğrenci belgesi', 'transkript', 'staj formu'],
    seoBaslik: 'Staj için gerekli belgeler: 4 belge, nereden alınır?',
    aciklama: "Çoğu staj başvurusunda 4 belge yeter: öğrenci belgesi, transkript, zorunlu staj formu ve CV. Hangisi e-Devlet'ten, hangisi okuldan alınır?",
    hizliCevap:
      'Çoğu staj başvurusunda dört belge yeterli: öğrenci belgesi, transkript, zorunlu staj formu ve CV. ' +
      'Öğrenci belgesi ve transkript e-Devlet ya da öğrenci bilgi sisteminden anında alınır; zorunlu staj formu ' +
      'okulun staj biriminden gelir ve en uzun süren adım odur. Belgeleri başvurudan önce toplarsan ' +
      '"formu ne zaman getirirsin" sorusunda beklemezsin.',
    bloklar: [
      {
        paragraflar: [
          'Staj sürecinde zaman kaybının çoğu belge sırasının yanlış kurulmasından çıkıyor: önce yer bulunuyor, ' +
            'sonra form isteniyor, form haftalar sürüyor ve işveren beklerken vazgeçiyor. Doğru sıra tersine yakın.',
        ],
      },
      {
        figur: {
          kaynak: '/rehber-gorseller/staj-belge-dosyasi.svg',
          alt:
            'Staj belge dosyası kaynağına göre üçe ayrılmış: senden gelenler (öğrenci belgesi, ' +
            'transkript, nüfus cüzdanı fotokopisi, CV) anında hazır; okuldan gelen zorunlu staj formu ' +
            've sigorta teyidi günler ya da haftalar sürüyor; işyerinden unvan, adres, vergi ve SGK ' +
            'bilgileri isteniyor.',
          aciklama:
            'Belgeleri kaynağına ve süresine göre ayırmak sırayı da veriyor: anında alınanlarla ' +
            'başvuruyu yap, en uzun süren okul formunu olumlu dönüşten sonra başlat.',
          genislik: 400,
          yukseklik: 644,
        },
      },
      {
        bolumFotografi: {
          dosya: '053-staj-basvurusu-gerekli-belgeler-1',
          baslik: 'Okulun belge listesini al',
          ozet: 'Hangi belgenin nereden alındığını ve ne kadar sürdüğünü baştan öğren.',
          gorselAlt: 'Öğrenci staj birimindeki görevliden bir kontrol listesi alıyor.',
        },
        baslik: 'Temel belgeler',
        tablo: {
          sutunlar: ['Belge', 'Nereden alınır', 'Ne kadar sürer'],
          satirlar: [
            ['Öğrenci belgesi', 'e-Devlet ya da öğrenci bilgi sistemi', 'Anında'],
            ['Transkript', 'Öğrenci bilgi sistemi ya da öğrenci işleri', 'Anında – birkaç gün'],
            ['Zorunlu staj formu', 'Bölümün staj birimi / staj komisyonu', 'Günler – haftalar'],
            ['Nüfus cüzdanı fotokopisi', 'Kendinde', 'Anında'],
            ['CV', 'Kendin hazırlıyorsun', 'Bir akşam'],
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '054-staj-basvurusu-gerekli-belgeler-2',
          baslik: 'Öğrenci belgesini hazırla',
          ozet: 'Öğrenci belgesi ve transkript anında alınabiliyor; form beklerken bunları hazır tut.',
          gorselAlt: 'Öğrenci imzasız bir belgeyi lacivert bir dosyaya yerleştiriyor; belgede kişisel bilgi görünmüyor.',
        },
        baslik: 'Doğru sıra',
        sirali: [
          'Bölümünün staj yönergesini oku: kaç iş günü, hangi tarih aralığı, hangi form.',
          'Öğrenci belgesi ve transkripti indir. Bunlar anında ve ücretsiz.',
          '[CV\'ni hazırla](/rehber/staj-cv-nasil-yazilir) ve PDF olarak kaydet.',
          'Başvurularını yap. Form henüz elinde olmasa da olur — "formu okuldan alıp getireceğim" demek yeterli.',
          'Olumlu dönüş gelince zorunlu staj formunu başlat: işyerinin unvanı, adresi ve vergi bilgileri gerekiyor.',
          'İmzalı formu okula teslim et ve sigorta girişinin yapıldığını yazılı olarak teyit et.',
        ],
        uyari:
          'Formun okula teslim edilmesi için çoğu okulda stajın başlangıcından haftalar önce bir son tarih var. ' +
          'Bu tarihi kaçırırsan staj yerin hazır olsa bile o dönem staj yapamayabilirsin.',
      },
      {
        bolumFotografi: {
          dosya: '055-staj-basvurusu-gerekli-belgeler-3',
          baslik: 'Şirket formunu tamamla',
          ozet: 'Formun işyeri bölümü için gereken bilgileri tek seferde sor.',
          gorselAlt: 'Öğrenci ve işyeri temsilcisi masada boş bir staj formunu birlikte dolduruyor.',
        },
        baslik: 'İşyerinden isteyeceğin bilgiler',
        paragraflar: [
          'Zorunlu staj formunun işyeri bölümü çoğu zaman öğrencinin bilmediği bilgileri istiyor. Bunları tek seferde ' +
            'sormak, forma üç kere gidip gelmekten iyi.',
        ],
        kontrol: {
          baslik: 'Tek e-postada sor',
          maddeler: [
            'İşyerinin tam yasal unvanı',
            'Adres ve faaliyet alanı',
            'Vergi dairesi ve vergi numarası',
            'SGK işyeri sicil numarası (form istiyorsa)',
            'Formu imzalayacak yetkilinin adı ve unvanı',
            'Stajın başlangıç ve bitiş tarihi',
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '056-staj-basvurusu-gerekli-belgeler-4',
          baslik: 'Teslim paketini kontrol et',
          ozet: 'Belgeleri PDF olarak ve adını taşıyan dosya adlarıyla gönder.',
          gorselAlt: 'Kampüs masasında öğrenci düzenlediği başvuru dosyasını kontrol ediyor.',
        },
        baslik: 'Sık yapılan hatalar',
        liste: [
          'Transkripti "not ortalamam düşük" diye göndermemek. İstenmişse göndermemek, düşük ortalamadan daha kötü görünüyor.',
          'Belgeleri telefon fotoğrafı olarak göndermek. PDF olarak tara ya da e-Devlet çıktısını doğrudan yolla.',
          'Dosya adlarını "belge1.pdf" bırakmak. "AdSoyad-transkript.pdf" hem bulunur hem ciddi durur.',
          'Formu doldurmadan işverene göndermek. Öğrenci bölümünü sen doldurup öyle iletmelisin.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Öğrenci belgesini nereden alırım?',
        cevap:
          'e-Devlet üzerinden barkodlu öğrenci belgesi anında alınabiliyor; okulun öğrenci bilgi sisteminden de indirilebiliyor. İkisi de resmî kabul ediliyor.',
      },
      {
        soru: 'Zorunlu staj formunu işveren mi doldurur?',
        cevap:
          'Formun öğrenci bölümünü sen, işyeri bölümünü işveren doldurur. Sen kendi kısmını doldurup imzalı şekilde iletirsen süreç bir tur kısalır.',
      },
      {
        soru: 'Başvuru sırasında transkript zorunlu mu?',
        cevap:
          'Zorunlu değil ama birçok büyük şirket istiyor. Hazırda bulundurmak, isteyen olduğunda bir gün kaybetmemeni sağlıyor.',
      },
      {
        soru: 'Belgelerin geçerlilik süresi var mı?',
        cevap:
          'Öğrenci belgesi ve transkript genellikle güncel tarihli isteniyor. Aylar önce alınmış bir belge yerine başvuru sırasında yeniden indirmek daha güvenli.',
      },
      {
        soru: 'Zorunlu staj belgesi nereden alınır?',
        cevap:
          'Zorunlu staj formu (bazı okullarda staj başvuru ya da zorunluluk belgesi diye geçer) bölümünün staj biriminden ya da staj komisyonundan alınır. Hazırlanması günler, bazen haftalar sürdüğü için işyerinden olumlu dönüş gelir gelmez başlat.',
      },
      {
        soru: 'Staj yaptığımı gösteren belgeyi nereden alırım?',
        cevap:
          'Staj bittiğinde işyerinden imzalı ve kaşeli staj defterini ve değerlendirme formunu alırsın; okul stajı onaylayınca bu, öğrenci bilgi sisteminde görünür. Ayrıca bir yazı gerekirse okulun staj biriminden ya da işyerinin insan kaynaklarından staj yaptığına dair belge isteyebilirsin.',
      },
      {
        soru: "Staj belgesi e-Devlet'ten alınır mı?",
        cevap:
          "e-Devlet'ten anında alınan belge öğrenci belgesidir. Zorunlu staj formu okulun staj biriminden, staj bitince verilen belgeler ise işyerinden ve okuldan gelir.",
      },
    ],
    kaynaklar: [{ etiket: 'e-Devlet Kapısı', adres: 'https://www.turkiye.gov.tr' }],
    sonrakiAdim: {
      etiket: 'Başvuru e-postası şablonunu aç',
      yol: '/basvuru-sablonu',
      aciklama: 'Belgeler hazırsa sıradaki adım e-postayı yazmak.',
    },
  }),

  metinRehberi({
    slug: 'ilan-acmayan-sirkete-nasil-yazilir',
    dayanak:
      'Bu konuda bağlayıcı bir mevzuat yok: yazı kural değil, başvuru pratiği anlatıyor. Buradaki öneriler işverenlerin ilanlarında ve başvuru süreçlerinde istediği şeylere dayanıyor; hiçbiri zorunluluk değil.',
    guncelleme: '2026-08-25',
    baslik: 'İlan açmayan şirkete nasıl yazılır?',
    ozet: 'Rekabetin en düşük olduğu kanal; kimin okuyacağını bilmek yeter.',
    konu: 'staj',
    etiketler: ['soğuk başvuru', 'e-posta', 'ilan yok', 'kendiliğinden başvuru'],
    oneCikan: true,
    aciklama:
      'İlan açmayan şirkete staj için nasıl yazılır? Doğru adresi bulmak, konu satırı, ' +
      'metin yapısı ve takip e-postası.',
    hizliCevap:
      'Stajyer alan şirketlerin çoğu ilan açmıyor; alacaklarını da genellikle kendilerine yazan öğrenciler ' +
      'arasından seçiyorlar. Yapman gereken üç şey var: doğru adresi bulmak, konu satırını "Staj Başvurusu — ' +
      'Bölüm — Tarih aralığı" biçiminde yazmak ve metinde neden o şirket olduğunu tek cümleyle söylemek. Yazının [tam kalıbı ayrı bir rehberde](/rehber/staj-basvuru-epostasi). ' +
      'Cevap gelmezse bir hafta sonra bir kez hatırlatmak normal.',
    bloklar: [
      {
        bolumFotografi: {
          dosya: '057-ilan-acmayan-sirkete-nasil-yazilir-1',
          baslik: 'Uygun şirketleri seç',
          ozet: 'İlan açmayan şirketlere yazmak en az denenen kanal; rekabet farkı buradan çıkıyor.',
          gorselAlt: 'Öğrenci masaya yayılmış iş yeri fotoğrafları arasından uygun olanları seçiyor.',
          konum: 'son',
        },
        paragraflar: [
          'İlan sitelerinde bir staj ilanına yüzlerce başvuru geliyor. İlan açmayan bir şirkete gelen staj ' +
            'e-postası sayısı ise çoğu zaman ayda birkaç. Rekabet farkı buradan çıkıyor — ve bu kanal en az ' +
            'denenen kanal olduğu için bu fark uzun süre kapanmıyor.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '058-ilan-acmayan-sirkete-nasil-yazilir-2',
          baslik: 'Doğru kişiyi bul',
          ozet: 'Orta ve büyük şirketlerde insan kaynakları adresini ya da ilgili birimdeki bir kişiyi bul.',
          gorselAlt: 'Öğrenci, dizüstü bilgisayarın başındaki bir mezunla şirkette kime yazacağını konuşuyor.',
        },
        baslik: 'Doğru adresi bulmak',
        paragraflar: [
          'Genel "info@" adresine giden e-postaların çoğu okunmadan geçiyor. Küçük işletmelerde bu adres yeterli olabiliyor ' +
            'çünkü kutuya bakan kişi karar veren kişi. Orta ve büyük şirketlerde insan kaynakları adresini ya da ' +
            'ilgili birimdeki bir kişiyi bulmak gerekiyor.',
        ],
        sirali: [
          'Şirketin kendi sitesindeki "Kariyer" ya da "İnsan Kaynakları" sayfasına bak.',
          'Yoksa "İletişim" sayfasındaki kurumsal adresi al.',
          'LinkedIn\'de şirkette çalışan İK ya da ilgili birim yöneticisini bul; kısa bir mesaj e-postadan hızlı dönüyor.',
          'Hiçbiri yoksa genel adrese yaz ama konu satırını doğru kur — okunmasını sağlayan şey o.',
        ],
      },
      {
        baslik: 'Konu satırı e-postayı açtıran şey',
        karsilastirma: {
          kotuBaslik: 'Açılmayan konu',
          iyiBaslik: 'Açılan konu',
          kotu: ['Merhaba', 'Staj', 'Başvuru', '(boş konu)'],
          iyi: [
            'Staj Başvurusu — Makine Mühendisliği — Temmuz-Ağustos',
            'Zorunlu Yaz Stajı Başvurusu — Bilgisayar Müh. 3. sınıf',
            'Staj Başvurusu — Giyim Üretim Teknolojisi — 20 iş günü',
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '059-ilan-acmayan-sirkete-nasil-yazilir-3',
          baslik: 'Kişisel mesaj hazırla',
          ozet: 'Kim olduğun, ne istediğin, neden o şirket, ne yapabildiğin; beş bilgi yeterli.',
          gorselAlt: 'Öğrenci sessiz bir masada kısa bir başvuru notu yazıyor.',
        },
        baslik: 'Metnin iskeleti',
        paragraflar: [
          'Uzun yazmak işe yaramıyor; okunma süresi otuz saniye. Beş bilgi yeterli.',
        ],
        sirali: [
          'Kim olduğun: üniversite, bölüm, sınıf.',
          'Ne istediğin: hangi tarih aralığında kaç iş günü staj.',
          'Neden o şirket: ürün, proje ya da alan adıyla, tek cümle.',
          'Ne yapabildiğin: bir ders projesi, kullandığın bir program, yaptığın bir iş.',
          'Yükümlülük: sigorta okul tarafından yapılacaksa bunu söyle.',
        ],
        uyari:
          '"Neden o şirket" cümlesi kopyala-yapıştır anlaşılıyor. Şirketin sitesinde beş dakika geçirip somut bir şey ' +
          'yazmak, aynı e-postayı yirmi şirkete göndermekten daha çok sonuç veriyor.',
      },
      {
        bolumFotografi: {
          dosya: '060-ilan-acmayan-sirkete-nasil-yazilir-4',
          baslik: 'Tek hatırlatma yap',
          ozet: 'Bir hafta sonra aynı zincire iki cümlelik bir hatırlatma yaz; ikinciden sonra bırak.',
          gorselAlt: 'Öğrenci dizüstü bilgisayarının yanında ajandasına bakarak düşünüyor.',
        },
        baslik: 'Takip e-postası',
        paragraflar: [
          'Cevap gelmemesi çoğu zaman ret değil, e-postanın kaybolması. Bir hafta sonra aynı konu başlığına yanıt ' +
            'olarak iki cümlelik bir hatırlatma göndermek fazla ısrar sayılmıyor. İkinci hatırlatmadan sonra bırak.',
        ],
        liste: [
          'Yeni bir e-posta değil, aynı zincire yanıt yaz — böylece ilk mesaj da görünür.',
          'Yeni bir bilgi ekle: tarih aralığını güncelledin, bir proje bitirdin.',
          'Cuma öğleden sonra ve pazartesi sabahı yerine salı-perşembe arası gönder.',
        ],
      },
      {
        baslik: 'Kaç şirkete yazmalı',
        paragraflar: [
          'Bu kanalda dönüş oranı düşük ama sıfır değil. Gerçekçi bir hedef: haftada on kişiselleştirilmiş e-posta. ' +
            'Yirmi beşinci e-postada ilk olumlu dönüşü almak olağan bir sonuç; bunu baştan bilmek vazgeçmeni engelliyor.',
        ],
      },
    ],
    sss: [
      {
        soru: 'İlan açmayan şirkete yazmak rahatsız edici olmaz mı?',
        cevap:
          'Kısa, doğru adrese giden ve neden o şirket olduğunu söyleyen bir e-posta rahatsız edici değil. Rahatsız eden şey aynı metnin toplu gönderildiğinin belli olması.',
      },
      {
        soru: 'CV\'yi ilk e-postaya eklemeli miyim?',
        cevap:
          'Evet, PDF olarak ekle ve dosya adına adını yaz. İkinci e-postayı beklemek süreci uzatıyor.',
      },
      {
        soru: 'Kaç gün sonra hatırlatma yazmalıyım?',
        cevap:
          'Bir hafta uygun bir aralık. Aynı e-posta zincirine yanıt olarak yaz ve iki cümleyi geçme.',
      },
      {
        soru: 'LinkedIn mesajı e-postadan iyi mi?',
        cevap:
          'İkisi farklı işe yarıyor: LinkedIn doğru kişiye ulaşmak için hızlı, e-posta ise belge göndermek ve resmî bir iz bırakmak için gerekli. İkisini birlikte kullanmak en iyi sonucu veriyor.',
      },
    ],
    sonrakiAdim: {
      etiket: 'Başvuru e-postası şablonunu aç',
      yol: '/basvuru-sablonu',
      aciklama: 'Profilindeki bilgilerle doldurulmuş, kopyalanabilir metin.',
    },
  }),

  metinRehberi({
    slug: 'stajda-izin-ve-devamsizlik',
    guncelleme: '2026-08-25',
    baslik: 'Stajda izin ve devamsızlık',
    ozet: 'Hangi gün sayılır, hangi gün sayılmaz, rapor ne oluyor.',
    konu: 'staj',
    etiketler: ['izin', 'devamsızlık', 'rapor', 'iş günü'],
    seoBaslik: 'Stajda devamsızlık ve izin: hangi günler sayılır?',
    aciklama: 'Staj iş günüyle sayılır: hafta sonu ve resmî tatil sayılmaz, devamsız gün genellikle stajın sonuna eklenir. Rapor, mazeret ve okul yönergesi.',
    hizliCevap:
      'Staj gün sayısı iş günü üzerinden hesaplanır: hafta sonları ve resmî tatiller sayılmaz, ' +
      'devamsız geçen günler de sayılmaz ve genellikle stajın sonuna eklenerek telafi edilir. ' +
      'İzin ve mazeret kuralları okulun staj yönergesine göre değişiyor; hastalık durumunda ' +
      'raporu hem işyerine hem okula ulaştırmak gerekiyor.',
    bloklar: [
      {
        paragraflar: [
          'Staj günü hesabı basit görünüyor ama en çok sorun çıkan yerlerden biri. "20 iş günü" ifadesi takvimde ' +
            'dört hafta demek değil; araya giren resmî tatil ve devamsızlık stajı uzatıyor.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '061-stajda-izin-ve-devamsizlik-1',
          baslik: 'Okul kuralını öğren',
          ozet: 'Hangi günlerin sayıldığını okulunun yönergesinden öğren; cumartesi gibi istisnaları önceden sor.',
          gorselAlt: 'Öğrenci ve danışman masadaki ajanda üzerinden devam kurallarını konuşuyor.',
        },
        bolumFotografi2: {
          dosya: '063-stajda-izin-ve-devamsizlik-3',
          baslik: 'Günleri düzenli takip et',
          ozet: 'Resmî tatiller ve devamsız günler sayılmıyor; staj bunlar kadar uzuyor.',
          gorselAlt: 'Öğrenci odasındaki masada haftalık takvime işaret koyuyor.',
        },
        baslik: 'İş günü nasıl sayılıyor',
        liste: [
          'Hafta içi günler sayılır; cumartesi ve pazar genellikle sayılmaz.',
          'İşyeri cumartesi çalışıyorsa ve okulun yönergesi izin veriyorsa cumartesi sayılabilir — bunu önceden okula sor.',
          'Resmî tatiller sayılmaz; o günler stajın sonuna eklenir.',
          'Devamsız geçen gün sayılmaz ve genellikle telafi edilmesi gerekir.',
        ],
        uyari:
          'Kaç iş günü staj yapman gerektiğini ve hangi günlerin sayıldığını kendi bölümünün yönergesi belirliyor. ' +
          'Tarih hesabı için [staj günü hesaplama aracını](/araclar/staj-gunu-hesaplama) kullanabilirsin.',
      },
      {
        bolumFotografi: {
          dosya: '062-stajda-izin-ve-devamsizlik-2',
          baslik: 'Sorumluna haber ver',
          ozet: 'İzni önceden, yazılı ve gerekçeli iste; sorun olan şey haber vermemek.',
          gorselAlt: 'Stajyer, masasında oturan sorumlusuna ayakta durumunu anlatıyor.',
        },
        baslik: 'İzin almak',
        paragraflar: [
          'Staj bir ders değil, bir işyerinde bulunma. İzin isteme biçimi de işyerindeki gibi olmalı: önceden, ' +
            'yazılı ve gerekçeli. Sınav, resmî işlem ya da sağlık sebebiyle izin çoğu işyerinde sorun olmuyor; ' +
            'sorun olan şey haber vermemek.',
        ],
        kontrol: {
          baslik: 'İzin isterken',
          maddeler: [
            'En az bir gün önceden söyle',
            'Sebebini kısaca yaz, ayrıntıya girme',
            'Telafi edeceğin günü kendin öner',
            'Sorumlundan yazılı onay al (e-posta yeterli)',
            'Okulun staj birimini gerekiyorsa bilgilendir',
          ],
        },
      },
      {
        baslik: 'Hastalık ve rapor',
        paragraflar: [
          'Hastalandığında ilk iş işyerini aynı gün bilgilendirmek. Rapor alırsan raporun bir kopyası hem işyerine ' +
            'hem okulun staj birimine gitmeli. Raporlu geçen günün staj gününe sayılıp sayılmadığı okuldan okula ' +
            'değişiyor; çoğu okulda sayılmaz ve telafi istenir.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '064-stajda-izin-ve-devamsizlik-4',
          baslik: 'Eksik günü teyit et',
          ozet: 'Sınır okulun yönergesinde yazıyor; bir gün bile kaçırdıysan ilgili maddeyi oku.',
          gorselAlt: 'Öğrenci ve danışman masada devam notlarını birlikte gözden geçiriyor.',
        },
        baslik: 'Devamsızlık ne kadar olursa staj geçersiz olur',
        paragraflar: [
          'Bunun tek bir cevabı yok: sınır okulun yönergesinde yazıyor. Bazı okullar belirli bir gün sayısının ' +
            'üstündeki devamsızlıkta stajı tamamen geçersiz sayıyor, bazıları telafiye izin veriyor. ' +
            'Bir gün bile kaçırdıysan yönergedeki maddeyi okumak en güvenlisi.',
        ],
        uyari:
          'Staj defterine devamsız geçen günü çalışılmış gibi yazma. Defter ile işyeri kaydı çeliştiğinde ' +
          'staj tümüyle reddedilebiliyor. [Staj defteri nasıl doldurulur](/rehber/staj-defteri-nasil-doldurulur).',
      },
    ],
    sss: [
      {
        soru: 'Stajda hafta sonu çalışırsam sayılır mı?',
        cevap:
          'Çoğu okulun yönergesinde staj günleri hafta içi üzerinden sayılıyor. İşyeri cumartesi çalışıyorsa bunun sayılıp sayılmayacağını staj birimine önceden sormak gerekiyor.',
      },
      {
        soru: 'Resmî tatiller staj gününe sayılır mı?',
        cevap:
          'Genellikle sayılmaz; o günler stajın sonuna eklenerek gün sayısı tamamlanır. Bu yüzden bayram dönemine denk gelen stajlar takvimde daha uzun sürüyor.',
      },
      {
        soru: 'Sınav için izin alabilir miyim?',
        cevap:
          'Çoğu işyeri sınav iznini kabul ediyor. Önceden haber vermek ve telafi günü önermek işi kolaylaştırıyor; okulun yönergesi devamsızlığa nasıl baktığını da belirliyor.',
      },
      {
        soru: 'Raporlu olduğum gün stajdan sayılır mı?',
        cevap:
          'Çoğu okulda sayılmaz ve telafi edilmesi istenir. Raporun kopyasını hem işyerine hem staj birimine ulaştır.',
      },
      {
        soru: 'Stajda cumartesi iş günü sayılır mı?',
        cevap:
          'Genellikle sayılmaz; staj günleri hafta içi üzerinden sayılır. İşyeri cumartesi çalışıyorsa ve okulunun staj yönergesi izin veriyorsa cumartesi de sayılabilir — bunu staja başlamadan staj birimine sor.',
      },
      {
        soru: 'Yaz stajında devamsızlık hakkı var mı?',
        cevap:
          'Tek bir cevap yok: sınır okulun staj yönergesinde yazıyor. Devamsız geçen gün staj gününe sayılmaz ve genellikle stajın sonuna eklenerek telafi edilir; bazı okullar belirli bir gün sayısının üstündeki devamsızlıkta stajı geçersiz sayıyor.',
      },
    ],
    kaynaklar: [
      { etiket: 'Yükseköğretim Kurulu (YÖK)', adres: 'https://www.yok.gov.tr', kurum: 'Yükseköğretim Kurulu', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Staj gününü hesapla',
      yol: '/araclar/staj-gunu-hesaplama',
      aciklama: 'Tatilleri çıkarıp bitiş tarihini gör.',
    },
  }),

  metinRehberi({
    slug: 'uzaktan-staj-kabul-edilir-mi',
    guncelleme: '2026-08-25',
    baslik: 'Uzaktan staj okul tarafından kabul edilir mi?',
    ozet: 'Cevap bölüme göre değişiyor; sormadan başlama.',
    konu: 'staj',
    etiketler: ['uzaktan staj', 'remote', 'online staj', 'hibrit'],
    aciklama:
      'Uzaktan staj zorunlu staj yerine sayılır mı? Okulların yaklaşımı, sorulması gereken sorular ' +
      've uzaktan stajda dikkat edilecekler.',
    hizliCevap:
      'Uzaktan stajın zorunlu staj yerine sayılıp sayılmadığına okul karar veriyor ve cevap bölümden bölüme ' +
      'değişiyor: yazılım ve tasarım bölümlerinde çoğunlukla kabul edilirken, laboratuvar ya da şantiye ' +
      'gerektiren bölümlerde kabul edilmeyebiliyor. Staj yerini kabul ettirmeden önce staj komisyonundan ' +
      'yazılı onay al — sonradan alınan sözlü onay işe yaramıyor.',
    bloklar: [
      {
        paragraflar: [
          'Uzaktan staj ilanları arttı ama okulların yönergeleri aynı hızda güncellenmedi. Bu yüzden en sık ' +
            'yaşanan şey şu: öğrenci uzaktan stajı buluyor, kabul ediliyor, staj bitiyor ve okul saymıyor.',
        ],
        uyari:
          'Bu sayfadaki hiçbir cümle senin okulunun kararının yerine geçmez. Tek geçerli cevap bölümünün ' +
          'staj komisyonundan yazılı olarak alınan onaydır.',
      },
      {
        bolumFotografi: {
          dosya: '065-uzaktan-staj-kabul-edilir-mi-1',
          baslik: 'Okulun koşullarını öğren',
          ozet: 'Okul yapılan işin gösterilebildiğine, denetime ve bölümün doğasına bakıyor.',
          gorselAlt: 'Öğrenci bölüm danışmanına uzaktan staj kurallarını soruyor.',
        },
        baslik: 'Okullar neye bakıyor',
        liste: [
          'Stajın öğrenme çıktısı ölçülebiliyor mu: yapılan iş defterde ve raporda gösterilebiliyor mu.',
          'Denetim mümkün mü: işyeri sorumlusu stajyeri gerçekten yönlendiriyor mu.',
          'Bölümün doğası: fiziksel ortam gerektiren bölümlerde uzaktan staj çoğunlukla kabul edilmiyor.',
          'İşyerinin niteliği: kayıtlı bir işyeri mi, sigorta girişi yapılabiliyor mu.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '066-uzaktan-staj-kabul-edilir-mi-2',
          baslik: 'Görevleri yazılı netleştir',
          ozet: 'Staj komisyonuna yazdığın e-postada işyerinin adını, yapılacak işi ve gün/saat düzenini belirt.',
          gorselAlt: 'Öğrenci evdeki masasında görüntülü görüşmede sorumlusuyla konuşurken not alıyor.',
        },
        baslik: 'Onayı nasıl alırsın',
        sirali: [
          'Bölümünün staj yönergesinde "uzaktan", "çevrim içi" ya da "işyeri dışında" ifadelerini ara.',
          'Bulamazsan staj komisyonuna e-posta yaz; sözlü sorma, yazılı sor.',
          'E-postada işyerinin adını, yapılacak işi ve gün/saat düzenini yaz.',
          'Onay gelirse e-postayı sakla; staj sonunda itiraz çıkarsa dayanağın o.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '067-uzaktan-staj-kabul-edilir-mi-3',
          baslik: 'Çalışma kayıtlarını tut',
          ozet: 'Yaptığın işleri günlük kaydet; staj defteri sonunda bu kayıttan yazılıyor.',
          gorselAlt: 'Öğrenci ev masasında dizüstü bilgisayarın yanında defterine çalışma kaydı yazıyor.',
        },
        bolumFotografi2: {
          dosya: '068-uzaktan-staj-kabul-edilir-mi-4',
          baslik: 'Geri bildirimi planla',
          ozet: 'Haftada bir yarım saatlik geri bildirim görüşmesi iste; işi teslim ederken bağlantı ya da ekran görüntüsü ekle.',
          gorselAlt: 'Öğrenci, dizüstü bilgisayardaki çalışmasını danışmanıyla birlikte değerlendiriyor.',
        },
        baslik: 'Uzaktan stajda işe yarayan alışkanlıklar',
        paragraflar: [
          'Uzaktan stajda en büyük risk görünmez olmak. Ofiste bulunmanın kendiliğinden sağladığı şeyi ' +
            'uzaktan bilinçli yapmak gerekiyor.',
        ],
        liste: [
          'Her gün kısa bir durum mesajı yaz: dün ne yaptım, bugün ne yapacağım, nerede takıldım.',
          'Kamerayı açık tut. Görüşmede yüz görmek, yazışmada olmayan güveni kuruyor.',
          'İşi teslim ederken ekran görüntüsü ya da bağlantı ekle; "bitti" demek yetmiyor.',
          'Haftada bir yarım saatlik geri bildirim görüşmesi iste.',
          'Yaptığın işleri günlük olarak kaydet; staj defteri sonunda bu kayıttan yazılıyor.',
        ],
      },
      {
        baslik: 'Uzaktan stajda sigorta',
        paragraflar: [
          'Sigorta yükümlülüğü stajın uzaktan olması nedeniyle değişmiyor: zorunlu stajda okul, gönüllü stajda ' +
            'anlaşmaya göre işyeri. Ayrıntısı için [staj sigortasını kim yapar](/rehber/staj-sigortasi-kim-yapar).',
        ],
      },
    ],
    sss: [
      {
        soru: 'Uzaktan staj zorunlu staj yerine geçer mi?',
        cevap:
          'Buna okul karar veriyor ve bölümden bölüme değişiyor. Staja başlamadan önce bölümünün staj komisyonundan yazılı onay almak gerekiyor.',
      },
      {
        soru: 'Hibrit staj kabul ediliyor mu?',
        cevap:
          'Haftanın bir kısmı ofiste geçen hibrit düzen, tamamen uzaktan olan stajlara göre daha çok okulda kabul görüyor. Yine de yazılı onay şart.',
      },
      {
        soru: 'Uzaktan stajda defter nasıl doldurulur?',
        cevap:
          'Defter aynı şekilde günlük doldurulur; yaptığın işi somut olarak yazarsın. İmza ve kaşe için işyeriyle önceden bir yöntem belirle — kargo ya da ıslak imza için tek bir gün ofise gitmek yaygın çözüm.',
      },
    ],
    kaynaklar: [
      { etiket: 'Yükseköğretim Kurulu (YÖK)', adres: 'https://www.yok.gov.tr', kurum: 'Yükseköğretim Kurulu', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Okulun staj birimiyle nasıl çalışılır',
      yol: '/rehber/universite-staj-birimi',
      aciklama: 'Onayı kimden, nasıl isteyeceğini oku.',
    },
  }),

  metinRehberi({
    slug: 'stajyerin-gorev-ve-sorumluluklari',
    guncelleme: '2026-08-25',
    baslik: 'Stajyerin görev ve sorumlulukları',
    ozet: 'Ne beklenir, ne beklenmez, sınır nerede.',
    konu: 'staj',
    etiketler: ['stajyer', 'sorumluluk', 'iş tanımı', 'ilk gün'],
    aciklama:
      'Stajyerden ne beklenir? Görev tanımı, çalışma saatleri, gizlilik ve stajyere ' +
      'verilmemesi gereken işler.',
    hizliCevap:
      'Stajyerden beklenen şey üretkenlik değil öğrenme isteği, düzen ve güvenilirlik: zamanında gelmek, ' +
      'anlamadığını sormak, verilen işi takip etmek ve gizliliğe uymak. Stajyer bir işyerinin asıl işgücü ' +
      'yerine konulamaz; günlerin tamamı işle ilgisiz işlerle geçiyorsa bu stajın amacına aykırıdır.',
    bloklar: [
      {
        paragraflar: [
          'Stajın ilk haftası genellikle ne yapacağını bilememekle geçiyor. Bunun sebebi çoğu zaman senin değil, ' +
            'işyerinin hazırlıksız olması. Yine de sonuçtan etkilenen sensin; birkaç alışkanlık farkı büyütüyor.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '069-stajyerin-gorev-ve-sorumluluklari-1',
          baslik: 'Görevleri öğren',
          ozet: 'Zamanında gel, anlamadığını sor, işin ne zaman biteceğini söyle.',
          gorselAlt: 'Sorumlu dizüstü bilgisayardaki küçük bir görevi gösteriyor; yeni stajyer not alıyor.',
        },
        baslik: 'Senden beklenenler',
        liste: [
          'Zamanında gelmek ve geç kalacaksan önceden haber vermek.',
          'Anlamadığın işi yapmış gibi görünmek yerine sormak.',
          'Verilen işin ne zaman biteceğini söylemek ve bitince haber vermek.',
          'İşyerinde gördüğün müşteri, ürün ve kişi bilgilerini dışarı taşımamak.',
          'Kılık kıyafet ve iletişim konusunda işyerinin düzenine uymak.',
          'Not tutmak: aynı şeyi ikinci kez sormamanın tek yolu.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '072-stajyerin-gorev-ve-sorumluluklari-4',
          baslik: 'Sınırları konuş',
          ozet: 'Stajın amacına aykırı durumlar sürekli hâle geldiğinde konuşulması gerekiyor.',
          gorselAlt: 'Stajyer ve sorumlusu ofis masasında sorumlulukları konuşuyor.',
        },
        baslik: 'Senden beklenmeyenler',
        paragraflar: [
          'Staj bir öğrenme dönemi. Aşağıdakiler stajın amacına aykırı ve sürekli hale geldiğinde konuşulması gereken şeyler.',
        ],
        liste: [
          'Günlerin tamamının işle ilgisiz kişisel işlerle geçmesi.',
          'Tek başına, denetimsiz biçimde sorumluluk gerektiren bir işin sana bırakılması.',
          'İş güvenliği eğitimi verilmeden riskli bir alanda çalıştırılmak.',
          'Sözleşmede ve staj formunda yazan tarih ve saatlerin dışına çıkarılmak.',
        ],
        uyari:
          'Bu durumlar sürüyorsa önce işyerindeki sorumlunla konuş; değişmezse okulun staj birimine bildir. ' +
          'Stajı sessizce tamamlayıp sonra şikâyet etmek, defterin onaylanmasını da zorlaştırıyor.',
      },
      {
        bolumFotografi: {
          dosya: '070-stajyerin-gorev-ve-sorumluluklari-2',
          baslik: 'Soru sor ve not al',
          ozet: 'Kime bağlı çalıştığını, çalışma saatlerini ve bu hafta senden ne beklendiğini ilk gün sor.',
          gorselAlt: 'Stajyer sorumlusunun anlattıklarını defterine not ediyor.',
        },
        baslik: 'İlk gün sorulacak beş soru',
        kontrol: {
          baslik: 'İlk gün',
          maddeler: [
            'Kime bağlı çalışıyorum, takıldığımda kime sorarım?',
            'Çalışma saatleri ve mola düzeni nasıl?',
            'Bu hafta benden ne bekleniyor?',
            'Hangi araçlara ve hesaplara erişimim olacak?',
            'Gizlilik konusunda uymam gereken bir kural var mı?',
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '071-stajyerin-gorev-ve-sorumluluklari-3',
          baslik: 'Yaptığın işi göster',
          ozet: 'Haftada bir üç maddelik özet gönder: ne yaptın, ne öğrendin, gelecek hafta ne yapacaksın.',
          gorselAlt: 'Stajyer elindeki bitmiş maket parçasını sorumlusuna gösteriyor.',
        },
        baslik: 'Görünür olmak',
        paragraflar: [
          'Stajyerlerin çoğu iyi iş çıkarıyor ama kimse fark etmiyor, çünkü yapılan iş anlatılmıyor. ' +
            'Haftada bir, üç maddelik bir özet göndermek işi görünür kılıyor: bu hafta ne yaptım, ne öğrendim, ' +
            'gelecek hafta ne yapacağım. Bu özet aynı zamanda [staj defterinin](/rehber/staj-defteri-nasil-doldurulur) ' +
            've stajın sonunda isteyeceğin referansın hammaddesi.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Stajyer kaç saat çalışır?',
        cevap:
          'Çalışma saatleri staj formunda ve işyerinin düzeninde belirlenir; genellikle işyerinin normal mesai saatleridir. Formda yazan saatlerin dışına çıkılması gerekiyorsa okulun staj birimine sormak gerekiyor.',
      },
      {
        soru: 'Stajyere çay servisi gibi işler verilebilir mi?',
        cevap:
          'Ara sıra herkesin yaptığı işler olağan sayılır; stajın tamamının bu tür işlerle geçmesi stajın amacına aykırıdır ve staj birimine bildirilmesi gereken bir durumdur.',
      },
      {
        soru: 'Stajda gizlilik sözleşmesi imzalatılır mı?',
        cevap:
          'Birçok şirket imzalatıyor ve bu olağan. İmzalamadan önce oku; anlamadığın bir madde varsa sormaktan çekinme.',
      },
      {
        soru: 'Stajyer izin kullanabilir mi?',
        cevap:
          'Yıllık izin hakkı doğmaz ama mazeret izni işyerinin insiyatifindedir. Devamsız geçen gün staj gününe sayılmadığı için telafi gerekir; ayrıntısı [stajda izin ve devamsızlık](/rehber/stajda-izin-ve-devamsizlik) sayfasında.',
      },
    ],
    kaynaklar: [
      { etiket: 'Çalışma ve Sosyal Güvenlik Bakanlığı', adres: 'https://www.csgb.gov.tr', kurum: 'Çalışma ve Sosyal Güvenlik Bakanlığı', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Staj defteri nasıl doldurulur',
      yol: '/rehber/staj-defteri-nasil-doldurulur',
      aciklama: 'Yaptığın işi kayda geçirmenin doğru yolu.',
    },
  }),

  metinRehberi({
    slug: 'kotu-gecen-stajda-ne-yapilir',
    guncelleme: '2026-09-01',
    baslik: 'Kötü geçen stajda ne yapılır?',
    ozet: 'İş verilmiyor, ortam kötü ya da staj amacından uzak — sırayla ne yapmalı.',
    konu: 'staj',
    etiketler: ['sorun', 'staj bırakma', 'şikayet', 'staj birimi'],
    aciklama:
      'Stajda iş verilmiyorsa, ortam kötüyse ya da staj amacından uzaklaştıysa ne yapılır? ' +
      'Konuşma sırası, okulun rolü ve stajı bırakmanın sonuçları.',
    hizliCevap:
      'Önce işyerindeki sorumlunla konuş ve somut bir talep söyle ("bu hafta bir işin parçası olmak istiyorum"). ' +
      'Değişmezse okulun staj birimine durumu yazılı olarak bildir; karar okulun. Stajı kendi başına bırakmak, ' +
      'o dönemin tümüyle geçersiz sayılmasına yol açabildiği için son seçenek olmalı — taciz, ' +
      'güvenlik riski veya yasa dışı bir talep varsa bu sıralama geçerli değil, hemen okula ve gerekirse yetkililere bildir.',
    bloklar: [
      {
        paragraflar: [
          'Her staj iyi geçmiyor. Bazı işyerleri stajyer alacak hazırlığı yapmadan alıyor, bazılarında stajyere ' +
            'ayrılacak vakit gerçekten olmuyor. Sorunun ne olduğunu ayırmak, ne yapılacağını belirliyor.',
        ],
      },
      {
        figur: {
          kaynak: '/rehber-gorseller/stajda-sorun-karar-agaci.svg',
          alt:
            'Stajda sorun çıktığında ne yapılır. İş güvenliği riski, taciz, ayrımcılık, baskı ya da ' +
            'yasa dışı bir talep varsa sıra beklenmez: iş durdurulur, okula ve gerekirse yetkililere ' +
            'bildirilir. Diğer durumlarda sırayla sorumluyla konuşulur, değişmezse staj birimine yazılı ' +
            'bildirilir ve kararı okul verir.',
          aciklama:
            'Üstteki şerit aşağıdaki sıraya girmiyor: güvenlik ve suç niteliğindeki durumlar ' +
            'konuşma adımını beklemez.',
          genislik: 400,
          yukseklik: 616,
        },
      },
      {
        bolumFotografi: {
          dosya: '073-kotu-gecen-stajda-ne-yapilir-1',
          baslik: 'Sorunu adlandır',
          ozet: 'İş mi verilmiyor, iş bölümünle mi ilgisiz, güvenlik riski mi var; ilk adım buna göre değişiyor.',
          gorselAlt: 'Öğrenci akşam odasındaki masada defterine olanları not ediyor.',
        },
        baslik: 'Önce sorunu ayır',
        tablo: {
          sutunlar: ['Durum', 'İlk adım'],
          satirlar: [
            ['İş verilmiyor, boş oturuyorum', 'Sorumluna somut bir iş öner ya da iste'],
            ['Verilen iş bölümümle ilgisiz', 'Staj biriminin yönergesine bak, sonra sorumlunla konuş'],
            ['İş güvenliği riski var', 'Hemen durdur, işyerine ve okula bildir'],
            ['Taciz, ayrımcılık veya baskı', 'Okula ve gerekirse yetkililere bildir; beklemeye gerek yok'],
            ['Ücret ödenmiyor', 'İşyerine sor, sonra staj birimine bildir'],
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '074-kotu-gecen-stajda-ne-yapilir-2',
          baslik: 'Sorumlunla açık konuş',
          ozet: 'Aynı şeyi şikâyet yerine talep olarak söylemek çoğu zaman işe yarıyor.',
          gorselAlt: 'Stajyer, ofiste sorumlusuna öğrenme hedeflerini sakin bir şekilde anlatıyor.',
        },
        baslik: 'Konuşmayı nasıl kurarsın',
        paragraflar: [
          'Şikâyet gibi başlayan konuşmalar savunmaya yol açıyor. Aynı şeyi talep olarak söylemek çoğu zaman işe yarıyor.',
        ],
        karsilastirma: {
          kotuBaslik: 'Şikâyet',
          iyiBaslik: 'Talep',
          kotu: [
            'Burada hiçbir şey yapmıyorum.',
            'Bana kimse iş vermiyor.',
            'Bu staj boşa geçiyor.',
          ],
          iyi: [
            'Bu hafta devam eden bir işin küçük bir parçasını alabilir miyim?',
            'X konusunda yardımcı olabilirim, denememi ister misiniz?',
            'Defterime yazabileceğim somut bir görev alabilir miyim?',
          ],
        },
      },
      {
        bolumFotografi: {
          dosya: '075-kotu-gecen-stajda-ne-yapilir-3',
          baslik: 'Okulun staj birimine başvur',
          ozet: 'Durumu erken bildir ve bildirimini e-posta ile yap ki yazılı bir iz kalsın.',
          gorselAlt: 'Öğrenci okulun staj danışmanına durumunu anlatıyor.',
        },
        baslik: 'Okulun rolü',
        paragraflar: [
          'Okulun staj birimi stajı onaylayan taraf. İşyeriyle konuşma ağırlığı sende değil onlarda; bu yüzden ' +
            'durumu erken bildirmek işine yarıyor. Bildirimini e-posta ile yap ki yazılı bir iz kalsın.',
          'Okul üç şeyden birini yapabilir: işyeriyle görüşür, stajın kalan kısmını farklı bir düzende sürdürmene ' +
            'izin verir ya da stajın iptal edilip yeniden yapılmasına karar verir.',
        ],
      },
      {
        bolumFotografi: {
          dosya: '076-kotu-gecen-stajda-ne-yapilir-4',
          baslik: 'Sonraki adımı okulla belirle',
          ozet: 'Okulla konuşmadan bırakma; güvenlik riski, taciz ya da yasa dışı bir talep varsa önce kendini koru.',
          gorselAlt: 'Öğrenci ve danışman masadaki notlar üzerinden seçenekleri konuşuyor.',
        },
        baslik: 'Stajı bırakmak',
        paragraflar: [
          'Stajı kendi başına bırakmak, o dönemki stajın tümüyle geçersiz sayılmasına ve baştan yapılmasına ' +
            'yol açabiliyor. Bu yüzden okulla konuşmadan bırakma. Güvenlik riski, taciz ya da yasa dışı bir talep ' +
            'söz konusuysa bu kural geçerli değil: önce kendini koru, bildirimi sonra yap.',
        ],
        uyari:
          'Bıraksan da bırakmasan da elindeki kaydı sakla: staj formunun kopyası, yazışmalar, defterin doldurduğun ' +
          'kısmı ve varsa devam çizelgesi. Sonradan çıkan itirazda tek dayanağın bunlar.',
      },
      {
        baslik: 'Kötü staj da işe yarar',
        paragraflar: [
          'Beklediğin gibi geçmeyen bir stajdan bile çıkarılacak somut şeyler var: bir sektörü içeriden görmüş oluyorsun, ' +
            'ne istemediğini öğreniyorsun ve mülakatlarda anlatılabilecek gerçek bir gözlem elde ediyorsun. ' +
            'Defterine yazdığın her somut iş, [CV\'nde](/rehber/staj-cv-nasil-yazilir) bir satır demek.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Stajı yarıda bırakırsam ne olur?',
        cevap:
          'Çoğu okulda staj geçersiz sayılır ve baştan yapılması istenir. Bırakmadan önce mutlaka staj birimiyle konuş ve kararı yazılı olarak al.',
      },
      {
        soru: 'İşyeri defterimi imzalamıyor, ne yapmalıyım?',
        cevap:
          'Önce yazılı olarak talep et; e-posta ile istemek hem hatırlatma hem kayıt oluyor. Yine imzalanmıyorsa durumu okulun staj birimine bildir.',
      },
      {
        soru: 'Staj yerimi staj sürerken değiştirebilir miyim?',
        cevap:
          'Bazı okullar belirli koşullarda izin veriyor, bazıları vermiyor. Kararı staj komisyonu veriyor; kendi başına değiştirmek stajın sayılmamasına yol açabiliyor.',
      },
    ],
    kaynaklar: [
      { etiket: 'Çalışma ve Sosyal Güvenlik Bakanlığı', adres: 'https://www.csgb.gov.tr', kurum: 'Çalışma ve Sosyal Güvenlik Bakanlığı', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Okulun staj birimiyle nasıl çalışılır',
      yol: '/rehber/universite-staj-birimi',
      aciklama: 'Kime, nasıl ve hangi sırayla başvuracağını oku.',
    },
  }),
  /*
    İŞLETMEDE MESLEKİ EĞİTİM (10 Aralık 2026)

    6 Şubat 2026'daki yönetmelik değişikliği "en az bir dönem" kuralını
    getirdi ve YÖK yedi ilde ön lisans pilotunu açıkladı. Yazıdaki her
    hüküm Resmî Gazete metnine (madde numarasıyla) ya da YÖK'ün kendi
    açıklamasına bağlı; YÖK'ün söylemediği (ücretin pilotta farklı olup
    olmadığı, hangi üniversitelerin katıldığı) yazılmadı.
  */
  metinRehberi({
    slug: 'isletmede-mesleki-egitim',
    guncelleme: '2026-12-10',
    baslik: 'İşletmede mesleki eğitim (İME) nedir?',
    seoBaslik: 'İşletmede mesleki eğitim (İME) nedir? Bir dönemlik staj ve 2026 YÖK düzenlemesi',
    ozet: 'Bir dönem işletmede geçen eğitim: stajdan farkı, kimleri kapsıyor, ücret ve sigorta.',
    konu: 'staj',
    etiketler: ['işletmede mesleki eğitim', 'İME', 'uzun dönem staj', 'bir dönem staj', 'YÖK', 'uygulamalı eğitim'],
    aciklama:
      'İşletmede mesleki eğitim (İME) nedir, 20 iş günlük stajdan farkı ne? 6 Şubat 2026 yönetmelik ' +
      'değişikliği, yedi ildeki pilot, ücret, sigorta ve not.',
    hizliCevap:
      'İşletmede mesleki eğitim (İME), öğrencinin en az bir dönemini ders kredisi karşılığında bir işletmede ' +
      'geçirdiği uygulamalı eğitim. 6 Şubat 2026\'daki yönetmelik değişikliğiyle süre "en az bir dönem" oldu; YÖK, ' +
      '2026-2027 öğretim yılında Ankara, Bursa, Gaziantep, İstanbul, İzmir, Kocaeli ve Konya\'daki ön lisans ' +
      'programlarında pilot uygulama başlatacağını açıkladı. İME\'de de 3308 sayılı Kanun m.25\'e göre ücret ödeniyor ' +
      've sigorta primini üniversite yatırıyor. Programının kapsamda olup olmadığını bölümün söyler.',
    bloklar: [
      {
        paragraflar: [
          'Üniversitede iki tür işyeri deneyimi var ve isimleri sık karışıyor. Staj, çoğunlukla yaz tatilinde ' +
            'yapılan ve en az 20 iş günü süren çalışma. İşletmede mesleki eğitim ise bir dönemin tamamını ' +
            'işletmede geçirdiğin, ders gibi kredi ve not aldığın eğitim. 2026\'dan itibaren YÖK bu ikinciyi ' +
            'yaygınlaştırıyor.',
        ],
      },
      {
        baslik: 'Staj, İME ve uygulamalı ders arasındaki fark',
        tablo: {
          sutunlar: ['', 'Staj', 'İşletmede mesleki eğitim', 'Uygulamalı ders'],
          satirlar: [
            ['Süre', 'En az 20 iş günü (m.13/2)', 'En az bir dönem (m.12/1, 2026)', 'Dersin saatlerinde'],
            ['Ne zaman', 'Esas olarak yarıyıl ve yaz tatili', 'Esas olarak dönem içinde', 'Ders programında'],
            ['Kredi', 'Toplam 5-10 AKTS', 'Toplam 15-30 AKTS', 'Dersin kredisi içinde'],
            ['Sonuç', 'Başarılı ya da başarısız', 'Ders notu, ortalamaya girer', 'Dersin notuna katılır'],
            ['Ücret', '3308 m.25 (ders planındaysa)', '3308 m.25', 'Ödenmez'],
            ['Sigorta', 'İş kazası ve meslek hastalığı; primi üniversite', 'Buna ek hastalık sigortası; primi üniversite', 'Sigortalı sayılmaz'],
          ],
        },
      },
      {
        baslik: '2026\'da ne değişti',
        paragraflar: [
          '6 Şubat 2026 tarihli Resmî Gazete\'deki değişiklikle işletmede mesleki eğitim, YÖK\'ün belirlediği ' +
            'yükseköğretim kurumları ve programlarda "en az bir dönem süreyle" işletmelerde yapılan uygulamalı ' +
            'eğitim olarak tanımlandı. Hangi programların kapsama gireceğine ve sürelere YÖK karar veriyor.',
        ],
        liste: [
          'Sözleşmede görev tanımın, işyerinde öğreneceklerin, nasıl değerlendirileceğin ve iş sağlığı ve güvenliği tedbirleri yazmak zorunda.',
          'YÖK, işveren ile üniversite arasında protokolle yürütülecek uzun dönemli uygulamalı eğitimin usul ve esaslarını belirleyecek.',
          'İşletmedeyken hem üniversitenin disiplin kurallarına hem işletmenin çalışma kurallarına tabisin.',
        ],
      },
      {
        baslik: 'Pilot uygulama kimleri kapsıyor',
        paragraflar: [
          'YÖK 12 Şubat 2026\'da, ön lisans ve lisans programlarında bir veya iki dönemlik uygulamalı eğitim ' +
            'modellerini devreye aldığını ve ilk aşamanın yedi ilde yaklaşık 120 bin öğrenciyi ve 185 programı ' +
            'kapsadığını açıkladı. 23 Temmuz 2026 tarihli ajans haberine göre YÖK, modelin 2026-2027 öğretim ' +
            'yılında bu illerdeki ön lisans programlarında başlayacağını ve öğrencilerin en az bir yarıyıl ' +
            '(14 hafta, 70 iş günü) işletmede olacağını bildirdi.',
        ],
        liste: [
          'İller: Ankara, Bursa, Gaziantep, İstanbul, İzmir, Kocaeli ve Konya.',
          'Düzey: ilk aşamada ön lisans programları.',
          'Haberde sağlık, denizcilik ve havacılık programlarının kapsam dışı tutulduğu, bu alanların üniversitenin tercihine bırakıldığı yazıyor.',
          'Programın listede mi değil mi, YÖK hangi üniversiteleri seçti: bunu yayımlanmış bir listeden değil bölümünden öğren.',
        ],
        uyari:
          'Türkiye geneline yayılma için YÖK henüz bir takvim açıklamadı (10 Aralık 2026 itibarıyla). ' +
          'Lisans programındaysan ve bölümün bir şey duyurmadıysa mevcut staj kuralların geçerli.',
      },
      {
        baslik: '20 günlük staj kalktı mı',
        paragraflar: [
          'Hayır. Yönetmeliğin staj maddesi (m.13) değişmedi: staj süresi hâlâ en az 20 iş günü ve süreyi ' +
            'okul bölüme göre belirliyor. Değişen, YÖK\'ün seçtiği programlarda bir dönemlik işletmede mesleki ' +
            'eğitimin zorunlu hale gelmesi. Kendi programında hangisinin uygulandığı bölümün ders planında yazıyor: ' +
            'planda "İşletmede Mesleki Eğitim" adlı, 15-30 AKTS\'lik bir ders varsa sen bu modeldesin.',
        ],
      },
      {
        baslik: 'Ücret ve sigorta',
        paragraflar: [
          'İşletmede mesleki eğitim gören öğrenciye 3308 sayılı Kanun m.25\'e göre ücret ödeniyor (yönetmelik m.12/7): ' +
            'net asgari ücretin en az yüzde 15\'i (yirmiden az personel) ya da yüzde 30\'u (yirmi ve üzeri). ' +
            'Hesap [staj ücreti rehberindekiyle](/rehber/staj-ucreti-nasil-hesaplanir) aynı; fark, sürenin bir dönem olması.',
          'İş kazası, meslek hastalığı ve hastalık sigortası uygulanıyor; bakmakla yükümlü olunan kişi değilsen genel ' +
            'sağlık sigortası da. Primleri üniversite ödüyor (m.12/9). Eğitimi yurt dışında yaparsan oradaki ' +
            'sigortanın primini üniversite karşılamıyor (m.18/3).',
        ],
      },
      {
        baslik: 'Bu modeldeysen yapacakların',
        sirali: [
          'Ders planında İME dersinin hangi dönemde ve kaç AKTS olduğuna bak.',
          'İşletmeyi okulun mu eşleştirdiğini yoksa senin mi bulacağını bölümüne sor; sen bulacaksan dönemden en az iki ay önce başla.',
          'Sözleşmeyi imzalamadan oku: görev tanımı, öğrenme kazanımları, değerlendirme ve iş güvenliği maddeleri yazılı olmalı.',
          'İşletmede seni gözetecek eğitici personelin kim olduğunu ilk gün öğren; değerlendirme formunu o dolduracak.',
          'Uygulamalı eğitim dosyanı (defter, rapor) her hafta doldur; not bu dosya ve işletme formuyla veriliyor.',
        ],
        uyari:
          'İşletme değiştirmek istersen komisyonun onayı gerekiyor (m.17). Başarısız olursan eğitimi aynı ya da ' +
          'başka bir işletmede yeniden yapıyorsun (m.12/6).',
      },
    ],
    sss: [
      {
        soru: 'İşletmede mesleki eğitim nedir?',
        cevap:
          'Öğrencinin en az bir dönemini kredi ve not karşılığında bir işletmede geçirdiği uygulamalı eğitimdir. Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği\'nde düzenleniyor; 6 Şubat 2026 değişikliğiyle YÖK\'ün belirlediği programlarda en az bir dönem sürmesi gerekiyor.',
      },
      {
        soru: 'İME ile staj arasındaki fark ne?',
        cevap:
          'Staj en az 20 iş günü sürer, genellikle tatilde yapılır ve başarılı ya da başarısız diye değerlendirilir. İME en az bir dönem sürer, dönem içinde yapılır, 15-30 AKTS kredisi vardır ve notu ortalamaya girer.',
      },
      {
        soru: '20 günlük staj kaldırıldı mı?',
        cevap:
          'Hayır. Yönetmeliğin staj maddesi değişmedi; staj en az 20 iş günü olarak devam ediyor. Yalnızca YÖK\'ün belirlediği programlarda bir dönemlik işletmede mesleki eğitim uygulanıyor.',
      },
      {
        soru: 'Hangi iller ve programlar pilot kapsamında?',
        cevap:
          'YÖK\'ün açıklamasına göre Ankara, Bursa, Gaziantep, İstanbul, İzmir, Kocaeli ve Konya\'daki üniversitelerin ön lisans programları, 2026-2027 öğretim yılından başlayarak. Kendi programının listede olup olmadığını bölümüne sor.',
      },
      {
        soru: 'İşletmede mesleki eğitimde maaş alır mıyım?',
        cevap:
          'Evet. Yönetmelik ücretin 3308 sayılı Kanun m.25\'e göre ödeneceğini söylüyor: net asgari ücretin en az yüzde 15\'i (yirmiden az personel) ya da yüzde 30\'u (yirmi ve üzeri personel).',
      },
      {
        soru: 'İME\'de sigortamı kim yapar?',
        cevap:
          'Üniversite. İş kazası, meslek hastalığı ve hastalık sigortası primlerini yükseköğretim kurumu ödüyor. Yurt dışında yapılan eğitimde oradaki sigortanın primi üniversiteden karşılanmıyor.',
      },
      {
        soru: 'Açık öğretimde işletmede mesleki eğitim var mı?',
        cevap:
          'Bu yönetmelik açık öğretim ve uzaktan eğitim programlarındaki uygulamalı eğitimleri kapsamıyor (m.20/2). Bu programların kuralları kendi mevzuatında.',
      },
    ],
    kaynaklar: [
      { etiket: 'Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği (RG 17.06.2021, 31514)', adres: 'https://www.resmigazete.gov.tr/eskiler/2021/06/20210617-2.htm', kurum: 'Resmî Gazete', tur: 'belge', destekledigi: 'Staj ve İME tanımları, AKTS sınırları, not, ücret (m.12/7, 13/7), sigorta (m.12/9, 13/8), işletme değişikliği (m.17), yurt dışı (m.18), kapsam dışı programlar (m.20/2).' },
      { etiket: 'Çerçeve Yönetmelikte Değişiklik (RG 06.02.2026, 33160)', adres: 'https://www.resmigazete.gov.tr/eskiler/2026/02/20260206-4.htm', kurum: 'Resmî Gazete', tur: 'belge', destekledigi: '"En az bir dönem" kuralı, YÖK\'ün programları ve süreleri belirlemesi, sözleşmenin zorunlu içeriği.' },
      { etiket: 'A New Era Begins in Applied Education (12.02.2026)', adres: 'https://www.yok.gov.tr/en/news/a-new-era-begins-in-applied-education-7arov', kurum: 'Yükseköğretim Kurulu', tur: 'belge', destekledigi: 'Yedi pilot il, yaklaşık 120 bin öğrenci ve 185 program; bir veya iki dönemlik modeller.' },
      { etiket: 'YÖK işletmede mesleki eğitim modelini hayata geçiriyor (23.07.2026)', adres: 'https://www.dha.com.tr/egitim/yok-isletmede-mesleki-egitim-modelini-hayata-geciriyor-2914590', kurum: 'Demirören Haber Ajansı', tur: 'belge', destekledigi: '2026-2027 başlangıcı, ön lisans kapsamı, en az bir yarıyıl (14 hafta/70 iş günü), kapsam dışı alanlar.' },
      { etiket: '3308 sayılı Mesleki Eğitim Kanunu, madde 25', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3308.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'Ücretin net asgari ücretin yüzde 15\'i ya da 30\'undan az olamayacağı.' },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj ücretini hesapla',
      yol: '/araclar/staj-ucreti-hesaplama',
      aciklama: 'Bir dönemlik eğitimin alt sınırını işletme büyüklüğüyle gör.',
    },
  }),

  metinRehberi({
    slug: 'ulusal-staj-programi',
    guncelleme: '2026-12-20',
    baslik: 'Ulusal Staj Programı nedir, nasıl başvurulur?',
    /*
      26 Aralık 2026: Search Console'da bu yazıya tık getiren sorgu "işkur staj
      başvuru" (sıra 41). Program 2027'den itibaren İŞKUR'da; başlık "İŞKUR"
      kelimesini taşımıyordu. Tarih bilerek başlıkta değil (11 Ocak'tan sonra
      eskimesin).
    */
    seoBaslik: 'Ulusal Staj Programı 2027: İŞKUR staj başvurusu, şartlar, puan ve teklif',
    ozet: 'İŞKUR\'un yürüttüğü kamu ve özel sektör staj programı: kimler başvurabilir, puan nasıl hesaplanır, teklif nasıl kabul edilir.',
    konu: 'staj',
    etiketler: ['Ulusal Staj Programı', 'İŞKUR', 'kamu stajı', 'yaz stajı', 'ATSP', 'staj teklifi', 'e-Devlet'],
    aciklama:
      'Ulusal Staj Programı 2027 başvuruları 11 Ocak 2027\'ye uzatıldı. Kimler başvurabilir (35 yaş, AGNO 2,00), ' +
      'puan nasıl hesaplanır, teklif nasıl kabul edilir, ücret ve sigorta.',
    hizliCevap:
      'Ulusal Staj Programı, kamu kurumları ve özel şirketlerin aynı havuzdan stajyer seçtiği, 2027\'den itibaren ' +
      'İŞKUR\'un yürüttüğü programdır. Başvuru ulusalstajprogrami.iskur.gov.tr adresinden, e-Devlet girişiyle yapılıyor; ' +
      'İŞKUR\'un 13 Aralık 2026 tarihli duyurusuna göre 2027 dönemi başvuruları 11 Ocak 2027 saat 23.59\'a kadar uzatıldı ' +
      '(ilk son gün 14 Aralık 2026\'ydı). 35 yaşını doldurmamış, ' +
      'genel not ortalaması 4 üzerinden en az 2,00 olan ön lisans (1-2. sınıf), lisans (2-4. sınıf) ve lisansüstü öğrenciler ' +
      'başvurabiliyor. Bir kuruma değil havuza başvuruyorsun; kurumlar puanına bakıp sana teklif gönderiyor.',
    bloklar: [
      {
        paragraflar: [
          'Ulusal Staj Programı\'nda tek tek şirketlere başvuru yapmıyorsun. Bilgilerini bir kez giriyorsun, bu bilgiler ' +
            'doğrulanıp puana çevriliyor ve stajyer havuzuna giriyorsun. Kamu kurumları ve programa kayıtlı şirketler bu ' +
            'havuza bakıp teklif gönderiyor. Teklifi kabul edersen staj kesinleşiyor.',
          'Program 2026 dönemine kadar Kariyer Kapısı üzerinden yürüyordu. Ticaret Bakanlığı\'nın 24 Kasım 2026 tarihli ' +
            'duyurusuna göre 2027 yılı itibarıyla Cumhurbaşkanlığı himayesinde İŞKUR tarafından yürütülüyor ve başvuru adresi ' +
            'ulusalstajprogrami.iskur.gov.tr.',
        ],
      },
      {
        baslik: '2027 dönemi takvimi',
        tablo: {
          sutunlar: ['Aşama', 'Tarih', 'Kaynak'],
          satirlar: [
            ['Başvuru', '26 Ekim 2026 - 11 Ocak 2027, saat 23.59', 'İŞKUR duyurusu (13.12.2026)'],
            ['Belge kontrolü', 'Son başvuru gününe kadar', 'Öğrenci broşürü'],
            ['Teklifler', 'Henüz açıklanmadı', '-'],
            ['Staj dönemi', 'Kurumla anlaştığın tarihler', 'Uygulama Yönergesi m.11'],
            ['2028 dönemi başvuruları', 'Henüz açıklanmadı', '-'],
          ],
        },
        uyari:
          'Son başvuru günü 14 Aralık 2026\'dan 11 Ocak 2027\'ye uzatıldı; yeni bir uzatma açıklanmadı. 14 Aralık\'ı ' +
          'kaçırdıysan hâlâ başvurabilirsin. Son günü beklemeden e-Devlet ile giriş yapıp formu "tamamlandı" durumuna ' +
          'getir; belge isteyen alanların kontrolü zaman alıyor.',
      },
      {
        baslik: 'Kimler başvurabilir',
        liste: [
          '1 Ocak 2027 itibarıyla 35 yaşını doldurmamış olmak.',
          'Örgün öğretimde ön lisans 1. ya da 2. sınıf, lisans 2., 3. ya da 4. sınıf öğrencisi olmak. Yüksek lisans ve doktora öğrencileri de başvurabiliyor.',
          'Genel not ortalamasının 4 üzerinden en az 2,00 olması. Ön lisans 1. sınıf ile lisansüstü öğrencilerde bu şart aranmıyor.',
          'Türkiye ve KKTC\'deki üniversitelerin öğrencileri; yurt dışında okuyan T.C. vatandaşları ve Mavi Kart sahipleri.',
        ],
        paragraflar: [
          'Uygulama Yönergesi bazı stajları programın dışında tutuyor (m.8): tıp intörnlüğü, öğretmenlik uygulaması, diş ' +
            'hekimliği stajı, 7+1 ve 3+1 programlarındaki uygulamalar, birinci sınıf zorunlu stajı, açık ve uzaktan öğretimin ' +
            'zorunlu stajları, kamu görevlileri ve [işletmede mesleki eğitim](/rehber/isletmede-mesleki-egitim) ile uygulamalı ' +
            'ders öğrencileri.',
        ],
      },
      {
        baslik: 'Başvuru adım adım',
        sirali: [
          'ulusalstajprogrami.iskur.gov.tr adresine e-Devlet ile giriş yap.',
          'Başvuru formunu doldur: akademik ve mesleki, sanatsal ve sosyal, sportif bilgiler. Sertifika, yarışma, proje, dil ve gönüllülük gibi kanıtlanabilir ne varsa gir.',
          'Beyan ettiğin bilgiler üniversitenin kariyer merkezi ve TÜBİTAK, GSB, MEB gibi kurumlarca doğrulanıyor (m.9). Belge isteyen alanları son güne bırakma.',
          'Doğrulanan bilgiler Ağırlıklı Toplam Standart Puan (ATSP) ile puana çevriliyor ve stajyer havuzuna giriyorsun.',
          'Kurumlar ve şirketler havuzdan teklif gönderiyor; teklifleri sistemden ve e-postandan takip et.',
          'Teklifi süresi içinde kabul et. Kabul edince staj kesinleşiyor ve kurum sigorta işlemi için gereken belgeyi (Ek-6) düzenliyor.',
        ],
      },
      {
        baslik: 'Puan nasıl hesaplanıyor',
        paragraflar: [
          'Yönergenin ekinde üç alanda toplam 33 gösterge sayılıyor: akademik ve mesleki yetkinlik, sanatsal ve sosyal ' +
            'yetkinlik, sportif yetkinlik. Üniversiteye giriş sıralaman ve not ortalaman "entelektüel kapasite" ' +
            'göstergeleri arasında. Göstergelerin ağırlıkları yönergede rakam olarak yayımlanmıyor; bu yüzden "şu kadar puan ' +
            'eder" diyen tablolara güvenme.',
          'Kurumlar teklif gönderirken adını ve kimlik bilgilerini değil, puanlarını görüyor. Yani formda boş bıraktığın ' +
            'her kanıtlanabilir başarı, görünürlüğünü düşürüyor.',
        ],
      },
      {
        baslik: 'Teklif gelince',
        liste: [
          'Asil aday olarak gelen teklifi 10 gün, yedek aday olarak gelen teklifi 15 gün içinde kabul etmen gerekiyor; kurum bu süreyi uzatabiliyor (m.9).',
          'Her program döneminde staj, iş gölgeleme ve eğitimden her birine yalnız bir kez katılabiliyorsun (m.7). Kabul ettiğin teklif o hakkı kullanıyor.',
          'İş gölgeleme 3 ile 10 gün süren, hafta içi bir çalışanın yanında gözlem yapmak; bunu yalnız kamu kurumları teklif ediyor.',
          'Zorunlu stajın için kullanacaksan teklifi kabul etmeden önce tarihlerin ve iş gününün okulunun şartlarını karşıladığını bölümüne sor.',
        ],
      },
      {
        baslik: 'Ücret, sigorta ve devamsızlık',
        paragraflar: [
          'Staj en az 20 iş günü olarak öneriliyor ve esas olarak hafta içi tam gün yapılıyor (m.12). Ücreti işveren, staj ' +
            'sonunda 3308 sayılı Kanun m.25\'e göre ödüyor; hesabın mantığı [staj ücreti rehberinde](/rehber/staj-ucreti-nasil-hesaplanir). ' +
            'İş kazası ve meslek hastalığı sigortası uygulanıyor ve staj süresince primini öğrenim gördüğün kurum ödüyor (m.14).',
        ],
        uyari:
          'İzinsiz başlamak, staj süresinin yüzde 10\'undan fazlasına ya da art arda 2 iş gününe mazeretsiz gelmemek stajı ' +
          'sona erdiriyor (m.12/4). Bu durumda katılım belgesi verilmiyor ve kaydın "iptal" olarak kalıyor.',
      },
      {
        baslik: 'Teklif gelmezse',
        paragraflar: [
          'Havuz programı bir şans ama tek yol değil. Aynı dönemde özel şirketlerin yaz stajı ilanları da açılıyor; hangi ' +
            'ayda neyin açıldığını [yaz stajı başvuru takviminde](/rehber/yaz-staji-ne-zaman-basvurulur) topladık. ' +
            'Açık ilanlar [staj ilanları sayfasında](/staj-ilanlari), ilan açmayan bir kuruma doğrudan yazmak için de ' +
            '[bu rehbere](/rehber/ilan-acmayan-sirkete-nasil-yazilir) bakabilirsin.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Ulusal Staj Programı 2027 başvuruları ne zaman bitiyor?',
        cevap:
          'İŞKUR\'un 13 Aralık 2026 tarihli duyurusuna göre başvurular 11 Ocak 2027 saat 23.59\'a kadar uzatıldı. Başvurular 26 Ekim 2026\'da açılmıştı ve ilk son gün 14 Aralık 2026\'ydı.',
      },
      {
        soru: 'Ulusal Staj Programı sonuçları ne zaman açıklanıyor?',
        cevap:
          'Program herkese aynı gün açıklanan bir sonuç listesiyle değil, tekliflerle ilerliyor: doğrulanan bilgilerin puana çevriliyor, havuza giriyorsun ve kurumlar sana teklif gönderiyor. 2027 dönemi için tekliflerin ne zaman başlayacağı henüz açıklanmadı.',
      },
      {
        soru: 'Ulusal Staj Programı başvurusu nereden yapılır?',
        cevap:
          '2027 döneminden itibaren İŞKUR\'un ulusalstajprogrami.iskur.gov.tr adresinden, e-Devlet ile giriş yapılarak. Program artık Kariyer Kapısı üzerinden yürümüyor.',
      },
      {
        soru: 'Ulusal Staj Programı ortalama şartı kaç?',
        cevap:
          'Genel not ortalamasının 4 üzerinden en az 2,00 olması gerekiyor. Ön lisans 1. sınıf öğrencileri ile yüksek lisans ve doktora öğrencilerinde ortalama şartı aranmıyor.',
      },
      {
        soru: 'Birinci sınıf öğrencisi başvurabilir mi?',
        cevap:
          'Ön lisans 1. sınıf öğrencileri başvurabiliyor. Lisans öğrencileri 2. sınıftan itibaren başvurabiliyor; birinci sınıf zorunlu stajı programın kapsamı dışında.',
      },
      {
        soru: 'Ulusal Staj Programı\'nda maaş veriliyor mu?',
        cevap:
          'Evet. Ücreti işveren staj sonunda 3308 sayılı Kanun m.25\'e göre ödüyor: net asgari ücretin en az yüzde 15\'i (yirmiden az personel) ya da yüzde 30\'u (yirmi ve üzeri personel).',
      },
      {
        soru: 'Ulusal Staj Programı zorunlu staj yerine geçer mi?',
        cevap:
          'Staj en az 20 iş günü olarak öneriliyor ve sigorta işlemleri okul üzerinden yürüyor, yani çoğu zaman zorunlu staj olarak kullanılabiliyor. Ama gün sayısını ve onayı okulun veriyor; teklifi kabul etmeden önce bölümüne sor.',
      },
      {
        soru: 'Teklifi kabul etmezsem ne olur?',
        cevap:
          'Asil adaylar teklifi 10 gün, yedek adaylar 15 gün içinde kabul etmezse teklif düşüyor. Kabul ettikten sonra mazeretsiz bırakırsan katılım belgesi verilmiyor ve kaydın iptal olarak kalıyor.',
      },
    ],
    kaynaklar: [
      { etiket: '2027 Ulusal Staj Programı Başvuruları Uzatıldı (13.12.2026)', adres: 'https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/', kurum: 'Türkiye İş Kurumu', tur: 'belge', destekledigi: 'Başvuruların 26 Ekim 2026\'da başladığı ve son günün 14 Aralık 2026\'dan 11 Ocak 2027 saat 23.59\'a uzatıldığı.' },
      { etiket: 'Ulusal Staj Programı 2027 Başvuruları Başladı (24.11.2026)', adres: 'https://ticaret.gov.tr/duyurular/ulusal-staj-programi-2027-basvurulari-basladi', kurum: 'T.C. Ticaret Bakanlığı', tur: 'belge', destekledigi: 'Programın 2027\'den itibaren İŞKUR\'ca yürütülmesi, başvuru adresi ve ilk son başvuru tarihi olan 14 Aralık 2026.' },
      { etiket: 'Ulusal Staj Programı Uygulama Yönergesi', adres: 'https://uspapi.iskur.gov.tr/general/getsources/yonerge_usp.pdf', kurum: 'Türkiye İş Kurumu', tur: 'belge', destekledigi: 'Başvuru şartları ve kapsam dışı stajlar (m.5, m.8), doğrulama ve puanlama (m.9, Ek-1, Ek-2), teklif kabul süreleri, süre, ücret, sigorta ve devamsızlık (m.9, 12, 14).' },
      { etiket: 'Ulusal Staj Programı öğrenci broşürü 2027', adres: 'https://staj.iskur.gov.tr/media/rvzjrkpx/usp_ogrenci_brosur2027dijital.pdf', kurum: 'Türkiye İş Kurumu', tur: 'belge', destekledigi: 'Yedi adımlık süreç, 1 Ocak 2027 yaş sınırı, ortalama şartının istisnaları.' },
      { etiket: '3308 sayılı Mesleki Eğitim Kanunu, madde 25', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3308.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'Staj ücretinin alt sınırı.' },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Açık staj ilanlarına bak',
      yol: '/staj-ilanlari',
      aciklama: 'Havuzdan teklif beklerken özel sektör ilanlarına da başvur.',
    },
  }),

  metinRehberi({
    slug: 'staj-sigortasi-emeklilige-sayilir-mi',
    guncelleme: '2026-12-11',
    baslik: 'Staj sigortası emekliliğe sayılır mı?',
    seoBaslik: 'Staj sigortası emekliliğe sayılır mı? e-Devlet hizmet dökümü ve son durum (Aralık 2026)',
    ozet: 'Zorunlu staj sigortası emeklilik günü ya da sigorta başlangıcı sayılmıyor. Neden, e-Devlet\'te nasıl görünür, ne zaman sayılır.',
    konu: 'staj',
    etiketler: ['staj sigortası', 'emeklilik', 'sigorta başlangıcı', 'e-Devlet', 'hizmet dökümü', 'SGK', 'staj mağdurları'],
    aciklama:
      'Hayır: zorunlu stajda yalnız iş kazası ve meslek hastalığı sigortası yapılıyor, bu yüzden staj günleri emekliliğe ' +
      've sigorta başlangıcına sayılmıyor. e-Devlet\'te kontrol, borçlanma ve bekleyen teklifler.',
    hizliCevap:
      'Hayır. Zorunlu stajda 5510 sayılı Kanun m.5/b\'ye göre yalnız iş kazası ve meslek hastalığı sigortası uygulanıyor; ' +
      'emekliliği belirleyen uzun vadeli sigorta kolları (malullük, yaşlılık, ölüm) için prim ödenmiyor. Bu yüzden staj ' +
      'günleri emeklilik gününe eklenmiyor ve sigorta başlangıcı sayılmıyor. Staj süresini borçlanmak da bugün mümkün değil. ' +
      'TBMM\'de bunu değiştirecek kanun teklifleri var ama 11 Aralık 2026 itibarıyla kanunlaşmış bir düzenleme yok.',
    bloklar: [
      {
        paragraflar: [
          'Staj sırasında sigorta girişin yapılıyor ve bu kayıt e-Devlet\'te görünebiliyor. Bu yüzden pek çok kişi "ilk ' +
            'sigortam stajda başladı" diye düşünüyor. Kayıt gerçek, ama hangi sigorta kolu için yapıldığı önemli.',
        ],
      },
      {
        baslik: 'Neden sayılmıyor',
        tablo: {
          sutunlar: ['', 'Zorunlu staj (5/b)', 'Çalışan olarak giriş (4/a)'],
          satirlar: [
            ['İş kazası ve meslek hastalığı', 'Var', 'Var'],
            ['Malullük, yaşlılık, ölüm (emeklilik)', 'Yok', 'Var'],
            ['Emeklilik gününe sayılır mı', 'Hayır', 'Evet'],
            ['Sigorta başlangıcı sayılır mı', 'Hayır', 'Evet'],
            ['Primi kim öder', 'Çoğunlukla okul', 'İşveren ve çalışan'],
          ],
        },
        paragraflar: [
          'Emeklilik için sayılan gün, uzun vadeli sigorta kolları için prim ödenmiş gündür. Zorunlu stajda bu kollar için ' +
            'prim ödenmediği için gün de oluşmuyor. Primi okulun ödemesi ya da kaydın hizmet dökümünde görünmesi bunu değiştirmiyor.',
          'Ayrıntısı, kimin sigorta yaptığıyla birlikte [staj sigortasını kim yapar](/rehber/staj-sigortasi-kim-yapar) rehberinde.',
        ],
      },
      {
        baslik: 'e-Devlet\'te nasıl kontrol edilir',
        sirali: [
          'e-Devlet\'te "SGK Tescil ve Hizmet Dökümü" hizmetini aç.',
          'Staj tarihlerine denk gelen kaydı bul. Zorunlu stajda bildirimi okul yaptığı için kayıt çoğu zaman okulun işyeri bilgisiyle görünür.',
          'Kayıt staj başlamadan önce görünmüyorsa okulunun staj birimine sor; sigorta girişi olmadan staja başlama.',
          'Aynı dönemde bir şirkette çalışan olarak da girişin varsa iki kaydı ayrı ayrı incele; emekliliğe sayılan, 4/a kapsamındaki kayıttır.',
        ],
        uyari:
          'Hizmet dökümünde staj kaydını görmek, o günlerin emekliliğe sayıldığı anlamına gelmiyor. Emeklilik hesabı ' +
          'yaparken bu günleri toplamına ekleme.',
      },
      {
        baslik: 'Hangi durumda emekliliğe sayılır',
        liste: [
          'Gönüllü stajda işyeri seni stajyer olarak değil çalışan olarak, tam sigortalı (4/a) işe aldıysa: o günler emeklilik gününe ve sigorta başlangıcına sayılır.',
          'Öğrenciyken yarı zamanlı ya da tam zamanlı çalıştığın işte 4/a girişin yapıldıysa: aynı şekilde sayılır. Ayrıntısı [öğrenciyken çalışma rehberinde](/rehber/ogrenciyken-yari-zamanli-calisma).',
          'Avukatlık stajı ayrı: 5510 m.41, sigortasız yapılan avukatlık stajının normal süresini borçlanmaya izin veriyor. Üniversite stajları bu listede yok.',
        ],
      },
      {
        baslik: 'Borçlanma ve bekleyen teklifler',
        paragraflar: [
          '5510 sayılı Kanun\'un 41. maddesi borçlanılabilecek süreleri tek tek sayıyor; üniversite ya da meslek lisesi ' +
            'stajı bu listede değil. Yani bugün staj süresini parasını ödeyerek emekliliğe saydırmanın bir yolu yok.',
          'TBMM\'de staj ve çıraklık başlangıcının sigorta başlangıcı sayılması ya da bu sürelerin borçlanılabilmesi için ' +
            'kanun teklifleri verildi; haberlere göre Haziran ve Temmuz 2026\'da verilen iki teklif Ekim 2026 sonunda ' +
            'komisyonda bekliyordu. Teklif, kanun değil: Resmî Gazete\'de yayımlanmadıkça hiçbir şey değişmiyor.',
        ],
        uyari:
          'Bu konuda "yasa çıktı" diyen paylaşımlar sık görülüyor. Bir haberin doğru olup olmadığını, düzenlemenin ' +
          'Resmî Gazete\'de yayımlanıp yayımlanmadığına bakarak anla. 11 Aralık 2026 itibarıyla yayımlanmış bir değişiklik bulamadık.',
      },
      {
        baslik: 'Öğrenci olarak ne yapmalısın',
        liste: [
          'Staja başlamadan önce sigorta girişinin yapıldığını hizmet dökümünden ya da okulundan yazılı teyitle doğrula; staj sigortası kazaya karşı korur, bu yüzden önemli.',
          'Emeklilik başlangıcını erkene almak istiyorsan bunun yolu staj değil, 4/a kapsamında kayıtlı çalışmak.',
          'Ücretli bir staj teklifinde sözleşmede statünün "stajyer" mi "çalışan" mı olduğunu sor; sigorta türü buna göre değişiyor.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Staj sigortası sigorta başlangıcı sayılır mı?',
        cevap:
          'Hayır. Zorunlu stajda yalnız iş kazası ve meslek hastalığı sigortası yapılıyor; sigorta başlangıcı ve emeklilik günü uzun vadeli sigorta kollarına bağlı olduğu için staj kaydı başlangıç sayılmıyor.',
      },
      {
        soru: 'Staj sigortası e-Devlet\'te görünür mü?',
        cevap:
          'Evet, SGK Tescil ve Hizmet Dökümü\'nde staj dönemine ait kayıt görünebiliyor. Bu kayıt yalnız kısa vadeli kollar için yapıldığından emeklilik gününe eklenmiyor.',
      },
      {
        soru: 'Staj süresi borçlanılabilir mi?',
        cevap:
          'Hayır. 5510 sayılı Kanun m.41 borçlanılabilecek süreleri tek tek sayıyor ve üniversite stajı bu listede yok. Tek istisna sigortasız yapılan avukatlık stajı.',
      },
      {
        soru: 'Staj mağdurları için yasa çıktı mı?',
        cevap:
          '11 Aralık 2026 itibarıyla hayır. TBMM\'de staj ve çıraklık sürelerini sigorta başlangıcı sayacak ya da borçlanmaya açacak teklifler var, ama Resmî Gazete\'de yayımlanmış bir kanun yok.',
      },
      {
        soru: 'Gönüllü stajda sigorta emekliliğe sayılır mı?',
        cevap:
          'İşyeri seni stajyer olarak (5/b) bildirdiyse sayılmaz. Çalışan olarak tam sigortalı (4/a) işe girişini yaptıysa o günler emekliliğe ve sigorta başlangıcına sayılır.',
      },
      {
        soru: 'Meslek lisesindeki staj emekliliğe sayılır mı?',
        cevap:
          'Hayır. Meslek lisesi öğrencileri de 5510 m.5/b kapsamında; uzun vadeli sigorta kolları uygulanmadığı için bu süreler emeklilik gününe sayılmıyor.',
      },
    ],
    kaynaklar: [
      { etiket: '5510 sayılı Sosyal Sigortalar ve Genel Sağlık Sigortası Kanunu (m.5/b, m.41)', adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.5510.pdf', kurum: 'Mevzuat Bilgi Sistemi', tur: 'belge', destekledigi: 'Stajyer öğrencilere yalnız iş kazası ve meslek hastalığı sigortasının uygulandığı; borçlanılabilecek sürelerin listesi ve avukatlık stajı istisnası.' },
      { etiket: 'e-Devlet — SGK Tescil ve Hizmet Dökümü', adres: 'https://www.turkiye.gov.tr/sgk-tescil-ve-hizmet-dokumu', kurum: 'Cumhurbaşkanlığı Dijital Dönüşüm Ofisi', tur: 'belge', destekledigi: 'Staj kaydının ve diğer sigorta girişlerinin nereden kontrol edileceği.' },
      { etiket: 'Staj ve çıraklık mağdurlarının gözü Meclis\'te (güncelleme 25.10.2026)', adres: 'https://haberlerordu.com/staj-ve-ciraklik-magdurlarinin-gozu-mecliste-iki-teklif-bekliyor-83281.html', kurum: 'Haberler Ordu', tur: 'belge', destekledigi: 'Haziran ve Temmuz 2026\'da verilen iki teklifin Ekim 2026 sonunda komisyonda beklediği, kanunlaşmadığı.' },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj sigortasını kim yapar',
      yol: '/rehber/staj-sigortasi-kim-yapar',
      aciklama: 'Zorunlu ve gönüllü stajda sigorta girişini kimin yaptığını gör.',
    },
  }),

  metinRehberi({
    slug: 'yaz-staji-ne-zaman-basvurulur',
    guncelleme: '2026-12-20',
    baslik: 'Yaz stajı başvuruları ne zaman yapılır?',
    seoBaslik: 'Yaz stajı başvuruları ne zaman? 2027 yaz stajı için ay ay takvim',
    ozet: 'Yaz stajının başvurusu yazın değil, sonbahar ve kışta yapılıyor. Hangi ay neyin açıldığı ve ne zaman başlaman gerektiği.',
    konu: 'staj',
    etiketler: ['yaz stajı', 'staj başvurusu', 'staj takvimi', '2027 yaz stajı', 'Ulusal Staj Programı', 'zorunlu staj'],
    aciklama:
      '2027 yaz stajı için başvurular şimdi açılıyor: büyük şirketler Kasım-Nisan, Ulusal Staj Programı 11 Ocak\'a kadar, ' +
      'küçük işletmeler bahar. Ay ay takvim ve hazırlık listesi.',
    hizliCevap:
      'Yaz stajının başvurusu yazın değil, bir önceki sonbahar ve kışta yapılıyor. Büyük şirketlerin ve kamunun programları ' +
      'Ekim-Nisan arasında başvuru alıyor; 2027 dönemi için Ulusal Staj Programı başvuruları 11 Ocak 2027\'ye uzatıldı. ' +
      'StajımVar\'ın kaydında yaz stajı ilanları Kasım 2026\'da belirgin şekilde artmaya başladı. Küçük ve orta ölçekli ' +
      'işletmeler ise çoğunlukla Nisan-Mayıs\'ta, okulun staj formu dönemine yakın karar veriyor. En geç Ocak\'ta CV\'ni hazır et.',
    bloklar: [
      {
        paragraflar: [
          'Öğrencilerin en sık yaptığı hata, staj aramaya final haftasından sonra başlamak. O tarihte büyük programların ' +
            'çoğu kapanmış oluyor. Takvim ters işliyor: staj yazın, başvuru kışın.',
        ],
      },
      {
        baslik: 'Ay ay takvim',
        tablo: {
          sutunlar: ['Dönem', 'Ne açılıyor', 'Senin işin'],
          satirlar: [
            ['Ekim - Aralık', 'Ulusal Staj Programı, büyük şirketlerin ilk yaz stajı ilanları', 'CV\'yi bitir, ilk başvuruları yap'],
            ['Ocak - Nisan', 'Büyük şirket programlarının çoğu, mülakatlar', 'Başvuru sayısını artır, mülakata hazırlan'],
            ['Nisan - Mayıs', 'KOBİ\'ler, okulun staj formu ve kabul yazısı dönemi', 'İlan açmayan işyerlerine yaz, evrakı tamamla'],
            ['Haziran - Eylül', 'Staj', 'Staj defterini her gün doldur'],
          ],
        },
        uyari:
          'Bu takvim genel eğilimi gösteriyor; her şirketin kendi son günü var ve bazıları kontenjan dolunca ilanı erken kapatıyor. ' +
          'İlanın son başvuru tarihini ilan sayfasında kontrol et.',
      },
      {
        baslik: 'Şu an (Aralık 2026) açık olanlar',
        paragraflar: [
          'Ulusal Staj Programı\'nın 2027 dönemi başvuruları 11 Ocak 2027 saat 23.59\'a kadar uzatıldı (ilk son gün 14 Aralık 2026\'ydı). Kamu kurumlarına ve programa ' +
            'kayıtlı şirketlere tek başvuruyla görünmenin yolu bu; ayrıntısı [Ulusal Staj Programı rehberinde](/rehber/ulusal-staj-programi).',
          'StajımVar\'ın kendi ilan kaydında başlığında ya da döneminde "yaz" geçen ilan sayısı Ekim 2026\'da 3 iken Kasım\'da ' +
            '32\'ye, 11 Aralık\'a kadar da 138\'e çıktı. Bu ilanların çoğu Baykar\'a ait; Fergani Uzay ve Procter & Gamble da ' +
            'yaz stajı ilanlarını bu dönemde açtı. Açık olanlar [yaz stajı ilanları sayfasında](/staj-ilanlari/yaz-staji).',
        ],
      },
      {
        baslik: 'Neden bu kadar erken',
        liste: [
          'Büyük şirketler stajyerlerini bir program olarak alıyor: tek bir başvuru dönemi, ardından test, mülakat ve değerlendirme günleri. Bu süreç birkaç ay sürüyor.',
          'Kamu kurumlarında ve ödeme yapan şirketlerde bütçe ve kontenjan yıl başında belirleniyor.',
          'Zorunlu stajda okul, sigorta girişini staj başlamadan önce yapmak için kabul yazısını ve formu önceden istiyor; işyerinin evet demesi o tarihten önce olmalı.',
        ],
      },
      {
        baslik: 'Hazırlık listesi',
        kontrol: {
          baslik: 'Ocak\'a kadar',
          maddeler: [
            'Tek sayfalık staj CV\'si hazır ([nasıl yazılır](/rehber/staj-cv-nasil-yazilir)).',
            'Okulunun staj yönergesini okudun: kaç iş günü, hangi tarihler, hangi belgeler.',
            'Hangi dönem staj yapabileceğini biliyorsun; yaz okulu varsa çakışmayı kontrol ettin ([yaz okulu ve staj](/rehber/yaz-okulu-ve-staj)).',
            'En az 10 şirketlik bir liste ve her birinin son başvuru günü.',
            'Başvuru e-postası şablonun hazır ([örnek](/rehber/staj-basvuru-epostasi)).',
          ],
        },
      },
      {
        baslik: 'Geç kaldıysan',
        paragraflar: [
          'Nisan\'a geldiysen ve hâlâ yerin yoksa umutsuz değil. Küçük ve orta ölçekli işletmelerin çoğu ilan açmıyor; ' +
            'onlara doğrudan yazmak işe yarıyor ([nasıl yazılır](/rehber/ilan-acmayan-sirkete-nasil-yazilir)). Başka ' +
            'şehirde staj düşünüyorsan [barınma rehberine](/rehber/baska-sehirde-staj-barinma) de bak.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Yaz stajı başvuruları ne zaman başlar?',
        cevap:
          'Büyük şirketler ve kamu programları için sonbaharda: 2027 dönemi için Ulusal Staj Programı başvuruları 26 Ekim 2026\'da açıldı. Büyük şirketlerin programlarının çoğu Ocak-Nisan arasında başvuru alıyor.',
      },
      {
        soru: 'Yaz stajı için Mayıs\'ta başvurmak geç mi?',
        cevap:
          'Büyük şirket programları için çoğu zaman geç. Küçük ve orta ölçekli işletmeler ise sıklıkla Nisan-Mayıs\'ta karar veriyor; bu dönemde ilan açmayan işyerlerine doğrudan yazmak işe yarıyor.',
      },
      {
        soru: '2027 yaz stajı için şu an başvurabilir miyim?',
        cevap:
          'Evet. Ulusal Staj Programı başvuruları 11 Ocak 2027\'ye kadar açık ve bazı şirketler 2027 yaz stajı ilanlarını Kasım-Aralık 2026\'da yayımladı.',
      },
      {
        soru: 'Zorunlu staj formunu ne zaman almalıyım?',
        cevap:
          'İşyerinden kabul aldıktan sonra, okulunun yönergesinde yazan son tarihten önce. Okul sigorta girişini staj başlamadan önce yapacağı için formu ve kabul yazısını önceden istiyor.',
      },
    ],
    kaynaklar: [
      { etiket: 'Ulusal Staj Programı 2027 Başvuruları Başladı (24.11.2026)', adres: 'https://ticaret.gov.tr/duyurular/ulusal-staj-programi-2027-basvurulari-basladi', kurum: 'T.C. Ticaret Bakanlığı', tur: 'belge', destekledigi: 'Ulusal Staj Programı 2027 başvurularının 26 Ekim 2026\'da açıldığı.' },
      { etiket: '2027 Ulusal Staj Programı Başvuruları Uzatıldı (13.12.2026)', adres: 'https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/', kurum: 'Türkiye İş Kurumu', tur: 'belge', destekledigi: 'Son başvuru gününün 11 Ocak 2027 saat 23.59\'a uzatıldığı.' },
      { etiket: 'Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği, m.13', adres: 'https://www.resmigazete.gov.tr/eskiler/2021/06/20210617-2.htm', kurum: 'Resmî Gazete', tur: 'belge', destekledigi: 'Stajın esas olarak yarıyıl ve yaz tatilinde, en az 20 iş günü yapıldığı.' },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Yaz stajı ilanlarına bak',
      yol: '/staj-ilanlari/yaz-staji',
      aciklama: '2027 yaz stajı için açılan ilanlar.',
    },
  }),

  metinRehberi({
    slug: 'staj-kabul-yazisi',
    guncelleme: '2026-12-11',
    baslik: 'Staj kabul yazısı nedir, nasıl alınır?',
    seoBaslik: 'Staj kabul yazısı nasıl alınır? Örnek metin ve içinde olması gerekenler',
    ozet: 'İşyerinin seni stajyer olarak kabul ettiğini gösteren yazı: içinde ne olmalı, kimden istenir, örnek metin.',
    konu: 'staj',
    etiketler: ['staj kabul yazısı', 'staj kabul belgesi', 'staj kabul formu', 'zorunlu staj', 'staj evrakı'],
    aciklama:
      'Staj kabul yazısı, işyerinin seni hangi tarihlerde stajyer olarak alacağını yazdığı imzalı belge. İçinde olması ' +
      'gerekenler, işyerine nasıl istenir ve kopyalanabilir örnek metin.',
    hizliCevap:
      'Staj kabul yazısı, işyerinin seni hangi tarihler arasında, hangi birimde stajyer olarak kabul ettiğini yazdığı, ' +
      'yetkilinin imzası ve kaşesiyle verilen belge. Okul bu yazıyla zorunlu stajını onaylıyor ve sigorta girişini ' +
      'yapıyor. İşyerinin antetli kâğıdında olmalı; adın, bölümün, başlangıç ve bitiş tarihi, iş günü sayısı, birim ve ' +
      'sorumlu kişi yazmalı. Birçok okul ayrı yazı yerine kendi "staj kabul formunu" kullanıyor; önce okulunun hangisini istediğine bak.',
    bloklar: [
      {
        paragraflar: [
          'İşyeri "gel" dedi, bu iş bitti sanıyorsun. Okulun açısından bitmedi: kabulün yazılı olması gerekiyor. ' +
            'Sözlü ya da WhatsApp\'tan verilen kabul, staj biriminin dosyasına girmiyor.',
        ],
      },
      {
        baslik: 'Kabul yazısı mı, kabul formu mu',
        tablo: {
          sutunlar: ['', 'Kabul yazısı', 'Okulun staj kabul formu'],
          satirlar: [
            ['Kim hazırlıyor', 'İşyeri, kendi antetli kâğıdında', 'Okul hazırlıyor, işyeri dolduruyor'],
            ['Ne zaman kullanılıyor', 'Okul serbest biçimli yazı kabul ediyorsa', 'Okul kendi formunu şart koşuyorsa'],
            ['İmza', 'Yetkili, kaşe ya da mühür', 'Yetkili, kaşe ya da mühür; bazen okul onayı da'],
          ],
        },
        paragraflar: [
          'Hangisinin istendiği okulun staj yönergesinde yazıyor. Form isteniyorsa işyerine boş form götür; yazı isteniyorsa ' +
            'aşağıdaki örneği işyerine taslak olarak gönder. Hangi belgelerin istendiğinin tam listesi ' +
            '[staj başvurusu için gerekli belgeler](/rehber/staj-basvurusu-gerekli-belgeler) rehberinde.',
        ],
      },
      {
        baslik: 'İçinde olması gerekenler',
        kontrol: {
          maddeler: [
            'İşyerinin unvanı, adresi ve antetli kâğıt.',
            'Adın soyadın, üniversiten, bölümün ve öğrenci numaran.',
            'Stajın başlangıç ve bitiş tarihi, iş günü sayısı.',
            'Haftanın hangi günleri çalışacağın (cumartesi sayılıyor mu, okuluna göre değişiyor).',
            'Staj yapacağın birim ve seni gözetecek kişinin adı ve unvanı.',
            'Yazının tarihi, yetkilinin adı, imzası ve kaşe ya da mühür.',
          ],
        },
        uyari:
          'Tarihleri okulun belirlediği staj dönemine ve iş günü şartına göre yaz. Kabul yazısındaki tarih ile okul ' +
          'formundaki tarih farklı olursa staj birimi dosyayı geri çeviriyor.',
      },
      {
        baslik: 'Örnek metin',
        paragraflar: [
          'İşyerinin yazacak vakti olmayabilir. Aşağıdaki metni doldurup taslak olarak gönder; işyeri kendi antetli ' +
            'kâğıdına alıp imzalasın. Aynı metnin Word şablonu [staj belgeleri](/staj-belgeleri#staj-kabul-yazisi) sayfasında.',
          '"[Üniversite adı] [Fakülte/Yüksekokul adı] [Bölüm adı] Bölüm Başkanlığına. Bölümünüz [sınıf]. sınıf ' +
            'öğrencisi [Ad Soyad] ([öğrenci no]), [başlangıç tarihi] - [bitiş tarihi] tarihleri arasında, toplam [gün sayısı] ' +
            'iş günü, haftada [gün sayısı] gün olmak üzere şirketimizin [birim adı] biriminde zorunlu stajını yapmak üzere ' +
            'kabul edilmiştir. Staj süresince öğrenciden [Ad Soyad, unvan] sorumlu olacaktır. Bilgilerinize arz ederiz. ' +
            '[Tarih] [Yetkili adı soyadı, unvan, imza, kaşe]"',
        ],
      },
      {
        baslik: 'Adım adım',
        sirali: [
          'Okulunun staj yönergesinden yazı mı form mu istendiğini ve son teslim tarihini öğren.',
          'İşyerinden kabul aldığın e-postaya teşekkür ederek cevap ver ve belgeyi iste; taslağı ya da boş formu ekle.',
          'İmzalı belgeyi aldığında tarihleri, iş gününü ve adının yazımını kontrol et.',
          'Belgeyi okulun staj birimine teslim et ya da sisteme yükle; sigorta girişini bu belgeyle yapıyorlar.',
          'Staj başlamadan önce sigorta girişinin yapıldığını e-Devlet\'ten kontrol et.',
        ],
      },
      {
        baslik: 'İşyerine nasıl istenir',
        karsilastirma: {
          kotuBaslik: 'Belirsiz',
          iyiBaslik: 'Net',
          kotu: [
            'Bir belge lazımmış, gönderebilir misiniz?',
            'Okul bir şey istiyor, bilmiyorum ne.',
          ],
          iyi: [
            'Okulum staj kabul yazısı istiyor; ekteki taslağı antetli kâğıdınıza alıp imzalamanız yeterli.',
            'Belgeyi [tarih] tarihine kadar okula teslim etmem gerekiyor; sigorta primini okulum ödüyor.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Staj kabul yazısını kim verir?',
        cevap:
          'Staj yapacağın işyeri verir: insan kaynakları ya da stajı gözetecek birimin yöneticisi, şirketin antetli kâğıdında, imza ve kaşe ile. Okulun kendi formu varsa işyeri o formu doldurur.',
      },
      {
        soru: 'Staj kabul yazısı e-posta ile olur mu?',
        cevap:
          'Bazı okullar işyerinin resmî adresinden gelen e-postayı ya da imzalı PDF\'i kabul ediyor, bazıları ıslak imzalı aslını istiyor. Bunu okulunun staj yönergesi belirliyor.',
      },
      {
        soru: 'Staj kabul yazısı ne zaman teslim edilir?',
        cevap:
          'Okulun belirlediği son tarihten önce. Okul sigorta girişini staj başlamadan önce yapmak zorunda olduğu için bu tarih genellikle stajdan birkaç hafta önce oluyor; kesin tarih yönergende.',
      },
      {
        soru: 'Kabul yazısındaki tarihler değişirse ne yapmalıyım?',
        cevap:
          'İşyerinden yeni tarihlerle güncel bir yazı al ve hemen okulun staj birimine bildir. Sigorta girişi eski tarihlerle yapıldıysa okulun düzeltmesi gerekiyor.',
      },
    ],
    dayanak:
      'Staj kabul yazısının biçimini tek tip belirleyen bir mevzuat yok; bu yazı okulların staj yönergelerinde ' +
      'yaygın istenen bilgileri özetliyor. Kendi okulunun staj yönergesi her zaman önce gelir.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj gününü hesapla',
      yol: '/araclar/staj-gunu-hesaplama',
      aciklama: 'Kabul yazısındaki tarihlerin iş günü şartını karşıladığını kontrol et.',
    },
  }),
  metinRehberi({
    slug: 'bolum-bolum-staj-rehberi',
    guncelleme: '2026-12-12',
    baslik: 'Bölüm bölüm staj rehberi: hangi bölümde kaç gün, ne tür staj?',
    seoBaslik: 'Bölüm bölüm staj rehberi: mühendislik, mimarlık, MYO, tıp, öğretmenlik, hukuk',
    ozet: 'Mühendislik, mimarlık, meslek yüksekokulu, öğretmenlik, tıp ve hukukta staj nasıl işliyor; okulların kendi yönergelerinden örneklerle.',
    konu: 'staj',
    etiketler: ['bölüm bölüm staj', 'zorunlu staj süresi', 'mühendislik stajı', 'mimarlık stajı', 'myo stajı', 'intörnlük', 'avukatlık stajı'],
    aciklama:
      'Hangi bölümde kaç iş günü staj var, staj hangi sınıfta yapılıyor? Mühendislik, mimarlık, MYO, öğretmenlik, tıp ' +
      've hukuktan, okulların resmî yönergelerine dayanan örnekler.',
    hizliCevap:
      'Staj süresini bölümün adı değil, okulunun staj yönergesi belirliyor. Ortak alt sınır Yükseköğretimde Uygulamalı ' +
      'Eğitimler Çerçeve Yönetmeliği\'nde: staj en az 20 iş günü. Örnekler: Ankara Üniversitesi İnşaat Mühendisliği\'nde ' +
      'toplam en az 30 iş günü, ODTÜ Maden Mühendisliği\'nde her biri en az 20 iş günü olan iki yaz stajı, ODTÜ Mimarlık\'ta ' +
      '30 iş günlük şantiye stajı, Marmara Üniversitesi Teknik Bilimler MYO\'da 30, Ankara Üniversitesi Bala MYO\'da 25 iş günü. ' +
      'Öğretmenlik, tıp ve hukukta ise staj ayrı bir düzenle yürüyor: öğretmenlik uygulaması, intörnlük ve mezuniyetten sonra avukatlık stajı.',
    bloklar: [
      {
        paragraflar: [
          'Aynı bölümün adı iki üniversitede aynı olsa da staj kuralları farklı olabiliyor. Bu rehber, "benim bölümümde ' +
            'staj nasıl işliyor" sorusuna okulların kendi belgelerinden örneklerle bir çerçeve çiziyor. Bağlayıcı olan her ' +
            'zaman kendi okulunun yönergesi; genel kurallar için [zorunlu staj rehberine](/rehber/zorunlu-staj-rehberi) bak.',
        ],
      },
      {
        baslik: 'Örnekler tek tabloda',
        tablo: {
          sutunlar: ['Bölüm grubu', 'Örnek okul', 'Yönergede yazan'],
          satirlar: [
            ['İnşaat mühendisliği', 'Ankara Üniversitesi', 'Toplam en az 30 iş günü; 4. yarıyıl sonundan itibaren'],
            ['Maden mühendisliği', 'ODTÜ', 'İki zorunlu yaz stajı, her biri en az 20 iş günü'],
            ['Mimarlık', 'ODTÜ', 'Şantiye stajı, 30 iş günü, 2. sınıfın sonunda'],
            ['Meslek yüksekokulu', 'Marmara Üniversitesi Teknik Bilimler MYO', '30 iş günü; en erken 2. yarıyıldan sonraki yaz'],
            ['Meslek yüksekokulu', 'Ankara Üniversitesi Bala MYO', '25 iş günü; 1. sınıfın yazından itibaren'],
            ['Öğretmenlik', 'Gazi Üniversitesi Eğitim Fakültesi', 'Öğretmenlik Uygulaması I ve II: iki dönem, haftada 6 saat okulda'],
            ['Tıp', 'YÖK çalıştay raporu', 'Altı yıllık eğitimin son yılı intörnlük'],
            ['Hukuk (mesleğe giriş)', 'Avukatlık Staj Yönetmeliği', 'Mezuniyetten sonra bir yıl avukatlık stajı'],
          ],
        },
        uyari:
          'Tablodaki sayılar o okulun belgesinde yazanlar; başka okul için örnek, kural değil. Kendi bölümünün sayısını ' +
          'öğrenmek için bölüm sayfasındaki staj yönergesine ya da staj komisyonuna bak.',
      },
      {
        baslik: 'Mühendislik',
        paragraflar: [
          'Mühendislik bölümlerinde staj genellikle yaz tatilinde ve birden fazla parça hâlinde yapılıyor. Ankara ' +
            'Üniversitesi İnşaat Mühendisliği\'nin 2025 yönergesi toplamda en az 30 iş günü istiyor ve stajın 4. yarıyıl ' +
            'sonundan itibaren yapılabileceğini yazıyor. ODTÜ Maden Mühendisliği\'nde iki ayrı zorunlu yaz stajı var; her ' +
            'biri en az 20 iş günü.',
          'Hangi şirketlerin hangi bölümden stajyer aldığını [bölüm sayfalarında](/bolumler) görebilirsin; örneğin ' +
            '[inşaat mühendisliği](/bolum/insaat-muhendisligi) ya da [bilgisayar mühendisliği](/bolum/bilgisayar-muhendisligi).',
        ],
      },
      {
        baslik: 'Mimarlık',
        paragraflar: [
          'Mimarlıkta stajın bir kısmı çoğu okulda şantiyede, bir kısmı büroda yapılıyor. ODTÜ Mimarlık\'ın ARCH 290 ' +
            'şantiye stajı 30 iş günü ve 2. sınıfın sonunda yapılıyor. Büro stajının süresi ve zamanı okula göre değişiyor. ' +
            'İlgili bölüm sayfası: [mimarlık](/bolum/mimarlik).',
        ],
      },
      {
        baslik: 'Meslek yüksekokulları',
        paragraflar: [
          'İki yıllık programlarda staj daha erken başlayabiliyor. Ankara Üniversitesi Bala MYO\'da staj 25 iş günü ve ' +
            '1. sınıfın yazından itibaren yapılabiliyor. Marmara Üniversitesi Teknik Bilimler MYO\'nun 2025 yönergesi 30 iş ' +
            'günü istiyor; staj en erken 2. yarıyıldan sonraki yaz tatilinde.',
          'Bazı programlar stajın yerine ya da yanında bir dönemi işyerinde geçirme modelini kullanıyor. Bunun nasıl ' +
            'işlediği [işletmede mesleki eğitim](/rehber/isletmede-mesleki-egitim) rehberinde. Örnek bölüm sayfası: ' +
            '[bilgisayar programcılığı](/bolum/bilgisayar-programciligi).',
        ],
      },
      {
        baslik: 'Öğretmenlik',
        paragraflar: [
          'Eğitim fakültelerinde şirket stajı yerine okullarda öğretmenlik uygulaması yapılıyor. Gazi Üniversitesi ' +
            'Eğitim Fakültesi\'nin kılavuzuna göre Öğretmenlik Uygulaması I ve II iki dönem sürüyor; her dönem haftada 2 ' +
            'saat teorik ders ve 6 saat uygulama okulunda geçiyor. Uygulama, Millî Eğitim Bakanlığı ile YÖK arasındaki ' +
            'protokole göre yürüyor.',
        ],
      },
      {
        baslik: 'Tıp',
        paragraflar: [
          'Tıp fakültelerinde son yıl intörnlük: öğrenci bir yıl boyunca hastane bölümlerinde dönüşümlü çalışıyor. YÖK\'ün ' +
            'intörnlük çalıştayı raporu bunu altı yıllık eğitimin son yılı olarak anlatıyor. Alt sınıflarda yaz stajı ' +
            'zorunluluğu okula göre değişiyor. Bölüm sayfası: [tıp](/bolum/tip).',
        ],
      },
      {
        baslik: 'Hukuk',
        paragraflar: [
          'Avukat olmak için gereken staj mezuniyetten sonra yapılıyor ve öğrenci stajından ayrı. Avukatlık Staj ' +
            'Yönetmeliği\'ne göre bu staj bir yıl: ilk altı ayı mahkemelerde, kalanı bir avukatın yanında. Fakülte ' +
            'yıllarında yapılan stajların zorunlu olup olmadığı fakülteye göre değişiyor. Bölüm sayfası: [hukuk](/bolum/hukuk).',
        ],
      },
      {
        baslik: 'Kendi bölümünün kuralını bulmak için',
        kontrol: {
          maddeler: [
            'Bölümünün internet sitesinde "staj yönergesi" ya da "staj esasları" belgesini bul ve tarihine bak.',
            'Toplam iş günü sayısını, kaç parçaya bölündüğünü ve hangi sınıftan sonra yapılabildiğini not et.',
            'Cumartesinin sayılıp sayılmadığını ve hangi işyerlerinin kabul edildiğini kontrol et.',
            'Belirsiz bir nokta varsa bölümün staj komisyonuna yazılı sor.',
            'Tarihlerin iş günü şartını karşıladığını [staj günü hesaplama aracıyla](/araclar/staj-gunu-hesaplama) kontrol et.',
          ],
        },
        paragraflar: [
          'Yazın staj yapacaksan başvuru zamanlaması için [yaz stajına ne zaman başvurulur](/rehber/yaz-staji-ne-zaman-basvurulur) ' +
            'rehberine, açık ilanlar için [yaz stajı ilanları](/staj-ilanlari/yaz-staji) sayfasına bak.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Zorunlu staj kaç iş günü olmalı?',
        cevap:
          'Çerçeve Yönetmelik en az 20 iş günü diyor; okullar bunun üstünde süre isteyebiliyor. Örneğin Ankara Üniversitesi İnşaat Mühendisliği toplam en az 30 iş günü istiyor. Kesin sayı kendi okulunun yönergesinde.',
      },
      {
        soru: 'Mühendislikte staj kaç parça yapılır?',
        cevap:
          'Okula göre değişiyor. ODTÜ Maden Mühendisliği\'nde iki ayrı yaz stajı var, her biri en az 20 iş günü; başka okullar toplam süreyi verip bölmeyi öğrenciye bırakabiliyor.',
      },
      {
        soru: 'MYO\'da staj hangi sınıfta yapılır?',
        cevap:
          'Okula göre değişiyor: Ankara Üniversitesi Bala MYO\'da 1. sınıfın yazından itibaren, Marmara Üniversitesi Teknik Bilimler MYO\'da en erken 2. yarıyıldan sonraki yaz.',
      },
      {
        soru: 'Hukuk öğrencisi avukatlık stajını okurken yapabilir mi?',
        cevap:
          'Hayır. Avukatlık stajı hukuk fakültesinden mezun olduktan sonra bir yıl süreyle yapılıyor. Okurken yapılan stajlar fakültenin kendi kurallarına bağlı.',
      },
    ],
    kaynaklar: [
      { etiket: 'Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği, m.13', adres: 'https://www.resmigazete.gov.tr/eskiler/2021/06/20210617-2.htm', kurum: 'Resmî Gazete', tur: 'belge', destekledigi: 'Stajın en az 20 iş günü olduğu.' },
      { etiket: 'İnşaat Mühendisliği Bölümü 2025 Staj Yönergesi, m.9', adres: 'https://civil.eng.ankara.edu.tr/wp-content/uploads/sites/385/2025/02/2025-Staj-Yonergesi.pdf', kurum: 'Ankara Üniversitesi', tur: 'belge', destekledigi: 'Toplam en az 30 iş günü ve 4. yarıyıl sonundan itibaren.' },
      { etiket: 'Maden Mühendisliği yaz stajı uygulama usul ve esasları, m.4', adres: 'https://mine.metu.edu.tr/tr/system/files/yaz_staji_sureclerinin_uygulama_usul_ve_esaslari.pdf', kurum: 'Orta Doğu Teknik Üniversitesi', tur: 'belge', destekledigi: 'İki zorunlu yaz stajı, her biri en az 20 iş günü.' },
      { etiket: 'ARCH 290 şantiye stajı', adres: 'https://archweb.metu.edu.tr/system/files/programs/arch290_tr.pdf', kurum: 'Orta Doğu Teknik Üniversitesi', tur: 'belge', destekledigi: 'Şantiye stajının 30 iş günü ve 2. sınıf sonunda olduğu.' },
      { etiket: 'Teknik Bilimler MYO Öğrenci Staj Yönergesi, m.6', adres: 'https://ydil.marmara.edu.tr/dosya/oidb/Mevzuat/TBMYO%20Ogrenci%20Staj%20Yonergesi%2021082025%20(1).pdf', kurum: 'Marmara Üniversitesi', tur: 'belge', destekledigi: '30 iş günü ve en erken 2. yarıyıldan sonraki yaz.' },
      { etiket: 'Bala Meslek Yüksekokulu Staj Yönergesi, m.10', adres: 'https://balamyo.ankara.edu.tr/wp-content/uploads/sites/418/2024/07/bala-myo-staj-yonergesi.pdf', kurum: 'Ankara Üniversitesi', tur: 'belge', destekledigi: '25 iş günü ve 1. sınıfın yazından itibaren.' },
      { etiket: 'Öğretmenlik Uygulaması I-II kılavuzu', adres: 'https://webupload.gazi.edu.tr/upload/87/2024/11/26/434780c8-e24d-4124-8729-b43e05cb808c-0bc5b626-9784-4999-8df7-22709ad1e832-gef-ogr-uyg-i-ii-kilavuz.pdf', kurum: 'Gazi Üniversitesi Eğitim Fakültesi', tur: 'belge', destekledigi: 'İki dönem, haftada 2 saat teori ve 6 saat okulda uygulama.' },
      { etiket: 'Tıp eğitiminde intörnlük çalıştayı raporu', adres: 'https://www.yok.gov.tr/Documents/Yayinlar/Yayinlarimiz/Tip_egitiminde_intornluk_calistayi.pdf', kurum: 'Yükseköğretim Kurulu', tur: 'belge', destekledigi: 'İntörnlüğün altı yıllık tıp eğitiminin son yılı olduğu.' },
      { etiket: 'TBB Avukatlık Staj Yönetmeliği, m.12 ve m.14', adres: 'https://higm.adalet.gov.tr/Resimler/SayfaDokuman/20260723185344804TBB%20Avukatl%C4%B1k%20Staj%20Y%C3%B6netmeli%C4%9Fi.pdf', kurum: 'T.C. Adalet Bakanlığı', tur: 'belge', destekledigi: 'Avukatlık stajının bir yıl olduğu; ilk altı ayın mahkemelerde, kalanının avukat yanında yapıldığı.' },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Bölümüne göre staj yerleri',
      yol: '/bolumler',
      aciklama: 'Bölümünden stajyer alan şirketler ve açık ilanlar.',
    },
  }),

  metinRehberi({
    slug: 'staj-programi-secim-asamalari',
    guncelleme: '2026-12-15',
    baslik: 'Staj programlarında seçim aşamaları: online test, video mülakat, değerlendirme günü',
    seoBaslik: 'Yaz stajı programı başvuru aşamaları: online test, video mülakat, değerlendirme günü',
    ozet: 'Büyük şirketlerin yaz stajı programına başvurunca seni hangi adımlar bekliyor ve her birine nasıl hazırlanırsın.',
    konu: 'staj',
    etiketler: ['yaz stajı', 'staj programı', 'online test', 'yetenek testi', 'video mülakat', 'değerlendirme merkezi', '2027 yaz stajı'],
    aciklama:
      'Büyük şirketlerin yaz stajı programında başvurudan teklife kadar hangi aşamalar var: online test, kayıtlı video ' +
      'mülakat, değerlendirme günü. Her adıma nasıl hazırlanılır.',
    hizliCevap:
      'Büyük şirketlerin yaz stajı programları tek bir mülakatla bitmiyor. Süreç çoğunlukla şöyle ilerliyor: online ' +
      'başvuru formu, sayısal-sözel-mantık testleri (bazen İngilizce testi ve kişilik envanteri), kayıtlı video mülakat, ' +
      'değerlendirme günü (vaka çalışması, grup çalışması, sunum) ve yönetici görüşmesi. Hangi aşamaların olduğu ' +
      'şirketten şirkete değişiyor ve aşamalar arasında haftalar geçebiliyor. Her aşamanın daveti e-postayla ve bir son ' +
      'günle geliyor; e-postanı her gün kontrol et.',
    bloklar: [
      {
        paragraflar: [
          'Küçük bir işyerine staj başvurusu çoğu zaman bir e-posta ve bir görüşmeyle sonuçlanıyor. Büyük şirketlerin yaz ' +
            'stajı programları ise yüzlerce, bazen binlerce başvuru aldığı için adayları aşama aşama eliyor. Aşamaları ' +
            'önceden bilmek, her birine ayrı hazırlanmanı sağlıyor.',
        ],
      },
      {
        baslik: 'Aşamalar bir bakışta',
        tablo: {
          sutunlar: ['Aşama', 'Ne bakılıyor', 'Senin hazırlığın'],
          satirlar: [
            ['Online başvuru formu', 'Bölüm, sınıf, dil, motivasyon cevapları', 'CV\'yi hazır tut, açık uçlu soruları şirkete göre yaz'],
            ['Yetenek testleri', 'Sayısal, sözel ve mantık sorularında hız ve doğruluk', 'Süreli deneme testi çöz'],
            ['İngilizce testi', 'Okuma, dinleme, bazen yazma', 'İngilizce okuma ve dinleme pratiği'],
            ['Kişilik envanteri', 'Çalışma tarzın', 'Dürüst ve tutarlı cevap ver'],
            ['Kayıtlı video mülakat', 'Kendini anlatma, örnek verme', 'Sorulara örnekle cevap çalış'],
            ['Değerlendirme günü', 'Ekip çalışması, problem çözme, sunum', 'Vaka çöz, kısa sunum prova et'],
            ['Yönetici görüşmesi', 'Ekibe uyum ve ilgi', 'Şirketi ve birimi araştır'],
          ],
        },
        uyari:
          'Bu tablo yaygın düzeni gösteriyor. Bazı programlarda testler yok, bazılarında değerlendirme günü yerine tek bir ' +
          'mülakat var. Hangi aşamaların olduğu genellikle ilan sayfasında ya da şirketin kariyer sayfasında yazıyor.',
      },
      {
        baslik: 'Online başvuru formu',
        paragraflar: [
          'Form çoğu zaman CV\'nin yanında ayrıca dolduruluyor: not ortalaman, dil seviyen, mezuniyet yılın ve "neden bu ' +
            'program" gibi açık uçlu sorular. Ön elemenin bir kısmı bu alanlarla yapılabildiği için formu aceleyle doldurma.',
          'Açık uçlu soruları her şirkete aynı metinle yapıştırmak yerine o şirketin işine ve senin bir dersine ya da ' +
            'projene bağla. CV\'n hazır değilse önce [staj CV\'si rehberine](/rehber/staj-cv-nasil-yazilir) bak.',
        ],
      },
      {
        baslik: 'Yetenek testleri ve İngilizce testi',
        liste: [
          'Sayısal testlerde tablo ve grafik okuma, yüzde ve oran soruları sık çıkıyor.',
          'Sözel testlerde bir paragraf verilip bir ifadenin doğru, yanlış ya da belirsiz olduğu soruluyor.',
          'Mantık testlerinde şekil dizilerinde kuralı bulman isteniyor.',
          'Testler süreli. Süre içinde bitirememek normal; takıldığın soruda çok kalma.',
          'Testi sessiz bir yerde, sağlam bağlantıyla ve şarjlı cihazla çöz. Hesap makinesi ve kâğıt kullanılabilir mi, ' +
            'davet e-postasında yazıyor.',
        ],
        uyari:
          'Testi başkasına çözdürmek ya da birlikte çözmek, programdan çıkarılmana yol açabilir. Bazı şirketler sonraki ' +
          'aşamada benzer bir testi gözetim altında tekrar yaptırıyor.',
      },
      {
        baslik: 'Kişilik envanteri',
        paragraflar: [
          'Doğru ya da yanlış cevabı olmayan, çalışma tarzını anlamaya yönelik sorular. "Şirket ne duymak ister" diye ' +
            'cevap vermek genellikle tutarsız bir sonuç çıkarıyor; kendin gibi cevap ver.',
        ],
      },
      {
        baslik: 'Kayıtlı video mülakat',
        paragraflar: [
          'Ekranda bir soru çıkıyor, kısa bir düşünme süresinden sonra kamera kayda başlıyor ve karşında kimse olmadan ' +
            'cevap veriyorsun. Sorular çoğu zaman "bir projeni anlat", "bir sorunu nasıl çözdün" türünde.',
          'Cevabı bir örnek üzerinden kur: durum, senin yaptığın, sonuç. Bu yapının ayrıntısı [staj mülakatı ' +
            'rehberinde](/rehber/staj-mulakati), kamera ve ses hazırlığı [online mülakat rehberinde](/rehber/online-mulakat).',
        ],
      },
      {
        baslik: 'Değerlendirme günü',
        paragraflar: [
          'Son aşamalardan biri. Çevrim içi ya da şirkette, birkaç adayla birlikte yapılıyor. Genellikle bir vaka ' +
            'çalışması, grup çalışması ve kısa bir sunum oluyor; gözlemciler hem sonuca hem de nasıl çalıştığına bakıyor.',
        ],
        karsilastirma: {
          kotuBaslik: 'Grup çalışmasında kaçın',
          iyiBaslik: 'Grup çalışmasında yap',
          kotu: [
            'Herkesin sözünü kesip tek başına çözmeye çalışmak.',
            'Hiç konuşmadan süreyi geçirmek.',
            'Süreyi unutup sonuca varamamak.',
          ],
          iyi: [
            'Başta görevi ve süreyi herkesin anladığından emin olmak.',
            'Sessiz kalan birine söz vermek, fikirleri toparlamak.',
            'Bir öneriyi gerekçesiyle söylemek ve süreyi takip etmek.',
          ],
        },
      },
      {
        baslik: 'Başvurudan önce',
        kontrol: {
          maddeler: [
            'Tek sayfalık CV\'n PDF olarak hazır.',
            'Okulunun staj tarihleri belli; programın tarihleriyle çakışmıyor ([yaz okulu ve staj](/rehber/yaz-okulu-ve-staj)).',
            'Başvurduğun her programın son başvuru gününü ve hangi aşamada olduğunu not ettiğin bir tablo var.',
            'Şirketlerden gelen e-postaların gereksiz klasörüne düşmediğini kontrol ediyorsun.',
            'En az bir süreli deneme testi çözdün.',
          ],
        },
      },
      {
        baslik: 'Elendiysen ya da ses çıkmadıysa',
        paragraflar: [
          'Bir programdan elenmek başka programlardaki şansını etkilemiyor. Başvuru dönemi Ocak-Nisan arasında devam ' +
            'ediyor ([yaz stajı takvimi](/rehber/yaz-staji-ne-zaman-basvurulur)); küçük ve orta ölçekli işletmelere ' +
            'doğrudan yazmak da hâlâ mümkün ([nasıl yazılır](/rehber/ilan-acmayan-sirkete-nasil-yazilir)). Haftalardır ' +
            'cevap bekliyorsan [başvuruna cevap gelmezse](/rehber/basvuruya-cevap-gelmezse) rehberine bak.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Staj programlarında hangi testler yapılıyor?',
        cevap:
          'En yaygın olanlar sayısal, sözel ve mantık testleri. Bazı programlar İngilizce testi ve kişilik envanteri de istiyor. Hangi testlerin olduğu şirkete göre değişiyor ve davet e-postasında yazıyor.',
      },
      {
        soru: 'Kayıtlı video mülakat nedir?',
        cevap:
          'Karşında görüşmeci olmadan, ekrana gelen sorulara kamerayla cevap kaydettiğin mülakat. Her soru için kısa bir düşünme süresi ve sınırlı bir cevap süresi oluyor; kayıtları şirket daha sonra izliyor.',
      },
      {
        soru: 'Değerlendirme gününde ne yapılıyor?',
        cevap:
          'Genellikle birkaç adayla birlikte bir vaka çalışması, grup çalışması ve kısa bir sunum yapılıyor. Gözlemciler sonucun yanında ekip içinde nasıl çalıştığına da bakıyor.',
      },
      {
        soru: 'Staj programı süreci ne kadar sürer?',
        cevap:
          'Programdan programa değişiyor; başvurudan teklife kadar birkaç hafta da sürebiliyor, birkaç ay da. Bu yüzden aynı dönemde birden fazla programa başvurmak ve hepsini bir tabloda takip etmek işe yarıyor.',
      },
    ],
    dayanak:
      'Staj programlarının seçim aşamalarını düzenleyen bir mevzuat yok; bu yazı şirketlerin yaygın başvuru pratiğini ' +
      'özetliyor. Bir programın kendi aşamaları ve tarihleri için ilan sayfası ya da şirketin resmî kaynağı önce gelir.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Yaz stajı ilanlarına bak',
      yol: '/staj-ilanlari/yaz-staji',
      aciklama: '2027 yaz stajı için açılan ilanlar ve programlar.',
    },
  }),

  metinRehberi({
    slug: 'staj-teklifi-kabul-ve-ret',
    guncelleme: '2026-12-15',
    baslik: 'Staj teklifi geldi: nasıl kabul edilir, nasıl reddedilir?',
    seoBaslik: 'Staj teklifi nasıl kabul edilir, nasıl reddedilir? Örnek e-postalar ve birden fazla teklif',
    ozet: 'Teklif geldiğinde ne kadar sürede cevap verilir, kabul etmeden önce neyi netleştirirsin, başka yerden cevap beklerken ne yaparsın.',
    konu: 'staj',
    etiketler: ['staj teklifi', 'staj kabul', 'staj reddetme', 'birden fazla teklif', 'yaz stajı', 'zorunlu staj'],
    aciklama:
      'Staj teklifine nasıl cevap verilir: kabul etmeden önce netleştirmen gerekenler, kopyalanabilir kabul ve ret ' +
      'e-postaları, başka yerden cevap beklerken ne yapılır.',
    hizliCevap:
      'Teklif geldiğinde bir iki gün içinde teşekkür et ve cevabını ne zamana kadar vermen gerektiğini sor. Kabul ' +
      'etmeden önce tarihleri, iş günü sayısını, birimi, ücret varsa tutarını ve sigortayı kimin yapacağını yazılı olarak ' +
      'netleştir. Başka bir yerden cevap bekliyorsan bunu açıkça söyleyip kısa bir süre isteyebilirsin. Reddedeceksen kısa ' +
      've kibar yaz. Kabul ettikten sonra vazgeçmek, özellikle zorunlu stajda okulun evrakını da etkilediği için son çare olmalı.',
    bloklar: [
      {
        paragraflar: [
          'Teklif e-postası ya da telefonu geldiğinde ilk tepki hemen "evet" demek oluyor. Birkaç dakika durup neyi kabul ' +
            'ettiğini netleştirmek, staj başladıktan sonra çıkabilecek sürprizleri önlüyor.',
        ],
      },
      {
        baslik: 'Teklif geldiğinde',
        sirali: [
          'Bir iki gün içinde cevap ver: teşekkür et ve teklifi aldığını yaz.',
          'Cevabını ne zamana kadar vermen gerektiğini sor.',
          'Teklif telefonla geldiyse ayrıntıları e-postayla istemeyi kibarca rica et.',
          'Aşağıdaki maddeleri kontrol et, eksik olanları sor.',
          'Kararını verdiğin gün yazılı olarak bildir.',
        ],
      },
      {
        baslik: 'Kabul etmeden önce netleştir',
        kontrol: {
          maddeler: [
            'Başlangıç ve bitiş tarihi, toplam iş günü; okulunun istediği gün sayısını karşılıyor mu.',
            'Haftada kaç gün çalışacağın ve cumartesinin sayılıp sayılmadığı.',
            'Hangi birimde çalışacağın ve seni kimin gözeteceği.',
            'Ücret ya da yemek, yol desteği var mı; varsa net mi brüt mü ([staj ücreti](/rehber/staj-ucreti-nasil-hesaplanir)).',
            'Sigortayı kimin yapacağı ([staj sigortası](/rehber/staj-sigortasi-kim-yapar)).',
            'Ofisten mi, uzaktan mı ([uzaktan staj kabul edilir mi](/rehber/uzaktan-staj-kabul-edilir-mi)).',
            'Okulun istediği kabul yazısını ya da formu işyerinin imzalayıp imzalamayacağı.',
          ],
        },
      },
      {
        baslik: 'Kabul e-postası örneği',
        paragraflar: [
          '"Merhaba [Ad Soyad], [şirket adı] yaz stajı teklifiniz için çok teşekkür ederim. Teklifi memnuniyetle kabul ' +
            'ediyorum. [Başlangıç tarihi] - [bitiş tarihi] tarihleri arasında, toplam [gün sayısı] iş günü [birim adı] ' +
            'biriminde staj yapacağımı teyit etmek isterim. Okulum zorunlu staj için kabul yazısı / staj formu istiyor; ' +
            'ekte gönderiyorum, imzalayıp kaşeleyebilirseniz sevinirim. İyi çalışmalar, [Ad Soyad], [üniversite, bölüm, sınıf], ' +
            '[telefon]"',
          'Kabul yazısında nelerin olması gerektiği ve hazır bir taslak [staj kabul yazısı rehberinde](/rehber/staj-kabul-yazisi).',
        ],
      },
      {
        baslik: 'Başka bir yerden cevap bekliyorsan',
        paragraflar: [
          'Sık yaşanan durum: daha çok istediğin şirketin süreci devam ederken başka bir yerden teklif geliyor. Teklifi ' +
            'cevapsız bırakmak ya da kabul edip sonra vazgeçmek yerine durumu dürüstçe söyleyip kısa bir süre isteyebilirsin. ' +
            'İşyeri süre vermeyebilir; o zaman eldeki teklifle beklediğin süreç arasında karar vermen gerekir.',
        ],
        karsilastirma: {
          kotuBaslik: 'Belirsiz',
          iyiBaslik: 'Net',
          kotu: [
            'Biraz düşüneyim, size dönerim.',
            '(Hiç cevap vermeden bir hafta beklemek.)',
          ],
          iyi: [
            'Teklifiniz için teşekkür ederim. Devam eden bir başvuru sürecim var ve [tarih] tarihine kadar sonuçlanacak. O güne kadar cevap vermem mümkün olur mu?',
            'Kararımı en geç [tarih] tarihinde size yazılı olarak bildireceğim.',
          ],
        },
      },
      {
        baslik: 'Ret e-postası örneği',
        paragraflar: [
          '"Merhaba [Ad Soyad], [şirket adı] yaz stajı teklifiniz ve ayırdığınız zaman için çok teşekkür ederim. Uzun ' +
            'düşündükten sonra bu yaz başka bir staj teklifini kabul etmeye karar verdim, bu yüzden teklifinizi ' +
            'kabul edemiyorum. Süreç boyunca gösterdiğiniz ilgi için teşekkür eder, ileride birlikte çalışma fırsatı ' +
            'olmasını umarım. İyi çalışmalar, [Ad Soyad]"',
          'Gerekçeyi uzun uzun anlatmak zorunda değilsin. Kısa ve kibar bir ret, aynı şirkete ileride başvurmanın önünü açık bırakır.',
        ],
      },
      {
        baslik: 'Kabul ettikten sonra vazgeçmek',
        paragraflar: [
          'Mümkünse kaçın. İşyeri senin için yer ayırmış ve başka adaylara ret yazmış olabilir. Vazgeçmen gerekiyorsa ' +
            'bunu öğrendiğin gün, telefonla ya da e-postayla, özür dileyerek bildir.',
        ],
        uyari:
          'Zorunlu stajda kabul yazısını ve formu okula teslim ettiysen okul sigorta girişini bu belgelere göre yapıyor. ' +
          'Vazgeçersen okulunun staj birimine de hemen haber ver ([staj birimiyle çalışmak](/rehber/universite-staj-birimi)); ' +
          'ne yapılacağı okulunun yönergesine göre değişiyor.',
      },
    ],
    sss: [
      {
        soru: 'Staj teklifine kaç gün içinde cevap verilmeli?',
        cevap:
          'Teklifi aldığını bir iki gün içinde bildirmen iyi olur. Kesin cevap için işyerinin verdiği süre geçerli; süre söylenmediyse ne zamana kadar cevap vermen gerektiğini sor.',
      },
      {
        soru: 'Staj teklifini nasıl reddederim?',
        cevap:
          'Kısa ve kibar bir e-postayla: teklif için teşekkür et, kabul edemeyeceğini söyle, ilgileri için tekrar teşekkür et. Uzun bir gerekçe yazmak zorunda değilsin.',
      },
      {
        soru: 'Başka bir yerden cevap beklerken teklif gelirse ne yapmalıyım?',
        cevap:
          'Durumu dürüstçe söyleyip diğer sürecin sonuçlanacağı tarihe kadar süre isteyebilirsin. İşyeri süre vermezse eldeki teklifle beklediğin süreç arasında karar vermen gerekir.',
      },
      {
        soru: 'Kabul ettiğim stajdan vazgeçebilir miyim?',
        cevap:
          'Vazgeçebilirsin ama işyerine ve okul evrakı verdiysen okulunun staj birimine hemen haber vermelisin. Okul sigorta girişini teslim ettiğin belgelere göre yaptığı için ne yapılacağı okulunun yönergesine göre değişiyor.',
      },
    ],
    dayanak:
      'Staj teklifinin kabulünü ya da reddini düzenleyen bir mevzuat yok; bu yazı başvuru ve işe alım pratiğini ' +
      'özetliyor. Zorunlu stajda belge ve tarihler için kendi okulunun staj yönergesi, ücret ve sigorta için resmî kaynak önce gelir.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj kabul yazısını hazırla',
      yol: '/rehber/staj-kabul-yazisi',
      aciklama: 'Teklifi kabul ettikten sonra okulun istediği belge ve örnek metin.',
    },
  }),
  metinRehberi({
    slug: 'sahte-staj-ilanlari',
    guncelleme: '2026-12-16',
    baslik: 'Sahte staj ilanları nasıl anlaşılır?',
    seoBaslik: 'Sahte staj ilanı nasıl anlaşılır? Para isteyen staj ilanlarına dikkat',
    ozet: 'Senden ücret, kimlik fotoğrafı ya da IBAN isteyen staj ilanları neden şüpheli ve bir şirketi nasıl doğrularsın.',
    konu: 'staj',
    etiketler: ['sahte ilan', 'dolandırıcılık', 'staj ilanı', 'güvenlik', 'staj başvurusu'],
    aciklama: 'Senden ücret, kimlik fotoğrafı ya da IBAN isteyen staj ilanları neden şüpheli, bir şirket nasıl doğrulanır ve kandırıldıysan ilk ne yapmalısın.',
    hizliCevap: 'Gerçek bir staj için başvuru, eğitim, kayıt ya da "sertifika" ücreti ödemezsin. Teklif almadan kimlik fotoğrafı, IBAN ya da şifre istenmez. Bir ilan seni acele ettiriyor, yalnız mesajlaşma uygulamasından konuşuyor ya da yapacağın işe göre fazla iyi bir ücret vaat ediyorsa başvurmadan önce şirketi doğrula.',
    bloklar: [
      {
        paragraflar: [
          'Staj dönemi yaklaşınca çok sayıda öğrenci aynı anda ilan arıyor. Dolandırıcılar da tam bu kalabalığı hedefliyor: acelesi olan, ilk stajını bulmak isteyen ve neyin normal olduğunu henüz bilmeyen birini. Aşağıdaki işaretlerin biri tek başına her zaman dolandırıcılık demek değil. İki üçü bir aradaysa dur ve kontrol et.',
        ],
      },
      {
        baslik: 'En sık görülen uyarı işaretleri',
        tablo: {
          sutunlar: ['İşaret', 'Neden şüpheli'],
          satirlar: [
            [
              'Başvuru, eğitim, kayıt, kit ya da sertifika ücreti',
              'Şirketler stajyeri işe yarasın diye alır; stajyerden para almaz. Ücret isteyen yer çoğu zaman kurs ya da paket satıyor.',
            ],
            [
              'Teklif gelmeden kimlik fotoğrafı, IBAN, kart bilgisi, e-Devlet şifresi',
              'Bu bilgiler ancak resmî kayıt aşamasında, imzalı bir belgeyle istenir. e-Devlet şifren hiçbir aşamada istenmez.',
            ],
            [
              'Yalnız WhatsApp ya da Telegram üzerinden görüşme',
              'Gerçek şirketler çoğunlukla e-posta, telefon ve görüntülü görüşme kullanır; mesajlaşma uygulaması tek kanal olmaz.',
            ],
            [
              '"Bugün karar ver, yer kalmadı" baskısı',
              'Acele, düşünmeni ve araştırmanı engellemek için kullanılan en eski yöntem.',
            ],
            [
              'İşin tanımı yok, ücret çok yüksek',
              '"Evden günde iki saat, haftalık yüksek kazanç" gibi ilanlar çoğu zaman ya ürün satışı ya da üye toplama işi.',
            ],
            [
              'Gönderen adresi kişisel e-posta',
              'Kurumsal bir şirketin insan kaynakları ekibi genellikle şirket alan adlı adresten yazar. Tek başına kanıt değil, ama diğer işaretlerle birlikte önemli.',
            ],
          ],
        },
      },
      {
        baslik: '"Ücretli eğitim sonrası staj" teklifleri',
        paragraflar: [
          'Öğrencileri en çok yanıltan tür bu. İlan staj diye başlıyor, mülakattan sonra şöyle devam ediyor: "Stajdan önce şirketimizin eğitim programını tamamlaman gerekiyor, ücreti şu kadar." Bazen bu bir kursun satış yöntemi, bazen de para alındıktan sonra hiç başlamayan bir staj.',
          'Kendine şunu sor: Bu şirket benden emeğimi mi istiyor, yoksa param mı? Staj yapan şirket sana iş öğretir, ama bunun karşılığını senin çalışmanla alır. Eğitimi ayrıca satıyorsa sana sunduğu şey staj değil, bir üründür. Bir kursa katılmak istiyorsan bunu bilerek seç; "staj" adı altında satın alma.',
        ],
        karsilastirma: {
          kotuBaslik: 'Şüpheli teklif',
          iyiBaslik: 'Olağan teklif',
          kotu: [
            'Stajdan önce ücretli eğitim programını tamamlaman gerekiyor.',
            'Yerini ayırmak için bugün kayıt ücretini yatır.',
            'Sözleşmeyi WhatsApp\'tan fotoğrafla gönderiyoruz, kimliğinin fotoğrafını at.',
          ],
          iyi: [
            'Staj 1 Temmuz\'da başlıyor, ilk hafta ekiple oryantasyon yapacağız.',
            'Okulunun staj formunu doldurup kaşeleyip sana göndereceğiz.',
            'Başlangıç tarihini ve sorumlunu e-postayla yazılı olarak iletiyoruz.',
          ],
        },
      },
      {
        baslik: 'Bir şirketi 10 dakikada nasıl doğrularsın?',
        sirali: [
          'Şirketin kendi sitesine git. İlandaki bağlantıya değil, arama motorunda şirket adını yazıp bulduğun resmî siteye bak. Kariyer sayfasında aynı ilan var mı?',
          'Unvanı kontrol et. Türkiye\'de kurulu bir şirketin tam unvanı Ticaret Sicili Gazetesi kayıtlarında aranabilir. İlanda unvan hiç yoksa iletişim kurduğun kişiye sor.',
          'Adres ve telefona bak. Haritada gerçek bir ofis var mı? Telefon numarası sitede yazanla aynı mı?',
          'İnsanları bul. LinkedIn\'de o şirkette çalıştığını yazan kişiler var mı? Daha önce staj yapmış biriyle konuşabilirsen en iyisi.',
          'Okulun staj birimine sor. Kariyer merkezleri şüpheli şirketlerden sık sık haberdar olur. Bilmiyorlarsa bile sorman onları uyarır.',
        ],
      },
      {
        paragraflar: [
          'Adım adım nasıl staj aranacağını [staj nasıl bulunur](/rehber/staj-nasil-bulunur) yazısında anlattık.',
        ],
      },
      {
        baslik: 'Zorunlu stajda bir işaret daha: sigorta',
        paragraflar: [
          'Zorunlu stajda iş kazası ve meslek hastalığı sigortasının girişini genellikle okul yapar ve primi okul öder; uygulama üniversiteye göre değişebilir, kendi yönergene bak. "Sigortanı biz yapıyoruz, masrafını sen öde" diyen bir yer varsa dikkat et. Ayrıntılar [staj sigortasını kim yapar](/rehber/staj-sigortasi-kim-yapar) yazısında.',
          'Staj başladıktan sonra sigortanın başlayıp başlamadığını e-Devlet\'te "SGK Tescil ve Hizmet Dökümü" hizmetinden kendin görebilirsin.',
        ],
      },
      {
        baslik: 'Kişisel bilgilerini ne zaman verirsin?',
        paragraflar: [
          'CV\'ne ad, e-posta, telefon ve şehir yazman yeterli. T.C. kimlik numarası, doğum tarihi, ev adresi ya da kimlik fotoğrafı ancak teklifi aldıktan ve şirketi doğruladıktan sonra, staj formu ya da sözleşme aşamasında gerekir. Bu belgeleri e-postayla gönderirken alıcı adresinin şirketin resmî alan adı olduğundan emin ol.',
        ],
        uyari: 'Banka kartı bilgisi, internet bankacılığı şifresi ya da e-Devlet şifresi hiçbir staj sürecinde istenmez. İsteyen olursa yazışmayı kes.',
      },
      {
        baslik: 'Kandırıldıysan ne yapmalısın?',
        liste: [
          'Para gönderdiysen hemen bankanı ara ve işlemi bildir. Ne kadar erken ararsan bir şey yapılabilme ihtimali o kadar artar.',
          'Kimlik bilgilerini verdiysen bankana ve gerekirse operatörüne haber ver, hesaplarındaki şifreleri değiştir.',
          'Yazışmaları sakla. Ekran görüntüleri, e-postalar ve ödeme dekontları sonra delil olur.',
          'Polise ya da Cumhuriyet Başsavcılığı\'na şikâyette bulunabilirsin.',
          'Okulunun kariyer merkezine haber ver. İlanı bir sitede gördüysen o siteye bildir; StajımVar\'da gördüğün bir ilanı ilan sayfasındaki bildirme bağlantısıyla bize iletebilirsin.',
        ],
      },
      {
        paragraflar: [
          'Utanılacak bir şey yok. Bu yöntemler deneyimli insanları da kandırmak için tasarlanıyor; erken haber vermek hem seni hem senden sonra başvuracakları korur.',
        ],
      },
      {
        kontrol: {
          baslik: 'Başvurmadan önce kısa kontrol',
          maddeler: [
            'Senden hiçbir ad altında para istenmiyor.',
            'Aynı ilan şirketin kendi sitesinde ya da resmî hesabında var.',
            'Seninle konuşan kişi şirkette gerçekten çalışıyor.',
            'Teklif almadan kimlik, IBAN ya da şifre istenmedi.',
            'Karar vermen için makul bir süre tanındı.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Staj için ücret ödemek normal mi?',
        cevap: 'Hayır. Şirketler stajyerden başvuru, eğitim ya da kayıt ücreti almaz. Ücret isteniyorsa sunulan şey büyük ihtimalle bir kurs ya da paket satışıdır.',
      },
      {
        soru: 'Şirket kimlik fotoğrafımı istiyor, vermeli miyim?',
        cevap: 'Teklifi almadan ve şirketi doğrulamadan verme. Kimlik bilgileri genellikle staj formu ya da sözleşme aşamasında, şirketin resmî e-posta adresi üzerinden istenir.',
      },
      {
        soru: 'Bir şirketin gerçek olup olmadığını nasıl anlarım?',
        cevap: 'Şirketin kendi sitesinde aynı ilanın olup olmadığına, unvanının Ticaret Sicili Gazetesi kayıtlarında geçip geçmediğine, adresine ve çalışanlarına bak. Emin olamazsan okulunun staj birimine sor.',
      },
      {
        soru: 'Para gönderdim ve dolandırıldığımı düşünüyorum, ne yapmalıyım?',
        cevap: 'Hemen bankanı ara, yazışmaları ve dekontları sakla, polise ya da Cumhuriyet Başsavcılığı\'na şikâyette bulun ve okulunun kariyer merkezine haber ver.',
      },
    ],
    dayanak: 'Bu yazı başvuru pratiğini ve öğrencilerin sık karşılaştığı durumları özetliyor. Sigorta için okulunun staj yönergesi, şirket ve işlem bilgileri için e-Devlet ve Ticaret Sicili Gazetesi gibi resmî kaynaklar önce gelir.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj nasıl bulunur',
      yol: '/rehber/staj-nasil-bulunur',
      aciklama: 'Güvenilir kanallardan staj aramanın adımları.',
    },
  }),
  metinRehberi({
    slug: 'stajin-ilk-haftasi',
    guncelleme: '2026-12-16',
    baslik: 'Stajın ilk haftası nasıl geçirilir?',
    seoBaslik: 'Stajın ilk haftası: ilk gün ne yapılır, ne sorulur, nasıl iz bırakılır',
    ozet: 'Stajyer olarak ilk gün ve ilk haftada neyi netleştirmen, kime ne sorman ve hangi alışkanlıkları kurman gerektiği.',
    konu: 'staj',
    etiketler: ['ilk gün', 'ilk hafta', 'stajyer', 'staj başlangıcı', 'staj defteri'],
    aciklama: 'Stajyer olarak ilk gün ve ilk haftada neleri netleştirmen, kime ne sorman ve hangi alışkanlıkları kurman gerektiğini adım adım anlatan kontrol listesi.',
    hizliCevap: 'İlk haftanın amacı iş çıkarmak değil, işi doğru anlamak. İlk gün sorumlu kişini, çalışma saatlerini ve staj formunun kim tarafından imzalanacağını öğren. İlk üç gün içinde senden ne beklendiğini yazılı hale getir. Her gün yaptığını iki üç satırla not al. Haftanın sonunda sorumlunla 15 dakikalık bir kontrol konuşması iste.',
    bloklar: [
      {
        paragraflar: [
          'Stajyerlerin çoğu ilk haftayı "rahatsız etmeyeyim" diye sessiz geçiriyor. Sonra üçüncü haftada ne yapacağını bilmediğini fark ediyor. İşyeri açısından ise ilk hafta, stajyerin ne kadar hızlı öğrendiğini ve nasıl soru sorduğunu gördüğü dönem. İyi bir başlangıç, stajın geri kalanının nasıl geçeceğini büyük ölçüde belirliyor.',
        ],
      },
      {
        baslik: 'Başlamadan önceki akşam',
        liste: [
          'Sana gelen son e-postayı yeniden oku: saat, adres, kime soracağın, yanında getirmen gerekenler.',
          'Kimlik kartını, okulun staj formunu ve varsa staj defterini çantana koy.',
          'Ulaşım süresini kontrol et ve 15 dakika erken çıkacak şekilde plan yap.',
          'Şirketin son haberlerine, ürünlerine ve çalışacağın birime bir kez daha göz at; ilk gün daha iyi sorular sorarsın.',
        ],
      },
      {
        baslik: 'İlk gün: beş şeyi netleştir',
        sirali: [
          'Sorumlun kim? Sana günlük iş verecek kişiyle staj formunu imzalayacak kişi farklı olabilir. İkisini de öğren.',
          'Çalışma saatleri ve mola düzeni: giriş çıkış saati, öğle arası, uzaktan çalışma günleri varsa hangileri.',
          'İzin ve hastalık durumunda kime haber verilecek? Devamsızlık kurallarını [stajda izin ve devamsızlık](/rehber/stajda-izin-ve-devamsizlik) yazısında anlattık.',
          'Hangi araçlar kullanılıyor? E-posta, mesajlaşma, dosya paylaşımı, toplantı uygulaması; hesapların ne zaman açılacağını öğren.',
          'Okul evrakı: zorunlu stajdaysan defterin ve değerlendirme formunun nasıl imzalanacağını, kaşenin kimde olduğunu sor. Ayrıntılar [staj defteri nasıl doldurulur](/rehber/staj-defteri-nasil-doldurulur) yazısında.',
        ],
      },
      {
        paragraflar: [
          'Bu beş sorunun cevabını telefonuna ya da defterine yaz. İlk gün çok bilgi gelir ve çoğu akşama unutulur.',
        ],
      },
      {
        baslik: 'İlk üç gün: beklentiyi yazılı hale getir',
        paragraflar: [
          'Stajın en sık görülen sorunu belirsizlik. "Ekibe yardımcı olacaksın" cümlesi iki ay boyunca boş oturmana da, her işe koşturmana da dönüşebilir. Bunu önlemenin yolu basit: sorumlunla konuştuktan sonra anladığını kısa bir mesajla geri yaz.',
          'Örnek: "Merhaba Ayşe Hanım, bugünkü konuşmamızdan anladığım kadarıyla stajım boyunca önceliklerim şunlar: müşteri talepleri tablosunu haftalık güncellemek, pazartesi toplantılarının notlarını tutmak ve ay sonuna kadar rakip analizi için bir ilk taslak hazırlamak. Eksik ya da yanlış anladığım bir şey varsa düzeltirseniz sevinirim."',
          'Bu mesaj iki işe yarar. Yanlış anladıysan erkenden düzeltilir. Doğru anladıysan stajın sonunda ne yaptığını gösteren bir başlangıç noktan olur.',
        ],
      },
      {
        baslik: 'Soru sormanın doğru yolu',
        paragraflar: ['İlk haftada çok soru sormak normal. Önemli olan soruyu nasıl sorduğun.'],
        karsilastirma: {
          kotuBaslik: 'Zorlaştıran',
          iyiBaslik: 'Kolaylaştıran',
          kotu: [
            'Bu dosyayı bulamadım.',
            '(Her aklına gelen soruda sorumlunun masasına gitmek.)',
            'Aynı soruyu ertesi gün yeniden sormak.',
          ],
          iyi: [
            'Paylaşılan klasörde ve son haftanın e-postalarında aradım, bulamadım. Nerede olabilir?',
            'Acil olmayan soruları not edip günde bir iki kez toplu sormak.',
            'Cevabı not alıp bir daha sormamak.',
          ],
        },
      },
      {
        baslik: 'Her gün iki dakikalık not',
        paragraflar: [
          'Gün sonunda üç satır yaz: bugün ne yaptım, ne öğrendim, takıldığım bir şey var mı. Bu notlar üç yerde işine yarar:',
        ],
        liste: [
          'Staj defterini doldururken haftalar sonra neler yaptığını hatırlamaya çalışmazsın.',
          'Haftalık konuşmada sorumluna somut şeyler anlatırsın.',
          'Staj bitince CV\'ne yazacağın maddeler hazır olur; nasıl yazılacağı [CV\'de proje nasıl anlatılır](/rehber/cvde-proje-nasil-anlatilir) yazısında.',
        ],
      },
      {
        baslik: 'İlk haftada kaçınılacak beş hata',
        tablo: {
          sutunlar: ['Hata', 'Yerine ne yap'],
          satirlar: [
            ['Hiç soru sormamak', 'Soruları biriktirip günde bir iki kez sor.'],
            [
              'Bitmeyen işi "bitti" diye teslim etmek',
              'Nerede kaldığını ve neyi bilmediğini açıkça yaz.',
            ],
            [
              'İlk günden her işe "evet" demek',
              'Yeni bir iş geldiğinde öncelik sırasını sorumluna sor.',
            ],
            [
              'Şirket bilgisini kişisel hesaplara taşımak',
              'Dosyaları yalnız şirketin verdiği hesaplarda ve cihazlarda tut.',
            ],
            ['Gecikmeyi haber vermemek', 'Geç kalacaksan mesai başlamadan sorumluna yaz.'],
          ],
        },
      },
      {
        baslik: 'Hafta sonunda 15 dakikalık kontrol',
        paragraflar: ['Cuma günü sorumlundan kısa bir görüşme iste ve üç şey sor:'],
        sirali: [
          'Bu hafta işimde iyi giden ve düzelmesi gereken bir şey var mı?',
          'Gelecek hafta önceliğim ne olmalı?',
          'Stajın sonunda neyi bitirmiş olmamı istersiniz?',
        ],
      },
      {
        paragraflar: [
          'Üçüncü soru özellikle değerli. Stajın sonunda gösterilecek somut bir iş, hem referans istemeni hem de ileride bir teklif konuşmanı kolaylaştırır. Bu konuyu [stajdan işe geçiş](/rehber/stajdan-ise-gecis) yazısında ayrıntılı anlattık.',
          'Her staj iyi başlamıyor. Sorumlun hiç zaman ayırmıyorsa, sana hiç iş verilmiyorsa ya da kaldıramayacağın kadar iş yükleniyorsa bunu ilk haftanın sonunda nazikçe dile getir. Değişmezse okulunun staj birimine danış; neler yapabileceğini [kötü geçen stajda ne yapılır](/rehber/kotu-gecen-stajda-ne-yapilir) yazısında bulabilirsin.',
        ],
      },
      {
        kontrol: {
          baslik: 'İlk hafta kontrol listesi',
          maddeler: [
            'Sorumlumu ve formu imzalayacak kişiyi biliyorum.',
            'Çalışma saatlerini ve izin kuralını biliyorum.',
            'Benden beklenenleri yazılı olarak sorumluma ilettim.',
            'Her gün kısa not tutuyorum.',
            'Hafta sonu kontrol konuşmasını yaptım.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Stajın ilk günü yanımda ne götürmeliyim?',
        cevap: 'Kimlik kartını, okulunun staj formunu ve varsa staj defterini götür. İşyerinin e-postasında ayrıca istenen bir belge varsa onu da ekle.',
      },
      {
        soru: 'Stajda çok soru sormak kötü görünür mü?',
        cevap: 'Hayır, ilk haftada soru sormak beklenir. Önce kendin bak, acil olmayan soruları biriktirip toplu sor ve aldığın cevapları not et.',
      },
      {
        soru: 'Stajda bana iş verilmiyorsa ne yapmalıyım?',
        cevap: 'İlk haftanın sonunda sorumlundan kısa bir görüşme isteyip önceliklerini sor. Değişmezse okulunun staj birimine danış.',
      },
    ],
    dayanak: 'Bu yazı işyerindeki ilk haftanın pratiğini özetliyor; düzenleyen özel bir mevzuat yok. Zorunlu stajda devam, defter ve form kuralları için kendi okulunun staj yönergesi önce gelir.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj defterini hazırla',
      yol: '/rehber/staj-defteri-nasil-doldurulur',
      aciklama: 'İlk günden itibaren defteri nasıl dolduracağın.',
    },
  }),
  metinRehberi({
    slug: 'stajda-yapay-zeka-kullanimi',
    guncelleme: '2026-12-16',
    baslik: 'Stajda yapay zekâ araçlarını kullanmak',
    seoBaslik: 'Stajda yapay zekâ kullanılır mı? İzin, gizlilik ve staj defteri',
    ozet: 'Stajda yapay zekâ araçlarını hangi işlerde kullanabilirsin, şirket bilgisini neden yapıştırmamalısın, staj defterini kim yazmalı.',
    konu: 'staj',
    etiketler: ['yapay zekâ', 'gizlilik', 'kvkk', 'staj defteri', 'stajyer'],
    aciklama: 'Stajda yapay zekâ araçlarını hangi işlerde kullanabilirsin, şirket verisini neden yapıştırmamalısın, staj defterini yapay zekâya yazdırmak neden risklidir.',
    hizliCevap: 'Önce sor: şirketin yapay zekâ araçları için bir kuralı var mı, hangi araç onaylı? Kural yoksa bile müşteri bilgisi, kişisel veri, sözleşme, kod ya da şirket içi rakamları herkese açık bir araca yapıştırma. Yapay zekâyı fikir toplamak, taslak çıkarmak ve öğrenmek için kullan; ürettiğini kontrol etmeden teslim etme. Staj defterini ve raporunu kendin yaz, çünkü o belge senin ne gördüğünün kaydı.',
    bloklar: [
      {
        paragraflar: [
          'Bugün birçok stajyer ilk gün bilgisayarını açtığında elinin altında bir yapay zekâ aracıyla geliyor. Bu araçlar gerçekten işe yarıyor: bir e-postayı toparlamak, bilmediğin bir terimi anlamak, bir tabloyu düzenlemek dakikalar sürüyor. Ama stajda kullandığın bilgi sana değil şirkete ait. Bu da araçları nasıl kullandığını, okulda kullandığından farklı kılıyor.',
        ],
      },
      {
        baslik: 'Önce kuralı öğren',
        paragraflar: [
          'Şirketlerin yaklaşımı çok farklı. Bazıları yapay zekâyı tamamen yasaklıyor, bazıları kendi kurumsal hesabını veriyor, bazıları da hiçbir şey söylemiyor. İlk hafta sorumluna şunu sor: "Ekipte yapay zekâ araçları kullanılıyor mu? Kullanılıyorsa hangi araç onaylı ve hangi bilgileri girmemem gerekiyor?"',
          'Bu soru seni çekingen göstermez; tam tersine işi ciddiye aldığını gösterir. Aldığın cevabı not et.',
        ],
      },
      {
        baslik: 'Hangi bilgi asla girilmez?',
        paragraflar: [
          'Herkese açık bir yapay zekâ aracına yazdığın metin, aracın sunucusuna gider ve bazı araçlar bu metni saklayabilir. Bu yüzden şirketin açık bir izni yoksa aşağıdakileri yapıştırma:',
        ],
        tablo: {
          sutunlar: ['Bilgi türü', 'Örnek'],
          satirlar: [
            [
              'Kişisel veri',
              'Müşteri adları, telefonlar, e-posta adresleri, çalışan bilgileri, CV\'ler',
            ],
            ['Ticari sır', 'Fiyat listeleri, maliyetler, satış rakamları, yeni ürün planları'],
            [
              'Sözleşme ve yazışma',
              'Tedarikçi sözleşmeleri, müşteriyle yazışmalar, hukuki belgeler',
            ],
            [
              'Kod ve sistem bilgisi',
              'Şirketin kaynak kodu, sunucu adresleri, şifreler, erişim anahtarları',
            ],
          ],
        },
        uyari: 'Kişisel veriler Türkiye\'de 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında korunuyor. Bir müşterinin bilgisini izinsiz bir yere aktarmak, iyi niyetle yapılsa bile şirketi zor durumda bırakabilir.',
      },
      {
        baslik: 'Bilgiyi soyutla',
        karsilastirma: {
          kotuBaslik: 'Yapıştırma',
          iyiBaslik: 'Böyle sor',
          kotu: [
            'Ahmet Yılmaz\'ın 12 Mart siparişi gecikti, ona özür e-postası yaz.',
            'Şu müşteri listesindeki telefonları düzenle.',
            'Bu sözleşmenin tamamını özetle.',
          ],
          iyi: [
            'Bir müşterinin siparişi üç gün gecikti, kısa ve kibar bir özür e-postası taslağı yaz.',
            'Telefon numaralarını tek biçime getiren bir Excel formülü nasıl yazılır?',
            'Tedarik sözleşmelerinde genellikle hangi başlıklar bulunur?',
          ],
        },
        paragraflar: [
          'Yardım istediğinde gerçek adları ve ayrıntıları çıkar, soruyu genel hâle getir. Adı ve ayrıntıyı sonra kendin eklersin; böylece araçtan yardım alırken şirketin bilgisi şirkette kalır.',
        ],
      },
      {
        baslik: 'Yapay zekânın işe yaradığı yerler',
        liste: [
          'Öğrenmek: toplantıda geçen bir terimi, bir Excel formülünü ya da bir sektör kavramını anlamak.',
          'Taslak çıkarmak: bir e-postanın, sunum akışının ya da rapor başlıklarının ilk hâli.',
          'Düzeltmek: kendi yazdığın bir metnin dilini ve yazım hatalarını kontrol etmek.',
          'Fikir toplamak: bir sosyal medya içeriği ya da etkinlik için seçenek listesi çıkarmak.',
        ],
      },
      {
        paragraflar: [
          'Her durumda ortak kural: çıkan sonucu sen kontrol edersin ve sen teslim edersin. Yapay zekâ araçları kendinden emin bir dille yanlış bilgi üretebiliyor. Bir rakamı, bir mevzuat maddesini ya da bir tarihi asıl kaynağından doğrulamadan kullanma.',
        ],
      },
      {
        baslik: 'Kullandığını söyle',
        paragraflar: [
          'Bir işin önemli bir kısmında yapay zekâdan yardım aldıysan bunu sorumluna söylemek iyi bir alışkanlık. "Rakip analizinin ilk taslağını yapay zekâ ile çıkardım, rakamları şirketlerin kendi sitelerinden tek tek kontrol ettim" gibi bir cümle hem dürüst hem de nasıl çalıştığını gösteriyor. Bir hata sonradan ortaya çıkarsa bunu önceden söylemiş olmak güveni korur.',
        ],
      },
      {
        baslik: 'Staj defteri ve staj raporu',
        paragraflar: [
          'Zorunlu stajda doldurduğun defter ya da rapor, okulun stajı değerlendirdiği belge. İçinde senin işyerinde ne gördüğün, ne yaptığın ve ne öğrendiğin olmalı. Yapay zekâ bunu bilemez; ancak genel ve her işyerine uyan cümleler üretebilir. Değerlendirmeyi yapan öğretim üyeleri bu tür metinleri çoğu zaman fark ediyor.',
          'Günlük notlarını kendin tut ve defteri bu notlardan yaz; nasıl doldurulacağını [staj defteri nasıl doldurulur](/rehber/staj-defteri-nasil-doldurulur) yazısında anlattık. Yazdığın metnin yazım hatalarını bir araçla düzeltmenin serbest olup olmadığı okuldan okula değişebilir; kendi staj yönergene bak, emin değilsen staj komisyonuna ya da danışman hocana sor.',
        ],
      },
      {
        kontrol: {
          baslik: 'Akılda kalsın',
          maddeler: [
            'Şirketin kuralını ve onaylı aracını öğrendim.',
            'Kişisel veri ve şirket sırrı girmiyorum.',
            'Ürettiğini kaynağından kontrol ediyorum.',
            'Önemli işlerde kullandığımı söylüyorum.',
            'Staj defterimi kendi notlarımdan yazıyorum.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Stajda ChatGPT gibi araçları kullanabilir miyim?',
        cevap: 'Şirketin kuralına bağlı. İlk hafta sorumluna hangi aracın onaylı olduğunu ve hangi bilgileri girmemen gerektiğini sor. Kural olmasa bile kişisel veri ve şirket sırrı girme.',
      },
      {
        soru: 'Kendi telefonumdaki uygulamayla şirket işi yapabilir miyim?',
        cevap: 'Şirket izin vermediyse hayır. Kişisel hesaplar şirketin denetiminde değil; girdiğin bilgi orada kalabilir.',
      },
      {
        soru: 'Staj defterimi yapay zekâya yazdırabilir miyim?',
        cevap: 'Önerilmez. Defter senin işyerinde gördüğünün kaydı ve okulun değerlendirdiği belge. Kendi notlarından yaz; araç kullanımıyla ilgili kural için okulunun staj yönergesine bak.',
      },
      {
        soru: 'CV\'me yapay zekâ kullandığımı yazmalı mıyım?',
        cevap: 'Araç adı yazmak yerine onunla ne yaptığını yaz: "Haftalık satış raporunun hazırlanma süresini yarıya indiren bir şablon kurdum" gibi.',
      },
    ],
    dayanak: 'Kişisel verilerle ilgili kısım 6698 sayılı Kişisel Verilerin Korunması Kanunu çerçevesinde genel bilgi veriyor; resmî kaynak ve şirketinin kendi politikası önce gelir. Staj defteri için kendi okulunun staj yönergesi geçerli.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Stajda iş yeri iletişimi',
      yol: '/rehber/stajda-is-yeri-iletisimi',
      aciklama: 'E-posta, mesaj ve toplantıda nasıl iletişim kurulur.',
    },
  }),
  metinRehberi({
    slug: 'stajda-is-yeri-iletisimi',
    guncelleme: '2026-12-16',
    baslik: 'Stajda iş yeri iletişimi: e-posta, mesaj ve toplantı',
    seoBaslik: 'Stajyer olarak iş yerinde nasıl iletişim kurulur? E-posta, mesaj ve toplantı',
    ozet: 'Stajda e-posta mı mesaj mı yazılır, toplantıda ne yapılır, biten ve geciken iş nasıl haber verilir; örnek cümlelerle.',
    konu: 'staj',
    etiketler: ['iletişim', 'e-posta', 'toplantı', 'stajyer', 'iş yeri'],
    aciklama: 'Stajda e-posta mı mesaj mı yazılır, toplantıda ne yapılır, iş bitince nasıl haber verilir, geciken işi nasıl söylersin. Örnek cümlelerle.',
    hizliCevap: 'Acil ve kısa şeyler için şirketin mesajlaşma aracını, kayıt kalması gereken şeyler için e-postayı kullan. Her mesajda ne istediğini ilk cümlede söyle. Toplantıya not alarak gir, bitince sana düşen işi yazılı teyit et. Bir işi yetiştiremeyeceksen son günü beklemeden haber ver.',
    bloklar: [
      {
        paragraflar: [
          'Okulda iletişim çoğunlukla sınıf arkadaşlarınla ve hocalarınla, alışık olduğun bir dille oluyor. Stajda ise aynı gün içinde müdürüne, başka bir birimdeki çalışana ve belki bir müşteriye yazıyorsun. Teknik bilgi kadar, bu iletişimi nasıl kurduğun da stajın sonunda hakkında söylenecek sözü belirliyor. İyi haber şu: bunun kuralları öğrenilebilir ve çoğu birkaç alışkanlıktan ibaret.',
        ],
      },
      {
        baslik: 'Hangi kanal ne zaman?',
        tablo: {
          sutunlar: ['Durum', 'Kanal', 'Neden'],
          satirlar: [
            [
              'Hızlı bir soru, kısa bir haber',
              'Şirketin mesajlaşma aracı',
              'Hızlı cevap alırsın, kimseyi uzun metinle yormazsın.',
            ],
            [
              'Bir kararın, teslimin, onayın kaydı',
              'E-posta',
              'Sonra dönüp bakılabilir, başkalarına iletilebilir.',
            ],
            [
              'Şirket dışından biriyle yazışma',
              'E-posta, sorumlunun onayıyla',
              'Şirket adına konuştuğun için resmî kanal gerekir.',
            ],
            [
              'Karışık bir konu',
              'Kısa görüşme ya da toplantı',
              'Beş dakikalık konuşma, on mesajlık yazışmadan hızlıdır.',
            ],
            [
              'Hastalık, acil izin',
              'Önce sorumluna doğrudan mesaj ya da telefon, sonra e-posta',
              'Önce haber verilmesi, sonra kaydın kalması gerekir.',
            ],
          ],
        },
        uyari: 'Şirket dışından birine yazmadan önce sorumluna sor. Stajyer olarak bir müşteriye ya da tedarikçiye şirket adına söz vermek istemezsin.',
      },
      {
        baslik: 'İyi bir iş e-postası',
        liste: [
          'Konu satırı ne olduğunu söylesin: "Merhaba" yerine "Mart müşteri listesi: iki satırda eksik bilgi".',
          'İlk cümle isteği taşısın; hikâyeyi sonra anlat.',
          'Kısa paragraflar kullan; üç dört cümleden uzun paragraf okunmaz.',
          'Ek varsa söyle ve eki eklediğini göndermeden önce kontrol et.',
          'Hitap ve kapanış sade olsun: "Merhaba Ayşe Hanım" ve "İyi çalışmalar" çoğu iş yerinde yeterli.',
        ],
      },
      {
        paragraflar: [
          'Örnek: "Merhaba Ayşe Hanım, Mart listesini güncelledim, iki müşterinin vergi numarası eksik olduğu için tamamlayamadım. Bu bilgiyi kimden isteyebilirim? Güncel liste ekte, eksik satırlar sarı ile işaretli. İyi çalışmalar, Deniz"',
          'Şirket dışına yazacağın e-postanın temel kuralları başvuru e-postasından çok farklı değil; onu [staj başvuru e-postası](/rehber/staj-basvuru-epostasi) yazısında anlattık.',
        ],
      },
      {
        baslik: 'Mesajlaşmada dikkat edilecekler',
        karsilastirma: {
          kotuBaslik: 'Böyle değil',
          iyiBaslik: 'Böyle',
          kotu: [
            'Merhaba (ve cevap gelene kadar beklemek)',
            'Gece 23.00\'te acil olmayan bir soru',
            'Herkesi ilgilendirmeyen soruyu ekip grubuna yazmak',
          ],
          iyi: [
            'Merhaba, rakip tablosundaki fiyat sütunu KDV dahil mi olmalı?',
            'Acil değil, yarın bakabilirsiniz: rapor şablonunu nereden bulabilirim?',
            'Soruyu yalnız ilgili kişiye yazmak',
          ],
        },
      },
      {
        paragraflar: [
          'Emoji ve kısaltma kullanımını ekibe göre ayarla. İlk haftalarda ekibin nasıl yazdığını izle, ona uy.',
        ],
      },
      {
        baslik: 'Toplantıda stajyer ne yapar?',
        paragraflar: [
          'İlk toplantılarda çok konuşman beklenmiyor. Ama sessiz oturmak da tek seçenek değil.',
        ],
        sirali: [
          'Öncesinde gündemi oku. Gündem yoksa sorumluna "Bu toplantıda benden beklenen bir şey var mı?" diye sor.',
          'Not al: kim neyi, ne zamana kadar yapacak; özellikle sana düşen işleri yaz.',
          'Anlamadığını sonra sor. Toplantıyı bölmek yerine terimleri ve soruları not et, toplantıdan sonra sorumluna sor.',
          'Söz alacaksan kısa tut; bir katkın varsa bir iki cümleyle söyle.',
          'Bitince teyit et: "Toplantıdan anladığım: tedarikçi listesini cuma gününe kadar güncelleyeceğim. Doğru mu?"',
        ],
      },
      {
        paragraflar: [
          'Toplantı çevrim içiyse kameranı açık tut, konuşmadığında mikrofonunu kapat. Uzaktan çalışmanın diğer ayrıntılarını [uzaktan staj](/rehber/uzaktan-staj-kabul-edilir-mi) yazısında bulabilirsin.',
        ],
      },
      {
        baslik: 'İş bitince ve iş gecikince',
        paragraflar: [
          'Stajyerlerin en sık yaptığı iletişim hatası, bitirdiği işi haber vermemek ve geciken işi saklamak.',
          'İş bittiğinde ne yaptığını, nerede olduğunu ve açık kalan bir şey varsa onu yaz: "Rakip fiyat tablosu tamamlandı, paylaşılan klasörde Rakipler_Mart adıyla duruyor. İki firmanın fiyatı sitelerinde yoktu, o satırlar boş."',
          'İş gecikecekse bunu son gün değil, fark ettiğin gün söyle; ne kadar gecikeceğini ve nedenini ekle, mümkünse bir seçenek sun: "Sunum için gereken satış verisi bana henüz ulaşmadı. Bu hafta içinde gelirse cuma teslim edebilirim. Gelmezse elimdeki verilerle bir ilk taslak hazırlayayım mı?"',
          'Bu iki alışkanlık, sorumlunun seni takip etmek zorunda kalmamasını sağlar. Stajın sonunda referans isterken en çok hatırlanan da bu oluyor; referansı nasıl isteyeceğini [referans nasıl istenir](/rehber/referans-nasil-istenir) yazısında anlattık.',
        ],
      },
      {
        baslik: 'Hata yaptığında',
        paragraflar: [
          'Herkes hata yapar; stajyerden de hata yapması beklenir. Önemli olan nasıl söylediğin: hatayı fark ettiğinde hemen sorumluna söyle, ne olduğunu ve ne yaptığını kısaca anlat, uzun özür yerine çözümü öne çıkar.',
          'Örnek: "Gönderdiğim tabloda iki satırı yanlış sütuna yazmışım. Düzelttim ve yeni sürümü aynı klasöre koydum. Eski dosyayı kullanan biri varsa haber vermem gerekir mi?"',
        ],
      },
      {
        kontrol: {
          baslik: 'Kısa kontrol listesi',
          maddeler: [
            'Ne istediğimi ilk cümlede söylüyorum.',
            'Kayıt gereken işleri e-postayla yazıyorum.',
            'Şirket dışına sorumlumun onayıyla yazıyorum.',
            'Toplantıdan sonra bana düşen işi teyit ediyorum.',
            'Biten ve geciken işi zamanında haber veriyorum.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Stajda e-posta mı mesaj mı kullanmalıyım?',
        cevap: 'Kısa ve acil konular için şirketin mesajlaşma aracını, kayıt kalması gereken karar, teslim ve onaylar için e-postayı kullan.',
      },
      {
        soru: 'Stajyer olarak toplantıda konuşmalı mıyım?',
        cevap: 'İlk toplantılarda çok konuşman beklenmiyor. Not al, sana düşen işi toplantıdan sonra yazılı teyit et; bir katkın varsa kısa tut.',
      },
      {
        soru: 'İşimi yetiştiremeyeceğimi nasıl söylerim?',
        cevap: 'Son günü beklemeden, fark ettiğin gün söyle. Ne kadar gecikeceğini ve nedenini yaz, mümkünse bir ara çözüm öner.',
      },
    ],
    dayanak: 'Bu yazı iş yerindeki iletişim pratiğini özetliyor; düzenleyen bir mevzuat yok. Şirket dışıyla yazışma ve bilgi paylaşımında işyerinin kendi kuralları önce gelir.',
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Stajın ilk haftası',
      yol: '/rehber/stajin-ilk-haftasi',
      aciklama: 'İlk gün ve ilk haftada netleştirmen gerekenler.',
    },
  }),
  metinRehberi({
    slug: 'kis-staji',
    guncelleme: '2026-12-28',
    baslik: 'Kış stajı: yarıyıl tatilinde staj yapılır mı?',
    seoBaslik: 'Kış stajı nasıl yapılır? Yarıyıl tatilinde zorunlu staj ve gün hesabı',
    ozet: 'Yarıyıl tatilinde staj yapmanın kuralları, tatilin kaç iş gününe denk geldiği, stajın bölünüp bölünemeyeceği ve ne zaman başvurulacağı.',
    konu: 'staj',
    etiketler: ['kış stajı', 'yarıyıl tatili', 'zorunlu staj', 'staj süresi', 'staj yönergesi'],
    aciklama: 'Yarıyıl tatilinde zorunlu staj yapılabilir mi, tatil kaç iş günü sürüyor, staj parçalara bölünebilir mi, bütünleme ve ders kaydıyla çakışırsa ne olur.',
    hizliCevap: 'Evet, yapılabilir: yönetmelik stajın yarıyıl ya da yaz tatilinde yapılmasını esas alıyor. Ama yarıyıl tatili çoğu üniversitede iki üç hafta sürüyor ve en az 20 iş günlük bir zorunlu staj buna sığmıyor. Kış stajına karar vermeden önce bölüm yönergende stajın bölünüp bölünemeyeceğine, en kısa parçanın kaç gün olduğuna ve bütünleme haftasının kullanılıp kullanılamayacağına bak. İşyerini de en az üç hafta önceden bul.',
    bloklar: [
      {
        paragraflar: [
          'Staj denince çoğu öğrencinin aklına yaz gelir. Yaz stajında rekabet yüksek: aynı haftalarda çok sayıda öğrenci aynı işyerlerine yazıyor. Kışın aday az, işyerleri daha rahat cevap veriyor. Karşılığında süre kısa ve sınav takvimi sıkışık. Kış stajını işe yarar kılan şey, bu iki tarafı baştan hesaplamak.',
        ],
      },
      {
        baslik: 'Kural ne diyor?',
        paragraflar: [
          'Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği\'nin 13. maddesi stajların "yarıyıl veya yaz tatiline rastlayan aylarda" yapılmasını esas alıyor ve sürenin 20 iş gününden az olamayacağını söylüyor. Yani kış stajı kurala aykırı değil.',
          'Yönetmelik bir çerçeve çiziyor; asıl kuralları üniversiten ve bölümün belirliyor. Hangi sınıftan itibaren staj yapılabileceği, stajın bölünüp bölünemeyeceği ve hangi haftaların kullanılabileceği bölüm yönergesinde yazıyor. Yönergeni bulamıyorsan [okulun staj birimiyle nasıl çalışılır](/rehber/universite-staj-birimi) yazısına bak.',
        ],
      },
      {
        baslik: 'Yarıyıl tatili kaç iş günü?',
        paragraflar: [
          'Aşağıdaki iki örnek 2026-2027 akademik takviminden. Sınavların bittiği hafta ile bahar derslerinin başladığı hafta arasındaki iş günleri sayıldı.',
        ],
        tablo: {
          sutunlar: ['Üniversite', 'Takvim', 'Stajın sığacağı süre'],
          satirlar: [
            [
              'Atatürk Üniversitesi',
              'Bütünleme 18-24 Ocak, bahar dersleri 8 Şubat 2027',
              '25 Ocak-5 Şubat: 10 iş günü. Bütünlemen yoksa ve okul izin veriyorsa 18 Ocak\'tan itibaren 15 iş günü.',
            ],
            [
              'İzmir Yüksek Teknoloji Enstitüsü',
              'Finaller 11-22 Ocak, bahar dersleri 15 Şubat 2027',
              '25 Ocak-12 Şubat: 15 iş günü.',
            ],
          ],
        },
        uyari: 'Bu tarihler örnek. Kendi üniversitenin akademik takvimine bak; aynı üniversitede tıp, diş hekimliği ya da hazırlık programlarının takvimi farklı olabiliyor.',
      },
      {
        paragraflar: [
          'İki örnekte de tatil 20 iş gününe yetmiyor. Bu yüzden kış stajının kaderini çoğu zaman tek bir soru belirliyor: Bölümün stajı parçalara bölmene izin veriyor mu?',
        ],
      },
      {
        baslik: 'Staj bölünebilir mi?',
        paragraflar: [
          'Cevap okuldan okula, hatta aynı fakültede bölümden bölüme değişiyor. Üç gerçek örnek:',
        ],
        liste: [
          'Marmara Üniversitesi Fen Fakültesi: 20 günlük stajın "bir seferde ve aynı iş yerinde" tamamlanması gerekiyor. Burada kış stajı ancak tatil 20 iş günü sürerse mümkün.',
          'İstanbul Gedik Üniversitesi Elektrik-Elektronik Mühendisliği: staj, 4. yarıyıldan sonra 15 günden az olmayan parçalar halinde farklı zamanlarda yapılabiliyor.',
          'Aynı fakültede Metalurji ve Malzeme Mühendisliği: staj art arda ya da farklı zamanlarda bölünerek yapılabiliyor.',
        ],
      },
      {
        paragraflar: [
          'Yönergende bölmekle ilgili bir cümle yoksa varsayımla hareket etme. Staj komisyonuna e-postayla sor: "Zorunlu stajımın 10 iş gününü yarıyıl tatilinde, kalanını yaz tatilinde aynı işyerinde yapabilir miyim?" Gelen cevabı sakla; staj sonunda gün sayısı tartışılırsa dayanağın o olur.',
        ],
      },
      {
        baslik: 'Kış stajı kimin için mantıklı?',
        liste: [
          'Bölümü stajı bölmeye izin veren öğrenci: ilk parçayı kışın yapar, yazın daha kısa bir staj kalır ya da yazı ikinci bir staja ayırır.',
          'İsteğe bağlı staj yapmak isteyen: zorunlu gün sayısı derdi yok, iki üç hafta bir işyerini tanımak için yeterli. Farkları [gönüllü staj](/rehber/gonullu-staj-rehberi) yazısında anlattık.',
          'Derslerini bitirmiş son sınıf öğrencisi: bazı yönergeler dersi kalmayan öğrencinin dönem içinde de staj yapmasına izin veriyor. Kırıkkale Üniversitesi yönergesi bunu ders almamak şartıyla ve birim yönetim kurulu kararıyla mümkün kılıyor.',
          'Başka şehirde ailesinin yanında tatil geçirecek öğrenci: memleketindeki bir işyerinde kısa staj, kirayla uğraşmadan deneyim demek.',
        ],
      },
      {
        baslik: 'Kış stajı için zaman çizelgesi',
        sirali: [
          'Aralık başı: yönergeyi oku, bölmeyle ilgili kuralı netleştir, gerekirse komisyona yazılı sor.',
          'Aralık ortası: işyeri ara. Büyük şirketlerin programlı stajları kışın genelde açılmıyor; küçük ve orta ölçekli işyerlerine doğrudan yaz. Nasıl yazılacağı [ilan açmayan şirkete nasıl yazılır](/rehber/ilan-acmayan-sirkete-nasil-yazilir) yazısında.',
          'Ocak başı: staj formunu işyerine imzalatıp okula teslim et. İmza, kaşe ve sigorta girişi birkaç hafta sürebiliyor; final haftasına bırakma.',
          'Final haftası: bütünlemeye kalma ihtimalini hesaba kat. Başlangıç tarihini buna göre işyeriyle konuş.',
          'Staj boyunca: her gün kısa not tut, defteri bu notlardan doldur. Ayrıntılar [staj defteri nasıl doldurulur](/rehber/staj-defteri-nasil-doldurulur) yazısında.',
        ],
      },
      {
        baslik: 'Bütünleme ve ders kaydıyla çakışırsa',
        paragraflar: [
          'Bütünleme sınavı bir staj gününe denk gelirse o gün stajda sayılmaz; çoğu yönerge stajın sınav olan günlerde yapılmasını zaten yasaklıyor. Devamsızlık kuralları da sıkı: Marmara Fen yönergesinde üç gün üst üste devamsızlık stajın sona ermesine yol açıyor. Bu yüzden bütünlemen varsa stajı bütünleme bittikten sonra başlat.',
          'Bahar dönemi ders kaydı genellikle derslerin başlamasından birkaç gün önce yapılıyor. Stajın son haftasına denk geliyorsa, kayıt için gereken saati ve danışman onayını önceden planla, işyerine de haber ver. İzin kuralları için [stajda izin ve devamsızlık](/rehber/stajda-izin-ve-devamsizlik) yazısına bakabilirsin.',
        ],
      },
      {
        kontrol: {
          baslik: 'Kış stajından önce kontrol',
          maddeler: [
            'Yönergemde yarıyıl tatilinde staj yapılabildiğini gördüm.',
            'Stajın bölünüp bölünemeyeceğini ve en kısa parçayı biliyorum.',
            'Akademik takvime göre kaç iş günüm olduğunu saydım.',
            'Bütünleme ihtimalini başlangıç tarihine kattım.',
            'Staj formunu en az üç hafta önceden teslim ettim.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Yarıyıl tatilinde zorunlu staj yapılır mı?',
        cevap: 'Yönetmelik stajın yarıyıl ya da yaz tatilinde yapılmasını esas alıyor, yani mümkün. Ama tatil çoğu üniversitede 20 iş gününden kısa; stajı bölmeye izin verilip verilmediğini bölüm yönergenden kontrol etmen gerekiyor.',
      },
      {
        soru: 'Kış stajı kaç gün olmalı?',
        cevap: 'Zorunlu stajın toplamı en az 20 iş günü. Kışın yapacağın parçanın en az kaç gün olabileceğini bölüm yönergesi belirliyor; örneğin bir yönerge parçaların 15 günden az olmamasını istiyor.',
      },
      {
        soru: 'Bütünlemem varsa staja başlayabilir miyim?',
        cevap: 'Sınav günleri stajda sayılmıyor ve devamsızlık stajını riske atıyor. Bütünleme bittikten sonra başlamak en güvenlisi.',
      },
      {
        soru: 'Kış stajında sigorta nasıl yapılıyor?',
        cevap: 'Zorunlu stajda süreç yazınkiyle aynı: formu okula teslim edersin, sigorta girişini okul yapar. Ayrıntılar staj sigortasını kim yapar yazısında.',
      },
    ],
    kaynaklar: [
      {
        etiket: 'Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği, m.13',
        adres: 'https://www.resmigazete.gov.tr/eskiler/2021/06/20210617-2.htm',
        kurum: 'Resmî Gazete',
        tur: 'belge',
        destekledigi: 'Stajın yarıyıl veya yaz tatilinde yapılmasının esas olduğu ve en az 20 iş günü sürdüğü.',
      },
      {
        etiket: 'Atatürk Üniversitesi 2026-2027 Akademik Takvimi',
        adres: 'https://atauni.edu.tr/ogrenci-isleri-daire-baskanligi/wp-content/uploads/sites/18/2026/06/Akademik-Takvim_2026_2027.pdf',
        kurum: 'Atatürk Üniversitesi',
        tur: 'belge',
        destekledigi: 'Bütünleme sınavlarının 18-24 Ocak, bahar derslerinin 8 Şubat 2027\'de olduğu.',
      },
      {
        etiket: 'İYTE 2026-2027 Akademik Takvimi',
        adres: 'https://ogrenciisleri.iyte.edu.tr/wp-content/uploads/sites/99/2026/03/2026-2027-Akademik-Takvim.pdf',
        kurum: 'İzmir Yüksek Teknoloji Enstitüsü',
        tur: 'belge',
        destekledigi: 'Yarıyıl sonu sınavlarının 11-22 Ocak, bahar derslerinin 15 Şubat 2027\'de başladığı.',
      },
      {
        etiket: 'Marmara Üniversitesi Fen Fakültesi Staj Yönergesi (2024)',
        adres: 'https://marmara.edu.tr/dosya/oidb/Mevzuat/Fen%20Fakultesi%20Staj%20Yonergesi%20(1).pdf',
        kurum: 'Marmara Üniversitesi',
        tur: 'belge',
        destekledigi: 'Stajın bir seferde ve aynı işyerinde tamamlanması (m.6/4) ve üç gün üst üste devamsızlığın stajı sonlandırması (m.8/4).',
      },
      {
        etiket: 'İstanbul Gedik Üniversitesi Mühendislik Fakültesi Staj Yönergesi',
        adres: 'https://www.gedik.edu.tr/wp-content/uploads/2025/05/muhendislik-fakultesi-staj-yonergesi.pdf',
        kurum: 'İstanbul Gedik Üniversitesi',
        tur: 'belge',
        destekledigi: 'Elektrik-Elektronik bölümünde stajın 15 günden az olmayan parçalarla, Metalurji bölümünde bölünerek yapılabilmesi (EK.2 m.2.2, EK.7).',
      },
      {
        etiket: 'Kırıkkale Üniversitesi Staj ve Zorunlu Uygulamalı Eğitim Yönergesi (2022)',
        adres: 'https://panel.kku.edu.tr/Content/adalet/6-K%C4%B1r%C4%B1kkale%20%C3%9Cniversitesi%20Staj%20ve%20Zorunlu%20Uygulamal%C4%B1%20E%C4%9Fitim%20Y%C3%B6nergesi-2022.pdf',
        kurum: 'Kırıkkale Üniversitesi',
        tur: 'belge',
        destekledigi: 'Dersi kalmayan öğrencinin birim yönetim kurulu kararıyla dönem içinde staj yapabilmesi (m.7/2).',
      },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Zorunlu staj rehberi',
      yol: '/rehber/zorunlu-staj-rehberi',
      aciklama: 'Okulun kurallarından teslime kadar zorunlu stajın adımları.',
    },
  }),
  metinRehberi({
    slug: 'staj-kabul-edilmezse',
    guncelleme: '2026-12-28',
    baslik: 'Stajım kabul edilmedi: eksik gün, ret ve itiraz',
    seoBaslik: 'Staj kabul edilmezse ne olur? Eksik gün, staj reddi ve itiraz süresi',
    ozet: 'Staj komisyonu stajını ya da bazı günlerini kabul etmezse ne olur, en sık ret sebepleri, düzeltme süresi, itiraz ve yeniden staj.',
    konu: 'staj',
    etiketler: ['staj reddi', 'eksik gün', 'itiraz', 'staj komisyonu', 'zorunlu staj'],
    aciklama: 'Staj komisyonu stajını ya da bazı günlerini kabul etmezse ne yapmalısın: en sık ret sebepleri, düzeltme süresi, itiraz dilekçesi ve yeniden staj.',
    hizliCevap: 'Önce gerekçeyi yazılı öğren. Eksik imza, kaşe ya da belge gibi düzeltilebilir bir sebepse çoğu yönerge düzeltme için süre veriyor; bu süreyi kaçırma. Kararın yanlış olduğunu düşünüyorsan itiraz süresi kısa: örneğin Kırıkkale Üniversitesi ve Konya Teknik Üniversitesi Makine Mühendisliği yönergelerinde 5 iş günü. Kabul edilmeyen günler ya da başarısız sayılan staj yeniden yapılıyor.',
    bloklar: [
      {
        paragraflar: [
          'Staj bitti, defter teslim edildi, sonra listede adının yanında "kabul edilmedi" ya da beklediğinden az bir gün sayısı çıktı. Bu durum öğrencilerin düşündüğünden sık yaşanıyor ve çoğu zaman sebebi stajın kendisi değil, belgeler. İyi haber: sebebi erken öğrenip doğru adımı atarsan kaybı çoğu zaman küçültebilirsin.',
        ],
      },
      {
        baslik: 'Sonuç nasıl açıklanıyor?',
        paragraflar: [
          'Yönetmeliğe göre komisyon, işyerinin değerlendirme formuna ve senin staj dosyana bakarak stajı başarılı ya da başarısız sayıyor; başarısız sayılan öğrenci yeniden staj yapıyor. Okullar bunu farklı biçimlerde uyguluyor:',
          'Gedik Üniversitesi Mühendislik Fakültesi kabul edilen gün sayısını ilan ediyor ve kabul edilmeyen günlerin tekrar edilmesini istiyor. Kırıkkale Üniversitesi stajı 100 puan üzerinden değerlendirip harf notuna çeviriyor. Marmara Fen Fakültesi\'nde toplam puan 50 ve üzeriyse "yeterli" notu veriliyor. Kendi okulunun hangi yolu izlediğini yönergenin değerlendirme maddesinden öğrenebilirsin.',
        ],
      },
      {
        baslik: 'En sık ret sebepleri',
        tablo: {
          sutunlar: ['Sebep', 'Ne yapılır'],
          satirlar: [
            [
              'Defter ya da rapor zamanında teslim edilmedi',
              'Teslim tarihini staja başlamadan öğren. Konya Teknik Makine yönergesinde zamanında teslim edilmeyen evrak değerlendirmeye alınmıyor.',
            ],
            [
              'İmza, kaşe ya da değerlendirme formu eksik',
              'Düzeltme süresi isteyip işyerine geri dön. Konya Teknik\'te 15 gün, Marmara Fen\'de bir ay düzeltme süresi var.',
            ],
            [
              'Devamsızlık ve eksik gün',
              'Mazeretli de olsa gidilmeyen günler stajdan düşebiliyor. Kırıkkale\'de mazeretli günlerin telafisi stajın yüzde 20\'sini geçemiyor.',
            ],
            [
              'Yapılan iş bölümle ilgisiz bulundu',
              'Staja başlamadan işyerini ve görevini komisyona onaylat.',
            ],
            [
              'Mülakata gelinmedi',
              'Kırıkkale yönergesinde çağrıldığı halde mülakata gelmeyen öğrencinin stajı reddediliyor. Duyuruları takip et.',
            ],
            [
              'Defter genel ve kopya izlenimi veriyor',
              'Her günü o gün yaptığın işle, kendi cümlelerinle yaz. Komisyon defteri mülakatta sana sorabilir.',
            ],
          ],
        },
      },
      {
        paragraflar: [
          'Bölümlere göre hangi işlerin staj olarak kabul edildiğini [bölüm bölüm staj rehberi](/rehber/bolum-bolum-staj-rehberi) yazısında topladık. Mülakata çağrıldıysan [staj sunumu ve staj mülakatı](/rehber/staj-sunumu) yazısı hazırlanmana yardım eder.',
        ],
      },
      {
        baslik: 'Karar gelince ilk iki gün',
        sirali: [
          'Gerekçeyi yazılı iste. Bölüm sekreterliğine ya da staj komisyonuna kısa bir e-posta at: hangi günler, hangi sebeple kabul edilmedi?',
          'Yönergende itiraz maddesini bul. Kime yapılacağını ve süresini not et. Süre çoğu zaman sonucun ilan edildiği günden başlıyor, sana e-posta geldiği günden değil.',
          'Belgelerini topla: defterin fotoğrafları, imzalı form, işyeriyle yazışmalar, varsa sigorta giriş belgesi. Teslimden önce defteri fotoğraflamanın neden önemli olduğunu [staj defteri](/rehber/staj-defteri-nasil-doldurulur) yazısında anlattık.',
          'Karar ver: Sorun eksik bir imza ya da belgeyse düzeltme yoluna git. Komisyonun bir bilgiyi yanlış değerlendirdiğini düşünüyorsan itiraz et.',
        ],
      },
      {
        baslik: 'İtiraz dilekçesi nasıl yazılır?',
        paragraflar: [
          'İtiraz bir şikâyet metni değil; komisyona gözden kaçan bir bilgiyi gösterme fırsatı. Kısa tut, tarih ve belge ver, ne istediğini açıkça yaz. Kime yazılacağı okula göre değişiyor: Konya Teknik Makine\'de bölüm başkanlığına 5 iş günü içinde yapılıyor ve bölüm kurulu 7 gün içinde karar veriyor; Gedik Mühendislik\'te itirazı fakülte yönetim kurulu karara bağlıyor.',
        ],
        karsilastirma: {
          kotuBaslik: 'Zayıf itiraz',
          iyiBaslik: 'Güçlü itiraz',
          kotu: [
            'Stajımın kabul edilmemesi haksızlıktır, tekrar değerlendirilmesini istiyorum.',
            'Ben her gün gittim, işyeri de memnundu.',
            '(Belge eklemeden, süre geçtikten sonra yazmak.)',
          ],
          iyi: [
            '8-12 Temmuz tarihli beş günün imzasız olduğu gerekçesiyle kabul edilmediğini öğrendim.',
            'Bu günlere ait imzalı sayfaların fotoğrafları ve işyeri sorumlusunun yazısı ektedir.',
            'Söz konusu beş günün staj sürem içinde sayılmasını arz ederim.',
          ],
        },
      },
      {
        baslik: 'Yeniden staj gerekiyorsa',
        liste: [
          'Tamamı mı, eksik günler mi? Gün sayısıyla değerlendiren okullarda yalnız kabul edilmeyen günleri tamamlamak yetebiliyor. Puanla değerlendirenlerde başarısız staj baştan yapılıyor.',
          'Aynı işyeri olur mu? Çoğu okulda olabiliyor, ama yeni bir staj formu ve yeni sigorta girişi gerekiyor.',
          'Ne zaman? Bölümün izin veriyorsa yarıyıl tatilinde eksik günleri tamamlayabilirsin; seçenekleri [kış stajı](/rehber/kis-staji) yazısında anlattık.',
          'Mezuniyete etkisi: zorunlu staj tamamlanmadan mezun olunamıyor. Zaman daralıyorsa [staj yeri bulamazsan](/rehber/staj-yeri-bulamazsam) yazısındaki seçeneklere bak.',
        ],
      },
      {
        kontrol: {
          baslik: 'Bir dahaki stajda reddi önlemek için',
          maddeler: [
            'Teslim tarihini ve teslim yerini staja başlamadan öğrendim.',
            'İşyerini ve görevimi komisyona önceden onaylattım.',
            'Defterin her sayfasını haftalık imzalattım.',
            'Teslimden önce her sayfanın fotoğrafını çektim.',
            'Devamsızlık kuralını biliyorum ve izinleri yazılı aldım.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Stajım kabul edilmezse mezun olabilir miyim?',
        cevap: 'Zorunlu staj mezuniyet şartı olduğu için tamamlanmadan mezun olunamıyor. Kabul edilmeyen günleri ya da stajı yeniden yapman gerekiyor.',
      },
      {
        soru: 'Staj sonucuna itiraz süresi kaç gün?',
        cevap: 'Okula göre değişiyor. Kırıkkale Üniversitesi ve Konya Teknik Üniversitesi Makine Mühendisliği yönergelerinde sonucun ilanından itibaren 5 iş günü. Kendi yönergenin itiraz maddesine bak.',
      },
      {
        soru: 'Eksik imza yüzünden reddedilen stajı düzeltebilir miyim?',
        cevap: 'Çoğu yönerge düzeltme için süre tanıyor; örneğin Konya Teknik Makine\'de 15 gün, Marmara Fen\'de bir ay. Süre içinde işyerine imzalatıp yeniden teslim et.',
      },
      {
        soru: 'Mazeretli olarak gitmediğim günler sayılır mı?',
        cevap: 'Genellikle sayılmıyor ve telafi edilmesi gerekiyor. Telafinin üst sınırı da var; Kırıkkale\'de stajın yüzde 20\'sini geçemiyor.',
      },
    ],
    kaynaklar: [
      {
        etiket: 'Yükseköğretimde Uygulamalı Eğitimler Çerçeve Yönetmeliği, m.13',
        adres: 'https://www.resmigazete.gov.tr/eskiler/2021/06/20210617-2.htm',
        kurum: 'Resmî Gazete',
        tur: 'belge',
        destekledigi: 'Komisyonun stajı başarılı ya da başarısız saydığı ve başarısız öğrencinin yeniden staj yaptığı (m.13/6).',
      },
      {
        etiket: 'KTÜN Makine Mühendisliği Bölümü Staj Yönergesi (2024 güncelleme)',
        adres: 'https://www.ktun.edu.tr/Dosyalar/1027/files/KT%C3%9CN%20Makina%20M%C3%BChendisli%C4%9Fi%20B%C3%B6l%C3%BCm%C3%BC%20Staj%20Y%C3%B6nergesi%202024%20G%C3%BCncelleme.pdf',
        kurum: 'Konya Teknik Üniversitesi',
        tur: 'belge',
        destekledigi: 'Zamanında teslim edilmeyen evrakın değerlendirilmediği, 15 günlük düzeltme süresi, 5 iş günlük itiraz ve bölüm kurulunun 7 günde karar vermesi (m.16-17).',
      },
      {
        etiket: 'Kırıkkale Üniversitesi Staj ve Zorunlu Uygulamalı Eğitim Yönergesi (2022)',
        adres: 'https://panel.kku.edu.tr/Content/adalet/6-K%C4%B1r%C4%B1kkale%20%C3%9Cniversitesi%20Staj%20ve%20Zorunlu%20Uygulamal%C4%B1%20E%C4%9Fitim%20Y%C3%B6nergesi-2022.pdf',
        kurum: 'Kırıkkale Üniversitesi',
        tur: 'belge',
        destekledigi: '100 puan üzerinden değerlendirme, mülakata gelmeyenin stajının reddi, telafinin yüzde 20 sınırı ve 5 iş günlük itiraz süresi (m.7/7, m.12, m.13).',
      },
      {
        etiket: 'Marmara Üniversitesi Fen Fakültesi Staj Yönergesi (2024)',
        adres: 'https://marmara.edu.tr/dosya/oidb/Mevzuat/Fen%20Fakultesi%20Staj%20Yonergesi%20(1).pdf',
        kurum: 'Marmara Üniversitesi',
        tur: 'belge',
        destekledigi: '50 puan ve üzerinin yeterli sayılması ve bir aylık düzeltme süresi (m.10).',
      },
      {
        etiket: 'İstanbul Gedik Üniversitesi Mühendislik Fakültesi Staj Yönergesi',
        adres: 'https://www.gedik.edu.tr/wp-content/uploads/2025/05/muhendislik-fakultesi-staj-yonergesi.pdf',
        kurum: 'İstanbul Gedik Üniversitesi',
        tur: 'belge',
        destekledigi: 'Kabul edilen gün sayısının ilan edilmesi, kabul edilmeyen sürelerin tekrarı ve itirazı fakülte yönetim kurulunun karara bağlaması (m.4.4, m.5.1).',
      },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj defteri nasıl doldurulur',
      yol: '/rehber/staj-defteri-nasil-doldurulur',
      aciklama: 'Reddi önleyen defter düzeni ve imza takibi.',
    },
  }),
  metinRehberi({
    slug: 'staj-sunumu',
    guncelleme: '2026-12-28',
    baslik: 'Staj sunumu ve staj mülakatı nasıl hazırlanır?',
    seoBaslik: 'Staj sunumu nasıl hazırlanır? Staj değerlendirme mülakatında sorulan sorular',
    ozet: 'Staj sonunda bölümün istediği mülakata ya da sunuma nasıl hazırlanırsın: komisyonun baktığı yerler, slayt akışı ve sık sorulan sorular.',
    konu: 'staj',
    etiketler: ['staj sunumu', 'staj mülakatı', 'staj değerlendirme', 'staj komisyonu', 'staj defteri'],
    aciklama: 'Staj sonunda bölümün istediği değerlendirme mülakatına ya da sunuma hazırlık: komisyonun baktığı yerler, slayt akışı, sık sorulan sorular ve defterle tutarlılık.',
    hizliCevap: 'Birçok bölüm stajı yalnız defterden değil, kısa bir mülakat ya da sunumla da değerlendiriyor. Defterini baştan sona yeniden oku, yaptığın iki üç işi somut örneklerle anlatabilecek hale gel ve yedi sekiz slaytlık bir sunum kur: işyeri, görevin, iki somut iş, derslerle bağı, öğrendiğin ve zorlandığın bir şey. Sorulara defterinde yazandan farklı bir şey söyleme; komisyon ikisini karşılaştırıyor.',
    bloklar: [
      {
        paragraflar: [
          'Staj bitince iş bitmiş gibi geliyor, ama bazı bölümlerde son adım bir öğretim üyesinin karşısına oturmak. Konya Teknik Üniversitesi Makine Mühendisliği defteri, değerlendirme mülakatını yapacak öğretim elemanına teslim ettiriyor. Gedik Üniversitesi Mekatronik\'te komisyon sözlü sunum isteyebiliyor. Kırıkkale Üniversitesi\'nde mülakata çağrılıp gelmeyen öğrencinin stajı reddediliyor. Bu görüşme genellikle kısa, ama stajın kabul edilip edilmeyeceğini etkileyebiliyor.',
        ],
      },
      {
        baslik: 'Komisyon neye bakıyor?',
        liste: [
          'Defterle tutarlılık: anlattığın işler defterde yazanlarla örtüşüyor mu?',
          'Bölümle ilgisi: yaptığın iş bölümünün öğrettikleriyle bağlantılı mı?',
          'Senin payın: ekibin yaptığıyla senin yaptığını ayırabiliyor musun?',
          'Terimler: kullandığın makineyi, yazılımı, yöntemi ya da mevzuatı doğru adıyla söyleyebiliyor musun?',
          'Gözlem: işyerinin nasıl çalıştığını, iş güvenliğini, kaliteyi, iş akışını fark etmiş misin?',
        ],
      },
      {
        baslik: 'Sunumun akışı',
        paragraflar: [
          'Sana verilen süreyi önceden sor. Bilmiyorsan on dakikalık hazırlan; kısaltmak, uzatmaktan kolaydır.',
        ],
        tablo: {
          sutunlar: ['Slayt', 'İçerik'],
          satirlar: [
            ['1. Başlık', 'Adın, bölümün, işyeri, staj tarihleri ve gün sayısı.'],
            [
              '2. İşyeri',
              'Ne üretiyor ya da hangi hizmeti veriyor, hangi birimlerden oluşuyor, sen hangisindeydin.',
            ],
            ['3. Görevin', 'Sorumlun kimdi, senden ne bekleniyordu.'],
            [
              '4-5. İki somut iş',
              'Her biri için durum, senin yaptığın, sonuç. Varsa bir fotoğraf, şema ya da tablo.',
            ],
            [
              '6. Derslerle bağ',
              'Hangi dersin bilgisi işine yaradı, hangi konuda okulda öğrendiğinden farklı bir uygulama gördün.',
            ],
            ['7. Öğrendiğin ve zorlandığın', 'Bir teknik, bir de iş yapma biçimiyle ilgili ders.'],
            ['8. Kapanış', 'Kısa özet ve sorular.'],
          ],
        },
        uyari: 'İşyerinin fiyatlarını, müşteri adlarını, iç rakamlarını ya da gizli çizimlerini slayta koyma. Bir görsel kullanmak istiyorsan sorumlundan izin al ya da bilgiyi genelleştir.',
      },
      {
        baslik: 'İki somut işi nasıl anlatırsın?',
        paragraflar: [
          'Komisyonun en çok dikkat ettiği yer burası. Genel bir cümle stajı küçültür; somut bir örnek ise hem işi hem de senin katkını gösterir. Aynı yapıyı CV\'de de kullanabilirsin; [CV\'de proje nasıl anlatılır](/rehber/cvde-proje-nasil-anlatilir) yazısında örnekleri var.',
        ],
        karsilastirma: {
          kotuBaslik: 'Zayıf',
          iyiBaslik: 'Güçlü',
          kotu: [
            'Genelde ekibe yardım ettim.',
            'Üretimi gözlemledim.',
            'Excel\'de bazı tablolar hazırladım.',
          ],
          iyi: [
            'İkinci haftadan itibaren hattaki ölçüm formlarını her gün tabloya aktardım.',
            'Tolerans dışı ölçümleri işaretleyen bir kural ekledim; kalite sorumlusu bunu haftalık raporda kullandı.',
            'Bu sırada ölçüm aletlerinin kalibrasyon takvimini öğrendim; defterimin 9. gününde yazdım.',
          ],
        },
      },
      {
        baslik: 'Sık sorulan sorular',
        liste: [
          'İşyeri ne üretiyor ya da hangi hizmeti veriyor, senin birimin bu zincirin neresinde?',
          'Sıradan bir günün nasıl geçiyordu?',
          'Defterinin şu gününde yazdığın işlemi anlatır mısın?',
          'Hangi makineyi, yazılımı ya da standardı kullandın; neden o seçilmişti?',
          'İşyerinde iş güvenliği nasıl sağlanıyordu?',
          'Bir sorun çıktığında ne yapıldı, sen ne gördün?',
          'Okulda öğrendiğin hangi bilgi işine yaradı?',
          'Bir daha yapsan neyi farklı yapardın?',
        ],
      },
      {
        paragraflar: [
          'Bu sorular için ezber cevap hazırlama. Defterini açıp her soruyu kendi stajına göre bir iki cümleyle yanıtlamayı dene; takıldığın yerler hazırlanman gereken yerlerdir. Genel mülakat hazırlığı için [staj mülakatına hazırlık](/rehber/staj-mulakati) yazısına da bakabilirsin.',
        ],
      },
      {
        baslik: 'Bilmediğin bir soru gelirse',
        paragraflar: [
          'Uydurma. "Bu bölümde ben çalışmadım, gözlemlediğim kadarıyla şöyle yapılıyordu" demek, yanlış bir teknik açıklamadan çok daha iyi karşılanıyor. Soruyu anlamadıysan tekrar sor. Bir terimi hatırlayamıyorsan neyi kastettiğini anlat.',
          'Komisyon zaman zaman eleştirel sorular sorar: "Bu iş bir mühendislik stajı için yeterli mi?" gibi. Savunmaya geçmek yerine işin hangi kısmının bölümünle ilgili olduğunu göster ve eksik kaldığını düşündüğün yeri dürüstçe söyle.',
        ],
      },
      {
        baslik: 'İşyerinde staj sonu sunumu',
        paragraflar: [
          'Bazı şirketler stajın son haftasında stajyerden ekibe kısa bir sunum istiyor. Akış aynı, ama dinleyici farklı: ekip neyi bildiğini değil, işine ne kattığını duymak ister. Sunumu bitirirken bir öneri ve bir teşekkürle kapat. Bu sunum, referans ve teklif konuşması için de iyi bir zemin; nasıl devam edeceğini [staj sonu: değerlendirme formu, referans ve teklif](/rehber/staj-sonu-referans-teklif-geri-bildirim) yazısında anlattık.',
        ],
      },
      {
        kontrol: {
          baslik: 'Görüşmeden önceki gün',
          maddeler: [
            'Defterimi baştan sona okudum.',
            'Anlatacağım iki somut işi seçtim.',
            'Sunumda gizli bilgi olmadığını kontrol ettim.',
            'Sık sorulan soruları kendi stajıma göre yanıtladım.',
            'Mülakat yerini, saatini ve bana verilen süreyi biliyorum.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Staj sunumu kaç slayt olmalı?',
        cevap: 'Bölümün bir şablon vermediyse yedi sekiz slayt ve on dakika iyi bir başlangıç. Asıl süre için komisyona ya da staj sorumlusu hocana sor.',
      },
      {
        soru: 'Staj mülakatında ne sorulur?',
        cevap: 'Genellikle işyerinin ne yaptığı, senin görevin, defterde yazdığın işlerin ayrıntısı, kullandığın araçlar, iş güvenliği ve okulda öğrendiklerinin işe yarayıp yaramadığı.',
      },
      {
        soru: 'Staj mülakatına gitmezsem ne olur?',
        cevap: 'Bazı yönergelerde çağrıldığı halde mülakata gelmeyen öğrencinin stajı reddediliyor. Gelemeyeceksen önceden yazılı mazeret bildir.',
      },
      {
        soru: 'Sunumda işyerinin fotoğraflarını kullanabilir miyim?',
        cevap: 'Sorumlundan izin aldıysan ve fotoğrafta gizli bilgi, kişi ya da müşteri bilgisi yoksa kullanabilirsin.',
      },
    ],
    kaynaklar: [
      {
        etiket: 'KTÜN Makine Mühendisliği Bölümü Staj Yönergesi (2024 güncelleme)',
        adres: 'https://www.ktun.edu.tr/Dosyalar/1027/files/KT%C3%9CN%20Makina%20M%C3%BChendisli%C4%9Fi%20B%C3%B6l%C3%BCm%C3%BC%20Staj%20Y%C3%B6nergesi%202024%20G%C3%BCncelleme.pdf',
        kurum: 'Konya Teknik Üniversitesi',
        tur: 'belge',
        destekledigi: 'Defterin değerlendirme mülakatını yapacak öğretim elemanına teslim edilmesi ve stajın mülakat sonunda başarılı ya da başarısız sayılması (m.16-17).',
      },
      {
        etiket: 'İstanbul Gedik Üniversitesi Mühendislik Fakültesi Staj Yönergesi',
        adres: 'https://www.gedik.edu.tr/wp-content/uploads/2025/05/muhendislik-fakultesi-staj-yonergesi.pdf',
        kurum: 'İstanbul Gedik Üniversitesi',
        tur: 'belge',
        destekledigi: 'Mekatronik bölümünde komisyonun sözlü sunum isteyebilmesi (EK.6 m.7.1).',
      },
      {
        etiket: 'Kırıkkale Üniversitesi Staj ve Zorunlu Uygulamalı Eğitim Yönergesi (2022)',
        adres: 'https://panel.kku.edu.tr/Content/adalet/6-K%C4%B1r%C4%B1kkale%20%C3%9Cniversitesi%20Staj%20ve%20Zorunlu%20Uygulamal%C4%B1%20E%C4%9Fitim%20Y%C3%B6nergesi-2022.pdf',
        kurum: 'Kırıkkale Üniversitesi',
        tur: 'belge',
        destekledigi: 'Öğrencinin mülakata çağrılabilmesi ve gelmeyenin stajının reddedilmesi (m.12).',
      },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Stajdan işe geçiş',
      yol: '/rehber/stajdan-ise-gecis',
      aciklama: 'Staj bittikten sonra referans ve iş için atılacak adımlar.',
    },
  }),
  metinRehberi({
    slug: 'staj-yeri-bulamazsam',
    guncelleme: '2026-12-28',
    baslik: 'Zorunlu staj için yer bulamazsan ne olur?',
    seoBaslik: 'Staj yeri bulamıyorum: zorunlu staj yetişmezse mezuniyet uzar mı?',
    ozet: 'Zorunlu staj için yer bulamadığında mezuniyetine etkisi, okulun yardım edebileceği yerler, sırayla denenecek kanallar ve bu dönem yetişmezse seçeneklerin.',
    konu: 'staj',
    etiketler: ['staj yeri', 'zorunlu staj', 'mezuniyet', 'staj komisyonu', 'staj bulma'],
    aciklama: 'Zorunlu staj için yer bulamıyorsan mezuniyetin nasıl etkilenir, okulun ne zaman yer önerebilir, hangi kanalları sırayla denemelisin ve bu dönem yetişmezse ne yaparsın.',
    hizliCevap: 'Zorunlu staj mezuniyet şartı; tamamlanmazsa dersler bitse de diploma alınamıyor. Staj yeri bulma sorumluluğu çoğu yönergede öğrenciye ait, ama bazı okullarda staj komisyonu yer önerebiliyor ya da belirleyebiliyor. Önce komisyona yazılı sor, sonra kariyer merkezini, kamu kurumlarını ve ilan açmayan küçük işyerlerini dene. Bu dönem yetişmezse kış, yaz ya da dersler bittikten sonra staj yapma seçeneklerini yönergende ara.',
    bloklar: [
      {
        paragraflar: [
          'Staj dönemi yaklaştıkça listedeki işyerlerinin çoğundan cevap gelmiyor, gelenler de "bu yıl stajyer almıyoruz" diyor. Bu durumda olan tek öğrenci sen değilsin. Panik yerine sırayla ilerlemek, hem bu dönemi kurtarma şansını artırıyor hem de yetişmezse ne yapacağını önceden bilmeni sağlıyor.',
        ],
      },
      {
        baslik: 'Mezuniyetine etkisi',
        paragraflar: [
          'Zorunlu staj, mezun olmak için başarıyla tamamlanması gereken bir yükümlülük. Marmara Üniversitesi Fen Fakültesi yönergesi zorunlu stajı tam olarak böyle tanımlıyor. Kırıkkale Üniversitesi yönergesi de stajını herhangi bir sebeple tamamlayamayan öğrencinin, mezun olabilmek için eksik stajlarını tamamlaması gerektiğini söylüyor.',
          'Yani staj yetişmezse dersleri bitirsen bile diploman bekler. Bu durumun burs, kredi ya da öğrenci haklarına etkisi her kurumda farklı; bu konuyu ilgili kurumla ayrıca konuş.',
        ],
      },
      {
        baslik: 'Okul yer bulur mu?',
        paragraflar: [
          'Çoğu yönergede ilk sorumluluk öğrencide. Konya Teknik Üniversitesi Makine Mühendisliği yönergesi "staj yeri bulma sorumluluğu öncelikle öğrenciye aittir" diyor. Ama bu, okulun hiç yardım etmediği anlamına gelmiyor: Marmara Fen yönergesine göre staj yerleri staj komisyonu tarafından da önerilebilir ya da belirlenebilir. Kırıkkale yönergesi ise staj komisyonunun görevleri arasında öğrencilerin staj yerlerine dağılımını yapmayı sayıyor.',
          'Bu yüzden ilk adımın, komisyona yazılı olarak durumunu anlatmak olsun: kaç yere başvurduğunu, hangi tarihlerde staj yapabileceğini ve kurumlarla bir anlaşmaları olup olmadığını sor. Kimi arayacağını bilmiyorsan [okulun staj birimiyle nasıl çalışılır](/rehber/universite-staj-birimi) yazısına bak.',
        ],
      },
      {
        baslik: 'Sırayla denenecek kanallar',
        sirali: [
          'Bölüm staj komisyonu ve staj sorumlusu hocan: önceki yıllarda öğrenci alan işyerlerinin listesi çoğu zaman onlarda.',
          'Kariyer merkezi: işyerlerinden gelen staj taleplerini ilk duyan yer. Neler sunduğunu [üniversite kariyer merkezi](/rehber/universite-kariyer-merkezi) yazısında anlattık.',
          'Kamu kurumları ve belediyeler: birçoğu dilekçeyle staj başvurusu alıyor. İŞKUR\'un yürüttüğü ve ön lisans, lisans ve lisansüstü öğrencilerin başvurabildiği Ulusal Staj Programı\'nın 2027 başvuruları 11 Ocak 2027\'ye kadar uzatıldı; ayrıntılar [Ulusal Staj Programı](/rehber/ulusal-staj-programi) yazısında.',
          'İlan açmayan küçük ve orta ölçekli işyerleri: büyük şirketlere göre çok daha az başvuru alıyorlar. Nasıl yazacağın [ilan açmayan şirkete nasıl yazılır](/rehber/ilan-acmayan-sirkete-nasil-yazilir) yazısında.',
          'Hocalar, mezunlar ve aile çevresi: tanıdık bir kişinin yönlendirmesi, aynı e-postanın cevap alma ihtimalini artırıyor.',
          'Uzaktan staj: bölümün kabul ediyorsa şehir sınırı kalkıyor. Hangi şartlarla kabul edildiğini [uzaktan staj](/rehber/uzaktan-staj-kabul-edilir-mi) yazısında anlattık.',
        ],
      },
      {
        baslik: 'Neden bulamıyorsun?',
        paragraflar: [
          'Aynı yöntemle yirmi yere daha yazmak sonucu değiştirmeyebilir. Önce sorunun nerede olduğuna bak:',
        ],
        tablo: {
          sutunlar: ['Belirti', 'Muhtemel sebep', 'Ne değişmeli'],
          satirlar: [
            [
              'Hiç cevap gelmiyor',
              'E-posta genel ya da yanlış kişiye gidiyor',
              'Kişiye özel yaz, ilk cümlede ne istediğini söyle.',
            ],
            [
              '"Stajyer almıyoruz" cevabı',
              'İşyeri evrak ve sigorta yükünü büyük sanıyor',
              'Zorunlu stajda sigortanın genellikle okul tarafından yapıldığını anlat.',
            ],
            [
              'Görüşme var, teklif yok',
              'Mülakatta kendini anlatamıyorsun',
              'Mülakat hazırlığını gözden geçir.',
            ],
            [
              'Yalnız büyük şirketlere başvurdun',
              'Rekabet çok yüksek',
              'Listeye küçük işyerlerini ve kamu kurumlarını ekle.',
            ],
          ],
        },
        uyari: 'Sana ücret karşılığında staj yeri bulacağını söyleyenlere dikkat et. Gerçek bir staj için para ödenmez; işaretleri [sahte staj ilanları](/rehber/sahte-staj-ilanlari) yazısında anlattık.',
      },
      {
        paragraflar: [
          'E-postanı [staj başvuru e-postası](/rehber/staj-basvuru-epostasi), mülakat hazırlığını [staj mülakatı](/rehber/staj-mulakati) yazısıyla karşılaştır. İşverene sigorta ve evrak konusunda ne anlatacağını [zorunlu stajda işverenin yükümlülükleri](/rehber/zorunlu-staj-isverenin-yukumlulukleri) yazısında bulabilirsin.',
        ],
      },
      {
        baslik: 'Bu dönem yetişmezse',
        liste: [
          'Yarıyıl tatili: bölümün stajı bölmeye izin veriyorsa bir kısmını kışın yapabilirsin. Ayrıntılar [kış stajı](/rehber/kis-staji) yazısında.',
          'Bir sonraki yaz: başvuruları erken başlat; büyük şirketlerin yaz programları kış aylarında açılıyor. Takvim için [yaz stajı ne zaman başvurulur](/rehber/yaz-staji-ne-zaman-basvurulur) yazısına bak.',
          'Dersler bittikten sonra: bazı yönergeler dersi kalmayan öğrencinin dönem içinde staj yapmasına izin veriyor. Kırıkkale yönergesi bunu ders almamak şartıyla ve birim yönetim kurulu kararıyla mümkün kılıyor.',
          'Mezuniyet takvimin: stajı hangi tarihe kadar tamamlarsan hangi dönem mezun sayılacağını öğrenci işlerine sor. Böylece iş başvurularında doğru tarihi yazarsın.',
        ],
      },
      {
        kontrol: {
          baslik: 'Bu hafta yapılacaklar',
          maddeler: [
            'Komisyona durumumu yazılı olarak bildirdim.',
            'Kariyer merkezine başvurdum.',
            'Kamu kurumları ve Ulusal Staj Programı tarihlerini kontrol ettim.',
            'Listeme en az on küçük işyeri ekledim.',
            'Yetişmezse hangi dönem staj yapabileceğimi yönergemden öğrendim.',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Staj yapmadan mezun olunur mu?',
        cevap: 'Bölümünde zorunlu staj varsa hayır. Zorunlu staj mezuniyet şartı; tamamlanmadan diploma verilmiyor.',
      },
      {
        soru: 'Staj yerimi okul bulur mu?',
        cevap: 'Çoğu yönergede sorumluluk önce öğrencide, ama bazı okullarda staj komisyonu yer önerebiliyor ya da belirleyebiliyor. Komisyona yazılı sormak en doğru adım.',
      },
      {
        soru: 'Staj yeri bulamazsam mezuniyetim uzar mı?',
        cevap: 'Staj tamamlanmadıkça mezuniyet gerçekleşmiyor. Kış ya da yaz tatilinde ya da dersler bittikten sonra staj yapma seçeneklerine yönergenden bak.',
      },
      {
        soru: 'Kamu kurumlarında staj nasıl bulunur?',
        cevap: 'Kurumların çoğu dilekçeyle başvuru alıyor. Ön lisans, lisans ve lisansüstü öğrenciler için Ulusal Staj Programı da bir seçenek; 2027 başvuruları 11 Ocak 2027\'ye kadar uzatıldı.',
      },
    ],
    kaynaklar: [
      {
        etiket: 'KTÜN Makine Mühendisliği Bölümü Staj Yönergesi (2024 güncelleme)',
        adres: 'https://www.ktun.edu.tr/Dosyalar/1027/files/KT%C3%9CN%20Makina%20M%C3%BChendisli%C4%9Fi%20B%C3%B6l%C3%BCm%C3%BC%20Staj%20Y%C3%B6nergesi%202024%20G%C3%BCncelleme.pdf',
        kurum: 'Konya Teknik Üniversitesi',
        tur: 'belge',
        destekledigi: 'Staj yeri bulma sorumluluğunun öncelikle öğrenciye ait olduğu (m.12/1).',
      },
      {
        etiket: 'Marmara Üniversitesi Fen Fakültesi Staj Yönergesi (2024)',
        adres: 'https://marmara.edu.tr/dosya/oidb/Mevzuat/Fen%20Fakultesi%20Staj%20Yonergesi%20(1).pdf',
        kurum: 'Marmara Üniversitesi',
        tur: 'belge',
        destekledigi: 'Zorunlu stajın mezuniyet için tamamlanması gerektiği (m.4/l) ve staj yerlerinin komisyon tarafından önerilebileceği ya da belirlenebileceği (m.7/5).',
      },
      {
        etiket: 'Kırıkkale Üniversitesi Staj ve Zorunlu Uygulamalı Eğitim Yönergesi (2022)',
        adres: 'https://panel.kku.edu.tr/Content/adalet/6-K%C4%B1r%C4%B1kkale%20%C3%9Cniversitesi%20Staj%20ve%20Zorunlu%20Uygulamal%C4%B1%20E%C4%9Fitim%20Y%C3%B6nergesi-2022.pdf',
        kurum: 'Kırıkkale Üniversitesi',
        tur: 'belge',
        destekledigi: 'Komisyonun öğrencileri staj yerlerine dağıtması (m.5/1-b), dersi kalmayanın dönem içinde staj yapabilmesi (m.7/2) ve mezuniyet için eksik stajların tamamlanması (m.7/7).',
      },
      {
        etiket: '2027 Ulusal Staj Programı Başvuruları Uzatıldı (13.12.2026)',
        adres: 'https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/',
        kurum: 'Türkiye İş Kurumu',
        tur: 'belge',
        destekledigi: 'Ulusal Staj Programı 2027 başvurularının 11 Ocak 2027\'ye uzatıldığı.',
      },
    ],
    inceleyen: 'StajımVar içerik ekibi',
    sonrakiAdim: {
      etiket: 'Staj nasıl bulunur',
      yol: '/rehber/staj-nasil-bulunur',
      aciklama: 'Staj aramayı beş güne bölen adım adım plan.',
    },
  }),
];
