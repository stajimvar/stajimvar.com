/**
 * Staj / İş Tercihleri ekranı — kaynak denetimi (mobil, 14 Aralık 2026).
 * Düz JS: tip denetimine Node tipleri eklemeden dosya okunuyor
 * (kaynak-denetimi.test.js ile aynı neden).
 *
 * Neyi koruyor: başlıklar; alanlar ve sırası (veride olmayan Şehir ve staj
 * pozisyonu YOK); kaydet düğmesi değişiklik yokken kapalı, kaydederken
 * meşgul, hatada değerler korunur; kaydedilmemiş değişiklikle çıkışta onay;
 * klavye kaçınması; dört durum (yükleniyor, giriş yok, hata, satır yok);
 * paket eklenmeden Modal + FlatList seçici; çipler satır kırıyor.
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
const kod = (yol) => oku(yol).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');

const EKRAN = kod('app/tercihler/[tur].tsx');
const STAJ = EKRAN.slice(EKRAN.indexOf('function StajAlanlari'), EKRAN.indexOf('function IsAlanlari'));
const IS = EKRAN.slice(EKRAN.indexOf('function IsAlanlari'), EKRAN.indexOf('function AlanKarti'));
const basliklar = (k) => [...k.matchAll(/<AlanKarti simge="[^"]+" baslik="([^"]+)">/g)].map((m) => m[1]);

test('başlıklar ve tek dinamik rota: yalnız staj ve is', () => {
  expect(EKRAN).toMatch(/BASLIK\(tur === 'is' \? 'İş Tercihleri' : tur === 'staj' \? 'Staj Tercihleri' : 'Tercihler'\)/);
  expect(EKRAN).toMatch(/const tur: TercihTuru \| null = ham === 'staj' \|\| ham === 'is' \? ham : null;/);
  expect(EKRAN).toMatch(/if \(!tur\) return mesaj\('Bu sayfa bulunamadı\.'\);/);
});

test('staj alanları: tür, başlangıç, süre, çalışma şekli — şehir ve pozisyon yok', () => {
  expect(basliklar(STAJ)).toEqual(['Staj türü', 'Başlangıç tarihi', 'Süre', 'Çalışma şekli']);
  expect(STAJ).not.toMatch(/Şehir|Pozisyon|isPozisyonlari/);
  /* Fark etmez = null, tek seçim. */
  expect(EKRAN).toMatch(/const FARK_ETMEZ = \{ id: BELIRTILMEDI, etiket: 'Fark etmez' \};/);
  expect(STAJ).toMatch(/<Cipler\s+tekli/);
  expect(STAJ).toMatch(/set\(\{ stajTuru: id === BELIRTILMEDI \? null : id \}\)/);
  expect(STAJ).toMatch(/\{ id: BELIRTILMEDI, etiket: 'Belirtilmedi' \}, \.\.\.STAJ_SURESI_SECENEKLERI/);
});

test('iş alanları: tür, pozisyonlar, başlangıç, çalışma şekli — şehir yok', () => {
  expect(basliklar(IS)).toEqual(['İş türü', 'İlgilendiğin pozisyonlar', 'Başlangıç tarihi', 'Çalışma şekli']);
  expect(EKRAN).not.toMatch(/Şehir/);
  expect(IS).toMatch(/<Pozisyonlar liste=\{t\.isPozisyonlari\}/);
});

test('pozisyonlar: × ile silinir, Ekle sınırda kapanır, uzunluk sınırlı', () => {
  const P = EKRAN.slice(EKRAN.indexOf('function Pozisyonlar'), EKRAN.indexOf('function SecimPenceresi'));
  expect(P).toMatch(/const dolu = liste\.length >= POZISYON_SINIRI;/);
  expect(P).toMatch(/accessibilityLabel=\{`\$\{x\} pozisyonunu kaldır`\}/);
  expect(P).toMatch(/<Ionicons name="close"/);
  expect(P).toMatch(/disabled=\{dolu\}/);
  expect(P).toMatch(/editable=\{!dolu\}/);
  expect(P).toMatch(/maxLength=\{POZISYON_EN_UZUN\}/);
  expect(P).toMatch(/const r = pozisyonEkle\(liste, girdi\);/);
});

test('ay seçici: paketsiz, liste aySecenekleri\'nden; aynı ay yeniden seçilince değer korunur', () => {
  const A = EKRAN.slice(EKRAN.indexOf('function AySecici'), EKRAN.indexOf('const SORUN_METNI'));
  expect(A).toMatch(/useMemo\(\(\) => aySecenekleri\(\), \[\]\)/);
  expect(A).toMatch(/deger=\{ayEtiketi\(deger\)\}/);
  expect(A).toMatch(/if \(id && ayniAy\(id, deger\)\) return;/);
  expect(A).toMatch(/sec\(id \|\| null\)/);
  /* Tarih seçici paketi yok. */
  expect(EKRAN).not.toMatch(/datetimepicker|date-picker|DateTimePicker/i);
  expect(EKRAN).toMatch(/<Modal visible=\{pencere !== null\}/);
  expect(EKRAN).toMatch(/<FlatList/);
});

test('kaydet: değişiklik yokken kapalı, kaydederken meşgul, hatada değerler korunur, başarıda geri', () => {
  expect(EKRAN).toMatch(/const degisti = p\.degistiMi\(kayitli, t\);/);
  expect(EKRAN).toMatch(/const kapali = !degisti \|\| durum !== 'bos';/);
  expect(EKRAN).toMatch(/accessibilityState=\{\{ disabled: kapali, busy: durum === 'kaydediliyor' \}\}/);
  expect(EKRAN).toMatch(/disabled=\{kapali\}/);
  expect(EKRAN).toMatch(/Tercihleri Kaydet/);
  expect(EKRAN).toMatch(/await tercihleriKaydet\(p\.kullaniciId, p\.govde\(t\)\);\s*setKayitli\(t\);\s*setDurum\('kaydedildi'\);/);
  /* Hata dalında t'ye dokunulmuyor. */
  const hata = EKRAN.slice(EKRAN.indexOf('} catch {', EKRAN.indexOf('const kaydet = async')), EKRAN.indexOf('const [ustKenar'));
  expect(hata).toMatch(/setHata\(KAYIT_HATASI\);/);
  expect(hata).not.toMatch(/setT\(/);
  expect(EKRAN).toMatch(/router\.canGoBack\(\) \? router\.back\(\) : router\.replace\('\/profil'\)/);
});

test('kaydedilmemiş değişiklikle çıkış: usePreventRemove + Alert', () => {
  expect(EKRAN).toMatch(/usePreventRemove\(degisti && !birak && durum !== 'kaydedildi'/);
  expect(EKRAN).toMatch(/Alert\.alert\('Değişiklikler kaydedilmedi'/);
  expect(EKRAN).toMatch(/setBirak\(true\);\s*repeat\(\);/);
});

test('klavye: KeyboardAvoidingView, kaydet çubuğu içinde; başlık yüksekliği ölçülüyor', () => {
  expect(EKRAN).toMatch(/<KeyboardAvoidingView style=\{s\.sayfa\} behavior="padding" keyboardVerticalOffset=\{ustKenar\}>/);
  const kav = EKRAN.slice(EKRAN.indexOf('<KeyboardAvoidingView'), EKRAN.indexOf('</KeyboardAvoidingView>'));
  expect(kav).toMatch(/style=\{\[s\.cubuk/);
  expect(EKRAN).toMatch(/measureInWindow/);
});

test('dört durum ve yetki: yükleniyor, giriş yok, hata (tekrar dene), öğrenci satırı yok', () => {
  expect(EKRAN).toMatch(/accessibilityLabel="Yükleniyor"/);
  expect(EKRAN).toMatch(/Tercihlerini düzenlemek için giriş yap\./);
  expect(EKRAN).toMatch(/return mesaj\(d\.mesaj, yukle\);/);
  expect(EKRAN).toMatch(/Bu hesabın öğrenci profili yok\./);
  /* Yalnız oturum sahibinin kendi satırı okunuyor. */
  expect(EKRAN).toMatch(/tamProfilOku\(kullaniciId\)/);
  expect(EKRAN).toMatch(/const kullaniciId = oturum\.durum === 'giris' \? oturum\.kullaniciId : null;/);
  /* Arayış kapalıyken dürüst not. */
  expect(EKRAN).toMatch(/arayışın şu an kapalı/);
});

test('360 dp: çipler satır kırar, metinler daralabilir, dokunma hedefleri ≥ 44', () => {
  expect(EKRAN).toMatch(/cipler: \{ flexDirection: 'row', flexWrap: 'wrap', gap: bosluk\.s \}/);
  expect(EKRAN).toMatch(/minHeight: 44,\s*maxWidth: '100%'/);
  expect(EKRAN).toMatch(/seciciMetni: \{ flex: 1, minWidth: 0/);
  expect(EKRAN).toMatch(/girdi: \{\s*flex: 1,\s*minWidth: 0,\s*minHeight: 48/);
  expect(EKRAN).toMatch(/satir: \{ minHeight: 48/);
  /* × düğmesi 32 + 2 × 8 hitSlop = 48. */
  expect(EKRAN).toMatch(/sil: \{ width: 32, height: 32/);
  expect(EKRAN).toMatch(/hitSlop=\{8\}/);
});
