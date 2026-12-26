import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const kaynak = readFileSync("src/components/Header.tsx", "utf8");

/*
  ÜST ÇUBUKTA LOGO İLE MENÜ PİLLERİ AYNI DİKEY MERKEZDE

  Canlıda 17 piksel kayıktı: 1600 pikselde logo bağlantısının merkezi
  y=19, "Fırsatlar" pilininki y=36. İki ayrı sebep ölçüldü, ikisi de
  aynı satırda:

  1) Tailwind v4 tarayıcısı, şablon dizesinde ara değer işaretine YAPIŞIK
     yazılmış son sınıfı aday olarak çıkarmıyor. `lg:translate-y-0` bu
     yüzden hiç üretilmiyordu; üretilen CSS'te kural 0 kez geçiyordu.
     Tailwind v4 kaydırmayı `transform` yerine `translate` özelliğiyle
     yazdığı için hesaplanan `transform` "none" görünüyor ama kap
     `-translate-y-1/2`yi masaüstünde de taşıyordu.
  2) Kap öğrencide sıradan blok kutuydu; satır içi bağlantının altına
     satır kutusu boşluğu ekleniyor, kap 31 piksel olurken bağlantı 28
     pikselde tepeye yapışıyordu (kalan 1,5 piksel).

  Ölçüm (üretim derlemesi, /firsatlar, logo bağlantısı vs "Fırsatlar"
  pili merkez farkı): 1024/1280/1600 pikselde -17 → 0.
*/
/*
  LOGO AKIŞTA (26 Aralık 2026): mutlak konumda ortalanan logo yandaki
  simgelerin genişliğini bilmiyordu; girişli ama profili yüklenmeyen hesapta
  390 pikselde sağ kümenin 22 piksel altına giriyordu (ölçüldü). Akışta
  kalınca kutular çakışamıyor; dikey kaydırma da hiç kalmadığı için yukarıdaki
  birinci hatanın sebebi ortadan kalktı.
*/
test("logo mutlak konumda değil; iki yan küme boşluğu bölüşüyor, daralan yalnız logo", () => {
  const logo = kaynak.indexOf("<Logo\n") > 0 ? kaynak.indexOf("<Logo\n") : kaynak.indexOf("<Logo\r\n");
  const kap = kaynak.slice(0, logo).match(/className=\{`order-2 [^`]*`\}/);
  assert.ok(kap, "logo kabının sınıf listesi bulunamadı");
  const sinif = kap[0];
  assert.doesNotMatch(sinif, /\babsolute\b|translate/);
  /* Kap bağlantı kadar yüksek: satır kutusu boşluğu kalmıyor. */
  assert.ok(/\bflex\b/.test(sinif) && sinif.includes("items-center"), "kap flex items-center olmalı");
  assert.ok(sinif.includes("min-w-0") && sinif.includes("lg:order-none") && sinif.includes("lg:shrink-0"));

  assert.match(kaynak, /className="order-1 flex flex-1 [^"]*lg:hidden"/, "sol küme boşluğu paylaşmalı");
  assert.match(kaynak, /className="order-3 [^"]*max-lg:flex-1 max-lg:justify-end[^"]*"/, "sağ küme boşluğu paylaşmalı");
  /* Punto kutunun genişliğinden; `Logo` değişkeni okumazsa yazı kutudan taşar. */
  assert.match(kaynak, /max-sm:\[container-type:inline-size\] max-sm:\[--logo-punto:min\(28px,20\.4cqw\)\]/);
  assert.match(readFileSync("src/components/Logo.tsx", "utf8"), /text-\[length:var\(--logo-punto,28px\)\]/);
  /* Ağım'ın kendi çubuğunda marka hâlâ mutlak; 320'de zile girmesin diye 360 altında 20 piksel. */
  assert.match(readFileSync("src/components/sosyal/AgimSayfasi.tsx", "utf8"), /<h1 className="[^"]*max-\[359px\]:text-\[20px\]/);
});

test("Header'da hiçbir sınıf ara değer işaretine yapışık yazılmıyor", () => {
  /*
    Yapışık yazım sessizce kayboluyor: derleme patlamıyor, sınıf gövdede
    duruyor, yalnız CSS kuralı üretilmiyor. Bu yüzden gözle değil testle
    yakalanıyor. Eşleşme sınıf adına benziyor mu diye bakılıyor: en az bir
    tire ya da iki nokta taşıyan, boşlukla ayrılmış son parça.
  */
  const sinifDizeleri = [...kaynak.matchAll(/className=\{`[\s\S]*?`\}/g)].map((e) => e[0]);
  const yapisiklar = sinifDizeleri.flatMap((d) =>
    [...d.matchAll(/[\s`]([A-Za-z][-A-Za-z0-9:/[\].%_]*[-:][-A-Za-z0-9:/[\].%_]*)\$\{/g)].map((e) => e[1]),
  );
  assert.deepEqual(yapisiklar, [], `şu sınıflar ara değere yapışık, CSS'leri üretilmez: ${yapisiklar.join(", ")}`);
});
