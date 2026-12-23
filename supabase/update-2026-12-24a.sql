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
-- المديرة: ترى التغذية الراجعة على خططها وعلى ما أرسلته لها مشرفة الدعم، وتكتب عليها
create or replace function private.principal_plan(_plan text) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.plans p where p.school = public.my_school() and p.id = _plan and p.data->>'type' <> 'support' and (p.owner = auth.uid() or p.data->>'status' = 'sent')) $$;
create policy r on public.plan_notes for select to authenticated using (public.my_role() in ('observer','supervisor') or (public.my_role() = 'principal' and private.principal_plan(data->>'plan')));
create policy i on public.plan_notes for insert to authenticated with check (owner = auth.uid() and (public.my_role() in ('observer','supervisor') or (public.my_role() = 'principal' and private.principal_plan(data->>'plan'))));
create policy u on public.plan_notes for update to authenticated using (owner = auth.uid() or public.my_role() = 'supervisor' or (public.my_role() = 'principal' and private.principal_plan(data->>'plan'))) with check (true);
create policy d on public.plan_notes for delete to authenticated using (owner = auth.uid() or public.my_role() = 'supervisor');

-- تنبيه صاحبة الخطة عند وصول تغذية راجعة عليها (ومشرفات الدعم حين يكتب مشرف التنفيذ)
create or replace function private.on_plan_note() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nm text; po uuid; s record; who text := case public.my_role() when 'observer' then 'مشرف التنفيذ' when 'supervisor' then 'مشرفة الدعم' when 'principal' then 'مديرة المدرسة' else '' end;
begin
  select coalesce(p.data->>'title', ''), p.owner into nm, po from public.plans p where p.school = new.school and p.id = new.data->>'plan';
  if po is not null and po is distinct from auth.uid() then
    perform private.notify(po::text, 'تغذية راجعة جديدة من ' || who || ' على «' || coalesce(nm, '') || '»', 'plans');
  end if;
  if public.my_role() = 'observer' then
    for s in select id from public.profiles where school = new.school and role = 'supervisor' and id is distinct from po loop
      perform private.notify(s.id::text, 'تغذية راجعة جديدة من مشرف التنفيذ على «' || coalesce(nm, '') || '»', 'plans');
    end loop;
  end if;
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


-- ═══════════ من يكتب ماذا ═══════════
-- خطة التحسين: تكتبها المديرة وترسلها لمشرفة الدعم للمراجعة (review) فتعيدها بالتغذية الراجعة (returned)،
--              أو تكتبها مشرفة الدعم وترسلها للمديرة مساعدةً (sent) فتعتمدها وتنشرها.
-- الخطة التشغيلية: للمديرة، ومشرفة الدعم تراجعها بالتغذية الراجعة. خطة الدعم: لمشرفة الدعم وحدها، ويطّلع عليها مشرف التنفيذ.
drop policy if exists r on public.plans; drop policy if exists i on public.plans; drop policy if exists u on public.plans; drop policy if exists d on public.plans;
create policy r on public.plans for select to authenticated using (public.is_member() and (
  owner = auth.uid()
  or (public.my_role() = 'supervisor' and (data->>'type' = 'support' or data->>'status' in ('review','returned','published')))
  or (public.my_role() = 'principal' and data->>'type' <> 'support' and data->>'status' in ('published','sent'))
  or (public.my_role() = 'teacher' and data->>'type' <> 'support' and data->>'status' = 'published')));
create policy i on public.plans for insert to authenticated with check (
  (public.my_role() = 'supervisor' and data->>'type' in ('improve','support'))
  or (public.my_role() = 'principal' and data->>'type' in ('improve','operational')));
create policy u on public.plans for update to authenticated using (
  owner = auth.uid()
  or (public.my_role() = 'supervisor' and data->>'type' <> 'support' and data->>'status' = 'review')
  or (public.my_role() = 'principal' and data->>'type' = 'improve' and data->>'status' = 'sent'))
  with check ((owner = auth.uid() and ((public.my_role() = 'supervisor' and data->>'type' in ('improve','support')) or (public.my_role() = 'principal' and data->>'type' in ('improve','operational'))))
  or (public.my_role() = 'supervisor' and data->>'status' = 'returned')
  or (public.my_role() = 'principal' and data->>'status' in ('published','returned')));
create policy d on public.plans for delete to authenticated using (owner = auth.uid());

create or replace function private.on_publish() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text := coalesce(new.data->>'title',''); st text := new.data->>'status'; ch boolean := tg_op = 'INSERT' or old.data->>'status' is distinct from st; x record;
begin
  if not ch then return null; end if;
  if st = 'published' then
    if new.data->>'type' = 'support' then
      perform private.notify('role:observer', 'نشرت مشرفة الدعم خطة الدعم: ' || t, 'plans');
    else
      perform private.notify('role:teacher', 'نُشرت خطة جديدة: ' || t, 'plans');
      perform private.notify('role:principal', 'نُشرت خطة جديدة: ' || t, 'plans');
      perform private.notify('role:observer', 'نُشرت خطة جديدة: ' || t, 'plans');
    end if;
  elsif st = 'review' then
    perform private.notify('role:supervisor', 'أرسلت المديرة «' || t || '» لمراجعتك وتغذيتك الراجعة', 'plans');
  elsif st = 'returned' then
    perform private.notify(new.owner::text, 'أعادت مشرفة الدعم «' || t || '» مع تغذيتها الراجعة', 'plans');
  elsif st = 'sent' then
    perform private.notify('role:principal', 'أرسلت لك مشرفة الدعم «' || t || '» مساعدةً، للاطلاع والاعتماد', 'plans');
  end if;
  return null;
end $$;

-- تحليل سوات: تكتبه المديرة، ومشرفة الدعم أيضًا
drop policy if exists i on public.swot; drop policy if exists u on public.swot; drop policy if exists d on public.swot;
create policy i on public.swot for insert to authenticated with check (public.my_role() in ('supervisor','principal'));
create policy u on public.swot for update to authenticated using (public.my_role() in ('supervisor','principal')) with check (public.my_role() in ('supervisor','principal'));
create policy d on public.swot for delete to authenticated using (public.my_role() in ('supervisor','principal'));

-- نتائج نافس: ترفعها المديرة أيضًا، وتعدّل ما رفعته
drop policy if exists pi on public.reports; drop policy if exists pu on public.reports; drop policy if exists pd on public.reports;
create policy pi on public.reports for insert to authenticated with check (public.my_role() = 'principal' and data->>'type' = 'nafs');
create policy pu on public.reports for update to authenticated using (public.my_role() = 'principal' and owner = auth.uid()) with check (data->>'type' = 'nafs');
create policy pd on public.reports for delete to authenticated using (public.my_role() = 'principal' and owner = auth.uid());

-- أولويات التحسين: يطّلع مشرف التنفيذ على نسب الإنجاز وملفاتها
drop policy if exists v on public.tracks;
create policy v on public.tracks for select to authenticated using (public.my_role() = 'observer');

-- أدوات الدعم: لمشرفة الدعم وحدها، وتراها المديرة إذا أرسلتها لها للتوقيع والاعتماد. يوقّع مشرف التنفيذ والمديرة عبر الدالة فقط
drop policy if exists p on public.tools;
create policy p on public.tools for select to authenticated using (public.my_role() = 'principal' and data->>'share' = 'true');
create or replace function public.sign_tool(_id text, _img text) returns void
language plpgsql security definer set search_path = '' as $$
declare r text := public.my_role(); d jsonb; k text;
begin
  if coalesce(_img,'') !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' or length(_img) > 300000 then raise exception 'التوقيع غير صالح'; end if;
  select data into d from public.tools where school = public.my_school() and id = _id;
  if d is null then raise exception 'الوثيقة غير موجودة'; end if;
  if r = 'principal' and d->>'share' = 'true' then k := 'principal'; elsif r = 'observer' then k := 'observer'; else raise exception 'غير مسموح لدورك'; end if;
  update public.tools set data = jsonb_set(coalesce(data,'{}'::jsonb), '{sign}', coalesce(data->'sign','{}'::jsonb) || jsonb_build_object(k, jsonb_build_object('img', _img, 'name', (select name from public.profiles where id = auth.uid()), 'at', now()))), updated_at = now()
    where school = public.my_school() and id = _id;
  perform private.notify(owner::text, case k when 'principal' then 'اعتمدت المديرة «' else 'وقّع مشرف التنفيذ على «' end || coalesce(d->>'title','') || '»', 'tools') from public.tools where school = public.my_school() and id = _id;
end $$;
revoke all on function public.sign_tool(text, text) from public, anon; grant execute on function public.sign_tool(text, text) to authenticated;
create or replace function private.on_tool_share() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.data->>'share' = 'true' and (tg_op = 'INSERT' or old.data->>'share' is distinct from 'true') then
    perform private.notify('role:principal', 'أرسلت لك مشرفة الدعم «' || coalesce(new.data->>'title','') || '» للاطلاع والتوقيع والاعتماد', 'tools');
  end if;
  return null;
end $$;
drop trigger if exists n_share on public.tools; create trigger n_share after insert or update on public.tools for each row execute function private.on_tool_share();

-- تنبيهات مشرف التنفيذ: تصله الدعوات والتنبيهات الموجهة له ولدوره
drop policy if exists v on public.notifications;
create policy v on public.notifications for select to authenticated using (public.my_role() = 'observer' and data->>'to' in (auth.uid()::text, 'role:observer'));

-- ═══════════ بقية الأقسام كما وزّعتها مشرفة الدعم ═══════════
-- بنك الإجراءات: لمشرفة الدعم والمديرة ومشرف التنفيذ (يضيف إليه من يكتب الخطط)
drop policy if exists r on public.bank; drop policy if exists i on public.bank;
create policy r on public.bank for select to authenticated using (public.my_role() in ('supervisor','principal','observer'));
create policy i on public.bank for insert to authenticated with check (public.my_role() in ('supervisor','principal') and owner = auth.uid());
-- أهدافي: يطّلع عليها مشرف التنفيذ
drop policy if exists v on public.goals;
create policy v on public.goals for select to authenticated using (public.my_role() = 'observer');
-- العبارة الملهمة: يكتبها الجميع، ويعدّل كلٌّ عبارته، وتخفي صاحبة المنصة ما تشاء
drop policy if exists r on public.quotes; drop policy if exists i on public.quotes; drop policy if exists u on public.quotes; drop policy if exists d on public.quotes;
create policy r on public.quotes for select to authenticated using (public.my_role() in ('supervisor','principal','teacher','observer'));
create policy i on public.quotes for insert to authenticated with check (public.my_role() in ('supervisor','principal','teacher','observer') and owner = auth.uid() and char_length(data->>'text') between 10 and 180);
create policy u on public.quotes for update to authenticated using (owner = auth.uid() or (public.my_role() = 'supervisor' and public.is_owner())) with check (char_length(data->>'text') between 10 and 180);
create policy d on public.quotes for delete to authenticated using (owner = auth.uid() or (public.my_role() = 'supervisor' and public.is_owner()));
-- المفضلة: لمشرف التنفيذ أيضًا
drop policy if exists i on public.favs;
create policy i on public.favs for insert to authenticated with check (public.my_role() in ('supervisor','principal','teacher','observer') and id like auth.uid()::text || '\_%');
-- الاحتياج التدريبي: تصمم المديرة استبانتها أيضًا، وترى النتائج مع مشرفة الدعم، ويطّلع مشرف التنفيذ على النتائج
drop policy if exists i on public.needs; drop policy if exists u on public.needs; drop policy if exists d on public.needs; drop policy if exists v on public.needs;
create policy i on public.needs for insert to authenticated with check (public.my_role() in ('supervisor','principal'));
create policy u on public.needs for update to authenticated using (public.my_role() = 'supervisor' or (public.my_role() = 'principal' and owner = auth.uid())) with check (public.my_role() in ('supervisor','principal'));
create policy d on public.needs for delete to authenticated using (public.my_role() = 'supervisor' or (public.my_role() = 'principal' and owner = auth.uid()));
create policy v on public.needs for select to authenticated using (public.my_role() = 'observer');
drop policy if exists r on public.needs_ans;
create policy r on public.needs_ans for select to authenticated using (public.my_role() in ('supervisor','principal','observer'));
-- لوحة التميز: يراها مشرف التنفيذ أيضًا
create or replace function public.honor_board(since timestamptz default null)
returns table (id uuid, name text, subject text, n jsonb, points int)
language sql stable security definer set search_path = '' as $$ select * from private.honor_rows(since) where public.is_member() or public.my_role() = 'observer' $$;
