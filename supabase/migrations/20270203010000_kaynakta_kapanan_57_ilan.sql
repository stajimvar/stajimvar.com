/*
  KAYNAĞINDA KAPANMIŞ 57 İLAN (30 Kasım 2026)

  14 günden uzun süredir doğrulanmamış 76 ilan tek tek açıldı. Workday
  sayfaları GitHub sunucusunda bot engeline takıldığı için otomasyon bu
  ilanları doğrulayamıyordu, ulaşamamak kapanma değil, o yüzden otomasyon
  kapatmıyordu. Tarayıcıda açıldı:

    Workday (35): sayfa "The page you are looking for doesn't exist" /
      "Aradığınız sayfa yok" diyor. Yöntem aynı gün açık iki Workday
      ilanıyla (pladis, CHANEL) sınandı, onlarda başlık ve Başvur
      düğmesi görünüyor.
    Diğerleri (16): ilan adresi kariyer ana sayfasına ya da açık ilan
      listesine yönleniyor ve ilan listede yok (SAP, SC Johnson,
      Kuzeyden, Coderspace, Protel, PlusMinusOne, Armut, SHFT, Novartis),
      Eczacıbaşı "Şu anda mevcut olmadığından bu işi görüntüleyemezsiniz",
      EGGER "Access to JobRequisition denied", emnify Greenhouse kaydı 404.

  Sonradan eklenen 6 (Bosch, FIFA, TSKB, BASF, Cummins, Festool) satırında
  gerekçesiyle yazıyor. Emin olunamayanlara (Danfoss, Dior, Balenciaga,
  Hilti, Renault, Aygaz, J.P. Morgan) ve açık görülenlere
  (TikTok, Fater, Coupang, pladis, CHANEL, EY, Formed) dokunulmuyor. Kurucu
  şirketlerinin ilanları listede yok.

  Kapatma otomasyonla aynı biçimde: durum `closed`, kaynak `kapali`.
  Silme yok. Yalnız hâlâ yayındaysa yazıyor.
*/
update public.listings
   set status = 'closed',
       source_status = 'kapali'
 where id in (
         'a494cf73-02a0-4840-a541-e2ee0ece715c',  -- Air Liquide: Supply Chain Internship
         '55ec251b-fc58-43d5-9d35-9b589f202d19',  -- Analog Devices: Embedded Software Engineering Intern
         '179c07ec-2e23-458e-9fd2-d29f5da354bf',  -- Analog Devices: Entegre Devre Tasarım Mühendisliği Stajyeri
         'c6f58adf-6b04-4d0c-9878-4b612afa9882',  -- Armut Teknoloji: Dijital Pazarlama Stajyeri — Display Kanalları
         '2013ba00-da58-4396-858f-b230ff88a134',  -- AstraZeneca: AZ201 – AstraZeneca Internship Program – Human Resources Intern
         'e6561752-45d8-4f1c-9264-5684c31d6a9d',  -- Aviagen: Veri Analizi Stajyeri
         '428abd3a-85bb-41d3-ab34-6db7238f3e59',  -- Coderspace: Sosyal Medya ve İçerik Stajyeri
         'e4055b44-361c-422d-bb9e-0bbf7fb7b968',  -- EGGER Türkiye: SID Staj Programı 2026
         '6edddbe6-2f46-4c92-a3a7-1296b8fe5626',  -- Eczacıbaşı: Kariyer Deneyim Sürüşü Stajyeri
         'd71dc20d-0815-4fc5-a42c-8c8e8c5094cb',  -- Eczacıbaşı: Kariyer Deneyim Sürüşü Stajyeri — Ticari Mükemmeliyet ve Büyüme
         '4367d4c7-95a0-4746-9935-ac552dfb1ca4',  -- Eczacıbaşı: Kariyer Deneyim Sürüşü Stajyeri — VitrA Karo Ürün Yönetimi
         '0bf0c3fe-cd62-407f-9300-89d04d0a7e08',  -- Eczacıbaşı: Kariyer Deneyim Sürüşü Stajyeri — İntema Satış Operasyonları
         'a0b857b6-f729-48cd-a9d0-7643c82ecc51',  -- Flender: Muhasebe ve Ticari Operasyon Stajyeri (Yarı Zamanlı)
         'a99af629-18c4-4d1c-a3bc-7ac259d1ae58',  -- Flender: Tedarik Zinciri ve Lojistik Stajyeri (Yarı Zamanlı)
         '057dc73c-94cf-4bca-8b8f-dcbae47500f4',  -- Haleon: Ruhsatlandırma (Regulatory Affairs) Stajyeri
         'ad533309-1f99-45fa-8f8b-741b992953d8',  -- Hellmann Worldwide Logistics: Roadfreight Intern
         '46debb0a-12a1-4645-be20-86d842b89daa',  -- Kantar Media: IT Systems & Network Administrator Trainee
         '59a183f0-34a4-477d-9130-e19f339f89ee',  -- Kenvue: Pazarlama Stajyeri — Neutrogena
         '33c2dff2-ba9c-4deb-9adf-49be586bde73',  -- Kuzeyden İçecek: Grafik Tasarım Stajyeri
         '2aeb2933-7f6c-4f3d-8c36-57e56676cfc0',  -- MUFG: Global Kurumsal Bankacılık Stajyeri
         'e0029868-6bf5-4b3d-8535-783344d9de7c',  -- Maersk: Soğuk Zincir Lojistiği ve Hasar Müşteri Deneyimi Stajyeri
         '6944e979-7ad5-4696-9417-8e2c5ccf564d',  -- Mastercard: Associate Consultant Intern, Summer Internship Program – 2027, Istanbu
         'af2cb018-8bcb-4935-b917-c48352c0f582',  -- Mastercard: Global Markets, Account Management & Product Management, Summer Intern
         '3b98a92a-e8a3-4de6-abc6-15cc71b88060',  -- Medtronic: Dolaylı Pazarlar Pazarlama Stajyeri
         'e9ad446c-80f6-474e-b851-d6bc3f96c56f',  -- Medtronic: Pazarlama Stajyeri
         'd97cc1ee-f5de-4e49-820b-519841e3e70d',  -- Medtronic: Sales Operations Intern
         'b041279f-786a-4357-ab0f-c5aee6f87013',  -- Mondelēz International: Uzun Dönem Üretim Stajyeri (Taste the Future)
         'f55d8b92-79ca-41bc-bf64-2a45fa39303e',  -- NREL: Graduate Internship — Digital Twin Development for Biorefinery Process
         'f5eff36e-0dca-4f52-b7f4-63a27f605b6d',  -- Novartis: Hukuk Stajyeri
         '7715e64b-1734-47b3-8483-2172c1b1dcae',  -- Organon: Intern - Demand Fulfilment Planning
         'f7a849a8-45f2-4d41-a38a-c8e7dcc662b6',  -- Otis: Intern, Quality Engrg
         '972d92a1-c1b4-4a39-85c7-ec9dce76f415',  -- Otis: Kalite Mühendisliği Uzun Dönem Stajyeri
         '7cfe444b-8b99-43fc-8768-023c3496a8db',  -- PUMA: Internship Planning E-Commerce Europe
         'cff3d1a3-d558-4c48-9812-e24bd647a8b1',  -- Pernod Ricard: SHAKE UP YOUR INTERNSHIP - 2027 Human Resources Interns
         '4d50407a-44e8-4966-b2c3-0ab376fd17ef',  -- Pfizer: MAPP Operasyonları Yarı Zamanlı Öğrenci
         '76aca329-2059-4e0b-a63f-a6533f526ee9',  -- PlusMinusOne: Pazarlama Tasarım Stajyeri
         'c5ef88ed-4a93-4de4-8b7f-1304ddcf56c9',  -- Prometeia: Finansal Risk Yönetimi Danışman Stajyeri
         '946b5f11-3cec-4615-abbc-07f1e2b8145d',  -- Protel: Eğitim Stajyeri
         'd0024f48-ceed-4bab-9a8b-fbf0928e7f81',  -- Richemont: Intern - Fashion Market Analyst (H/F)
         'a5019100-dab6-4c42-9bf8-f580e86ee7e3',  -- Rolls-Royce Solutions Türkiye: QHSE Yönetici Adayı (MT)
         '082e91e0-6d5e-41bf-9a2d-7e5221081089',  -- Rolls-Royce Solutions Türkiye: Satın Alma Yönetici Adayı (MT)
         '19cee4c0-5fa0-4d01-8b7c-a268b2e369fc',  -- SAP: SAP Young Professionals Programı Türkiye 2026
         '8f38e085-38e6-4fdb-aab6-df554525158c',  -- SC Johnson: Intern, Human Resources
         'fbf81b32-72f7-4cef-a379-c040a87b7dad',  -- SC Johnson: Satış Operasyonları ve Analitik Stajyeri
         '380061e2-5ffb-4ec0-95e3-5651fbef3a53',  -- SC Johnson: İnsan Kaynakları Stajyeri
         'ef943efd-74d6-4f92-b329-f95021ae02c4',  -- SHFT: Vibe Coder Stajyeri
         '5acd4bc8-2c6f-4590-81e1-b86f55e09f62',  -- The Magnum Ice Cream Company: Kalite Stajyeri
         '44776ad4-c63b-4008-b7ae-4f0738760d5b',  -- Van Cleef & Arpels: High Jewelry Business Development Assistant
         '74018f87-3a89-4e50-9610-896d348bbb9f',  -- Van Cleef & Arpels: Internship - High Jewelry Business Development Assistant
         'b25cc736-e359-46d3-aaad-ffd608b34496',  -- emnify: Marketing Internship
         '2a151bb2-a303-428d-8ed6-bcb61956f79f',  -- papernest: Chief of Staff Intern
         '55f7c3af-9afc-4ffc-8e59-548b16f18caf',  -- Bosch: SmartRecruiters kaydı active=false
         'f6e9d8c7-857d-40a7-b05c-019ab955b649',  -- FIFA: ilan adresi kariyer ana sayfasına yönleniyor
         '476996e6-864c-48a6-9859-afeb8b2c9ecd',  -- TSKB: ilan adresi açık ilan listesine yönleniyor, ilan listede yok
         '4e382a89-a18d-4c55-85ed-e2a14476e168',  -- BASF: "not available at this time"
         '3139a257-3cab-48d8-a4ca-efa091cb18d6',  -- Cummins: "has expired"
         '2671112b-fbe6-4280-af78-8aa6d4ead0ad'   -- Festool: "derzeit nicht verfügbar"
       )
   and status = 'published';
