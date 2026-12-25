-- ════════════════════════════════════════════════════════════════
--  سَنَد — تحديث 25 ديسمبر 2026: ختم المدرسة + الدورات والورش التزامنية وشهاداتها
--  يُشغَّل مرة واحدة في SQL Editor، ويمكن تشغيله أكثر من مرة دون فقد البيانات
-- ════════════════════════════════════════════════════════════════

-- ───── ١) ختم المدرسة (الإلكتروني أو المرفوع): تراه وتستخدمه المديرة وحدها ─────
drop policy if exists stamp_only on public.settings;
create policy stamp_only on public.settings as restrictive for all to public
  using (id <> 'stamp' or public.my_role() = 'principal')
  with check (id <> 'stamp' or public.my_role() = 'principal');
drop policy if exists stmi on public.settings;
drop policy if exists stmu on public.settings;
drop policy if exists stmd on public.settings;
create policy stmi on public.settings for insert to authenticated with check (public.my_role() = 'principal' and id = 'stamp');
create policy stmu on public.settings for update to authenticated using (public.my_role() = 'principal' and id = 'stamp') with check (public.my_role() = 'principal' and id = 'stamp');
create policy stmd on public.settings for delete to authenticated using (public.my_role() = 'principal' and id = 'stamp');

-- ───── ٢) الجداول ─────
do $$ declare t text; begin
  foreach t in array array['courses','course_certs'] loop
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
    execute format('drop trigger if exists z_stamp on public.%I', t);
    execute format('create trigger z_stamp before insert or update on public.%I for each row execute function private.stamp()', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object or undefined_object then null; end;
  end loop;
end $$;

-- صورة توقيع أو ختم: PNG أو JPEG مضمّنة فقط، وبحجم معقول
create or replace function private.img_ok(v text) returns text
language sql immutable set search_path = '' as
$$ select case when v ~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$' and length(v) < 180000 then v else null end $$;

-- ───── ٣) الدورة أو الورشة ─────
-- تضيفها مشرفة الدعم أو المديرة. ورشة = يوم واحد. دورة = من تاريخ إلى تاريخ. عدد الأيام يحسبه الخادم
create or replace function private.on_course() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s date; e date; t text;
begin
  if auth.uid() is null then return new; end if;
  t := case when new.data->>'type' = 'course' then 'course' else 'workshop' end;
  begin s := (new.data->>'start')::date; exception when others then s := null; end;
  if s is null then raise exception 'اختاري تاريخ الدورة'; end if;
  begin e := (new.data->>'end')::date; exception when others then e := null; end;
  if t = 'workshop' or e is null then e := s; end if;
  if e < s then raise exception 'تاريخ النهاية قبل تاريخ البداية'; end if;
  if coalesce(trim(new.data->>'title'), '') = '' then raise exception 'اكتبي عنوان الدورة'; end if;
  if coalesce(trim(new.data->>'presenter'), '') = '' then raise exception 'اكتبي اسم مقدمة الدورة'; end if;
  new.data := jsonb_build_object(
    'type', t, 'title', left(trim(new.data->>'title'), 200), 'presenter', left(trim(new.data->>'presenter'), 120),
    'presenterId', case when exists (select 1 from public.profiles p where p.id::text = new.data->>'presenterId' and p.school = public.my_school()) then new.data->>'presenterId' end,
    'start', s::text, 'end', e::text, 'days', (e - s) + 1,
    'hours', case when new.data->>'hours' ~ '^\d{1,3}(\.\d+)?$' then (new.data->>'hours')::numeric else null end,
    'desc', left(coalesce(new.data->>'desc', ''), 2000), 'link', left(coalesce(new.data->>'link', ''), 500),
    'psign', private.img_ok(new.data->>'psign'), 'hidden', coalesce((new.data->>'hidden')::boolean, false));
  if tg_op = 'INSERT' then
    perform private.notify('role:teacher', case t when 'course' then 'دورة تدريبية جديدة: ' else 'ورشة تدريبية جديدة: ' end || (new.data->>'title'), 'courses');
  end if;
  return new;
end $$;
drop trigger if exists a_course on public.courses;
create trigger a_course before insert or update on public.courses for each row execute function private.on_course();

create policy r on public.courses for select to authenticated using (public.is_member() or public.my_role() = 'observer');
create policy i on public.courses for insert to authenticated with check (public.my_role() in ('supervisor','principal') and owner = auth.uid());
create policy u on public.courses for update to authenticated using (public.my_role() = 'supervisor' or (public.my_role() = 'principal' and owner = auth.uid())) with check (public.my_role() in ('supervisor','principal'));
create policy d on public.courses for delete to authenticated using (public.my_role() = 'supervisor' or (public.my_role() = 'principal' and owner = auth.uid()));

-- أسئلة الدورة: تكتبها مشرفة الدعم (كما في الورش)، والمديرة لدوراتها هي
drop policy if exists ci on public.quizzes; drop policy if exists cu on public.quizzes; drop policy if exists cd on public.quizzes;
drop policy if exists ci on public.quizkeys; drop policy if exists cu on public.quizkeys; drop policy if exists cd on public.quizkeys; drop policy if exists cr on public.quizkeys;
create or replace function public.my_course_quiz(qid text) returns boolean
language sql stable security definer set search_path = '' as
$$ select public.my_role() = 'principal' and qid like 'courses\_%' and exists (select 1 from public.courses c where c.school = public.my_school() and 'courses_' || c.id = qid and c.owner = auth.uid()) $$;
create policy ci on public.quizzes for insert to authenticated with check (public.my_course_quiz(id));
create policy cu on public.quizzes for update to authenticated using (public.my_course_quiz(id)) with check (public.my_course_quiz(id));
create policy cd on public.quizzes for delete to authenticated using (public.my_course_quiz(id));
create policy cr on public.quizkeys for select to authenticated using (public.my_course_quiz(id));
create policy ci on public.quizkeys for insert to authenticated with check (public.my_course_quiz(id));
create policy cu on public.quizkeys for update to authenticated using (public.my_course_quiz(id)) with check (public.my_course_quiz(id));
create policy cd on public.quizkeys for delete to authenticated using (public.my_course_quiz(id));
revoke execute on function public.my_course_quiz(text) from public, anon;
grant execute on function public.my_course_quiz(text) to authenticated;

-- ───── ٤) الشهادات ─────
-- شهادة الحضور (att): تطلبها المعلمة بعد نجاحها في أسئلة الدورة (أو بعد انتهاء الدورة إن لم تكن لها أسئلة)،
-- ويكتب الخادم بياناتها كلها، ثم تعتمدها المديرة بتوقيعها وختمها أو تعيدها.
-- شهادة الشكر والتقدير (thanks): تصدرها المديرة لمقدمة الدورة معتمدة مباشرة.
create or replace function private.on_course_cert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c jsonb; r text := public.my_role(); k text; nm text; q text; d jsonb; n int;
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    k := case when new.data->>'kind' = 'thanks' then 'thanks' else 'att' end;
    select x.data into c from public.courses x where x.school = public.my_school() and x.id = new.data->>'course';
    if c is null then raise exception 'الدورة غير موجودة'; end if;
    d := jsonb_build_object('kind', k, 'course', new.data->>'course', 'title', c->'title', 'type', c->'type', 'start', c->'start', 'end', c->'end',
      'days', c->'days', 'hours', c->'hours', 'presenter', c->'presenter', 'presenterId', c->'presenterId', 'psign', c->'psign');
    if k = 'att' then
      if r <> 'teacher' then raise exception 'شهادة الحضور للمعلمات'; end if;
      q := 'courses_' || (new.data->>'course');
      if exists (select 1 from public.quizzes z where z.school = public.my_school() and z.id = q) then
        if not exists (select 1 from public.answers a where a.school = public.my_school() and a.id = auth.uid()::text || '_' || q and (a.data->>'pass')::boolean) then
          raise exception 'تصدر الشهادة بعد اجتياز أسئلة الدورة';
        end if;
      elsif (c->>'end')::date > (now() at time zone 'Asia/Riyadh')::date then
        raise exception 'تصدر الشهادة بعد انتهاء الدورة';
      end if;
      select p.name into nm from public.profiles p where p.id = auth.uid();
      new.id := (new.data->>'course') || '_' || auth.uid()::text;
      new.data := d || jsonb_build_object('toId', auth.uid()::text, 'toName', nm, 'status', 'pending',
        'serial', 'SND-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(new.id), 1, 6)));
      perform private.notify('role:principal', 'شهادة حضور بانتظار اعتمادك: ' || nm || ' — ' || (c->>'title'), 'courses');
    else
      if r <> 'principal' then raise exception 'شهادة الشكر تصدرها مديرة المدرسة'; end if;
      select count(*) into n from public.course_certs x where x.school = public.my_school() and x.data->>'course' = new.data->>'course' and x.data->>'kind' = 'att' and x.data->>'status' = 'approved';
      new.id := (new.data->>'course') || '_thanks';
      new.data := d || jsonb_build_object('toId', c->'presenterId', 'toName', c->'presenter', 'count', n, 'status', 'approved',
        'ssign', private.img_ok(new.data->>'ssign'), 'stamp', private.img_ok(new.data->>'stamp'), 'paper', coalesce((new.data->>'paper')::boolean, false),
        'principal', (select p.name from public.profiles p where p.id = auth.uid()), 'approvedAt', now()::text,
        'serial', 'SND-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(new.id), 1, 6)));
      if c->>'presenterId' is not null then perform private.notify(c->>'presenterId', 'صدرت لكِ شهادة شكر وتقدير: ' || (c->>'title'), 'courses'); end if;
    end if;
    return new;
  end if;
  -- التحديث: للمديرة وحدها، وتتغير خانات الاعتماد فقط
  if r <> 'principal' then raise exception 'الاعتماد لمديرة المدرسة'; end if;
  if new.data->>'status' not in ('approved','returned','pending') then raise exception 'حالة غير معروفة'; end if;
  new.data := old.data || jsonb_build_object('status', new.data->>'status', 'note', left(coalesce(new.data->>'note', ''), 500),
    'ssign', case when new.data->>'status' = 'approved' then private.img_ok(new.data->>'ssign') end,
    'stamp', case when new.data->>'status' = 'approved' then private.img_ok(new.data->>'stamp') end,
    'paper', coalesce((new.data->>'paper')::boolean, false),
    'principal', (select p.name from public.profiles p where p.id = auth.uid()),
    'approvedAt', case when new.data->>'status' = 'approved' then now()::text end);
  if new.data->>'status' <> coalesce(old.data->>'status', '') and old.data->>'toId' is not null then
    perform private.notify(old.data->>'toId', case new.data->>'status' when 'approved' then 'اعتُمدت شهادتك: ' when 'returned' then 'أعيدت شهادتك للمراجعة: ' else 'تحديث على شهادتك: ' end || (old.data->>'title'), 'courses');
  end if;
  return new;
end $$;
drop trigger if exists a_ccert on public.course_certs;
create trigger a_ccert before insert or update on public.course_certs for each row execute function private.on_course_cert();

create policy r on public.course_certs for select to authenticated using (public.is_member() and (owner = auth.uid() or data->>'toId' = auth.uid()::text or public.my_role() in ('supervisor','principal')));
create policy i on public.course_certs for insert to authenticated with check (public.my_role() in ('teacher','principal') and owner = auth.uid());
create policy u on public.course_certs for update to authenticated using (public.my_role() = 'principal') with check (public.my_role() = 'principal');
create policy d on public.course_certs for delete to authenticated using (public.my_role() = 'principal' or (owner = auth.uid() and data->>'status' <> 'approved'));
