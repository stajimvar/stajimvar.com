/*
  ÖĞRENCİLERE OTOMATİK E-POSTA KAPALI (1 Ocak 2027, kullanıcı kararı)

  ogrenci_epostasi_acik() false döndükçe öğrenci hesabına (profiles.role =
  'student') giden HİÇBİR otomatik e-posta kuyruğa alınmıyor:
    · notifications  (haftalık özet, takip edilen şirketin ilanı, yeni mesaj,
                      "hâlâ arıyor musun?") → site içi bildirim ve push SÜRÜYOR,
                      yalnız e-posta kopyası işaretlenip atlanıyor
    · ogrenci_hosgeldin_epostalari (hoş geldin)
    · eslesme_anlik_epostalari / eslesme_eposta_kosulari (eşleşme e-postaları)
    · digest_runs (kayıtlı arama günlük özeti)
  Şirket ve yönetici e-postaları (yeni başvuru, şirket talebi, ekip daveti,
  şirket hoş geldin, ilan kararı) değişmiyor. Kimlik (Supabase Auth)
  e-postaları ve hesap silme onayı bu göçün dışında.

  Kapalıyken yazılan satırlar "gönderildi/iptal" olarak işaretleniyor; geri
  açıldığında birikmiş eski e-postalar topluca gitmiyor.

  1 Ocak 2027'de ayrıca elle (göç dışı, veri/ayar) kapatıldı:
    · pg_cron işleri 'eslesme-epostasi', 'eslesme-ozeti',
      'ogrenci-hosgeldin-epostasi' (active = false)
    · GitHub iş akışları gunluk-ozet, eslesme-anlik, eslesme-epostasi (disabled)

  GERİ AÇMA
    1. ogrenci_epostasi_acik() işlevini `select true` yap (yeni göçle).
    2. select cron.alter_job(jobid, active := true) from cron.job
        where jobname in ('eslesme-epostasi','eslesme-ozeti','ogrenci-hosgeldin-epostasi');
    3. gh workflow enable gunluk-ozet.yml (ve eslesme-anlik.yml, eslesme-epostasi.yml)
  Tamamen kaldırmak için:
    drop trigger if exists zz_ogrenci_eposta_kapisi on public.notifications;
    drop trigger if exists zz_ogrenci_eposta_kapisi on public.ogrenci_hosgeldin_epostalari;
    drop trigger if exists zz_ogrenci_eposta_kapisi on public.eslesme_anlik_epostalari;
    drop trigger if exists zz_ogrenci_eposta_kapisi on public.eslesme_eposta_kosulari;
    drop trigger if exists zz_ogrenci_eposta_kapisi on public.digest_runs;
    drop function if exists public.ogrenci_eposta_kapisi();
    drop function if exists public.ogrenci_epostasi_acik();
*/

create or replace function public.ogrenci_epostasi_acik()
returns boolean language sql stable set search_path = public, pg_temp
as $$ select false $$;
revoke all on function public.ogrenci_epostasi_acik() from public, anon, authenticated;

/*
  Tek tetikleyici işlevi, beş tabloda. Ad "zz_" ile başlıyor: PostgreSQL aynı
  anlı BEFORE tetikleyicilerini ada göre sıralıyor; bu kapı mesaj_eposta_zamanla
  ve push_satir_hazirla'dan SONRA çalışıp son sözü söylüyor.
  Hata olursa e-posta GİTMESİN yönünde düşüyor.
*/
create or replace function public.ogrenci_eposta_kapisi()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  alici uuid;
begin
  if public.ogrenci_epostasi_acik() then
    return new;
  end if;

  /* Ayrı IF dalları: plpgsql NEW alanını yalnız çalışan dalda çözüyor. */
  if tg_table_name = 'notifications' then
    alici := new.recipient_id;
  elsif tg_table_name = 'ogrenci_hosgeldin_epostalari' then
    alici := new.user_id;
  else
    alici := new.student_id;
  end if;

  if not exists (select 1 from public.profiles p where p.id = alici and p.role = 'student') then
    return new;
  end if;

  if tg_table_name = 'notifications' then
    new.eposta_gonderildi_at := coalesce(new.eposta_gonderildi_at, now());
    new.eposta_son_hata := coalesce(new.eposta_son_hata, 'ogrenci-eposta-kapali');
  elsif tg_table_name = 'ogrenci_hosgeldin_epostalari' then
    new.gonderildi_at := coalesce(new.gonderildi_at, now());
    new.son_hata := coalesce(new.son_hata, 'ogrenci-eposta-kapali');
  elsif tg_table_name = 'digest_runs' then
    new.sent_at := coalesce(new.sent_at, now());
    new.last_error := coalesce(new.last_error, 'ogrenci-eposta-kapali');
  else
    new.iptal_neden := coalesce(new.iptal_neden, 'ogrenci-eposta-kapali');
  end if;
  return new;
exception when others then
  /* Kapı hata verirse e-posta gitmesin (zil ve push sürer). */
  raise warning 'ogrenci_eposta_kapisi: %', sqlerrm;
  if tg_table_name = 'notifications' then
    new.eposta_gonderildi_at := coalesce(new.eposta_gonderildi_at, now());
    new.eposta_son_hata := coalesce(new.eposta_son_hata, 'ogrenci-eposta-kapi-hatasi');
  elsif tg_table_name = 'ogrenci_hosgeldin_epostalari' then
    new.gonderildi_at := coalesce(new.gonderildi_at, now());
    new.son_hata := coalesce(new.son_hata, 'ogrenci-eposta-kapi-hatasi');
  elsif tg_table_name = 'digest_runs' then
    new.sent_at := coalesce(new.sent_at, now());
    new.last_error := coalesce(new.last_error, 'ogrenci-eposta-kapi-hatasi');
  else
    new.iptal_neden := coalesce(new.iptal_neden, 'ogrenci-eposta-kapi-hatasi');
  end if;
  return new;
end;
$$;
revoke all on function public.ogrenci_eposta_kapisi() from public, anon, authenticated;

drop trigger if exists zz_ogrenci_eposta_kapisi on public.notifications;
create trigger zz_ogrenci_eposta_kapisi before insert on public.notifications
  for each row execute function public.ogrenci_eposta_kapisi();

drop trigger if exists zz_ogrenci_eposta_kapisi on public.ogrenci_hosgeldin_epostalari;
create trigger zz_ogrenci_eposta_kapisi before insert on public.ogrenci_hosgeldin_epostalari
  for each row execute function public.ogrenci_eposta_kapisi();

drop trigger if exists zz_ogrenci_eposta_kapisi on public.eslesme_anlik_epostalari;
create trigger zz_ogrenci_eposta_kapisi before insert on public.eslesme_anlik_epostalari
  for each row execute function public.ogrenci_eposta_kapisi();

drop trigger if exists zz_ogrenci_eposta_kapisi on public.eslesme_eposta_kosulari;
create trigger zz_ogrenci_eposta_kapisi before insert on public.eslesme_eposta_kosulari
  for each row execute function public.ogrenci_eposta_kapisi();

drop trigger if exists zz_ogrenci_eposta_kapisi on public.digest_runs;
create trigger zz_ogrenci_eposta_kapisi before insert on public.digest_runs
  for each row execute function public.ogrenci_eposta_kapisi();

/* Hâlihazırda bekleyen öğrenci e-postaları da gitmesin. */
update public.notifications n
   set eposta_gonderildi_at = now(), eposta_son_hata = 'ogrenci-eposta-kapali'
 where n.eposta_gonderildi_at is null
   and exists (select 1 from public.profiles p where p.id = n.recipient_id and p.role = 'student');

update public.ogrenci_hosgeldin_epostalari h
   set gonderildi_at = now(), son_hata = 'ogrenci-eposta-kapali'
 where h.gonderildi_at is null;

update public.eslesme_anlik_epostalari e
   set iptal_neden = 'ogrenci-eposta-kapali'
 where e.sent_at is null and e.iptal_neden is null;

update public.eslesme_eposta_kosulari k
   set iptal_neden = 'ogrenci-eposta-kapali'
 where k.sent_at is null and k.iptal_neden is null;

update public.digest_runs r
   set sent_at = now(), last_error = 'ogrenci-eposta-kapali'
 where r.sent_at is null
   and exists (select 1 from public.profiles p where p.id = r.student_id and p.role = 'student');
