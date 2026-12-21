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
