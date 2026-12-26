/*
  PANEL: OKUL VE BÖLÜMÜ SIFIRLA (20 Aralık 2026)

  "ODTÜ – Tıp" gibi olmayan eşleşmeler yönetim → Öğrenciler'de işaretleniyor
  (YÖK Atlas listesi istemcide). Yönetici "Okul/bölümü sıfırla" diyince
  okul, fakülte ve bölüm boşalıyor; öğrenci siteye girince temel bilgi
  penceresi okulunu ve bölümünü yeniden soruyor.
*/

create or replace function public.yonetim_okul_bolum_sifirla(p_kisi uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'yonetim_okul_bolum_sifirla yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;
  update public.student_profiles
     set university = null, faculty = null, department = null, updated_at = now()
   where id = p_kisi;
  if not found then
    raise exception 'kisi-yok' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.yonetim_okul_bolum_sifirla(uuid) from public, anon;
grant execute on function public.yonetim_okul_bolum_sifirla(uuid) to authenticated;
