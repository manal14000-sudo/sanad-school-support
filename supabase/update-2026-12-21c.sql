-- ═══════════ تحديث 21 ديسمبر 2026 (ج): توقيع الحضور برمز QR ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره، ولا يمس الجداول الموجودة.
-- المشرفة تعرض رمز QR لاجتماع، والحاضرة تمسحه بجوالها فتكتب اسمها وتوقّع دون دخول المنصة.
-- الرمز لا يعمل إلا والتوقيع على الاجتماع مفتوح، ولا يكشف للحاضرة إلا عنوان الاجتماع وتاريخه.
create table if not exists private.sign_links (token text primary key, school text not null, meeting text not null, owner uuid, created_at timestamptz default now(), unique (school, meeting));

-- توحيد كتابة الاسم للمقارنة: المسافات والهمزات والتاء المربوطة والألف المقصورة والتطويل
create or replace function private.norm(n text) returns text language sql immutable set search_path = '' as
$$ select translate(regexp_replace(btrim(coalesce(n, '')), '\s+', ' ', 'g'), 'أإآةىـ', 'اااهي') $$;

create or replace function public.sign_link(meeting text, renew boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare k text; sc text := public.my_school();
begin
  if coalesce(public.my_role(), '') <> 'supervisor' then raise exception 'غير مسموح لدورك'; end if;
  if not exists (select 1 from public.meetings x where x.school = sc and x.id = sign_link.meeting) then raise exception 'الاجتماع غير موجود'; end if;
  if renew then delete from private.sign_links s where s.school = sc and s.meeting = sign_link.meeting; end if;
  select s.token into k from private.sign_links s where s.school = sc and s.meeting = sign_link.meeting;
  if k is null then
    k := replace(gen_random_uuid()::text, '-', ''); -- 32 حرفًا عشوائيًا يكفي، ويُبقي الرمز أقل ازدحامًا فيُمسح من بعيد
    insert into private.sign_links (token, school, meeting, owner) values (k, sc, sign_link.meeting, auth.uid());
  end if;
  return k;
end $$;

create or replace function public.sign_off(meeting text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
begin
  if coalesce(public.my_role(), '') <> 'supervisor' then raise exception 'غير مسموح لدورك'; end if;
  delete from private.sign_links s where s.school = public.my_school() and s.meeting = sign_off.meeting;
end $$;

-- ما تراه الحاضرة بعد المسح: اسم المدرسة ونوع الاجتماع وعنوانه وتاريخه ووقته ومكانه، وهل التوقيع مفتوح
create or replace function public.sign_info(t text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'school', (select g.data->>'name' from public.settings g where g.school = s.school and g.id = 'school'),
    'type', m.data->'type', 'title', m.data->'title', 'date', m.data->'date', 'from', m.data->'from', 'to', m.data->'to', 'place', m.data->'place',
    'open', coalesce(m.data->>'open', 'false') = 'true')
  from private.sign_links s join public.meetings m on m.school = s.school and m.id = s.meeting
  where s.token = t
$$;

create or replace function public.sign_by_token(t text, name text, title text, img text) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare s private.sign_links; m jsonb; n text := regexp_replace(btrim(coalesce(name, '')), '\s+', ' ', 'g'); ti text := btrim(coalesce(title, '')); w text; p public.profiles; k text; c int;
begin
  select * into s from private.sign_links where token = t;
  if s.token is null then raise exception 'هذا الرمز لم يعد صالحًا. اطلبي من المشرفة الرمز الجديد.'; end if;
  select data into m from public.meetings where school = s.school and id = s.meeting;
  if m is null then raise exception 'هذا الرمز لم يعد صالحًا. اطلبي من المشرفة الرمز الجديد.'; end if;
  if coalesce(m->>'open', 'false') <> 'true' then raise exception 'التوقيع على هذا الاجتماع مغلق.'; end if;
  if char_length(n) < 5 or char_length(n) > 60 or n !~ ' ' then raise exception 'اكتبي اسمك الثنائي أو الثلاثي.'; end if;
  if n ~ '[<>{}\\]' or ti ~ '[<>{}\\]' or char_length(ti) > 40 then raise exception 'تحققي من الاسم والصفة.'; end if;
  if coalesce(img, '') !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' or char_length(img) > 200000 then raise exception 'التوقيع غير صالح. وقّعي مرة أخرى.'; end if;
  select count(*) into c from public.signs x where x.school = s.school and x.data->>'meeting' = s.meeting;
  if c >= 300 then raise exception 'اكتمل عدد التوقيعات على هذا الاجتماع.'; end if;
  if exists (select 1 from public.signs x where x.school = s.school and x.data->>'meeting' = s.meeting and x.data->>'kind' = 'attend' and private.norm(x.data->>'name') = private.norm(n)) then
    raise exception 'سبق تسجيل حضور بهذا الاسم.'; end if;
  -- إن طابق الاسم معلمة أو مديرة واحدة في المدرسة يُربط التوقيع بها فيظهر في مكانها من الكشف
  select count(*) into c from public.profiles x where x.school = s.school and x.role in ('teacher', 'principal') and private.norm(x.name) = private.norm(n);
  if c = 1 then select * into p from public.profiles x where x.school = s.school and x.role in ('teacher', 'principal') and private.norm(x.name) = private.norm(n);
  else
    select count(*) into c from public.profiles x where x.school = s.school and x.role in ('teacher', 'principal') and private.norm(x.first) = split_part(private.norm(n), ' ', 1) and private.norm(x.family) = regexp_replace(private.norm(n), '^.* ', '');
    if c = 1 then select * into p from public.profiles x where x.school = s.school and x.role in ('teacher', 'principal') and private.norm(x.first) = split_part(private.norm(n), ' ', 1) and private.norm(x.family) = regexp_replace(private.norm(n), '^.* ', ''); end if;
  end if;
  if p.id is not null then
    w := p.id::text; k := s.meeting || '_' || w;
    if exists (select 1 from public.signs x where x.school = s.school and x.id = k) then raise exception 'سبق تسجيل حضورك على هذا الاجتماع.'; end if;
    if ti = '' then ti := coalesce(nullif(p.subject, ''), case when p.role = 'principal' then 'مديرة المدرسة' else 'معلمة' end); end if;
  else
    w := ''; k := s.meeting || '_q' || substr(md5(random()::text || clock_timestamp()::text), 1, 12);
  end if;
  insert into public.signs (school, id, owner, data) values (s.school, k, null,
    jsonb_build_object('meeting', s.meeting, 'kind', 'attend', 'name', n, 'title', ti, 'who', w, 'img', img, 'via', 'qr', 'at', now()))
    returning data->>'name' into n;
  return n;
end $$;

revoke execute on function public.sign_link(text, boolean), public.sign_off(text), public.sign_info(text), public.sign_by_token(text, text, text, text) from public, anon;
grant execute on function public.sign_link(text, boolean), public.sign_off(text) to authenticated;
grant execute on function public.sign_info(text), public.sign_by_token(text, text, text, text) to anon, authenticated;
