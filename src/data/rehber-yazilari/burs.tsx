import { metinRehberi } from '../rehber-govde';
import type { Rehber } from '../rehberler';
import { BursCakismaMatrisi } from '../../components/BursCakismaMatrisi';

/**
 * Burs ve KYK rehberleri.
 *
 * TUTAR YAZMIYORUZ, TARİHİ YAZIYORUZ (10 Aralık 2026)
 * ---------------------------------------------------
 * Önceden tarih de yazılmıyordu. Ama "KYK başvurusu ne zaman" diye arayan
 * okuyucu da, sayfayı alıntılayan arama motorları ve yapay zekâ asistanları
 * da tarihi arıyor; "kurumun duyurusuna bak" cevabı onları başka sayfaya
 * gönderiyordu. Artık son dönemin tarihleri, HANGİ DUYURUDAN alındığı ve
 * hangi gün kontrol edildiği ile yazılıyor; açıklanmamış tarih için
 * "henüz açıklanmadı" deniyor, tahmin takvim gibi sunulmuyor.
 *
 * Aylık tutar hâlâ yazılmıyor: her ocakta değişiyor ve eski tutar sayfada
 * kalırsa yanlış bilgiye dönüşüyor.
 *
 * Bu sayfalar her yıl en az iki kez gözden geçirilmeli: ağustos sonu (yurt)
 * ve kasım başı (burs/kredi sonuçları).
 */
export const BURS_REHBERLERI: Rehber[] = [
  metinRehberi({
    slug: 'burslar-hangi-aylarda-acilir',
    guncelleme: '2026-12-10',
    baslik: 'Burslar hangi aylarda açılır?',
    seoBaslik: 'Burslar hangi aylarda açılır? 2027 burs takvimi ve KYK tarihleri',
    ozet: 'Takvim yıla göre kayıyor ama dönemler belli; 2026-2027 tarihleri ve 2027 için bilinenler.',
    konu: 'burs',
    etiketler: ['burs takvimi', 'başvuru dönemi', 'kyk', 'vakıf bursu', 'burs takvimi 2027', 'kyk 2027'],
    oneCikan: true,
    aciklama:
      'Burs başvuruları hangi aylarda açılır? KYK, vakıf ve üniversite burslarının ' +
      'dönemleri, 2026-2027 KYK tarihleri ve 2027 için şimdiden bilinenler.',
    hizliCevap:
      'Burs başvurularının büyük kısmı güz döneminin başında, eylül-kasım arasında açılıyor. ' +
      '[KYK burs ve kredi başvuruları](/rehber/kyk-burs-ve-kredi) 2026\'da 12-16 Ekim tarihlerinde alındı; ' +
      'KYK yurt başvuruları ise 25-29 Ağustos 2026\'daydı. 2027-2028 KYK tarihleri henüz açıklanmadı. ' +
      'Vakıf ve dernek bursları yıl içine yayılıyor ve her kurum kendi takvimini açıklıyor.',
    bloklar: [
      {
        paragraflar: [
          'Burs kaçırmanın en yaygın sebebi başvuru yapmamak değil, [tarihi kaçırmak](/rehber/burs-basvuru-takvimi-takibi). Çoğu burs yılda ' +
            'yalnızca bir kez ve kısa bir pencerede açılıyor: KYK burs/kredi başvurusu 2026\'da yalnızca beş gün açık kaldı.',
        ],
      },
      {
        baslik: 'Dönemler',
        tablo: {
          sutunlar: ['Dönem', 'Genellikle açılan burslar'],
          satirlar: [
            ['Ağustos sonu', 'KYK yurt başvuruları (2026\'da 25-29 Ağustos)'],
            ['Eylül – Ekim', 'KYK burs ve öğrenim kredisi (2026\'da 12-16 Ekim), üniversite kendi bursları, birçok vakıf bursu'],
            ['Ekim – Kasım', 'Dernek ve oda bursları, belediye bursları'],
            ['Ocak – Şubat', 'Bahar dönemi için ek başvurular, bazı vakıfların ikinci turu'],
            ['Mart – Mayıs', 'Yurt dışı programları, değişim ve staj hibeleri'],
            ['Yıl boyu', 'Proje ve yarışma temelli destekler'],
          ],
        },
        uyari:
          'Bu tablo genel bir eğilimi gösteriyor, takvim değil. KYK dışındaki her kurum kendi tarihini açıklıyor ve ' +
          'tarihler yıldan yıla kayıyor. Başvurudan önce kurumun kendi duyurusuna bak.',
      },
      {
        baslik: '2026-2027 KYK takvimi',
        tablo: {
          sutunlar: ['Adım', 'Tarih'],
          satirlar: [
            ['Yurt başvurusu', '25 Ağustos 2026, 10.00 – 29 Ağustos 2026, 23.59'],
            ['Yurt sonuçları', '8 Eylül 2026\'da açıklandı'],
            ['Burs/kredi başvurusu', '12 Ekim 2026 – 16 Ekim 2026, 23.59'],
            ['Burs/kredi sonuçları', '6 Kasım 2026'],
            ['Taahhütname onayı (yurt içi)', '11 Kasım 2026, 23.59\'a kadar'],
            ['İlk ödeme (iki aylık)', '18 – 22 Kasım 2026'],
            ['Aylık ödeme', 'Her ayın 6\'sı ile 10\'u arası'],
          ],
        },
      },
      {
        baslik: '2027 için ne biliniyor',
        liste: [
          '2027 YKS 19-20 Haziran 2027\'de, sonuçlar 21 Temmuz 2027\'de (ÖSYM takvimi). Yeni öğrencilerin KYK başvuruları yerleştirme ve kayıttan sonra geliyor.',
          '2027-2028 KYK yurt ve burs/kredi başvuru tarihleri henüz açıklanmadı (10 Aralık 2026 itibarıyla).',
          'Bakanlık burs/kredilerin ocak 2027\'den itibaren zamlı ödeneceğini söyledi; yeni tutar henüz açıklanmadı.',
          '2026\'ya bakarak: yurt başvurusu ağustosun son haftası, burs/kredi başvurusu ekimin ikinci haftası. Bu bir tahmin, takvim değil; hatırlatmanı bu haftalara kur, kesin tarihi duyurudan teyit et.',
        ],
      },
      {
        baslik: 'Kaçırmamak için',
        sirali: [
          'İlgilendiğin kurumların duyuru sayfalarını tek bir yer imi klasöründe topla.',
          'Geçen yılın başvuru tarihini not et; kurumlar genellikle benzer haftalarda açıyor.',
          'Takvimine iki hatırlatma koy: tahmini açılış tarihinden bir hafta önce ve o gün.',
          'Belgeleri önceden hazırla — pencere beş gün açıksa belge toplamaya vaktin olmuyor.',
          'StajımVar\'da [fırsat takvimini](/firsat-takvimi) aç: açılış ve son başvuru günleri ay ay duruyor.',
        ],
      },
      {
        baslik: 'Başvuru penceresi kısa olduğunda',
        paragraflar: [
          'Kısa pencerede belge toplamak zor. Bunun için yılın herhangi bir zamanında elde ' +
            'bulunması gereken bir "burs dosyası" tutmak işe yarıyor: öğrenci belgesi, transkript, ' +
            'gelir durumu belgeleri ve varsa niyet mektubunun taslağı. KYK başvurusu ise belge ' +
            'istemiyor; bilgiler e-Devlet\'teki öğrenim kaydından alınıyor, bu yüzden önce o kaydın doğru olduğunu kontrol et.',
        ],
      },
    ],
    sss: [
      {
        soru: 'KYK burs başvurusu ne zaman açılır?',
        cevap:
          '2026-2027 için başvurular 12-16 Ekim 2026\'da alındı. 2027-2028 tarihleri henüz açıklanmadı; başvurular her öğretim yılının başında yılda bir kez, Bakanlığın duyurduğu tarihlerde e-Devlet\'ten alınıyor.',
      },
      {
        soru: 'KYK yurt başvurusu hangi ay yapılır?',
        cevap:
          '2026\'da 25-29 Ağustos arasında yapıldı; ek kontenjan, yatay-dikey geçiş ve lisansüstü öğrencilerinin başvuruları daha sonra alındı. 2027 tarihleri henüz açıklanmadı.',
      },
      {
        soru: 'Başvuru dönemi kapandıysa ne yapabilirim?',
        cevap:
          'Kapanan başvuruya sonradan girmek mümkün olmuyor. Aynı dönemde açık olan başka bursları taramak ve bir sonraki dönem için belgeleri hazırlamak en verimli yol.',
      },
      {
        soru: 'Ara sınıflar da başvurabilir mi?',
        cevap:
          'KYK burs/kredi ve yurt başvuruları ara sınıflara da açık. Diğer burslarda koşul kurumun ilanında yazıyor.',
      },
    ],
    kaynaklar: [
      { etiket: 'Yurt Başvuruları Duyurusu (19.08.2026)', adres: 'https://gsb.gov.tr/tr/duyuru/302548-yurt-basvurulari-duyurusu', kurum: 'Gençlik ve Spor Bakanlığı', tur: 'belge', destekledigi: '2026-2027 yurt başvurularının 25-29 Ağustos 2026 tarihleri.' },
      { etiket: 'Burs/Kredi Başvuruları Başladı (12.10.2026)', adres: 'https://kygm.gsb.gov.tr/HaberDetaylari/1/303638/burs-kredi-basvurulari-basladi.aspx', kurum: 'GSB Kredi ve Yurtlar Genel Müdürlüğü', tur: 'belge', destekledigi: '2026-2027 burs/kredi başvurularının 12-16 Ekim 2026 tarihleri.' },
      { etiket: 'İlk Kez Burs/Kredi Alacak Öğrencilerin Ödemeleri Başladı (18.11.2026)', adres: 'https://kygm.gsb.gov.tr/HaberDetaylari/1/305583/ilk-kez-burs-kredi-alacak-ogrencilerin-odemeleri-basladi.aspx', kurum: 'GSB Kredi ve Yurtlar Genel Müdürlüğü', tur: 'belge', destekledigi: 'İlk ödeme tarihleri ve ocaktan itibaren zamlı ödeme.' },
      { etiket: '2027-YKS 19-20 Haziran 2027\'de yapılacak', adres: 'https://www.osym.gov.tr/yks-19-20-haziran-2027de-yapilacak', kurum: 'ÖSYM', tur: 'belge', destekledigi: '2027 YKS sınav, başvuru ve sonuç tarihleri.' },
      { etiket: 'e-Devlet Kapısı', adres: 'https://www.turkiye.gov.tr', kurum: 'Cumhurbaşkanlığı Dijital Dönüşüm Ofisi', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Fırsat takvimini aç',
      yol: '/firsat-takvimi',
      aciklama: 'Açılan ve kapanan başvuruları ay ay gör.',
    },
  }),


  metinRehberi({
    slug: 'ayni-anda-birden-fazla-burs',
    guncelleme: '2026-09-04',
    baslik: 'Aynı anda birden fazla burs alınabilir mi?',
    ozet: 'Bazıları birleşiyor, bazıları birbirini kesiyor.',
    konu: 'burs',
    etiketler: ['çifte burs', 'kyk', 'vakıf bursu', 'koşul'],
    seoBaslik: 'Aynı anda iki burs alınır mı? KYK ve vakıf bursu',
    aciklama: 'Tek cevap yok: kural bursu veren kurumun koşulunda yazar. Birçok vakıf başka burs almamayı şart koşar; yanlış beyan bursun geri istenmesine yol açar.',
    hizliCevap:
      'Bunun tek bir cevabı yok: kural bursu veren kurumun kendi koşullarında yazıyor. ' +
      'Birçok vakıf bursu "başka bir kurumdan burs almamak" şartı koyuyor, bazıları ' +
      'yalnızca belirli bursları hariç tutuyor. Başvuru formunda "başka burs alıyor musunuz" ' +
      'sorusuna doğru cevap vermek şart — yanlış beyan bursun kesilmesine ve geri istenmesine yol açabiliyor.',
    bloklar: [
      {
        paragraflar: [
          'Öğrencilerin en çok tereddüt ettiği konulardan biri: bir burs alırken ikincisine başvurmak ' +
            'doğru mu, sorun çıkar mı. Sorun çıkaran şey ikinci bursun kendisi değil, beyanın yanlış olması.',
          'Bu sayfa genel kuralı anlatıyor. Belirli iki kurumu merak ediyorsan — "KYK alıyorum, TEV’e ' +
            'başvurabilir miyim" gibi — [hangi burslar aynı anda alınır](/rehber/burs-cakisma) ' +
            'sayfasındaki matriste **çift çift bak**: sekiz kurumun yirmi sekiz çifti, her biri ' +
            'dayandığı resmî belgeyle birlikte listeli.',
        ],
      },
      {
        baslik: 'Üç farklı kural',
        liste: [
          'Hiçbir kısıt koymayanlar: burs miktarı düşükse ya da amaç belirli bir gideri karşılamaksa (yemek, ulaşım) çoğunlukla kısıt olmuyor.',
          'Belirli bursları hariç tutanlar: "kredi hariç, burs alıyorsa başvuramaz" gibi ifadeler yaygın.',
          'Tümüyle yasaklayanlar: "başka hiçbir kurumdan burs almıyor olmak" şartı.',
        ],
        uyari:
          'Kredi ile burs farklı şeyler. Bazı kurumlar öğrenim kredisi alanları burs alıyor saymıyor. ' +
          'Farkı [KYK burs ve öğrenim kredisi](/rehber/kyk-burs-ve-kredi) sayfasında anlattık.',
      },
      {
        baslik: 'Ne yapmalı',
        sirali: [
          'Her bursun ilan metnindeki "koşullar" bölümünü oku; kısıt orada yazıyor.',
          'Belirsizse kuruma yaz ve yazılı cevap al.',
          'Başvuru formundaki soruya doğru cevap ver. Aldığın bursu gizleme.',
          'Yeni bir burs almaya başladığında mevcut kurumu bilgilendir — çoğu kurum bunu şart koşuyor.',
        ],
      },
      {
        baslik: 'Yanlış beyanın sonucu',
        paragraflar: [
          'Kurumlar öğrenci beyanına güveniyor ama denetim de yapılıyor. Yanlış beyan tespit edildiğinde ' +
            'burs kesilebiliyor, ödenen tutar geri istenebiliyor ve öğrenci kurumun sonraki başvurularından ' +
            'çıkarılabiliyor. Kısa vadeli kazanç, uzun vadeli kaybın yanında küçük kalıyor.',
        ],
      },
    ],
    sss: [
      {
        soru: 'KYK bursu ile vakıf bursu birlikte alınır mı?',
        cevap:
          'Vakfın koşullarına bağlı. Bazı vakıflar KYK bursu alanları kabul etmiyor, bazıları yalnızca kendi türündeki bursları hariç tutuyor. Vakfın ilan metnine bakmak gerekiyor.',
      },
      {
        soru: 'Öğrenim kredisi burs sayılır mı?',
        cevap:
          'Kredi geri ödenen bir destek, burs ise geri ödenmiyor. Birçok kurum bu ikisini ayrı değerlendiriyor ama hepsi değil; kurumun tanımına bakmak gerekiyor.',
      },
      {
        soru: 'Yemek veya ulaşım desteği burs sayılır mı?',
        cevap:
          'Genellikle sayılmıyor, ama başvuru formunda soruluyorsa yazmak gerekiyor. Kararı kurum verir.',
      },
    ],
    kaynaklar: [
      { etiket: 'Gençlik ve Spor Bakanlığı — KYGM', adres: 'https://kygm.gsb.gov.tr', kurum: 'Gençlik ve Spor Bakanlığı Kredi ve Yurtlar Genel Müdürlüğü', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Açık bursları gör',
      yol: '/burslar',
      aciklama: 'Koşulları resmî kaynağıyla birlikte listeledik.',
    },
  }),

  metinRehberi({
    slug: 'burs-cakisma',
    baslik: 'Hangi burslar aynı anda alınır?',
    /*
      <title> H1'DEN UZUN

      Bu soruyu arayan öğrenci kurum adıyla arıyor ("kyk tev birlikte
      alınır mı"). Arama sonucunda o adların görünmesi işe yarıyor; ama H1'i
      de kurum listesiyle uzatmak sayfayı bozardı. Ekranda tek ve net bir
      soru duruyor, arama sonucunda kurumlar da geçiyor.

      Başlığa YIL YAZILMIYOR: "2026" gömülseydi adres her ocak ayında
      ölür, biriken bağlantılar boşa giderdi. Tarih matrisin hücrelerinde,
      kaynağın yanında duruyor.
    */
    ozet: 'Sekiz kurum, yirmi sekiz çift, her biri resmî kaynağıyla.',
    konu: 'burs',
    etiketler: ['burs çakışma', 'kyk tev', 'vgm burs', 'çifte burs', 'tübitak 2205', 'birlikte burs'],
    oneCikan: true,
    guncelleme: '2026-09-04',
    seoBaslik: 'KYK, TEV, VGM, MEV: hangi burslar aynı anda alınır?',
    aciklama: "KYK bursu ile KYK kredisi ve KYK ile VGM birlikte alınmaz; TEV 1 Eylül 2026'dan beri KYK'ya izin veriyor. 28 burs çiftinin tablosu, resmî kaynaklarıyla.",
    hizliCevap:
      'Tek bir kural yok; cevap hangi iki bursu sorduğuna bağlı. KYK bursu ile KYK öğrenim kredisi ' +
      'aynı anda alınamıyor, KYK bursu ile VGM bursu da birlikte yürümüyor. TEV ise 1 Eylül 2026 ' +
      'duyurusuyla başka burs alma koşulunu kaldırdı ve KYK bursunu açıkça izin verilenler arasında ' +
      'saydı. Belediye ve üniversite burslarında merkezî bir kural yok: koşul her kurumun kendi ilan ' +
      'metninde yazıyor. Aşağıdaki matriste sekiz kurumun yirmi sekiz çiftini, her birinin dayandığı ' +
      'resmî belgeyle birlikte listeledik.',
    bloklar: [
      {
        paragraflar: [
          'Bu sayfa bir kural koymuyor; kurumların kendi yazdıklarını yan yana getiriyor. Her hücrenin ' +
            'altında o hücreyi doğrulayan belgenin adresi ve belgenin okunduğu tarih duruyor. ' +
            'Kaynağını gösteremediğimiz hiçbir çifte "olur" yazmadık.',
          'Kurallar değişiyor. Yıllarca "TEV bursu alan KYK alamaz" diye bilinen koşul, TEV\'in ' +
            '1 Eylül 2026 tarihli duyurusuyla kalktı. Bu yüzden bir hücreye bakarken tarihine de bak; ' +
            'başvurmadan önce kurumun kendi sayfasını açmak hâlâ en doğrusu.',
        ],
      },
      {
        bilesen: <BursCakismaMatrisi />,
      },
      {
        baslik: 'Neye göre karar veriliyor',
        paragraflar: [
          'Kamu kurumlarının öğrenciye doğrudan burs ödemesi 5102 sayılı Kanun\'la sınırlanmış; ' +
            'kanun bu kurumların öğrencilerini Kredi ve Yurtlar Kurumu\'na bildirmesini istiyor. ' +
            'Bakanlığın Burs Yönetmeliği de bu kapsamdaki bir kamu kurumundan burs almayı tercih eden ' +
            'öğrencinin KYK bursunun kesileceğini yazıyor. Kısacası iki kamu bursu genellikle üst üste ' +
            'binmiyor.',
          'Vakıf bursları bu kapsamın dışında: TEV ve MEV birer vakıf, kamu kurumu değil. Bu yüzden ' +
            'KYK tarafında onları engelleyen bir hüküm yok; belirleyici olan vakfın kendi koşulları.',
          'Belediyeler ayrı bir yerde duruyor. Kanundaki "belediyeler hariç" ibaresi Anayasa ' +
            'Mahkemesi\'nce iptal edilmiş ve belediye yardımları ayrı bir bildirim rejimine bağlanmış. ' +
            'Ortada tek bir merkezî kural olmadığı için matriste belediye satırları "belirsiz": ' +
            'kendi belediyenin ilanına bakman gerekiyor.',
        ],
      },
      {
        baslik: 'Ne yapmalı',
        sirali: [
          'Matristen kendi çiftine bak; hücrenin kaynağını açıp kurumun güncel metnini kendin gör.',
          '"Belirsiz" ya da "koşullu" çıkan çiftte kuruma yaz ve yazılı cevap al. Sözlü cevap bir şey ispatlamıyor.',
          'Başvuru formundaki "başka burs alıyor musun" sorusuna doğru cevap ver.',
          'Yeni bir burs almaya başladığında mevcut kurumu bilgilendir; çoğu kurum bunu şart koşuyor.',
        ],
        uyari:
          'Kredi ile burs aynı şey değil ve bazı kurumlar ikisini ayrı değerlendiriyor. Farkı ' +
          '[KYK burs ve öğrenim kredisi](/rehber/kyk-burs-ve-kredi) ve ' +
          '[karşılıksız ve geri ödemeli burs farkı](/rehber/karsiliksiz-ve-geri-odemeli-burs-farki) ' +
          'sayfalarında anlattık.',
      },
      {
        baslik: 'Yanlış beyanın sonucu',
        paragraflar: [
          'Kurumlar öğrenci beyanına güveniyor ama denetim de yapıyor. Yanlış beyan tespit edildiğinde ' +
            'burs kesilebiliyor ve ödenen tutar geri istenebiliyor; MEV gibi kurumlar bunu kendi ' +
            'sayfalarında burs kesme sebebi olarak açıkça sayıyor. İki bursu birden almak çoğu zaman ' +
            'sorun değil — sorun, aldığını yazmamak.',
          'Konunun ayrıntısı [aynı anda birden fazla burs](/rehber/ayni-anda-birden-fazla-burs) ' +
            'sayfasında. Sana burs vaat edip para ya da bilgi isteyen mesajlar için ' +
            '[burs dolandırıcılığı](/rehber/burs-dolandiriciligi) sayfasına bak.',
        ],
      },
    ],
    sss: [
      {
        soru: 'KYK bursu ile TEV bursu birlikte alınır mı?',
        cevap:
          'TEV, 1 Eylül 2026 tarihli duyurusunda bursunun KYK bursu da dahil olmak üzere diğer kamu veya özel kurum burslarıyla birlikte alınabileceğini yazdı. Duyuru yeni dönemde katılacak bursiyerleri anlatıyor; hâlihazırda TEV bursiyeriysen kendi dönemin için TEV\'e sormak gerekiyor.',
      },
      {
        soru: 'KYK bursu ile KYK öğrenim kredisi aynı anda alınır mı?',
        cevap:
          'Alınmıyor. KYK\'nın sıkça sorulan sorular sayfasında burs alan öğrenciye kredi, kredi alan öğrenciye burs ödemesi yapılamayacağı yazıyor. Başvuruda ikisinden biri seçiliyor.',
      },
      {
        soru: 'Öğrenim kredisi burs sayılır mı?',
        cevap:
          'Kredi geri ödenen bir destek, burs ise geri ödenmiyor. Birçok kurum ikisini ayrı değerlendiriyor ama hepsi değil. Örneğin VGM kılavuzu yalnızca karşılıksız burs ve yardımları dışlıyor, krediye hiç değinmiyor; bu yüzden o hücreyi belirsiz bıraktık.',
      },
      {
        soru: 'Yemek veya ulaşım desteği burs sayılır mı?',
        cevap:
          'Genellikle sayılmıyor, çünkü belirli bir gideri karşılıyor ve tutarı düşük. Yine de başvuru formunda soruluyorsa yazmak gerekiyor; kararı kurum veriyor.',
      },
      {
        soru: 'Aldığım bursu yazmazsam ne olur?',
        cevap:
          'Yanlış beyan tespit edildiğinde burs kesilebiliyor ve ödenen tutar geri istenebiliyor. Kurumlar bunu kendi burs kesme koşulları arasında sayıyor. İki bursu birden almak çoğu çiftte sorun değil; sorun, aldığını beyan etmemek.',
      },
    ],
    kaynaklar: [
      {
        etiket: 'KYGM — Sıkça Sorulan Sorular (Kredi/Burs)',
        adres: 'https://kygm.gsb.gov.tr/sayfalar/2446/3200/sikca-sorulan-sorular-kredi-burs.aspx',
        kurum: 'Gençlik ve Spor Bakanlığı Kredi ve Yurtlar Genel Müdürlüğü',
        tur: 'belge',
        destekledigi: 'KYK bursu ile öğrenim kredisinin aynı anda alınamadığı.',
      },
      {
        etiket: 'Gençlik ve Spor Bakanlığı Burs Yönetmeliği',
        adres: 'https://www.resmigazete.gov.tr/eskiler/2023/11/20231103-1.htm',
        kurum: 'Resmî Gazete',
        tur: 'belge',
        destekledigi: 'Kamu kurumundan burs almayı tercih eden öğrencinin KYK bursunun kesildiği (m.16/2).',
      },
      {
        etiket: '5102 sayılı Kanun',
        adres: 'https://www.mevzuat.gov.tr/mevzuatmetin/1.5.5102.pdf',
        kurum: 'Mevzuat Bilgi Sistemi',
        tur: 'belge',
        destekledigi: 'Kamu kurumlarının öğrenciye doğrudan burs ödeyememesi ve belediyelerin ayrı rejimi (m.2, m.3).',
      },
      {
        etiket: 'TEV — Bursun Diğer Burslarla Birlikte Alınmasına İlişkin Bilgilendirme',
        adres: 'https://www.tev.org.tr/duyuru/tr/72/TEV-Bursunun-Diger-Burslarla-Birlikte-Alinmasina-Iliskin-Bilgilendirme',
        kurum: 'Türk Eğitim Vakfı',
        tur: 'belge',
        destekledigi: 'TEV bursunun KYK bursu dahil diğer burslarla birlikte alınabildiği.',
      },
      {
        etiket: 'VGM Yükseköğrenim Bursu Başvuru Kılavuzu',
        adres: 'https://burs.vgm.gov.tr/HHYS_BELGELER/Kilavuz/HHYSDoc842908.pdf',
        kurum: 'Vakıflar Genel Müdürlüğü',
        tur: 'belge',
        destekledigi: 'KYK bursu ve kamu kurumu bursu alanlara VGM bursu verilmediği.',
      },
      {
        etiket: 'MEV — Burslar Hakkında Sıkça Sorulan Sorular',
        adres: 'https://www.mev.org.tr/sayfa/burslar-hakkinda-sss',
        kurum: 'Millî Eğitim Vakfı',
        tur: 'belge',
        destekledigi: 'MEV başvuru koşulları ve burs kesme sebepleri arasında başka kurum bursunun geçmediği.',
      },
      {
        etiket: 'TÜBİTAK 2205 Lisans Burs Programı Çağrı Duyurusu',
        adres: 'https://tubitak.gov.tr/sites/default/files/2025-04/2205_Lisans_Burs_Programi_Cagri_Duyurusu_2025_1.pdf',
        kurum: 'TÜBİTAK BİDEB',
        tur: 'belge',
        destekledigi: 'Bursiyerin yalnızca BİDEB\'in başka bir programından burs alamadığı (md. 9.1.8).',
      },
    ],
    sonrakiAdim: {
      etiket: 'Açık bursları gör',
      yol: '/burslar',
      aciklama: 'Koşulları resmî kaynağıyla birlikte listeledik.',
    },
  }),

  metinRehberi({
    slug: 'burs-basvurusu-gerekli-belgeler',
    guncelleme: '2026-08-25',
    baslik: 'Burs başvurusunda gerekli belgeler',
    ozet: 'Öğrenci belgesi, gelir belgesi ve ikametgâh — en çok istenen üçlü.',
    konu: 'burs',
    etiketler: ['burs belgeleri', 'gelir belgesi', 'ikametgah', 'öğrenci belgesi'],
    seoBaslik: 'Burs başvurusu için gerekli belgeler, nereden alınır?',
    aciklama: "En sık istenenler: öğrenci belgesi, transkript, ikametgâh ve aile gelir belgeleri. Çoğu e-Devlet'ten anında alınır; gelir belgeleri birkaç gün sürebilir.",
    hizliCevap:
      'Burs başvurularında en sık istenen belgeler öğrenci belgesi, transkript, ikametgâh ve ' +
      'ailenin gelir durumunu gösteren belgeler. Bunların çoğu e-Devlet üzerinden anında alınıyor; ' +
      'gelir belgeleri ise çalışılan kurumdan ya da SGK kayıtlarından geldiği için birkaç gün sürebiliyor. ' +
      'Başvuru pencereleri kısa olduğu için dosyayı önceden hazırlamak en önemli adım.',
    bloklar: [
      {
        baslik: 'En sık istenen belgeler',
        tablo: {
          sutunlar: ['Belge', 'Nereden'],
          satirlar: [
            ['Öğrenci belgesi', 'e-Devlet ya da öğrenci bilgi sistemi'],
            ['Transkript / not durum belgesi', 'Öğrenci bilgi sistemi'],
            ['İkametgâh (yerleşim yeri belgesi)', 'e-Devlet'],
            ['Nüfus kayıt örneği', 'e-Devlet'],
            ['Anne-baba gelir belgesi', 'İşyeri, SGK ya da vergi dairesi'],
            ['Adli sicil kaydı', 'e-Devlet'],
            ['Niyet mektubu', 'Kendin yazıyorsun'],
            ['Fotoğraf', 'Vesikalık, güncel'],
          ],
        },
      },
      {
        baslik: 'Gelir belgeleri',
        paragraflar: [
          'Burs değerlendirmesinde en belirleyici belge genellikle gelir durumu. İstenen belge ailenin ' +
            'çalışma durumuna göre değişiyor.',
        ],
        liste: [
          'Ücretli çalışan: işyerinden alınan maaş bordrosu ya da gelir yazısı.',
          'Emekli: emekli aylığı gösteren belge (e-Devlet üzerinden alınabiliyor).',
          'Serbest çalışan: vergi levhası ve gelir beyanı.',
          'Çalışmayan: SGK hizmet dökümü ya da "kaydı yoktur" yazısı.',
          'Kira geliri, tarım geliri gibi ek gelirler varsa bunları gösteren belgeler.',
        ],
        uyari:
          'Gelir belgesini eksik ya da gerçeğe aykırı vermek, bursun kesilmesine ve ödenen tutarın ' +
          'geri istenmesine yol açabiliyor. Eksik belge yerine açıklama yazmak her zaman daha güvenli.',
      },
      {
        baslik: 'Niyet mektubu',
        paragraflar: [
          'Birçok vakıf bursunda niyet mektubu isteniyor ve değerlendirmede ağırlığı yüksek. ' +
            'Yapısı [ön yazıya](/rehber/on-yazi-nasil-yazilir) benziyor ama daha kişisel: ' +
            'ne okuduğun, hangi koşullarda okuduğun, bursla ne yapacağın ve hedefin.',
        ],
      },
      {
        baslik: 'Dosya düzeni',
        kontrol: {
          baslik: 'Yüklemeden önce',
          maddeler: [
            'Bütün belgeler PDF mi?',
            'Dosya adları anlaşılır mı ("AdSoyad-ikametgah.pdf")',
            'Barkodlu belgelerin barkodu okunuyor mu?',
            'Tarihler güncel mi? (çoğu kurum son 30 gün istiyor)',
            'Toplam dosya boyutu sistemin sınırının altında mı?',
          ],
        },
      },
    ],
    sss: [
      {
        soru: 'Belgeler ne kadar güncel olmalı?',
        cevap:
          'Çoğu kurum son bir ay içinde alınmış belge istiyor. Başvuru döneminde yeniden indirmek en güvenlisi.',
      },
      {
        soru: 'Anne-babam çalışmıyorsa ne vermeliyim?',
        cevap:
          'SGK hizmet dökümü ya da kayıt bulunmadığını gösteren belge isteniyor. Bu belge e-Devlet üzerinden alınabiliyor.',
      },
      {
        soru: 'Belgelerin aslı isteniyor mu?',
        cevap:
          'Çoğu başvuru artık çevrim içi ve tarama kabul ediliyor. Bazı kurumlar kabulden sonra aslını istiyor; ilan metninde yazıyor.',
      },
    ],
    kaynaklar: [{ etiket: 'e-Devlet Kapısı', adres: 'https://www.turkiye.gov.tr' }],
    sonrakiAdim: {
      etiket: 'Açık bursları gör',
      yol: '/burslar',
      aciklama: 'Belgeler hazırsa başvuru dönemi açık olanlara bak.',
    },
  }),

  metinRehberi({
    slug: 'burs-mulakati',
    guncelleme: '2026-08-25',
    baslik: 'Burs mülakatı nasıl olur?',
    ozet: 'Sorular genellikle üç başlıkta toplanıyor.',
    konu: 'burs',
    etiketler: ['burs mülakatı', 'vakıf', 'görüşme', 'hazırlık'],
    seoBaslik: 'Burs mülakatında ne sorulur? Sık sorulan sorular',
    aciklama: 'Sorular üç başlıkta toplanır: bursa neden ihtiyacın var, okulda ne yapıyorsun, mezun olunca hedefin ne. Nasıl hazırlanılır, nelere dikkat edilir?',
    hizliCevap:
      'Burs mülakatında sorular genellikle üç başlıkta toplanıyor: neden bu bursa ihtiyacın var, ' +
      'okulunda ve hayatında ne yapıyorsun, mezun olunca ne yapmayı düşünüyorsun. ' +
      'Amaç seni sınamak değil, beyan ettiğin durumu ve hedeflerini anlamak. ' +
      'Abartmadan, somut örneklerle konuşmak en iyi sonucu veriyor.',
    bloklar: [
      {
        paragraflar: [
          'Burs mülakatı iş mülakatına benzemiyor. Karşındaki kişi teknik bilgini ölçmüyor; ' +
            'dosyadaki bilgiyi doğrulamaya ve seni tanımaya çalışıyor.',
        ],
      },
      {
        baslik: 'Üç başlık',
        liste: [
          'Durum: ailen ne iş yapıyor, nerede kalıyorsun, giderlerini nasıl karşılıyorsun.',
          'Okul ve ilgi alanları: neden bu bölüm, hangi dersler ilgini çekiyor, ders dışında ne yapıyorsun.',
          'Hedef: mezun olunca ne yapmak istiyorsun, bu burs sana ne sağlayacak.',
        ],
      },
      {
        baslik: 'Hazırlık',
        sirali: [
          'Başvuru dosyanda ne yazdığını tekrar oku; sorular oradan çıkıyor.',
          'Kurumu tanı: vakıf neyi destekliyor, hangi alanlara önem veriyor.',
          'Üç somut örnek hazırla: bir proje, bir sorumluluk, bir zorluk.',
          'Giderlerini kabaca bil: kira, ulaşım, yemek. "Bilmiyorum" demek zayıf duruyor.',
          'Soracağın bir soru hazırla: bursun süresi, yenilenme koşulu, mentorluk desteği.',
        ],
      },
      {
        baslik: 'Dikkat edilecekler',
        karsilastirma: {
          kotuBaslik: 'Zayıf cevap',
          iyiBaslik: 'Güçlü cevap',
          kotu: [
            'Çok zor durumdayım, bursa çok ihtiyacım var.',
            'Ne yapacağımı henüz bilmiyorum.',
            'Ders çalışıyorum, başka bir şey yapmıyorum.',
          ],
          iyi: [
            'Kira ve ulaşım ayda X kadar tutuyor; şu an hafta sonu çalışarak karşılıyorum, burs ders saatlerimi geri kazandırır.',
            'Üretim planlama alanında ilerlemek istiyorum; bu yaz o alanda staj yapmayı hedefliyorum.',
            'Kulüpte etkinlik düzenliyorum; geçen dönem 120 kişilik bir atölyenin kaydını ben yürüttüm.',
          ],
        },
        uyari:
          'Durumunu olduğundan kötü anlatmak, tespit edildiğinde bursun kesilmesine yol açıyor. ' +
          'Dosyadaki bilgiyle söylediğin şey tutmalı.',
      },
    ],
    sss: [
      {
        soru: 'Burs mülakatına nasıl gitmeliyim?',
        cevap:
          'Sade ve düzgün bir kıyafet yeterli; takım elbise beklenmiyor. Belgelerinin bir kopyasını yanında bulundurmak işe yarıyor.',
      },
      {
        soru: 'Mülakat çevrim içi yapılıyorsa ne değişir?',
        cevap:
          'İçerik değişmiyor, hazırlık değişiyor: bağlantı, kamera ve sessiz ortam gerekiyor. Ayrıntısı [online mülakat](/rehber/online-mulakat) sayfasında.',
      },
      {
        soru: 'Not ortalamam düşükse sorun olur mu?',
        cevap:
          'Bazı burslarda ortalama şartı var, bazılarında yok. Şart yoksa düşük ortalamayı açıklamak — çalıştığın bir dönem, bir sağlık sorunu — dürüst ve etkili bir yaklaşım.',
      },
    ],
    kaynaklar: [
      { etiket: 'Gençlik ve Spor Bakanlığı — KYGM', adres: 'https://kygm.gsb.gov.tr', kurum: 'Gençlik ve Spor Bakanlığı Kredi ve Yurtlar Genel Müdürlüğü', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Açık bursları gör',
      yol: '/burslar',
      aciklama: 'Mülakata çağıracak başvuruları kaçırma.',
    },
  }),

  metinRehberi({
    slug: 'burs-hangi-durumlarda-kesilir',
    guncelleme: '2026-08-25',
    baslik: 'Burs hangi durumlarda kesilir?',
    ozet: 'Kayıt dondurma, başarısızlık ve bildirim eksikliği en sık sebepler.',
    konu: 'burs',
    etiketler: ['burs kesilmesi', 'kayıt dondurma', 'başarı şartı', 'kyk'],
    aciklama:
      'Burs hangi durumlarda kesilir? Kayıt dondurma, disiplin cezası, başarı şartı ve ' +
      'bildirim yükümlülüğü.',
    hizliCevap:
      'Bursun kesilmesine yol açan durumlar kurumdan kuruma değişse de ortak başlıklar şunlar: ' +
      'öğrencilik statüsünün sona ermesi ya da kayıt dondurma, kurumun aradığı başarı şartının ' +
      'sağlanamaması, disiplin cezası ve başvuruda verilen bilgilerin gerçeğe aykırı çıkması. ' +
      'Durumunda bir değişiklik olduğunda kuruma kendin bildirmek, sonradan tespit edilmesinden çok daha iyi sonuçlanıyor.',
    bloklar: [
      {
        baslik: 'Sık görülen sebepler',
        liste: [
          'Öğrencilik statüsünün sona ermesi: mezuniyet, kayıt sildirme ya da ilişik kesme.',
          'Kayıt dondurma: çoğu kurumda burs dondurulan dönem boyunca durduruluyor.',
          'Başarı şartı: kurumun belirlediği ortalamanın altına düşmek ya da yeterli ders geçmemek.',
          'Disiplin cezası: ceza türüne göre burs geçici ya da kalıcı olarak kesilebiliyor.',
          'Yanlış beyan: gelir durumu, başka burs alma ya da ikametgâh bilgisinin gerçeğe aykırı olması.',
          'Bildirim yapmamak: durum değiştiği hâlde kuruma haber vermemek.',
        ],
      },
      {
        baslik: 'Bildirim yükümlülüğü',
        paragraflar: [
          'Çoğu burs sözleşmesinde "durumunda değişiklik olması hâlinde kurumu bilgilendirmek" maddesi var. ' +
            'Bu madde işletildiğinde, değişikliği bildirmemek başlı başına bir kesilme sebebi oluyor — ' +
            'değişikliğin kendisi kesilme sebebi olmasa bile.',
        ],
        kontrol: {
          baslik: 'Bunları bildir',
          maddeler: [
            'Başka bir burs almaya başladım',
            'Kayıt dondurdum ya da okul değiştirdim',
            'Bölüm ya da üniversite değiştirdim',
            'Adres ve iletişim bilgilerim değişti',
            'Ailenin gelir durumunda önemli bir değişiklik oldu',
          ],
        },
      },
      {
        baslik: 'Kesilen burs geri alınır mı',
        paragraflar: [
          'Bazı kurumlar sebep ortadan kalktığında bursu yeniden başlatıyor: kayıt dondurma bittiğinde ' +
            'ya da başarı şartı yeniden sağlandığında. Bunun için genellikle yazılı başvuru gerekiyor ve ' +
            'süre sınırı olabiliyor.',
        ],
        uyari:
          'Yanlış beyan nedeniyle kesilen bursta ödenen tutar geri istenebiliyor ve kurumun sonraki ' +
          'başvurularına kapatılabiliyorsun. Bu, geri dönüşü en zor durum.',
      },
    ],
    sss: [
      {
        soru: 'Kayıt dondurursam bursum kesilir mi?',
        cevap:
          'Çoğu kurumda burs dondurulan dönem boyunca durduruluyor, kayıt açıldığında yeniden başlatılabiliyor. Kurumun kendi yönergesine bakmak gerekiyor.',
      },
      {
        soru: 'Bir dersten kalırsam burs kesilir mi?',
        cevap:
          'Tek dersten kalmak genellikle tek başına sebep olmuyor; ölçü kurumun belirlediği ortalama ya da geçilen kredi şartı.',
      },
      {
        soru: 'Staj yaparken ücret alırsam bursum etkilenir mi?',
        cevap:
          'Çoğu kurumda staj ücreti gelir sayılmıyor, ama bazı kurumlar bildirim istiyor. Sözleşmeni okumak ve gerekiyorsa bildirmek en güvenlisi.',
      },
    ],
    kaynaklar: [
      { etiket: 'Gençlik ve Spor Bakanlığı — KYGM', adres: 'https://kygm.gsb.gov.tr', kurum: 'Gençlik ve Spor Bakanlığı Kredi ve Yurtlar Genel Müdürlüğü', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'KYK burs ve öğrenim kredisi',
      yol: '/rehber/kyk-burs-ve-kredi',
      aciklama: 'KYK tarafındaki koşulları ayrıca oku.',
    },
  }),

  metinRehberi({
    slug: 'kyk-kredisi-geri-odeme',
    guncelleme: '2026-12-10',
    baslik: 'KYK öğrenim kredisi geri ödemesi nasıl işliyor?',
    seoBaslik: 'KYK kredi geri ödemesi: ne zaman başlar, faiz var mı, erteleme',
    ozet: 'Borç aldığın tutar kadar; ödeme iki yıl sonra başlıyor.',
    konu: 'burs',
    etiketler: ['kyk kredisi', 'geri ödeme', 'borç', 'mezuniyet', 'kyk borç erteleme', 'kyk faiz'],
    aciklama:
      'KYK öğrenim kredisi geri ödemesi ne zaman başlar, borç nasıl hesaplanır, taksitler ' +
      'nereden ödenir ve borç nasıl ertelenir?',
    hizliCevap:
      'Gençlik ve Spor Bakanlığı\'na göre KYK kredi borcu, sana kredi olarak ödenen miktar kadardır. ' +
      'Geri ödeme normal öğrenim süren bittikten iki yıl sonraki aydan başlar ve kredi aldığın süre kadar ' +
      'aylık taksitle yapılır. İşsizsen ya da askerdeysen borcu erteletebilirsin. ' +
      'Güncel borcunu ve taksitlerini e-Devlet\'ten görebilirsin.',
    bloklar: [
      {
        paragraflar: [
          'Öğrenim kredisi alan öğrencilerin çoğu geri ödemeyi mezuniyete kadar düşünmüyor; ' +
            'oysa mekanizmayı baştan bilmek, kredi mi burs mu tercihinde ve mezuniyet planında işe yarıyor.',
        ],
      },
      {
        baslik: 'Burs ile kredi farkı',
        tablo: {
          sutunlar: ['Burs', 'Öğrenim kredisi'],
          satirlar: [
            ['Geri ödemesi yok', 'Aldığın tutar kadar geri ödenir'],
            ['Bütçeye göre sınırlı sayıda öğrenciye, ayrıca öncelikli öğrencilere', 'Durumu uygun diğer başvuranlara'],
            ['Ortalama 2,00\'ın altına düşerse krediye döner', 'Kesilme koşulları var, alınan kısım borç olur'],
          ],
        },
        paragraflar: [
          'Ayrıntısı [KYK burs ve öğrenim kredisi](/rehber/kyk-burs-ve-kredi) sayfasında.',
        ],
      },
      {
        baslik: 'Borç nasıl hesaplanıyor',
        paragraflar: [
          'Bakanlığın açıklamasına göre borç, kredinin verildiği tarihten normal öğrenim süresinin ' +
            'bitimine (ya da kredinin kesildiği tarihe) kadar sana kredi olarak ödenen miktar kadar. ' +
            'Kesilen aylar için ödenmeyen kredi borç yazılmıyor.',
          'Borca ek yük yalnızca iki durumda biniyor: taksiti geç ödersen gecikme zammı işliyor; ' +
            'işsizlik nedeniyle erteleme yaptırırsan ilk yıldan sonraki her yıl için borca ilave ekleniyor (aşağıda).',
        ],
      },
      {
        baslik: 'Geri ödeme nasıl başlıyor',
        sirali: [
          'Normal öğrenim süren bitiyor (ya da kredin herhangi bir sebeple kesiliyor).',
          'İki yıl bekleme süresi işliyor.',
          'İki yıl sonraki aydan itibaren aylık taksitler başlıyor; ayrıca tebligat beklenmiyor.',
          'Taksit sayısı, kredi aldığın ay sayısı kadar ve değiştirilemiyor.',
        ],
        uyari:
          'Ödeme günü sana ayrıca bildirilmeyebilir: taahhütnamede borcun "tebligat beklemeksizin" ' +
          'ödeneceği yazıyor. Mezuniyetten iki yıl sonrasını takvimine şimdiden not et.',
      },
      {
        baslik: 'Nereden ve ne zaman ödeniyor',
        liste: [
          'Taksitler en geç her ayın son gününe kadar ödeniyor; son gün hafta sonu ya da tatilse ilk iş gününe kayıyor.',
          'Ödeme T.C. kimlik numarasıyla Ziraat Bankası kanallarından (internet bankacılığı, ATM, Bakanlığın gösterdiği ödeme sayfası) yapılıyor.',
          'Taksitleri vadesinden önce ödeyebilirsin; ödediğin tutar taksitlerinden düşüyor. Erken ödemede indirim yapılmıyor.',
          'Son taksidin vadesine kadar ödenmeyen tutarlar vergi dairesine bildiriliyor ve oradan takip ediliyor.',
        ],
      },
      {
        baslik: 'Erteleme',
        liste: [
          'İşsizlik: çalışmadığın Sosyal Güvenlik Kurumu kayıtlarından doğrulanırsa erteleme yapılabiliyor. İlk yıl ilavesiz; sonraki her yıl için borca yüzde 10, o yılki TÜFE yüzde 10\'dan düşükse TÜFE oranında ilave ekleniyor. En fazla üç kez yapılabiliyor.',
          'Askerlik: ödeme dönemi askerliğe denk gelirse borç, ilave olmadan askerlik bitene kadar erteleniyor.',
          'Başvuru e-Devlet\'teki "Kredi Geri Ödeme Erteleme Başvurusu" hizmetinden; işsizlik ertelemesi için borç başlangıcından bir ay önce başvurmak gerekiyor.',
          'Ertelemeyi yalnızca ödeme süresi başlamamış ya da taksitlerini aksatmadan ödeyen borçlular isteyebiliyor.',
        ],
      },
      {
        baslik: 'Dikkat edilecekler',
        liste: [
          'Adres ve iletişim bilgilerini güncel tut.',
          'Borcunu e-Devlet üzerinden düzenli kontrol et.',
          'Taksitleri geciktirme; geciken taksite gecikme zammı işliyor.',
          'Krediden vazgeçersen de ödeme, normal öğrenim süresinin bitiminden iki yıl sonra başlıyor.',
          'Bakanlığın açıklamasında lisansüstüne devam etmek bir erteleme sebebi olarak sayılmıyor; durumunu ödeme başlamadan Bakanlığa (444 0 472) sor.',
        ],
      },
    ],
    sss: [
      {
        soru: 'KYK öğrenim kredisi geri ödemesi ne zaman başlar?',
        cevap:
          'Normal öğrenim süresinin bitiminden iki yıl sonraki aydan başlıyor. Kredi kesildiyse ya da okuldan ayrıldıysan, kesilme tarihinden iki yıl sonra başlıyor. Taksitler kredi aldığın süre kadar, aylık ödeniyor.',
      },
      {
        soru: 'KYK kredi borcuna faiz ya da artış ekleniyor mu?',
        cevap:
          'Gençlik ve Spor Bakanlığı\'na göre borç, kredi olarak ödenen miktar kadar. Ek tutar yalnızca taksiti geç ödersen (gecikme zammı) ve işsizlik ertelemesinin ikinci yılından itibaren (yıllık yüzde 10 ya da daha düşükse TÜFE) ekleniyor.',
      },
      {
        soru: 'Borcumu erken kapatabilir miyim?',
        cevap:
          'Evet, taksitleri vadesinden önce ödeyebilirsin ve ödediğin tutar taksitlerinden düşüyor. Bakanlığa göre erken ödemede indirim yapılmıyor.',
      },
      {
        soru: 'Taksit sayısını değiştirebilir miyim?',
        cevap:
          'Hayır. Taksit sayısı, kredi aldığın ay sayısı kadar ve değiştirilemiyor.',
      },
      {
        soru: 'İşsizim, KYK borcumu erteleyebilir miyim?',
        cevap:
          'Çalışmadığın SGK kayıtlarından doğrulanırsa erteleyebilirsin. İlk yıl ilavesiz, sonraki yıllarda borca yüzde 10 (TÜFE daha düşükse TÜFE oranında) ilave ekleniyor. En fazla üç kez yapılabiliyor ve borç başlangıcından bir ay önce e-Devlet\'ten başvurman gerekiyor.',
      },
      {
        soru: 'Borcumu nereden görebilirim?',
        cevap:
          'e-Devlet\'teki "Öğrenim/Katkı Kredisi Geri Ödeme Sorgulama" hizmetinden ya da 444 0 472 numaralı çağrı merkezinden.',
      },
    ],
    kaynaklar: [
      { etiket: 'Kredi/Burs Hizmetleri: Genel Bilgiler', adres: 'https://kygm.gsb.gov.tr/Sayfalar/2441/2390/GenelBilgiler', kurum: 'GSB Kredi ve Yurtlar Genel Müdürlüğü', tur: 'belge', destekledigi: 'Borcun verilen miktar kadar olması, iki yıl sonra başlayan aylık taksitler, gecikme ve erteleme kuralları.' },
      { etiket: 'Sıkça Sorulan Sorular (Kredi&Burs)', adres: 'https://kygm.gsb.gov.tr/Sayfalar/2446/3200/sikca-sorulan-sorular-kredi-burs.aspx', kurum: 'GSB Kredi ve Yurtlar Genel Müdürlüğü', tur: 'belge', destekledigi: 'Taksit sayısının değiştirilememesi, erken ödemede indirim olmaması, ödeme kanalları ve askerlik ertelemesi.' },
      { etiket: 'e-Devlet Kapısı', adres: 'https://www.turkiye.gov.tr', kurum: 'Cumhurbaşkanlığı Dijital Dönüşüm Ofisi', tur: 'kurum', destekledigi: 'Güncel borç ve taksit planının sorgulanması, erteleme başvurusu.' },
    ],
    sonrakiAdim: {
      etiket: 'Açık bursları gör',
      yol: '/burslar',
      aciklama: 'Geri ödemesi olmayan burslara da bak.',
    },
  }),

  metinRehberi({
    slug: 'karsiliksiz-ve-geri-odemeli-burs-farki',
    guncelleme: '2026-08-25',
    baslik: 'Karşılıksız ve geri ödemeli burs farkı',
    ozet: 'Adı burs olan her destek karşılıksız değil.',
    konu: 'burs',
    etiketler: ['karşılıksız burs', 'geri ödemeli', 'kredi', 'zorunlu hizmet'],
    aciklama:
      'Karşılıksız burs ile geri ödemeli destek arasındaki fark nedir? Zorunlu hizmet ' +
      'karşılığı burslar ve başvurmadan önce sorulacak sorular.',
    hizliCevap:
      'Karşılıksız burs geri ödenmez ve karşılığında bir yükümlülük doğurmaz. Geri ödemeli destek ' +
      '([öğrenim kredisi](/rehber/kyk-kredisi-geri-odeme) gibi) mezuniyetten sonra ödenir. Üçüncü bir tür daha var: zorunlu hizmet ' +
      'karşılığı burslar — para geri ödenmez ama mezuniyetten sonra belirli bir süre o kurumda ' +
      'çalışma yükümlülüğü doğar. Başvurmadan önce hangi türde olduğunu ilan metninden doğrula.',
    bloklar: [
      {
        baslik: 'Üç tür',
        tablo: {
          sutunlar: ['Tür', 'Geri ödeme', 'Başka yükümlülük'],
          satirlar: [
            ['Karşılıksız burs', 'Yok', 'Yok (başarı ve öğrencilik şartı hariç)'],
            ['Öğrenim kredisi', 'Var, mezuniyetten sonra', 'Yok'],
            ['Zorunlu hizmet karşılığı burs', 'Yok', 'Belirli süre çalışma yükümlülüğü'],
          ],
        },
      },
      {
        baslik: 'Zorunlu hizmet karşılığı burslar',
        paragraflar: [
          'Bazı kurumlar öğrenciyi okuturken mezuniyetten sonra kendi bünyesinde belirli bir süre ' +
            'çalışmasını şart koşuyor. Bu, kötü bir şey değil — güvenli bir iş girişi anlamına da geliyor. ' +
            'Ama sözleşmenin cayma maddesi çok önemli: yükümlülük yerine getirilmediğinde ödenen tutar ' +
            'genellikle faiziyle geri isteniyor.',
        ],
        kontrol: {
          baslik: 'Sözleşmeyi imzalamadan sor',
          maddeler: [
            'Yükümlülük kaç yıl?',
            'Hangi şehirde/kurumda çalışacağım, seçme hakkım var mı?',
            'Cayarsam ne kadar geri ödemem gerekiyor?',
            'Askerlik, sağlık gibi durumlarda erteleme var mı?',
            'Yükümlülük mezuniyetten kaç ay sonra başlıyor?',
          ],
        },
      },
      {
        baslik: 'İlan metninde arayacağın kelimeler',
        liste: [
          '"karşılıksız" — geri ödeme yok demek.',
          '"mecburi hizmet", "zorunlu hizmet", "taahhüt" — çalışma yükümlülüğü var demek.',
          '"kredi" — geri ödemeli demek.',
          '"senet", "kefil" — mali yükümlülük doğuyor demek; sözleşmeyi dikkatle oku.',
        ],
        uyari:
          'İlanda hiçbiri yazmıyorsa kuruma sor ve cevabı yazılı al. "Burs" kelimesi tek başına ' +
          'karşılıksız olduğu anlamına gelmiyor.',
      },
    ],
    sss: [
      {
        soru: '"Burs" denilen her destek karşılıksız mı?',
        cevap:
          'Hayır. Bazı destekler kredi niteliğinde, bazıları zorunlu hizmet karşılığı veriliyor. İlan metnindeki koşullar bölümü belirleyici.',
      },
      {
        soru: 'Zorunlu hizmetten cayarsam ne olur?',
        cevap:
          'Genellikle ödenen tutar yasal faiziyle geri isteniyor. Sözleşmedeki cayma maddesi ne diyorsa o uygulanıyor.',
      },
      {
        soru: 'Senet imzalamam istenirse ne yapmalıyım?',
        cevap:
          'Senet ciddi bir mali yükümlülük. İmzalamadan önce sözleşmenin tamamını oku, anlamadığın maddeyi sor ve gerekirse bir yetişkinden görüş al.',
      },
    ],
    kaynaklar: [
      { etiket: 'Gençlik ve Spor Bakanlığı — KYGM', adres: 'https://kygm.gsb.gov.tr', kurum: 'Gençlik ve Spor Bakanlığı Kredi ve Yurtlar Genel Müdürlüğü', tur: 'kurum' },
    ],
    sonrakiAdim: {
      etiket: 'Açık bursları gör',
      yol: '/burslar',
      aciklama: 'Karşılıksız olup olmadığını kartlarda gösteriyoruz.',
    },
  }),

  metinRehberi({
    slug: 'burs-dolandiriciligi',
    guncelleme: '2026-08-25',
    baslik: 'Burs dolandırıcılığı nasıl anlaşılır?',
    ozet: 'Para isteyen hiçbir burs gerçek değil.',
    konu: 'burs',
    etiketler: ['dolandırıcılık', 'sahte burs', 'güvenlik', 'kişisel veri'],
    oneCikan: true,
    seoBaslik: 'Burs dolandırıcılığı: sahte burs ilanı nasıl anlaşılır?',
    aciklama: 'Gerçek burs başvurusu hiçbir aşamada para istemez. Başvuru ücreti, kart bilgisi ya da e-Devlet şifresi isteyen her talep dolandırıcılıktır.',
    hizliCevap:
      'Gerçek bir burs başvurusu senden hiçbir aşamada para istemez: başvuru ücreti, dosya ücreti ' +
      've "kontenjan ayırma" bedeli diye bir şey yoktur. Kart bilgisi, banka şifresi ya da ' +
      'e-Devlet şifresi isteyen her talep dolandırıcılıktır. Başvuruyu her zaman kurumun kendi ' +
      'resmî adresi üzerinden yap; sosyal medyadan gelen bağlantılara güvenme.',
    bloklar: [
      {
        paragraflar: [
          '[Burs başvuru dönemleri](/rehber/burslar-hangi-aylarda-acilir), dolandırıcılık girişimlerinin de arttığı dönemler. Hedef genellikle ' +
            'iki şey: küçük tutarlı ödemeler ve kişisel veriler.',
        ],
      },
      {
        baslik: 'Uyarı işaretleri',
        liste: [
          'Başvuru, dosya ya da işlem ücreti isteniyor.',
          'Kart numarası, CVV, banka şifresi ya da e-Devlet şifresi isteniyor.',
          'Adres kurumun resmî alan adı değil (benzer yazılmış, sonuna ek almış adresler).',
          '"Bugün son gün", "kontenjan bitiyor" gibi acele ettiren dil.',
          'Başvuru yalnızca WhatsApp ya da Instagram mesajıyla alınıyor.',
          'Kurumun kendi sitesinde böyle bir duyuru yok.',
          'Bursun koşulları belirsiz, ödeme tutarı gerçekçi olmayacak kadar yüksek.',
        ],
      },
      {
        baslik: 'Nasıl doğrularsın',
        sirali: [
          'Kurumun adını arama motorunda ara ve KENDİ resmî sitesine git.',
          'Duyuruyu o sitede gör; yoksa başvuru sahte olabilir.',
          'Adres çubuğundaki alan adını harf harf kontrol et.',
          'Şüphelendiğinde kurumun resmî telefonundan ara — mesajdaki numaradan değil.',
          'StajımVar\'da listelenen fırsatlarda "Resmî kaynak" bağlantısına bak; her kaydı kurumun kendi sayfasından doğruluyoruz.',
        ],
        uyari:
          'e-Devlet şifreni hiç kimseyle paylaşma. Hiçbir kurum, hiçbir burs başvurusu için ' +
          'e-Devlet şifreni istemez.',
      },
      {
        baslik: 'Dolandırıldıysan',
        liste: [
          'Ödeme yaptıysan bankanı hemen ara ve işlemi bildir.',
          'Kart bilgisi verdiysen kartı kapattır.',
          'e-Devlet şifreni paylaştıysan şifreni hemen değiştir.',
          'Durumu resmî makamlara bildir; ekran görüntülerini ve yazışmaları sakla.',
        ],
      },
    ],
    sss: [
      {
        soru: 'Burs başvurusu için ücret istenmesi normal mi?',
        cevap:
          'Hayır. Gerçek burs başvurularında ücret alınmaz. Ücret isteyen her ilan şüpheli kabul edilmelidir.',
      },
      {
        soru: 'Sosyal medyadan gelen burs bağlantısına güvenilir mi?',
        cevap:
          'Bağlantıya değil kuruma güvenilir. Duyuruyu kurumun kendi resmî sitesinde görmeden başvuru yapma.',
      },
      {
        soru: 'Kişisel bilgilerimi vermek zorunda mıyım?',
        cevap:
          'Başvuru için ad, öğrenci bilgisi ve iletişim gerekiyor; ancak banka şifresi, kart güvenlik kodu ve e-Devlet şifresi hiçbir başvuruda istenmez.',
      },
    ],
    kaynaklar: [
      { etiket: 'USOM ihbar ve bildirim sayfası', adres: 'https://www.usom.gov.tr/bildir', kurum: 'USOM — Ulusal Siber Olaylara Müdahale Merkezi', tur: 'belge', destekledigi: 'Şüpheli site ve dolandırıcılık girişiminin bildirileceği resmî kanal.' },
      { etiket: 'e-Devlet Kapısı', adres: 'https://www.turkiye.gov.tr', kurum: 'Cumhurbaşkanlığı Dijital Dönüşüm Ofisi', tur: 'kurum', destekledigi: 'e-Devlet şifresinin hiçbir başvuruda istenmediği; şifre işlemleri.' },
    ],
    sonrakiAdim: {
      etiket: 'Doğrulanmış bursları gör',
      yol: '/burslar',
      aciklama: 'Her kaydın resmî kaynağı kurumun kendi sayfasından doğrulanıyor.',
    },
  }),

  metinRehberi({
    slug: 'burs-basvuru-takvimi-takibi',
    /*
      Bu rehberde `dayanak` DEĞİL gerçek kaynak var: yazı "kurumların
      resmî duyuru sayfasını takip et" diyor ve okuyucuyu o sayfalara
      yollaması gerekiyordu. En büyük iki adres yazılıydı ama bağlantı
      yoktu; bulma işi okuyucuya kalıyordu.
    */
    kaynaklar: [
      {
        etiket: 'Gençlik ve Spor Bakanlığı — KYGM duyuruları',
        adres: 'https://kygm.gsb.gov.tr',
        kurum: 'Gençlik ve Spor Bakanlığı Kredi ve Yurtlar Genel Müdürlüğü',
        tur: 'kurum',
        destekledigi: 'KYK burs ve kredi başvuru döneminin ilan edildiği yer.',
      },
      {
        etiket: 'Burs/Kredi Başvuruları Başladı (12.10.2026)',
        adres: 'https://kygm.gsb.gov.tr/HaberDetaylari/1/303638/burs-kredi-basvurulari-basladi.aspx',
        kurum: 'GSB Kredi ve Yurtlar Genel Müdürlüğü',
        tur: 'belge',
        destekledigi: 'KYK burs/kredi başvurusunun 2026\'da beş gün (12-16 Ekim) açık kalması.',
      },
      {
        etiket: 'Yurt Başvuruları Duyurusu (19.08.2026)',
        adres: 'https://gsb.gov.tr/tr/duyuru/302548-yurt-basvurulari-duyurusu',
        kurum: 'Gençlik ve Spor Bakanlığı',
        tur: 'belge',
        destekledigi: 'KYK yurt başvurusunun 2026\'da 25-29 Ağustos tarihleri.',
      },
      {
        etiket: 'e-Devlet Kapısı',
        adres: 'https://www.turkiye.gov.tr',
        kurum: 'Cumhurbaşkanlığı Dijital Dönüşüm Ofisi',
        tur: 'kurum',
        destekledigi: 'KYK başvurusunun yapıldığı ve durumunun görüldüğü yer.',
      },
    ],
    guncelleme: '2026-12-10',
    baslik: 'Burs başvuru takvimi nasıl takip edilir?',
    ozet: 'Kaçırmamak bir sistem işi; hafızaya bırakılmıyor.',
    konu: 'burs',
    etiketler: ['takvim', 'hatırlatma', 'başvuru', 'takip'],
    aciklama:
      'Burs başvuru tarihleri nasıl takip edilir? Kaynak listesi, hatırlatma kurma ve ' +
      'belge dosyası hazırlama.',
    hizliCevap:
      'Burs kaçırmanın sebebi genellikle başvurmamak değil, tarihi kaçırmak. İşe yarayan yöntem şu: ' +
      'ilgilendiğin kurumların resmî duyuru sayfalarını tek bir listede topla, geçen yılın tarihlerini ' +
      'not et, takvimine iki hatırlatma koy ve belgeleri pencere açılmadan hazırla. ' +
      'StajımVar\'ın [fırsat takvimi](/firsat-takvimi) açılış ve kapanış günlerini ay ay gösteriyor.',
    bloklar: [
      {
        baslik: 'Üç adımlı sistem',
        sirali: [
          'Kaynak listesi: ilgilendiğin her kurumun DUYURU sayfasını yer imlerine ekle. Ana sayfa değil, duyuru sayfası.',
          'Geçmiş takvim: geçen yıl hangi hafta açıldığını not et. Kurumlar genellikle benzer haftalarda açıyor. Örneğin KYK yurt başvurusu 2026\'da 25-29 Ağustos, burs/kredi başvurusu 12-16 Ekim tarihlerindeydi.',
          'İki hatırlatma: tahmini tarihten bir hafta önce ve o gün.',
        ],
      },
      {
        baslik: '2027 için takvimine şimdiden yaz',
        tablo: {
          sutunlar: ['Ne', 'Ne zaman', 'Durum'],
          satirlar: [
            ['YKS başvurusu', '4 Şubat – 2 Mart 2027', 'ÖSYM açıkladı'],
            ['YKS', '19-20 Haziran 2027', 'ÖSYM açıkladı'],
            ['YKS sonuçları', '21 Temmuz 2027', 'ÖSYM açıkladı'],
            ['KYK yurt başvurusu', 'Ağustos sonu bekleniyor', 'Henüz açıklanmadı'],
            ['KYK burs/kredi başvurusu', 'Ekim başı-ortası bekleniyor', 'Henüz açıklanmadı'],
          ],
        },
        uyari:
          '"Bekleniyor" yazan satırlar 2026 takvimine dayanan tahmin. Hatırlatmanı o haftaya kur, ' +
          'ama tarihi Bakanlığın duyurusundan teyit etmeden plan yapma.',
      },
      {
        baslik: 'Belge dosyası',
        paragraflar: [
          'Başvuru pencereleri kısa. Belgeleri pencere açıldıktan sonra toplamaya başlamak, ' +
            'çoğu başvurunun kaçırılma sebebi. Yılın herhangi bir zamanında hazır tutulabilecek bir klasör:',
        ],
        kontrol: {
          baslik: 'Burs dosyası',
          maddeler: [
            'Öğrenci belgesi (başvuru döneminde yenile)',
            'Transkript',
            'İkametgâh ve nüfus kayıt örneği',
            'Aile gelir belgeleri',
            'Niyet mektubu taslağı',
            'Vesikalık fotoğraf',
            'Varsa sertifika ve başarı belgeleri',
          ],
        },
      },
      {
        baslik: 'Nereleri takip etmeli',
        liste: [
          'Kendi üniversitenin burs ve sağlık kültür daire başkanlığı duyuruları.',
          'Kendi bölümünün duyuru panosu ve e-posta listesi.',
          'İlgilendiğin vakıf ve derneklerin resmî siteleri.',
          'Belediyelerin öğrenci destek sayfaları.',
          'Meslek odaları ve sektör dernekleri.',
          '[StajımVar fırsat sayfası](/firsatlar) — kayıtları resmî kaynağıyla doğruluyoruz.',
        ],
        uyari:
          'Sosyal medyadaki "burs duyuru" hesaplarından gelen bilgiyi mutlaka kurumun kendi sayfasından ' +
          'doğrula. Yanlış tarih paylaşımları yaygın ve bir günlük fark başvuruyu kaçırtabiliyor.',
      },
    ],
    sss: [
      {
        soru: 'Aynı anda kaç bursa başvurabilirim?',
        cevap:
          'Sayı sınırı genellikle yok; sınır bursların kendi koşullarında. Ayrıntısı [aynı anda birden fazla burs](/rehber/ayni-anda-birden-fazla-burs) sayfasında.',
      },
      {
        soru: 'Başvuru tarihini kaçırdım, itiraz edebilir miyim?',
        cevap:
          'Kapanan başvuru pencereleri genellikle yeniden açılmıyor. Aynı dönemde açık olan başka bursları taramak daha verimli.',
      },
      {
        soru: 'Takvimi nereden görebilirim?',
        cevap:
          'StajımVar fırsat takviminde açılış ve son başvuru günleri ay ay listeleniyor; her kaydın resmî kaynak bağlantısı da kartın üzerinde.',
      },
    ],
    sonrakiAdim: {
      etiket: 'Fırsat takvimini aç',
      yol: '/firsat-takvimi',
      aciklama: 'Açılan ve kapanan başvurular ay ay.',
    },
  }),
];
