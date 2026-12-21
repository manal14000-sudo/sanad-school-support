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
