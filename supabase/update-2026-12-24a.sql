-- ═══════════ تحديث 24 ديسمبر 2026: مشرف التنفيذ يطّلع ويكتب تغذية راجعة على الخطط، ويقرأ سيرة مشرفة الدعم ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره، ولا يمس البيانات الموجودة.
-- plan_notes: التغذية الراجعة على الخطة كلها أو على إجراء منها. يكتبها مشرف التنفيذ، وتردّ عليها مشرفة الدعم.
--        لا يعدّل أحد إلا ملاحظته، وتحذفها كاتبتها أو مشرفة الدعم. لا تراها المعلمات ولا المديرة.
do $$ begin
  execute 'create table if not exists public.plan_notes (
    id text not null default gen_random_uuid()::text,
    school text not null default ''main'' references public.schools(id),
    owner uuid references public.profiles(id) on delete set null,
    data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 200000),
    created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))';
  execute 'alter table public.plan_notes enable row level security';
  execute 'revoke all on public.plan_notes from anon';
  execute 'grant select, insert, update, delete on public.plan_notes to authenticated';
  execute 'drop policy if exists r on public.plan_notes'; execute 'drop policy if exists i on public.plan_notes';
  execute 'drop policy if exists u on public.plan_notes'; execute 'drop policy if exists d on public.plan_notes';
  execute 'drop policy if exists tenant on public.plan_notes';
  execute 'create policy tenant on public.plan_notes as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())';
  execute 'drop trigger if exists z_stamp on public.plan_notes';
  execute 'create trigger z_stamp before insert or update on public.plan_notes for each row execute function private.stamp()';
  begin execute 'alter publication supabase_realtime add table public.plan_notes';
  exception when duplicate_object or undefined_object then null; end;
end $$;
create policy r on public.plan_notes for select to authenticated using (public.my_role() in ('observer','supervisor'));
create policy i on public.plan_notes for insert to authenticated with check (public.my_role() in ('observer','supervisor') and owner = auth.uid());
create policy u on public.plan_notes for update to authenticated using (owner = auth.uid() or public.my_role() = 'supervisor') with check (true);
create policy d on public.plan_notes for delete to authenticated using (owner = auth.uid() or public.my_role() = 'supervisor');

-- تنبيه مشرفات الدعم عند وصول تغذية راجعة من مشرف التنفيذ على خطة
create or replace function private.on_plan_note() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nm text; s record;
begin
  if public.my_role() <> 'observer' then return new; end if;
  select coalesce(p.data->>'title', '') into nm from public.plans p where p.school = new.school and p.id = new.data->>'plan';
  for s in select id from public.profiles where school = new.school and role = 'supervisor' loop
    perform private.notify(s.id::text, 'تغذية راجعة جديدة من مشرف التنفيذ على «' || coalesce(nm, '') || '»', 'plans');
  end loop;
  return new;
end $$;
drop trigger if exists n_plan on public.plan_notes;
create trigger n_plan after insert on public.plan_notes for each row execute function private.on_plan_note();

-- السيرة الذاتية: مشرف التنفيذ يقرأ سيرة مشرفة الدعم في مدرسته وملفاتها، للاطلاع فقط
drop policy if exists r on public.cvs;
create policy r on public.cvs for select to authenticated using (owner = auth.uid()
  or (public.my_role() = 'supervisor' and data->>'authorRole' in ('teacher','principal'))
  or (public.my_role() = 'observer' and data->>'authorRole' = 'supervisor'));
drop policy if exists sanad_cv_r on storage.objects;
create policy sanad_cv_r on storage.objects for select to authenticated using (bucket_id = 'sanad' and name like 'cv/%'
  and (split_part(name,'/',2) = auth.uid()::text or public.my_role() = 'supervisor'
    or (public.my_role() = 'observer' and exists (select 1 from public.profiles p where p.id::text = split_part(name,'/',2) and p.role = 'supervisor' and p.school = public.my_school()))));

-- ═══════════ مشرف التنفيذ يطّلع على التقويم الخارجي والذاتي وتحليل سوات، ويرى أسماء منسوبي مدرسته ليدعوهم ═══════════
drop policy if exists v on public.reports;
create policy v on public.reports for select to authenticated using (public.my_role() = 'observer' and data->>'status' = 'approved');
drop policy if exists v on public.swot;
create policy v on public.swot for select to authenticated using (public.my_role() = 'observer');
-- الأسماء والأدوار والتخصص فقط (لا جوال ولا بريد)، ليختار المدعوين لاجتماعاته
drop policy if exists v on public.profiles;
create policy v on public.profiles for select to authenticated using (public.my_role() = 'observer' and school = public.my_school() and role in ('supervisor','principal','teacher','observer'));

-- ═══════════ الاجتماعات: تنشئها مشرفة الدعم والمديرة ومشرف التنفيذ، ويراها صاحبها ومدعووه ═══════════
-- expect: قائمة المدعوين. إن كانت فارغة فالاجتماع لكل أعضاء المدرسة كما كان. المديرة ترى اجتماعات مشرفة الدعم لتعتمد محاضرها.
drop policy if exists r on public.meetings; drop policy if exists v on public.meetings;
drop policy if exists i on public.meetings; drop policy if exists u on public.meetings; drop policy if exists d on public.meetings;
create policy r on public.meetings for select to authenticated using (public.is_member() and (
  public.my_role() = 'supervisor' or owner = auth.uid() or coalesce(data->'expect','[]'::jsonb) ? auth.uid()::text
  or coalesce(jsonb_array_length(case when jsonb_typeof(data->'expect') = 'array' then data->'expect' end), 0) = 0
  or (public.my_role() = 'principal' and exists (select 1 from public.profiles p where p.id = meetings.owner and p.role = 'supervisor'))));
create policy v on public.meetings for select to authenticated using (public.my_role() = 'observer' and (owner = auth.uid() or coalesce(data->'expect','[]'::jsonb) ? auth.uid()::text));
create policy i on public.meetings for insert to authenticated with check (public.my_role() in ('supervisor','principal','observer'));
create policy u on public.meetings for update to authenticated using (public.my_role() = 'supervisor' or (owner = auth.uid() and public.my_role() in ('principal','observer'))) with check (public.my_role() = 'supervisor' or (owner = auth.uid() and public.my_role() in ('principal','observer')));
create policy d on public.meetings for delete to authenticated using (public.my_role() = 'supervisor' or (owner = auth.uid() and public.my_role() in ('principal','observer')));

-- التنبيهات: دعوة لكل مدعو جديد، وتنبيه «بدأ الاجتماع» عند بدئه، وفتح التوقيع للمدعوين فقط إن حُددوا
create or replace function private.on_meeting() returns trigger
language plpgsql security definer set search_path = '' as $$
declare e jsonb := case when jsonb_typeof(new.data->'expect') = 'array' then new.data->'expect' else '[]'::jsonb end;
        o jsonb := case when tg_op = 'UPDATE' and jsonb_typeof(old.data->'expect') = 'array' then old.data->'expect' else '[]'::jsonb end;
        t text := coalesce(new.data->>'title', ''); who text := coalesce((select name from public.profiles where id = new.owner), '');
        x record;
begin
  -- دعوة المدعوين الجدد (أصحاب الحسابات فقط)
  for x in select p.id from public.profiles p where p.school = new.school and e ? p.id::text and not (o ? p.id::text) and p.id is distinct from auth.uid() loop
    perform private.notify(x.id::text, 'دعوة إلى اجتماع «' || t || '» يوم ' || coalesce(new.data->>'date', '') || coalesce(' الساعة ' || nullif(new.data->>'from', ''), '') || case when who <> '' then '، من ' || who else '' end, 'meetings');
  end loop;
  -- بدأ الاجتماع: تنبيه بالرابط لكل مدعو
  if new.data->>'live' is not null and (tg_op = 'INSERT' or new.data->>'live' is distinct from old.data->>'live') then
    if jsonb_array_length(e) > 0 then
      for x in select p.id from public.profiles p where p.school = new.school and e ? p.id::text and p.id is distinct from auth.uid() loop
        perform private.notify(x.id::text, 'بدأ الاجتماع «' || t || '» الآن، ورابط الانضمام في سَنَد', 'meetings');
      end loop;
    else
      perform private.notify('role:teacher', 'بدأ الاجتماع «' || t || '» الآن، ورابط الانضمام في سَنَد', 'meetings');
      perform private.notify('role:principal', 'بدأ الاجتماع «' || t || '» الآن، ورابط الانضمام في سَنَد', 'meetings');
    end if;
  end if;
  -- فتح التوقيع على بيان الحضور
  if coalesce(new.data->>'open','false') = 'true' and (tg_op = 'INSERT' or coalesce(old.data->>'open','false') <> 'true') then
    if jsonb_array_length(e) > 0 then
      for x in select p.id from public.profiles p where p.school = new.school and e ? p.id::text and p.role = 'teacher' loop
        perform private.notify(x.id::text, 'بيان حضور «' || t || '» مفتوح لتوقيعك', 'meetings');
      end loop;
      perform private.notify('role:principal', 'محضر «' || t || '» بانتظار حضورك واعتمادك', 'meetings');
    else
      perform private.notify('role:teacher', 'بيان حضور «' || t || '» مفتوح لتوقيعك', 'meetings');
      perform private.notify('role:principal', 'محضر «' || t || '» بانتظار حضورك واعتمادك', 'meetings');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists n_meet on public.meetings; create trigger n_meet after insert or update on public.meetings for each row execute function private.on_meeting();
