-- İLAN METNİNDEN ÜCRET VE SON BAŞVURU TARİHİ (27 Aralık 2026)
--
-- Açık ilanların kendi açıklamasında AÇIKÇA yazan ama alanı boş kalan iki
-- bilgi dolduruluyor. Yalnız metinde yazanı alıyoruz; tahmin yok.
--
-- 1) Son başvuru tarihi. Açıklamada "Application deadline: …" yazan ama
--    application_deadline'ı boş 5 ilan. İkisinin tarihi geçmiş ve ilan hâlâ
--    açık görünüyordu (Vodafone 28.10.2026, Mercari 30 Kasım 2026); tarih
--    yazılınca son başvurusu geçen ilan kuralıyla listeden düşüyor.
--    Mercari tarihleri Japonya saatiyle 23.59; sütun gün tutuyor, gün aynı.
--
-- 2) Ücret. Açıklamada "competitive salary/compensation" ya da Almanca
--    "Vergütung" yazan, is_paid'i boş 6 ilan. İçe aktarım kalıbı bu
--    ifadeleri tanımıyordu (automation/promote.py, aynı PR'da genişletildi).
--
-- Tekrar çalıştırılabilir: yalnız alanı hâlâ boş olan kayda dokunuyor.

update public.listings set application_deadline = '2026-10-28'
 where id = '7bce3603-363b-44f1-8d83-5d2754e00c85' and application_deadline is null; -- Vodafone Long Term Internship Program
update public.listings set application_deadline = '2026-11-30'
 where id = 'cb22c7be-e514-4e26-a046-62dcf9cd4874' and application_deadline is null; -- Mercari Software Engineer Internship
update public.listings set application_deadline = '2026-12-31'
 where id in ('c7cf8a2c-659e-439f-b990-a8bd167aa82a',  -- Mercari UI/UX Designer Internship
              '2d0b58b6-5bab-47c9-9074-e02d46ca64af',  -- Mercari Security Engineer Internship
              'ece1e02c-a003-4b67-a1da-3f2736fa7284')  -- Commencis Cloud Camp 2027
   and application_deadline is null;

update public.listings set is_paid = true
 where id in ('56167109-ba0b-43eb-bb31-a4fab317bbaa',  -- Evyap: "competitive salary"
              '8786ff7e-24a2-4f2f-b9fe-870d16145b27',  -- Lucida AI: "Competitive salary"
              'f2cec183-fdca-4765-9477-cb0b3ec7d10a',  -- Etribes: "Vergütung: 2.410€ brutto im Monat"
              'f2c6c744-19e8-42cd-8ffa-a893581e5b78',  -- inca: "competitive salary"
              '1a838fa0-5f45-4134-b8cf-db2fa2b70fb1',  -- Allianz: "attraktiven Vergütung"
              'feb00b92-f0bd-497d-ac7a-15a3c2f43fce')  -- Enter (Baupal): "wettbewerbsfähige Vergütung"
   and is_paid is null;
