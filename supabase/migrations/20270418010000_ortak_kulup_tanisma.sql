-- ORTAK KULÜP DE TANIŞIKLIK SAYILIYOR
--
-- Kullanıcı kararı (28 Aralık 2026):
--   · Aynı kulüpteki iki öğrenci, alanları farklı olsa da bağlantı kurabilir
--     ve mesaj isteği gönderebilir.
--   · Ne alanı ne kulübü ortak olanlar YENİ mesaj isteği gönderemez
--     (8 Aralık 2026 kararı; bugüne kadar sunucuda uygulanmamıştı).
--
-- Değişmeyenler: süren sohbetler ve bekleyen istekler, işveren–aday
-- mesajlaşması, engel, hız sınırı, paylaşım ve profil görünürlüğü.
--
-- RESMÎ HESAP her kulübün üyesi. Ortak kulüp sayılsaydı bütün kulüp üyeleri
-- onunla "tanışık" olurdu; o yüzden kulüp kuralının dışında. Mesajda ise
-- bugünkü hâli korunuyor: resmî hesaba yazılabiliyor, o da yazabiliyor.

create or replace function sosyal_gizli.ortak_kulupte(hedef uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.community_members ben
      join public.community_members o on o.sector_id = ben.sector_id
      join public.sectors s on s.id = ben.sector_id and s.aktif
     where ben.profile_id = auth.uid()
       and o.profile_id = hedef
       and hedef <> auth.uid()
       and not exists (
         select 1 from public.social_profiles sp
          where sp.profile_id in (auth.uid(), hedef)
            and (sp.resmi_mi or sp.sirket_id is not null)
       )
  )
$$;
revoke all on function sosyal_gizli.ortak_kulupte(uuid) from public, anon, authenticated;

create or replace function sosyal_gizli.baglanabilir(hedef uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    sosyal_gizli.ayni_sektorde(hedef)
    or sosyal_gizli.alanlar_iliskili(sosyal_gizli.mesleki_alan(auth.uid()), sosyal_gizli.mesleki_alan(hedef))
    or sosyal_gizli.ortak_kulupte(hedef),
    false)
$$;
comment on function sosyal_gizli.baglanabilir(uuid) is
  'Bağlantı kuralı (20270418010000): aynı sektör, aynı/ilişkili mesleki alan YA DA ortak kulüp. Profil görünürlüğü buna bağlı değil.';

-- Öğrenciler arasında YENİ mesaj isteği açılabilir mi?
create or replace function sosyal_gizli.mesaj_istegi_acik(hedef uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select sosyal_gizli.bagli_mi(auth.uid(), hedef)
      or sosyal_gizli.baglanabilir(hedef)
      or exists (select 1 from public.social_profiles sp
                  where sp.profile_id in (auth.uid(), hedef) and sp.resmi_mi)
$$;
revoke all on function sosyal_gizli.mesaj_istegi_acik(uuid) from public, anon, authenticated;

-- Arayüz için: "Mesaj" düğmesi çizilsin mi? Kuralın kendisi mesaj_gonder'de.
create or replace function public.mesaj_istegi_acik_mi(hedef uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    auth.uid() is not null and hedef <> auth.uid()
    and not sosyal_gizli.engelli_mi(hedef)
    and (sosyal_gizli.sohbet_var_mi(auth.uid(), hedef) or sosyal_gizli.mesaj_istegi_acik(hedef)),
    false)
$$;
revoke all on function public.mesaj_istegi_acik_mi(uuid) from public, anon;
grant execute on function public.mesaj_istegi_acik_mi(uuid) to authenticated;

-- mesaj_gonder'e tek kapı ekleniyor; gövdenin geri kalanı aynen kalıyor
-- (20270104010000 ile aynı yöntem).
do $goc$
declare
  tanim text := pg_get_functiondef('public.mesaj_gonder(uuid,text)'::regprocedure);
  capa  text := 'gorunur := isveren_akisi or sosyal_gizli.sosyal_gorunur(p_alici);';
begin
  if (length(tanim) - length(replace(tanim, capa, ''))) <> length(capa) then
    raise exception 'mesaj_gonder beklenen tek görünürlük satırını içermiyor';
  end if;
  execute replace(tanim, capa, capa || E'\n  if s.id is null and gorunur and not isveren_akisi and not sosyal_gizli.mesaj_istegi_acik(p_alici) then\n    raise exception ''farkli-alan'' using errcode = ''P0001'';\n  end if;');
end
$goc$;
