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
  role text not null default 'pending' check (role in ('supervisor','principal','teacher','observer','pending','disabled')),
  seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- observer = مشرف التنفيذ: يشاهد المنجزات والخطط المنشورة والمبادرات والتقويم والورش والمجتمعات، ولا يكتب شيئًا
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('supervisor','principal','teacher','observer','pending','disabled'));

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
    case when new.raw_user_meta_data->>'requested' in ('principal','observer') then new.raw_user_meta_data->>'requested' else 'teacher' end,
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
                           'communities','posts','comments','links','events','notifications','settings','awards','initiatives','initnotes','quizzes','quizkeys','answers','bulletins','reads','contribs','bank','quotes','tracks'] loop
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
    execute format('drop policy if exists v on public.%I', t);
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

-- تصحيح الأسئلة في الخادم: لا تصل الإجابات الصحيحة إلى المعلمة، ولا تُقبل نتيجة مرسلة من المتصفح
create or replace function private.grade_answer() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k jsonb; q text; okk jsonb := '[]'::jsonb; n int := 0; g int := 0; i int;
begin
  if auth.uid() is null then return new; end if;
  q := case when tg_op = 'UPDATE' then old.data->>'quiz' else new.data->>'quiz' end;
  select z.data->'a' into k from public.quizkeys z join public.quizzes y on y.school = z.school and y.id = z.id where z.school = public.my_school() and z.id = q;
  if k is null then raise exception 'الأسئلة غير متاحة'; end if;
  new.id := auth.uid()::text || '_' || q; n := jsonb_array_length(k);
  for i in 0 .. n - 1 loop
    okk := okk || to_jsonb(coalesce(new.data->'a'->i = k->i, false)); if new.data->'a'->i = k->i then g := g + 1; end if;
  end loop;
  new.data := jsonb_build_object('quiz', q, 'a', new.data->'a', 'ok', okk, 'right', g, 'total', n,
    'pass', (n > 0 and g::numeric / n >= 0.7) or (tg_op = 'UPDATE' and coalesce((old.data->>'pass')::boolean, false)));
  return new;
end $$;

create or replace function private.on_bulletin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    perform private.notify('role:teacher', 'جديد المكتبة الإثرائية: ' || left(coalesce(new.data->>'title',''), 120), 'bulletins');
    perform private.notify('role:principal', 'جديد المكتبة الإثرائية: ' || left(coalesce(new.data->>'title',''), 120), 'bulletins');
  end if; return null;
end $$;
create or replace function private.on_read() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if not exists (select 1 from public.bulletins where school = public.my_school() and id = new.data->>'bulletin') then raise exception 'النشرة غير موجودة'; end if;
  new.id := auth.uid()::text || '_' || (new.data->>'bulletin'); new.data := jsonb_build_object('bulletin', new.data->>'bulletin');
  return new;
end $$;

-- المبادرات: التبنّي والدعم من المشرفة والمديرة فقط، والتحديث من صاحبة المبادرة أو منهما
create or replace function private.on_initiative() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and public.my_role() = 'teacher' then
    perform private.notify('role:supervisor', 'مبادرة جديدة من ' || coalesce(new.data->>'author','') || ': ' || left(coalesce(new.data->>'title',''), 100), 'initiatives');
    perform private.notify('role:principal', 'مبادرة جديدة من ' || coalesce(new.data->>'author','') || ': ' || left(coalesce(new.data->>'title',''), 100), 'initiatives');
  end if; return null;
end $$;
create or replace function private.on_initnote() returns trigger
language plpgsql security definer set search_path = '' as $$
declare x public.initiatives; k text := new.data->>'kind'; r text := public.my_role();
begin
  if auth.uid() is null then return new; end if;
  select * into x from public.initiatives where school = public.my_school() and id = new.data->>'init';
  if x.id is null then raise exception 'المبادرة غير موجودة'; end if;
  if not (r in ('supervisor','principal') and k in ('adopt','support','update') or k = 'update' and x.owner = auth.uid()) then raise exception 'غير مسموح لدورك'; end if;
  if k = 'adopt' then new.id := 'adopt_' || x.id; elsif new.id like 'adopt_%' then raise exception 'غير مسموح لدورك'; end if;
  if k <> 'update' and x.owner is not null and x.owner <> auth.uid() then
    perform private.notify(x.owner::text, case k when 'adopt' then 'تم تبنّي مبادرتك «' || (x.data->>'title') || '». شكرًا لعطائك' else 'دعم جديد لمبادرتك «' || (x.data->>'title') || '»' end, 'initiatives');
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['reports','swot','plans','proposals','programs','progress','certificates','communities','posts','comments','links','events','settings','awards','initiatives','initnotes','quizzes','quizkeys','answers','bulletins','reads','contribs','bank','quotes','tracks'] loop
    execute format('drop trigger if exists z_stamp on public.%I', t);
    execute format('create trigger z_stamp before insert or update on public.%I for each row execute function private.stamp()', t);
  end loop;
end $$;
drop trigger if exists a_flow on public.proposals; create trigger a_flow before insert or update on public.proposals for each row execute function private.workflow();
drop trigger if exists a_flow on public.programs;  create trigger a_flow before insert or update on public.programs  for each row execute function private.workflow();
drop trigger if exists a_calc on public.progress;  create trigger a_calc before insert or update on public.progress  for each row execute function private.calc_progress();
drop trigger if exists a_cert on public.certificates; create trigger a_cert before insert on public.certificates for each row execute function private.check_certificate();
drop trigger if exists a_award on public.awards; create trigger a_award before insert or update on public.awards for each row execute function private.on_award();
drop trigger if exists n_bul on public.bulletins; create trigger n_bul after insert on public.bulletins for each row execute function private.on_bulletin();
drop trigger if exists a_read on public.reads; create trigger a_read before insert on public.reads for each row execute function private.on_read();
drop trigger if exists a_grade on public.answers; create trigger a_grade before insert or update on public.answers for each row execute function private.grade_answer();
drop trigger if exists n_ini on public.initiatives; create trigger n_ini after insert on public.initiatives for each row execute function private.on_initiative();
drop trigger if exists a_note on public.initnotes; create trigger a_note before insert on public.initnotes for each row execute function private.on_initnote();
drop trigger if exists n_pub on public.plans; create trigger n_pub after insert or update on public.plans for each row execute function private.on_publish();
drop trigger if exists n_com on public.comments; create trigger n_com after insert on public.comments for each row execute function private.on_comment();

-- ───────────── سياسات الصلاحيات (RLS) ─────────────
do $$ declare t text; begin
  -- تديرها المشرفة ويقرؤها جميع الأعضاء
  foreach t in array array['swot','communities','events','settings'] loop
    execute format('create policy r on public.%I for select to authenticated using (public.is_member())', t);
  end loop;
  foreach t in array array['reports','swot','plans','communities','events','settings','quizzes','quizkeys','bulletins'] loop
    execute format('create policy i on public.%I for insert to authenticated with check (public.my_role() = ''supervisor'')', t);
    execute format('create policy u on public.%I for update to authenticated using (public.my_role() = ''supervisor'') with check (public.my_role() = ''supervisor'')', t);
    execute format('create policy d on public.%I for delete to authenticated using (public.my_role() = ''supervisor'')', t);
  end loop;
  -- يضيفها الأعضاء، وتعدّلها صاحبتها، وتشرف عليها المشرفة
  foreach t in array array['posts','comments','links','contribs'] loop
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
-- مشرف التنفيذ: قراءة فقط لما يلزمه، ولا سياسة كتابة له في أي جدول
do $$ declare t text; begin
  foreach t in array array['bulletins','contribs','initiatives','initnotes','events','settings','communities','posts','comments','awards'] loop
    execute format('create policy v on public.%I for select to authenticated using (public.my_role() = ''observer'')', t);
  end loop;
end $$;
create policy v on public.plans for select to authenticated using (public.my_role() = 'observer' and data->>'status' = 'published');
create policy v on public.programs for select to authenticated using (public.my_role() = 'observer' and data->>'status' = 'approved');
-- الأسئلة: يراها الأعضاء، والإجابات الصحيحة للمشرفة وحدها
create policy r on public.quizzes for select to authenticated using (public.is_member());
create policy r on public.quizkeys for select to authenticated using (public.my_role() = 'supervisor');
create policy r on public.answers for select to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal')));
create policy i on public.answers for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy u on public.answers for update to authenticated using (public.is_member() and owner = auth.uid()) with check (owner = auth.uid());
-- بنك الإجراءات: مشترك بين مشرفات الدعم في جميع المدارس. لا يحمل اسم المدرسة ولا درجاتها، ولا تعدّل كل مشرفة إلا ما أضافته
drop policy if exists tenant on public.bank;
create policy r on public.bank for select to authenticated using (public.my_role() = 'supervisor');
create policy i on public.bank for insert to authenticated with check (public.my_role() = 'supervisor' and owner = auth.uid());
create policy u on public.bank for update to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid()) with check (owner = auth.uid());
create policy d on public.bank for delete to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid());
create or replace function public.bank_use(ids text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() <> 'supervisor' then raise exception 'غير مسموح لدورك'; end if;
  update public.bank set data = data || jsonb_build_object('uses', case when data->>'uses' ~ '^\d{1,6}$' then (data->>'uses')::int else 0 end + 1) where id = any(ids[1:200]);
end $$;
revoke execute on function public.bank_use(text[]) from public, anon;
grant execute on function public.bank_use(text[]) to authenticated;
-- شاشة العرض: تحديثات المدرسة على درجات المؤشرات (لا تمس التقرير)، ورابط عرض للتلفزيون دون حساب
create policy r on public.tracks for select to authenticated using (public.is_member());
create policy i on public.tracks for insert to authenticated with check (public.my_role() in ('supervisor','principal') and jsonb_typeof(data->'now') = 'number' and (data->>'now')::numeric between 0 and 100);
create policy u on public.tracks for update to authenticated using (public.my_role() in ('supervisor','principal')) with check (jsonb_typeof(data->'now') = 'number' and (data->>'now')::numeric between 0 and 100);
create policy d on public.tracks for delete to authenticated using (public.my_role() in ('supervisor','principal'));
create table if not exists private.screens (token text primary key, school text not null, src text not null check (src in ('external','self','nafs')), owner uuid, created_at timestamptz default now(), unique (school, src));
create or replace function public.screen_link(src text, renew boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare k text; sc text := public.my_school();
begin
  if coalesce(public.my_role(),'') not in ('supervisor','principal') then raise exception 'غير مسموح لدورك'; end if;
  if renew then delete from private.screens s where s.school = sc and s.src = screen_link.src; end if;
  select s.token into k from private.screens s where s.school = sc and s.src = screen_link.src;
  if k is null then
    k := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into private.screens (token, school, src, owner) values (k, sc, screen_link.src, auth.uid());
  end if;
  return k;
end $$;
create or replace function public.screen_off(src text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
begin
  if coalesce(public.my_role(),'') not in ('supervisor','principal') then raise exception 'غير مسموح لدورك'; end if;
  delete from private.screens s where s.school = public.my_school() and s.src = screen_off.src;
end $$;
-- لا تُرجع إلا ما تحتاجه الرسوم: المؤشر ودرجته ومجاله، بلا أسماء ولا ملفات ولا ملاحظات
create or replace function public.screen_data(t text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (select * from private.screens where token = t),
  r as (select x.* from public.reports x join s on x.school = s.school where x.data->>'type' = s.src and x.data->>'status' = 'approved' order by coalesce(x.data->>'date','') desc, x.created_at limit 1)
  select jsonb_build_object(
    'school', (select g.data->>'name' from public.settings g join s on g.school = s.school where g.id = 'school'),
    'report', jsonb_build_object('type', r.data->'type', 'cycle', r.data->'cycle', 'overall', r.data->'overall', 'rows', coalesce((
      select jsonb_agg(jsonb_build_object('code', e->'code', 'text', e->'text', 'area', e->'area', 'score', e->'score', 'target', e->'target', 'king', to_jsonb(substring(e->>'note' from 'المملكة ([0-9]+[.]?[0-9]*)%')::numeric), 'grade', e->'grade', 'subject', e->'subject', 'skill', e->'skill') order by o) from jsonb_array_elements(r.data->'rows') with ordinality q(e, o)), '[]'::jsonb)),
    'tracks', coalesce((select jsonb_agg(jsonb_build_object('key', k.data->'key', 'now', k.data->'now', 'state', k.data->'state', 'updated', k.updated_at)) from public.tracks k where k.school = r.school and k.data->>'report' = r.id), '[]'::jsonb))
  from r
$$;
revoke execute on function public.screen_link(text, boolean), public.screen_off(text), public.screen_data(text) from public, anon;
grant execute on function public.screen_link(text, boolean), public.screen_off(text) to authenticated;
grant execute on function public.screen_data(text) to anon, authenticated;
-- العبارة الملهمة: تكتبها مشرفات الدعم، وتُعرض واحدة كل يوم في الصفحة العامة بالدور (الأقدم عرضًا أولًا)
create table if not exists private.quote_days (day date primary key, school text not null, id text not null);
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles p join private.owner o on o.email = lower(p.email) where p.id = auth.uid() and p.role = 'supervisor') $$;
drop policy if exists tenant on public.quotes;
create policy r on public.quotes for select to authenticated using (public.my_role() = 'supervisor');
create policy i on public.quotes for insert to authenticated with check (public.my_role() = 'supervisor' and owner = auth.uid() and char_length(data->>'text') between 10 and 180);
create policy u on public.quotes for update to authenticated using (public.my_role() = 'supervisor' and (owner = auth.uid() or public.is_owner())) with check (char_length(data->>'text') between 10 and 180);
create policy d on public.quotes for delete to authenticated using (public.my_role() = 'supervisor' and (owner = auth.uid() or public.is_owner()));
-- إخفاء صاحبة المنصة لعبارة قرار لا تلغيه كاتبتها، ولا يُعدَّل نص غيرها
create or replace function private.on_quote() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then new.data := new.data - 'hidden';
  elsif old.owner is distinct from auth.uid() then new.data := old.data || jsonb_build_object('hidden', coalesce(new.data->'hidden','false'::jsonb));
  elsif not public.is_owner() then new.data := (new.data - 'hidden') || jsonb_build_object('hidden', coalesce(old.data->'hidden','false'::jsonb)); end if;
  return new;
end $$;
drop trigger if exists a_quote on public.quotes; create trigger a_quote before insert or update on public.quotes for each row execute function private.on_quote();
create or replace function public.quote_today() returns table (id text, text text, author text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare d date := (now() at time zone 'Asia/Riyadh')::date; s text; k text;
begin
  for i in 1..2 loop
    select q.school, q.id into s, k from private.quote_days x join public.quotes q on q.school = x.school and q.id = x.id join public.profiles p on p.id = q.owner
      where x.day = d and coalesce(q.data->>'hidden','false') <> 'true' and p.role = 'supervisor';
    exit when k is not null or i = 2;
    perform pg_advisory_xact_lock(7140042);
    select q.school, q.id into s, k from public.quotes q join public.profiles p on p.id = q.owner
      where coalesce(q.data->>'hidden','false') <> 'true' and p.role = 'supervisor'
        and not exists (select 1 from private.quote_days x join public.quotes z on z.school = x.school and z.id = x.id where x.day = d and coalesce(z.data->>'hidden','false') <> 'true')
      order by (select max(x.day) from private.quote_days x where x.school = q.school and x.id = q.id and x.day < d) nulls first, q.created_at limit 1;
    exit when k is null;
    insert into private.quote_days values (d, s, k) on conflict (day) do update set school = excluded.school, id = excluded.id;
    k := null;
  end loop;
  return query select q.id, q.data->>'text', p.name from public.quotes q join public.profiles p on p.id = q.owner where q.school = s and q.id = k;
end $$;
create or replace function public.quote_log() returns table (id text, day date) language sql stable security definer set search_path = '' as
$$ select x.id, max(x.day) from private.quote_days x where public.my_role() = 'supervisor' group by x.id $$;
revoke execute on function public.is_owner(), public.quote_log(), public.quote_today() from public, anon;
grant execute on function public.is_owner(), public.quote_log() to authenticated;
grant execute on function public.quote_today() to anon, authenticated;
-- المكتبة الإثرائية (نشرات وقراءات موجهة): تنشرها المشرفة، وتسجل كل معلمة اطلاعها بنفسها
create policy r on public.bulletins for select to authenticated using (public.is_member());
create policy r on public.reads for select to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal')));
create policy i on public.reads for insert to authenticated with check (public.my_role() = 'teacher' and owner = auth.uid());
-- المبادرات: يطرحها الأعضاء، وتتابعها المشرفة والمديرة
create policy r on public.initiatives for select to authenticated using (public.is_member());
create policy i on public.initiatives for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy u on public.initiatives for update to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() in ('supervisor','principal'))) with check (public.is_member());
create policy d on public.initiatives for delete to authenticated using (public.is_member() and (owner = auth.uid() or public.my_role() = 'supervisor'));
create policy r on public.initnotes for select to authenticated using (public.is_member());
create policy i on public.initnotes for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy d on public.initnotes for delete to authenticated using (public.is_member() and (public.my_role() = 'supervisor' or (owner = auth.uid() and data->>'kind' <> 'adopt')));
-- الإشعارات يكتبها الخادم فقط
revoke insert, update, delete on public.notifications from authenticated;
create policy r on public.notifications for select to authenticated using (public.is_member() and data->>'to' in (auth.uid()::text, 'role:' || public.my_role()));

-- نقاط المعلمات: أعداد مجمّعة فقط دون كشف محتوى السجلات الخاصة
drop function if exists private.honor_rows(timestamptz);
create function private.honor_rows(since timestamptz)
returns table (id uuid, name text, subject text, n jsonb, points int)
language sql stable security definer set search_path = '' as $$
  with e as (
    select owner u, created_at t, 'work' k, 30 p from public.programs where school = public.my_school() and data->>'kind' = 'workshop' and data->>'status' = 'approved'
    union all select owner, created_at, 'idea', 20 from public.proposals where school = public.my_school() and data->>'status' = 'approved'
    union all select a.owner, a.created_at, 'quiz', 5 from public.answers a join public.quizzes q on q.school = a.school and q.id = a.data->>'quiz' where a.school = public.my_school() and (a.data->>'pass')::boolean
    union all select i.owner, t.created_at, 'init', 25 from public.initnotes t join public.initiatives i on i.school = t.school and i.id = t.data->>'init' where t.school = public.my_school() and t.data->>'kind' = 'adopt'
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
  where pr.school = public.my_school() and pr.role = 'teacher'
$$;
drop function if exists public.honor_board(timestamptz);
create function public.honor_board(since timestamptz default null)
returns table (id uuid, name text, subject text, n jsonb, points int)
language sql stable security definer set search_path = '' as $$ select * from private.honor_rows(since) where public.is_member() $$;
revoke execute on function public.honor_board(timestamptz) from public, anon;
grant execute on function public.honor_board(timestamptz) to authenticated;

-- منجزات المنصة: ملخص للاطلاع فقط (مشرف التنفيذ، والمشرفة، والمديرة)
create or replace function public.achievements() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s text := public.my_school(); r jsonb;
begin
  if public.my_role() not in ('observer','supervisor','principal') then raise exception 'غير مسموح لدورك'; end if;
  with p as (select id, created_at, data from public.plans where school = s and data->>'status' = 'published' and jsonb_typeof(data->'items') = 'array' and jsonb_array_length(data->'items') > 0),
  it as (select p.id, i, coalesce(nullif(i->>'progress','')::numeric, 0) g from p, jsonb_array_elements(p.data->'items') i),
  b as (select * from private.honor_rows(date_trunc('month', now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh') where points > 0 order by points desc, name limit 3),
  a as (select id, points, n from private.honor_rows(null)),
  m as (select case when points < 60 then 0 when points >= 120 and n ? 'init' and n ? 'work' then 3 else 2 end t from a)
  select jsonb_build_object(
    'school', coalesce((select data->>'name' from public.settings where school = s and id = 'school'), ''),
    'plans', coalesce((select jsonb_agg(jsonb_build_object('title', p.data->>'title', 'type', p.data->>'type', 'total', x.c, 'done', x.d, 'pct', x.v) order by p.created_at)
      from p join (select id, count(*) c, count(*) filter (where g >= 100) d, round(avg(g)) v from it group by id) x on x.id = p.id), '[]'::jsonb),
    'impact', coalesce((select jsonb_agg(jsonb_build_object('indicator', i->>'indicator', 'before', (i->>'score')::numeric, 'after', (i->>'after')::numeric)) from
      (select i from it where nullif(i->>'after','') is not null and nullif(i->>'score','') is not null and (i->>'after')::numeric > (i->>'score')::numeric order by (i->>'after')::numeric - (i->>'score')::numeric desc limit 8) q), '[]'::jsonb),
    'n', jsonb_build_object(
      'gold', (select count(*) from m where t = 2), 'diamond', (select count(*) from m where t = 3),
      'initiatives', (select count(*) from public.initiatives where school = s),
      'teachers', (select count(*) from public.profiles where school = s and role = 'teacher'),
      'ideas', (select count(*) from public.proposals where school = s and data->>'status' = 'approved'),
      'workshops', (select count(*) from public.programs where school = s and data->>'status' = 'approved' and data->>'kind' = 'workshop'),
      'programs', (select count(*) from public.programs where school = s and data->>'status' = 'approved'),
      'certificates', (select count(*) from public.certificates where school = s),
      'communities', (select count(*) from public.communities where school = s),
      'posts', (select count(*) from public.posts where school = s),
      'contribs', (select count(*) from public.contribs where school = s),
      'bulletins', (select count(*) from public.bulletins where school = s),
      'resources', (select count(*) from public.posts where school = s and (coalesce(jsonb_array_length(case when jsonb_typeof(data->'files') = 'array' then data->'files' end), 0) > 0 or coalesce(data->>'url','') <> '')) + (select count(*) from public.links where school = s),
      'practices', (select count(*) from public.comments where school = s and data->>'kind' = 'doc' and data->>'authorRole' = 'supervisor'),
      'awards', (select count(*) from public.awards where school = s)),
    'inits', coalesce((select jsonb_agg(jsonb_build_object('title', data->>'title', 'lead', coalesce(nullif(data->>'lead',''), data->>'author'), 'status', data->>'status', 'progress', coalesce(data->'progress', '0'::jsonb))) from
      (select data from public.initiatives where school = s order by case when data->>'progress' ~ '^\d+$' then (data->>'progress')::int else 0 end desc limit 12) z), '[]'::jsonb),
    'stars', coalesce((select jsonb_agg(jsonb_build_object('name', b.name, 'subject', b.subject, 'points', a.points) order by b.points desc, b.name) from b join a on a.id = b.id), '[]'::jsonb),
    'awards', coalesce((select jsonb_agg(jsonb_build_object('kind', data->>'kind', 'name', data->>'toName', 'text', data->>'text', 'created', created_at) order by created_at desc) from
      (select data, created_at from public.awards where school = s order by created_at desc limit 6) w), '[]'::jsonb)
  ) into r;
  return r;
end $$;
revoke execute on function public.achievements() from public, anon;
grant execute on function public.achievements() to authenticated;

-- ───────────── تخزين الملفات (خاص، بروابط مؤقتة) ─────────────
insert into storage.buckets (id, name, public, file_size_limit) values ('sanad','sanad',false, 52428800)
  on conflict (id) do update set public = false;
drop policy if exists sanad_r on storage.objects; drop policy if exists sanad_i on storage.objects; drop policy if exists sanad_d on storage.objects; drop policy if exists sanad_v on storage.objects;
create policy sanad_v on storage.objects for select to authenticated using (bucket_id = 'sanad' and public.my_role() = 'observer' and name like 'shared/%');
create policy sanad_r on storage.objects for select to authenticated using (bucket_id = 'sanad' and public.is_member()
  and (name like 'shared/%' or public.my_role() in ('supervisor','principal')));
create policy sanad_i on storage.objects for insert to authenticated with check (bucket_id = 'sanad' and public.is_member()
  and split_part(name,'/',2) = auth.uid()::text
  and (split_part(name,'/',1) = 'shared' or (split_part(name,'/',1) = 'restricted' and public.my_role() = 'supervisor')));
create policy sanad_d on storage.objects for delete to authenticated using (bucket_id = 'sanad'
  and (public.my_role() = 'supervisor' or (public.is_member() and split_part(name,'/',2) = auth.uid()::text)));

-- ═══════════ تحديث 21 ديسمبر 2026: أهدافي، واجتماعاتي، وتوقيعات الحضور ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره، ولا يمس الجداول الموجودة.
do $$ declare t text; begin
  foreach t in array array['goals','meetings','signs'] loop
    execute format('create table if not exists public.%I (
      id text not null default gen_random_uuid()::text,
      school text not null default ''main'' references public.schools(id),
      owner uuid references public.profiles(id) on delete set null,
      data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 400000),
      created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists r on public.%I', t); execute format('drop policy if exists i on public.%I', t);
    execute format('drop policy if exists u on public.%I', t); execute format('drop policy if exists d on public.%I', t);
    execute format('drop policy if exists tenant on public.%I', t);
    execute format('create policy tenant on public.%I as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object or undefined_object then null; end;
    execute format('drop trigger if exists z_stamp on public.%I', t);
    execute format('create trigger z_stamp before insert or update on public.%I for each row execute function private.stamp()', t);
  end loop;
end $$;

-- أهدافي: لكل مشرفة دعم أهدافها وميثاقها وشواهدها، ولا يراها غيرها
create policy r on public.goals for select to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid());
create policy i on public.goals for insert to authenticated with check (public.my_role() = 'supervisor' and owner = auth.uid());
create policy u on public.goals for update to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid()) with check (owner = auth.uid());
create policy d on public.goals for delete to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid());

-- اجتماعاتي: تنشئها المشرفة ويطلع عليها أعضاء المدرسة
create policy r on public.meetings for select to authenticated using (public.is_member());
create policy i on public.meetings for insert to authenticated with check (public.my_role() = 'supervisor');
create policy u on public.meetings for update to authenticated using (public.my_role() = 'supervisor') with check (public.my_role() = 'supervisor');
create policy d on public.meetings for delete to authenticated using (public.my_role() = 'supervisor');

-- التوقيعات: ترى المشرفة والمديرة الكشف كاملًا، وترى المعلمة توقيعها فقط. لا تعديل على توقيع، بل حذف وإعادة
create policy r on public.signs for select to authenticated using (public.my_role() in ('supervisor','principal') or (public.is_member() and (owner = auth.uid() or data->>'who' = auth.uid()::text)));
create policy i on public.signs for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy d on public.signs for delete to authenticated using (public.my_role() = 'supervisor' or (public.is_member() and owner = auth.uid()));
revoke update on public.signs from authenticated;

-- المعلمة والمديرة توقّعان بأسمائهما فقط، وعلى اجتماع مفتوح للتوقيع. المشرفة تسجّل الحاضرات على جهازها
create or replace function private.on_sign() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r text := public.my_role(); m jsonb; p public.profiles;
begin
  if auth.uid() is null then return new; end if;
  select data into m from public.meetings where school = public.my_school() and id = new.data->>'meeting';
  if m is null then raise exception 'الاجتماع غير موجود'; end if;
  if coalesce(new.data->>'img','') !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' then raise exception 'التوقيع غير صالح'; end if;
  if r = 'supervisor' then
    if coalesce(new.data->>'kind','') not in ('attend','lead') then raise exception 'نوع توقيع غير معروف'; end if;
  else
    if coalesce(m->>'open','false') <> 'true' then raise exception 'التوقيع على هذا الاجتماع مغلق'; end if;
    select * into p from public.profiles where id = auth.uid();
    new.id := (new.data->>'meeting') || '_' || auth.uid()::text;
    new.data := new.data || jsonb_build_object('who', auth.uid()::text, 'name', p.name,
      'kind', case when r = 'principal' then 'principal' else 'attend' end,
      'title', coalesce(nullif(p.subject, ''), case when r = 'principal' then 'مديرة المدرسة' else 'معلمة' end));
  end if;
  new.data := new.data || jsonb_build_object('at', now());
  return new;
end $$;
drop trigger if exists a_sign on public.signs; create trigger a_sign before insert on public.signs for each row execute function private.on_sign();

-- إشعار المعلمات والمديرة عند فتح التوقيع على اجتماع
create or replace function private.on_meeting() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(new.data->>'open','false') = 'true' and (tg_op = 'INSERT' or coalesce(old.data->>'open','false') <> 'true') then
    perform private.notify('role:teacher', 'بيان حضور «' || (new.data->>'title') || '» مفتوح لتوقيعك', 'meetings');
    perform private.notify('role:principal', 'محضر «' || (new.data->>'title') || '» بانتظار حضورك واعتمادك', 'meetings');
  end if;
  return new;
end $$;
drop trigger if exists n_meet on public.meetings; create trigger n_meet after insert or update on public.meetings for each row execute function private.on_meeting();

-- ═══════════ تحديث 21 ديسمبر 2026 (2): لمن يظهر موعد التقويم ═══════════
-- aud: all للجميع (الافتراضي)، principal للمشرفة والمديرة، me لصاحبة الموعد فقط. آمن عند تكراره.
drop policy if exists r on public.events;
create policy r on public.events for select to authenticated using (public.is_member() and (coalesce(data->>'aud','all') = 'all' or owner = auth.uid() or (data->>'aud' = 'principal' and public.my_role() in ('supervisor','principal'))));
drop policy if exists v on public.events;
create policy v on public.events for select to authenticated using (public.my_role() = 'observer' and coalesce(data->>'aud','all') = 'all');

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

-- ═══════════ تحديث 21 ديسمبر 2026 (د): استبانة الاحتياج التدريبي ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره، ولا يمس الجداول الموجودة.
-- المشرفة تبني الاستبانة وبرامجها، والمعلمة تعبئها مرة واحدة.
-- الرد يُحفظ بلا مالك ولا اسم إلا إن اختارت المعلمة إظهار اسمها، وبتاريخ اليوم فقط دون الساعة،
-- ويُسجَّل في جدول خاص منفصل أنها سلّمت (لمنع التكرار) دون أي رابط بين الاثنين.
do $$ declare t text; begin
  foreach t in array array['needs','needs_ans'] loop
    execute format('create table if not exists public.%I (
      id text not null default gen_random_uuid()::text,
      school text not null default ''main'' references public.schools(id),
      owner uuid references public.profiles(id) on delete set null,
      data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 400000),
      created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('drop policy if exists r on public.%I', t); execute format('drop policy if exists i on public.%I', t);
    execute format('drop policy if exists u on public.%I', t); execute format('drop policy if exists d on public.%I', t);
    execute format('drop policy if exists tenant on public.%I', t);
    execute format('create policy tenant on public.%I as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())', t);
  end loop;
  begin execute 'alter publication supabase_realtime add table public.needs';
  exception when duplicate_object or undefined_object then null; end;
end $$;
grant select, insert, update, delete on public.needs to authenticated;
drop trigger if exists z_stamp on public.needs;
create trigger z_stamp before insert or update on public.needs for each row execute function private.stamp();
create policy r on public.needs for select to authenticated using (public.is_member());
create policy i on public.needs for insert to authenticated with check (public.my_role() = 'supervisor');
create policy u on public.needs for update to authenticated using (public.my_role() = 'supervisor') with check (public.my_role() = 'supervisor');
create policy d on public.needs for delete to authenticated using (public.my_role() = 'supervisor');

-- الردود: تقرؤها المشرفة فقط، ولا يكتبها أحد إلا عبر الدالة. لا تدخل البث الفوري حتى لا يُعرف وقت وصول كل رد
revoke all on public.needs_ans from authenticated;
grant select, delete on public.needs_ans to authenticated;
create policy r on public.needs_ans for select to authenticated using (public.my_role() = 'supervisor');
create policy d on public.needs_ans for delete to authenticated using (public.my_role() = 'supervisor');

create table if not exists private.needs_done (school text not null, survey text not null, uid uuid not null, day date not null default current_date, primary key (school, survey, uid));

create or replace function public.needs_mine() returns text[]
language sql stable security definer set search_path = '' as
$$ select coalesce(array_agg(survey), '{}') from private.needs_done where uid = auth.uid() and school = public.my_school() $$;

create or replace function public.needs_submit(survey text, show boolean, spec text, grades text[], years text, qual text, ratings jsonb) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_variable
declare sc text := public.my_school(); r text := public.my_role(); s jsonb; ids text[]; k text; v jsonb; n int := 0; nm text;
begin
  if auth.uid() is null or coalesce(r, '') <> 'teacher' then raise exception 'الاستبانة للمعلمات'; end if;
  select data into s from public.needs x where x.school = sc and x.id = needs_submit.survey;
  if s is null then raise exception 'الاستبانة غير موجودة'; end if;
  if coalesce(s->>'open', 'false') <> 'true' then raise exception 'الاستبانة مغلقة الآن'; end if;
  if exists (select 1 from private.needs_done d where d.school = sc and d.survey = needs_submit.survey and d.uid = auth.uid()) then raise exception 'سبق أن سلّمتِ هذه الاستبانة، شكرًا لك'; end if;
  select coalesce(array_agg(p->>'id'), '{}') into ids from jsonb_array_elements(coalesce(s->'programs', '[]'::jsonb)) p;
  if jsonb_typeof(ratings) <> 'object' then raise exception 'إجابات غير صالحة'; end if;
  for k, v in select * from jsonb_each(ratings) loop
    if not (k = any(ids)) or jsonb_typeof(v) <> 'number' or (v::text)::int not between 0 and 4 then raise exception 'إجابات غير صالحة'; end if;
    n := n + 1;
  end loop;
  if n = 0 then raise exception 'حددي مستوى احتياجك في برنامج واحد على الأقل'; end if;
  if char_length(coalesce(spec, '')) > 60 or char_length(coalesce(years, '')) > 30 or char_length(coalesce(qual, '')) > 40
     or coalesce(array_length(grades, 1), 0) > 10 or exists (select 1 from unnest(coalesce(grades, '{}')) g where char_length(g) > 30) then raise exception 'تحققي من البيانات'; end if;
  if show then select regexp_replace(btrim(p.name), '\s+', ' ', 'g') into nm from public.profiles p where p.id = auth.uid(); end if;
  insert into public.needs_ans (school, id, owner, data, created_at, updated_at) values (sc, gen_random_uuid()::text, null,
    jsonb_strip_nulls(jsonb_build_object('survey', needs_submit.survey, 'name', nm, 'spec', nullif(spec, ''), 'grades', to_jsonb(coalesce(grades, '{}')),
      'years', nullif(years, ''), 'qual', nullif(qual, ''), 'r', ratings, 'day', current_date)),
    date_trunc('day', now()), date_trunc('day', now()));
  insert into private.needs_done (school, survey, uid) values (sc, needs_submit.survey, auth.uid());
end $$;
revoke execute on function public.needs_mine(), public.needs_submit(text, boolean, text, text[], text, text, jsonb) from public, anon;
grant execute on function public.needs_mine(), public.needs_submit(text, boolean, text, text[], text, text, jsonb) to authenticated;

-- حذف الاستبانة يحذف ردودها وسجل التسليم. وفتحها يُشعر المعلمات
create or replace function private.on_needs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.needs_ans a where a.school = old.school and a.data->>'survey' = old.id;
    delete from private.needs_done d where d.school = old.school and d.survey = old.id;
    return old;
  end if;
  if coalesce(new.data->>'open', 'false') = 'true' and (tg_op = 'INSERT' or coalesce(old.data->>'open', 'false') <> 'true') then
    perform private.notify('role:teacher', 'استبانة «' || (new.data->>'title') || '» مفتوحة لتعبئتها، ولك أن تخفي اسمك', 'needs');
  end if;
  return new;
end $$;
drop trigger if exists n_needs on public.needs; create trigger n_needs after insert or update or delete on public.needs for each row execute function private.on_needs();

-- ═══════════ تحديث 22 ديسمبر 2026: أدوات مقدّمة الدعم «بوصلة الدعم» و«بصمة الأثر» ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره، ولا يمس الجداول الموجودة.
-- tools: وثائق الأداتين. تكتبها مشرفة الدعم صاحبتها وحدها، ويقرؤها مشرف التنفيذ للمشاهدة فقط.
--        لا تراها المعلمات ولا مديرة المدرسة.
-- tool_notes: التغذية الراجعة على كل بند. يكتبها مشرف التنفيذ (وتردّ عليها صاحبة الأداة)،
--        ولا يعدّل أحد إلا ملاحظته، وتحذفها كاتبتها أو صاحبة الأداة.
do $$ declare t text; begin
  foreach t in array array['tools','tool_notes'] loop
    execute format('create table if not exists public.%I (
      id text not null default gen_random_uuid()::text,
      school text not null default ''main'' references public.schools(id),
      owner uuid references public.profiles(id) on delete set null,
      data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 900000),
      created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists r on public.%I', t); execute format('drop policy if exists i on public.%I', t);
    execute format('drop policy if exists u on public.%I', t); execute format('drop policy if exists d on public.%I', t);
    execute format('drop policy if exists tenant on public.%I', t);
    execute format('create policy tenant on public.%I as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())', t);
    execute format('drop trigger if exists z_stamp on public.%I', t);
    execute format('create trigger z_stamp before insert or update on public.%I for each row execute function private.stamp()', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object or undefined_object then null; end;
  end loop;
end $$;

-- الوثائق: صاحبتها (مشرفة الدعم) تقرأ وتكتب، ومشرف التنفيذ يقرأ فقط
create policy r on public.tools for select to authenticated using ((public.my_role() = 'supervisor' and owner = auth.uid()) or public.my_role() = 'observer');
create policy i on public.tools for insert to authenticated with check (public.my_role() = 'supervisor');
create policy u on public.tools for update to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid()) with check (owner = auth.uid());
create policy d on public.tools for delete to authenticated using (public.my_role() = 'supervisor' and owner = auth.uid());

-- هل الوثيقة المذكورة في الملاحظة لصاحبة الطلب؟
create or replace function private.my_tool(_id text) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.tools t where t.school = public.my_school() and t.id = _id and t.owner = auth.uid()) $$;

create policy r on public.tool_notes for select to authenticated using (public.my_role() = 'observer' or (public.my_role() = 'supervisor' and private.my_tool(data->>'tool')));
create policy i on public.tool_notes for insert to authenticated with check (public.my_role() = 'observer' or (public.my_role() = 'supervisor' and private.my_tool(data->>'tool')));
create policy u on public.tool_notes for update to authenticated using (owner = auth.uid() or (public.my_role() = 'supervisor' and private.my_tool(data->>'tool'))) with check (true);
create policy d on public.tool_notes for delete to authenticated using (owner = auth.uid() or (public.my_role() = 'supervisor' and private.my_tool(data->>'tool')));

-- تنبيه صاحبة الأداة عند وصول تغذية راجعة من مشرف التنفيذ
create or replace function private.on_tool_note() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o uuid; nm text;
begin
  if public.my_role() <> 'observer' then return new; end if;
  select t.owner, coalesce(t.data->>'title', '') into o, nm from public.tools t where t.school = new.school and t.id = new.data->>'tool';
  if o is not null then perform private.notify(o::text, 'تغذية راجعة جديدة من مشرف التنفيذ على «' || nm || '»', 'tools'); end if;
  return new;
end $$;
drop trigger if exists n_tool on public.tool_notes;
create trigger n_tool after insert on public.tool_notes for each row execute function private.on_tool_note();
-- حذف الوثيقة يحذف ملاحظاتها
create or replace function private.on_tool_del() returns trigger
language plpgsql security definer set search_path = '' as $$
begin delete from public.tool_notes n where n.school = old.school and n.data->>'tool' = old.id; return old; end $$;
drop trigger if exists x_tool on public.tools;
create trigger x_tool after delete on public.tools for each row execute function private.on_tool_del();

-- ═══════════ تحديث 22 ديسمبر 2026 (ب): السيرة الذاتية لكل مستخدم ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره.
-- cvs: سيرة واحدة لكل مستخدم، رقمها رقم حسابه. يكتبها صاحبها وحده،
--      وتقرؤها مشرفة الدعم للمعلمات ومديرة المدرسة في مدارسها. ملفاتها في مجلد cv/ مستقل في التخزين:
--      يرفعها صاحبها، ويقرؤها هو ومشرفة الدعم فقط (لا المديرة ولا المعلمات الأخريات).
do $$ begin
  execute 'create table if not exists public.cvs (
    id text not null,
    school text not null default ''main'' references public.schools(id),
    owner uuid references public.profiles(id) on delete cascade,
    data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 400000),
    created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))';
  execute 'alter table public.cvs enable row level security';
  execute 'revoke all on public.cvs from anon';
  execute 'grant select, insert, update, delete on public.cvs to authenticated';
  execute 'drop policy if exists r on public.cvs'; execute 'drop policy if exists i on public.cvs';
  execute 'drop policy if exists u on public.cvs'; execute 'drop policy if exists d on public.cvs';
  execute 'drop policy if exists tenant on public.cvs';
  execute 'create policy tenant on public.cvs as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())';
  execute 'drop trigger if exists z_stamp on public.cvs';
  execute 'create trigger z_stamp before insert or update on public.cvs for each row execute function private.stamp()';
  begin execute 'alter publication supabase_realtime add table public.cvs';
  exception when duplicate_object or undefined_object then null; end;
end $$;
create policy r on public.cvs for select to authenticated using (owner = auth.uid() or (public.my_role() = 'supervisor' and data->>'authorRole' in ('teacher','principal')));
create policy i on public.cvs for insert to authenticated with check (public.my_role() in ('supervisor','principal','teacher','observer') and id = auth.uid()::text);
create policy u on public.cvs for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy d on public.cvs for delete to authenticated using (owner = auth.uid());

-- التخزين: مجلد cv/<رقم الحساب>/ يرفع فيه صاحبه، ويقرؤه هو ومشرفة الدعم، ويُستثنى من قراءة المديرة العامة
drop policy if exists sanad_r on storage.objects;
create policy sanad_r on storage.objects for select to authenticated using (bucket_id = 'sanad' and public.is_member()
  and (name like 'shared/%' or (public.my_role() in ('supervisor','principal') and name not like 'cv/%')));
drop policy if exists sanad_cv_r on storage.objects; drop policy if exists sanad_cv_i on storage.objects; drop policy if exists sanad_cv_d on storage.objects;
create policy sanad_cv_r on storage.objects for select to authenticated using (bucket_id = 'sanad' and name like 'cv/%'
  and (split_part(name,'/',2) = auth.uid()::text or public.my_role() = 'supervisor'));
create policy sanad_cv_i on storage.objects for insert to authenticated with check (bucket_id = 'sanad' and public.my_role() in ('supervisor','principal','teacher','observer')
  and split_part(name,'/',1) = 'cv' and split_part(name,'/',2) = auth.uid()::text);
create policy sanad_cv_d on storage.objects for delete to authenticated using (bucket_id = 'sanad' and name like 'cv/%' and split_part(name,'/',2) = auth.uid()::text);
