-- ════════════════════════════════════════════════════════════════
--  سَنَد | للدعم المدرسي — قاعدة البيانات والصلاحيات (Supabase)
--  غيّري البريد في السطر التالي إلى بريد مشرفة الدعم، ثم شغّلي الملف كاملًا
--  في SQL Editor. يمكن تشغيله أكثر من مرة دون فقد البيانات.
-- © أ. منال محمود النمري — جميع الحقوق محفوظة
-- ════════════════════════════════════════════════════════════════
create schema if not exists private;
create table if not exists private.owner (email text primary key);
delete from private.owner;
insert into private.owner values (lower('ضعي-بريدك-هنا@example.com'));

do $$ begin
  if exists (select 1 from private.owner where email like 'ضعي%') then
    raise exception 'اكتبي بريد مشرفة الدعم في أعلى الملف قبل التشغيل';
  end if;
end $$;

-- ───────────── الحسابات والأدوار ─────────────
-- كل مدرسة معزولة عن غيرها. تبدأ المنصة بمدرسة واحدة «main»، ويتوسع الجدول لاحقًا لمدارس المحافظة
create table if not exists public.schools (id text primary key, name text not null, created_at timestamptz not null default now());
insert into public.schools values ('main','المدرسة الأولى') on conflict do nothing;
alter table public.schools enable row level security;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school text not null default 'main' references public.schools(id),
  email text, phone text not null default '',
  first text not null default '', father text not null default '', family text not null default '',
  name text generated always as (trim(both ' ' from first || ' ' || father || ' ' || family)) stored,
  subject text not null default '',
  requested text not null default 'teacher',
  role text not null default 'pending' check (role in ('supervisor','principal','teacher','pending','disabled')),
  seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create or replace function public.my_role() returns text
language sql stable security definer set search_path = '' as
$$ select coalesce((select role from public.profiles where id = auth.uid()), 'none') $$;

create or replace function public.my_school() returns text
language sql stable security definer set search_path = '' as
$$ select school from public.profiles where id = auth.uid() $$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as
$$ select public.my_role() in ('supervisor','principal','teacher') $$;

-- كل حساب جديد «بانتظار الاعتماد»، إلا بريد المشرفة المحدد أعلاه
create or replace function private.on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, phone, first, father, family, subject, requested, role) values (
    new.id, lower(new.email),
    left(coalesce(new.raw_user_meta_data->>'phone',''), 20),
    left(trim(coalesce(new.raw_user_meta_data->>'first','')), 40),
    left(trim(coalesce(new.raw_user_meta_data->>'father','')), 40),
    left(trim(coalesce(new.raw_user_meta_data->>'family','')), 40),
    left(coalesce(new.raw_user_meta_data->>'subject',''), 120),
    case when new.raw_user_meta_data->>'requested' = 'principal' then 'principal' else 'teacher' end,
    case when exists (select 1 from private.owner o where o.email = lower(new.email)) then 'supervisor' else 'pending' end
  ) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists sanad_signup on auth.users;
create trigger sanad_signup after insert on auth.users for each row execute function private.on_signup();
update public.profiles set role = 'supervisor' where email in (select email from private.owner);

create or replace function private.guard_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  new.id := old.id; new.email := old.email; new.school := old.school; new.created_at := old.created_at; new.requested := old.requested;
  if public.my_role() <> 'supervisor' then new.role := old.role; end if;
  if old.id = auth.uid() then new.role := old.role; end if;  -- لا تغيّر المشرفة دورها بالخطأ
  return new;
end $$;
drop trigger if exists guard on public.profiles;
create trigger guard before update on public.profiles for each row execute function private.guard_profile();

alter table public.profiles enable row level security;
drop policy if exists r on public.profiles; drop policy if exists u on public.profiles;
create policy r on public.profiles for select to authenticated using (id = auth.uid() or (public.is_member() and school = public.my_school()));
create policy u on public.profiles for update to authenticated
  using (id = auth.uid() or (public.my_role() = 'supervisor' and school = public.my_school())) with check (id = auth.uid() or public.my_role() = 'supervisor');
-- البريد والجوال لا يظهران إلا لصاحبته والمشرفة
revoke all on public.profiles from anon, authenticated;
grant select (id, school, name, first, father, family, subject, requested, role, seen_at, created_at) on public.profiles to authenticated;
grant update (first, father, family, phone, subject, role, seen_at) on public.profiles to authenticated;

drop function if exists public.member_contacts();
create function public.member_contacts() returns table (id uuid, email text, phone text)
language sql stable security definer set search_path = '' as
$$ select p.id, p.email, p.phone from public.profiles p where p.id = auth.uid() or (public.my_role() = 'supervisor' and p.school = public.my_school()) $$;

-- ───────────── جداول المنصة ─────────────
do $$ declare t text; begin
  foreach t in array array['reports','swot','plans','proposals','programs','progress','certificates',
                           'communities','posts','comments','links','events','notifications','settings','awards'] loop
    execute format('create table if not exists public.%I (
      id text not null default gen_random_uuid()::text,
      school text not null default ''main'' references public.schools(id),
      owner uuid references public.profiles(id) on delete set null,
      data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 400000),
      created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists r on public.%I', t);
    execute format('drop policy if exists i on public.%I', t);
    execute format('drop policy if exists u on public.%I', t);
    execute format('drop policy if exists d on public.%I', t);
    execute format('drop policy if exists tenant on public.%I', t);
    execute format('create policy tenant on public.%I as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object or undefined_object then null; end;
  end loop;
end $$;

-- المالكة والاسم والتاريخ يكتبها الخادم، لا المتصفح
create or replace function private.stamp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.owner := auth.uid(); new.school := public.my_school(); new.created_at := now();
    new.data := new.data || jsonb_build_object('author', (select name from public.profiles where id = auth.uid()),
                                               'authorRole', public.my_role());
  else
    new.id := old.id; new.owner := old.owner; new.school := old.school; new.created_at := old.created_at;
    new.data := new.data || jsonb_build_object('author', old.data->'author', 'authorRole', old.data->'authorRole');
  end if;
  new.updated_at := now();
  return new;
end $$;

create or replace function private.notify(_to text, _text text, _route text) returns void
language sql security definer set search_path = '' as
$$ insert into public.notifications (school, data) values (coalesce(public.my_school(),'main'), jsonb_build_object('to', _to, 'text', _text, 'route', _route)) $$;

-- مسار اعتماد المقترحات والورش: المعلمة ← المديرة ← المشرفة
create or replace function private.workflow() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r text := public.my_role(); o text; n text; h jsonb; title text; what text; rt text;
begin
  if auth.uid() is null then return new; end if;
  what := case tg_table_name when 'proposals' then 'المقترح' else 'الورشة' end;
  rt := case tg_table_name when 'proposals' then 'proposals' else 'training' end;
  title := coalesce(new.data->>'title','');
  if tg_op = 'INSERT' then
    n := case when tg_table_name = 'programs' and r = 'supervisor' then coalesce(new.data->>'status','draft') when r in ('principal','supervisor') then 'forwarded' else 'submitted' end;
    h := '[]'::jsonb; o := '';
  else
    o := old.data->>'status'; n := new.data->>'status'; h := coalesce(old.data->'history','[]'::jsonb);
    if old.owner is distinct from auth.uid() then
      -- نص صاحبة المقترح محفوظ: المراجِعة تغيّر الحالة والملاحظة فقط
      if o is not distinct from n and r <> 'supervisor' then new.data := old.data;
      else new.data := old.data || jsonb_strip_nulls(jsonb_build_object('status', n, 'note', coalesce(new.data->'note','""'::jsonb),
        'linked', new.data->'linked', 'required', new.data->'required', 'hours', new.data->'hours')); end if;
    end if;
    if o is distinct from n and not (
         (old.owner = auth.uid() and o = 'returned' and n = 'submitted')
      or (r = 'principal' and o = 'submitted' and n in ('forwarded','returned') and old.owner is distinct from auth.uid())
      or (r = 'supervisor' and o = 'forwarded' and n in ('approved','returned','rejected'))
      or (r = 'supervisor' and tg_table_name = 'programs' and old.owner = auth.uid())
    ) then raise exception 'هذا الانتقال غير مسموح لدورك'; end if;
    if old.owner = auth.uid() and r <> 'supervisor' and o <> 'returned' then
      raise exception 'لا يمكن التعديل أثناء المراجعة أو بعد الاعتماد';
    end if;
  end if;
  if o is distinct from n then
    h := h || jsonb_build_array(jsonb_build_object('at', now(), 'status', n, 'role', r,
      'by', (select name from public.profiles where id = auth.uid()), 'note', coalesce(new.data->>'note','')));
    if n = 'submitted' then perform private.notify('role:principal', what || ' «' || title || '» بانتظار اطلاعك', rt);
    elsif n = 'forwarded' then perform private.notify('role:supervisor', what || ' «' || title || '» محال إليك للاعتماد', rt); end if;
    if tg_op = 'UPDATE' and old.owner is distinct from auth.uid() then
      perform private.notify(old.owner::text, case n when 'forwarded' then 'اطلعت المديرة على «' || title || '» وأحالته إلى المشرفة'
        when 'approved' then 'تم اعتماد «' || title || '»، شكرًا لمبادرتك' when 'returned' then 'أعيد «' || title || '» إليك للتعديل'
        else 'تحديث على «' || title || '»' end, rt);
    end if;
    if n = 'approved' and tg_table_name = 'programs' then perform private.notify('role:teacher', 'برنامج تدريبي جديد: ' || title, 'training'); end if;
  end if;
  new.data := new.data || jsonb_build_object('status', n, 'history', h);
  return new;
end $$;

-- نسبة المشاهدة تُحسب في الخادم من المقاطع المشاهَدة فعلًا (كل مقطع 5 ثوانٍ)
create or replace function private.calc_progress() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p jsonb; v jsonb; tot int := 0; don int := 0; c int; k int;
begin
  if auth.uid() is null then return new; end if;
  new.id := auth.uid()::text || '_' || coalesce(new.data->>'program','');
  select data into p from public.programs where school = public.my_school() and id = new.data->>'program' and data->>'status' = 'approved';
  if p is null then raise exception 'البرنامج غير متاح'; end if;
  for v in select * from jsonb_array_elements(coalesce(p->'videos','[]'::jsonb)) loop
    k := greatest(1, ceil(coalesce((v->>'duration')::numeric, 0) / 5))::int;
    select count(distinct s::int) into c from jsonb_array_elements_text(coalesce(new.data->'v'->(v->>'id')->'segs','[]'::jsonb)) s where s::int between 0 and k - 1;
    tot := tot + k; don := don + c;
  end loop;
  new.data := new.data || jsonb_build_object('pct', case when tot = 0 then 0 else round(100.0 * don / tot) end);
  return new;
end $$;

create or replace function private.check_certificate() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p jsonb; g jsonb;
begin
  if auth.uid() is null then return new; end if;
  new.id := auth.uid()::text || '_' || coalesce(new.data->>'program','');
  select data into p from public.programs where school = public.my_school() and id = new.data->>'program' and data->>'status' = 'approved';
  select data into g from public.progress where school = public.my_school() and id = new.id;
  if p is null or g is null or (g->>'pct')::numeric < coalesce((p->>'required')::numeric, 95)
     or (coalesce((p->>'needPapers')::boolean, false) and not coalesce((g->>'papers')::boolean, false))
  then raise exception 'لم تكتمل شروط الشهادة بعد'; end if;
  new.data := jsonb_build_object('program', new.data->>'program', 'title', p->>'title', 'hours', p->'hours', 'date', now(),
    'serial', 'SND-' || to_char(now(),'YYYY') || '-' || upper(substr(md5(new.id),1,6)));
  return new;
end $$;

create or replace function private.on_publish() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.data->>'status' = 'published' and (tg_op = 'INSERT' or old.data->>'status' is distinct from 'published') then
    perform private.notify('role:teacher', 'نُشرت خطة جديدة: ' || coalesce(new.data->>'title',''), 'plans');
    perform private.notify('role:principal', 'نُشرت خطة جديدة: ' || coalesce(new.data->>'title',''), 'plans');
  end if; return null;
end $$;

create or replace function private.on_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if new.data->>'kind' is not null then return null; end if;
  select owner into o from public.posts where school = new.school and id = new.data->>'post';
  if o is not null and o <> auth.uid() then
    perform private.notify(o::text, coalesce(new.data->>'author','زميلة') || ' علّقت على مناقشتك', 'communities');
  end if; return null;
end $$;

-- التكريم: يُتحقق من المعلمة ويُكتب اسمها من سجلها، ثم يصلها إشعار
create or replace function private.on_award() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n text;
begin
  if auth.uid() is null then return new; end if;
  select name into n from public.profiles where id::text = new.data->>'to' and school = public.my_school() and role = 'teacher';
  if n is null then raise exception 'اختاري معلمة مسجلة في مدرستك'; end if;
  new.data := new.data || jsonb_build_object('toName', n);
  if tg_op = 'INSERT' then
    perform private.notify(new.data->>'to', 'كرّمتك أ. ' || (select name from public.profiles where id = auth.uid()) || ': ' || left(coalesce(new.data->>'text',''), 80), 'honor');
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['reports','swot','plans','proposals','programs','progress','certificates','communities','posts','comments','links','events','settings','awards'] loop
    execute format('drop trigger if exists z_stamp on public.%I', t);
    execute format('create trigger z_stamp before insert or update on public.%I for each row execute function private.stamp()', t);
  end loop;
end $$;
drop trigger if exists a_flow on public.proposals; create trigger a_flow before insert or update on public.proposals for each row execute function private.workflow();
drop trigger if exists a_flow on public.programs;  create trigger a_flow before insert or update on public.programs  for each row execute function private.workflow();
drop trigger if exists a_calc on public.progress;  create trigger a_calc before insert or update on public.progress  for each row execute function private.calc_progress();
drop trigger if exists a_cert on public.certificates; create trigger a_cert before insert on public.certificates for each row execute function private.check_certificate();
drop trigger if exists a_award on public.awards; create trigger a_award before insert or update on public.awards for each row execute function private.on_award();
drop trigger if exists n_pub on public.plans; create trigger n_pub after insert or update on public.plans for each row execute function private.on_publish();
drop trigger if exists n_com on public.comments; create trigger n_com after insert on public.comments for each row execute function private.on_comment();

-- ───────────── سياسات الصلاحيات (RLS) ─────────────
do $$ declare t text; begin
  -- تديرها المشرفة ويقرؤها جميع الأعضاء
  foreach t in array array['swot','communities','events','settings'] loop
    execute format('create policy r on public.%I for select to authenticated using (public.is_member())', t);
  end loop;
  foreach t in array array['reports','swot','plans','communities','events','settings'] loop
    execute format('create policy i on public.%I for insert to authenticated with check (public.my_role() = ''supervisor'')', t);
    execute format('create policy u on public.%I for update to authenticated using (public.my_role() = ''supervisor'') with check (public.my_role() = ''supervisor'')', t);
    execute format('create policy d on public.%I for delete to authenticated using (public.my_role() = ''supervisor'')', t);
  end loop;
  -- يضيفها الأعضاء، وتعدّلها صاحبتها، وتشرف عليها المشرفة
  foreach t in array array['posts','comments','links'] loop
    execute format('create policy r on public.%I for select to authenticated using (public.is_member())', t);
    execute format('create policy i on public.%I for insert to authenticated with check (public.is_member() and owner = auth.uid())', t);
    execute format('create policy u on public.%I for update to authenticated using (public.is_member() and owner = auth.uid()) with check (public.is_member() and owner = auth.uid())', t);
    execute format('create policy d on public.%I for delete to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() = ''supervisor''))', t);
  end loop;
end $$;
-- التقارير: تظهر للمعلمات بعد اعتمادها
create policy r on public.reports for select to authenticated using (public.my_role() in ('supervisor','principal') or (public.is_member() and data->>'status' = 'approved'));
create policy r on public.plans for select to authenticated using (public.my_role() = 'supervisor' or (public.is_member() and data->>'status' = 'published'));
-- المقترحات والورش
create policy r on public.proposals for select to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal') or data->>'status' = 'approved'));
create policy r on public.programs  for select to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal') or data->>'status' = 'approved'));
create policy i on public.proposals for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy i on public.programs  for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy u on public.proposals for update to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal'))) with check (public.is_member());
create policy u on public.programs  for update to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal'))) with check (public.is_member());
create policy d on public.proposals for delete to authenticated using (public.my_role() = 'supervisor' or (public.is_member() and owner = auth.uid() and data->>'status' in ('submitted','returned')));
create policy d on public.programs  for delete to authenticated using (public.my_role() = 'supervisor' or (public.is_member() and owner = auth.uid() and data->>'status' in ('submitted','returned')));
-- تقدم المشاهدة والشهادات: خاصة بصاحبتها، وتتابعها المشرفة والمديرة
create policy r on public.progress for select to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal')));
create policy i on public.progress for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy u on public.progress for update to authenticated using (public.is_member() and owner = auth.uid()) with check (owner = auth.uid());
create policy r on public.certificates for select to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal')));
create policy i on public.certificates for insert to authenticated with check (public.is_member() and owner = auth.uid());
-- لوحة التميز: تكرّم المشرفة والمديرة، ويرى الجميع
create policy r on public.awards for select to authenticated using (public.is_member());
create policy i on public.awards for insert to authenticated with check (public.my_role() in ('supervisor','principal') and owner = auth.uid());
create policy d on public.awards for delete to authenticated using (public.my_role() = 'supervisor' or (public.my_role() = 'principal' and owner = auth.uid()));
-- الإشعارات يكتبها الخادم فقط
revoke insert, update, delete on public.notifications from authenticated;
create policy r on public.notifications for select to authenticated using (public.is_member() and data->>'to' in (auth.uid()::text, 'role:' || public.my_role()));

-- نقاط المعلمات: أعداد مجمّعة فقط دون كشف محتوى السجلات الخاصة
drop function if exists public.honor_board(timestamptz);
create function public.honor_board(since timestamptz default null)
returns table (id uuid, name text, subject text, n jsonb, points int)
language sql stable security definer set search_path = '' as $$
  with e as (
    select owner u, created_at t, 'work' k, 30 p from public.programs where school = public.my_school() and data->>'kind' = 'workshop' and data->>'status' = 'approved'
    union all select owner, created_at, 'idea', 20 from public.proposals where school = public.my_school() and data->>'status' = 'approved'
    union all select owner, created_at, case when r then 'res' else 'talk' end, case when r then 5 else 3 end
      from (select owner, created_at, (coalesce(jsonb_array_length(case when jsonb_typeof(data->'files') = 'array' then data->'files' end), 0) > 0 or coalesce(data->>'url','') <> '') r from public.posts where school = public.my_school()) x
    union all select owner, created_at, 'res', 3 from public.links where school = public.my_school()
    union all select owner, created_at, 'talk', 1 from public.comments where school = public.my_school() and data->>'kind' is null
    union all select o.owner, c.created_at, c.data->>'kind', case c.data->>'kind' when 'doc' then 15 else 1 end
      from public.comments c join public.posts o on o.school = c.school and o.id = c.data->>'post'
      where c.school = public.my_school() and ((c.data->>'kind' = 'like' and c.owner <> o.owner) or (c.data->>'kind' = 'doc' and c.data->>'authorRole' = 'supervisor'))
    union all select owner, created_at, 'learn', 15 from public.certificates where school = public.my_school()
    union all select (data->>'to')::uuid, created_at, 'award', 10 from public.awards where school = public.my_school()
  ), f as (select * from e where since is null or t >= since),
  big as (select u, sum(p) s from f where k not in ('talk','like') group by u),
  small as (select u, sum(s) s from (select u, least(10, sum(p)) s from f where k in ('talk','like') group by u, (t at time zone 'UTC')::date) d group by u),
  cn as (select u, jsonb_object_agg(k, c) j from (select u, k, count(*) c from f group by u, k) q group by u)
  select pr.id, pr.name, pr.subject, coalesce(cn.j, '{}'::jsonb), (coalesce(big.s, 0) + coalesce(small.s, 0))::int
  from public.profiles pr left join big on big.u = pr.id left join small on small.u = pr.id left join cn on cn.u = pr.id
  where pr.school = public.my_school() and pr.role = 'teacher' and public.is_member()
$$;
revoke execute on function public.honor_board(timestamptz) from public, anon;
grant execute on function public.honor_board(timestamptz) to authenticated;

-- ───────────── تخزين الملفات (خاص، بروابط مؤقتة) ─────────────
insert into storage.buckets (id, name, public, file_size_limit) values ('sanad','sanad',false, 52428800)
  on conflict (id) do update set public = false;
drop policy if exists sanad_r on storage.objects; drop policy if exists sanad_i on storage.objects; drop policy if exists sanad_d on storage.objects;
create policy sanad_r on storage.objects for select to authenticated using (bucket_id = 'sanad' and public.is_member()
  and (name like 'shared/%' or public.my_role() in ('supervisor','principal')));
create policy sanad_i on storage.objects for insert to authenticated with check (bucket_id = 'sanad' and public.is_member()
  and split_part(name,'/',2) = auth.uid()::text
  and (split_part(name,'/',1) = 'shared' or (split_part(name,'/',1) = 'restricted' and public.my_role() = 'supervisor')));
create policy sanad_d on storage.objects for delete to authenticated using (bucket_id = 'sanad'
  and (public.my_role() = 'supervisor' or (public.is_member() and split_part(name,'/',2) = auth.uid()::text)));
