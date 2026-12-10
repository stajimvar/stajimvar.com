import { metinRehberi } from '../rehber-govde';
import type { Rehber } from '../rehberler';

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
            'stajın emeklilik gününe sayılması ayrı bir konudur.',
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
    guncelleme: '2026-09-03',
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
    ozet: 'Ücret zorunlu mu, neye göre belirleniyor, devlet desteği nasıl işliyor.',
    konu: 'staj',
    etiketler: ['staj ücreti', 'maaş', 'asgari ücret', 'devlet desteği', 'staj ücreti 2027'],
    oneCikan: true,
    aciklama:
      'Staj ücreti nasıl hesaplanır? Zorunlu stajda ücret yükümlülüğü, işletme büyüklüğüne göre ' +
      'değişen oran ve devlet katkısının mekanizması.',
    hizliCevap:
      '[Zorunlu stajda](/rehber/zorunlu-staj-rehberi) ücret, asgari ücretin belirli bir oranı olarak hesaplanır ve oran işletmedeki ' +
      'çalışan sayısına göre değişir. Bu ödemenin bir kısmı devlet tarafından karşılanabiliyor. ' +
      'Oranlar ve asgari ücret her yıl değiştiği için sitede sabit rakam yazmıyoruz — güncel tutarı ' +
      '[staj ücreti hesaplama aracıyla](/araclar/staj-ucreti-hesaplama) ve resmî kaynaktan kontrol et.',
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
        uyari:
          '2027 asgari ücreti henüz belirlenmedi (10 Aralık 2026 itibarıyla). Asgari Ücret Tespit Komisyonu ' +
          'ilk toplantısını yaptı, ikincisini 15 Aralık 2026\'da yapacak. Yeni tutar ocakta yürürlüğe girdiğinde ' +
          'staj ücretinin alt sınırı da aynı oranla değişir; ocak ve sonrasındaki staj günleri için yeni tutarla hesapla.',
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
          'Oranlar, üst sınırlar ve başvuru koşulları her yıl güncelleniyor. Bu sayfada rakam yazmıyoruz; ' +
          'güncel tutar için resmî kaynağa bak.',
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
        soru: '2027 staj ücreti ne kadar olacak?',
        cevap:
          'Henüz belli değil. 2027 asgari ücreti 10 Aralık 2026 itibarıyla açıklanmadı; Asgari Ücret Tespit Komisyonu ikinci toplantısını 15 Aralık 2026\'da yapacak. Yeni net asgari ücret açıklanınca alt sınır onun yüzde 15\'i ya da yüzde 30\'u olacak.',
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
      { etiket: 'Asgari Ücret Tespit Komisyonu ikinci toplantısını 15 Aralık\'ta yapacak (09.12.2026)', adres: 'https://www.aa.com.tr/tr/gundem/asgari-ucret-tespit-komisyonu-ikinci-toplantisini-15-aralikta-yapacak/4152874', kurum: 'Anadolu Ajansı', tur: 'belge', destekledigi: '2027 asgari ücretinin 10 Aralık 2026 itibarıyla henüz belirlenmediği ve komisyonun 15 Aralık\'ta ikinci kez toplanacağı.' },
      { etiket: 'Çalışma ve Sosyal Güvenlik Bakanlığı — 2026 asgari ücret duyurusu', adres: 'https://www.csgb.gov.tr/cgm/haberler/23122025/', kurum: 'Çalışma ve Sosyal Güvenlik Bakanlığı', tur: 'belge', destekledigi: '2026 net ve brüt asgari ücret tutarlarının resmî duyurusu.' },
    ],
    guncelleme: '2026-12-10',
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
];
