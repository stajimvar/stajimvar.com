-- İLGİ KULÜPLERİ
--
-- Kullanıcı isteği (28 Aralık 2026): üniversitelerdeki gibi sinema, tiyatro,
-- girişimcilik kulüpleri de olsun. Üyelik ve paylaşım altyapısı sektör
-- kulüpleriyle aynı (community_members, posts.kulup_id), bu yüzden aynı
-- tabloda duruyorlar; `tur` ile ayrılıyorlar.
--
-- İlan süzgeci, şirket formu ve telefon uygulaması `sectors` tablosunu
-- doğrudan okuyor. İlgi kulübü bir meslek alanı değil; oralara düşmesin diye
-- okuma kuralı yalnız sektörleri gösteriyor. Kulüp listesi
-- sosyal_topluluklar() ile geliyor ve hepsini gösteriyor.

alter table public.sectors add column if not exists tur text not null default 'sektor';
alter table public.sectors drop constraint if exists sectors_tur_gecerli;
alter table public.sectors add constraint sectors_tur_gecerli check (tur in ('sektor', 'ilgi'));

drop policy if exists "sektorler okunur" on public.sectors;
create policy "sektorler okunur" on public.sectors
  for select to authenticated using (aktif and tur = 'sektor');
drop policy if exists "sektorler ziyaretciye okunur" on public.sectors;
create policy "sektorler ziyaretciye okunur" on public.sectors
  for select to anon using (aktif and tur = 'sektor');

insert into public.sectors (slug, ad, sira, aktif, tur) values
  ('kulup-sinema',         'Sinema',              101, true, 'ilgi'),
  ('kulup-tiyatro',        'Tiyatro',             102, true, 'ilgi'),
  ('kulup-girisimcilik',   'Girişimcilik',        103, true, 'ilgi'),
  ('kulup-muzik',          'Müzik',               104, true, 'ilgi'),
  ('kulup-fotografcilik',  'Fotoğrafçılık',       105, true, 'ilgi'),
  ('kulup-kitap-edebiyat', 'Kitap ve Edebiyat',   106, true, 'ilgi'),
  ('kulup-gonulluluk',     'Gönüllülük',          107, true, 'ilgi'),
  ('kulup-oyun-espor',     'Oyun ve E-Spor',      108, true, 'ilgi'),
  ('kulup-gezi-doga',      'Gezi ve Doğa',        109, true, 'ilgi')
on conflict (slug) do nothing;
