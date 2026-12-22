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
