-- ═══════════ تحديث 22 ديسمبر 2026 (ج): المفضلة ═══════════
-- يُنفَّذ مرة واحدة في Supabase ← SQL Editor ← Run. آمن عند تكراره، ولا يغيّر أي جدول موجود.
-- favs: نجمة لكل عنصر تختاره المستخدمة من المكتبة الإثرائية أو المواقع الإثرائية.
--       رقم الصف = رقم الحساب_النوع_رقم العنصر. تراها وتضيفها وتحذفها صاحبتها وحدها.
do $$ begin
  execute 'create table if not exists public.favs (
    id text not null,
    school text not null default ''main'' references public.schools(id),
    owner uuid references public.profiles(id) on delete cascade,
    data jsonb not null default ''{}''::jsonb check (pg_column_size(data) < 4000),
    created_at timestamptz not null default now(), updated_at timestamptz not null default now(), primary key (school, id))';
  execute 'alter table public.favs enable row level security';
  execute 'revoke all on public.favs from anon';
  execute 'grant select, insert, update, delete on public.favs to authenticated';
  execute 'drop policy if exists r on public.favs'; execute 'drop policy if exists i on public.favs';
  execute 'drop policy if exists u on public.favs'; execute 'drop policy if exists d on public.favs';
  execute 'drop policy if exists tenant on public.favs';
  execute 'create policy tenant on public.favs as restrictive for all to authenticated using (school = public.my_school()) with check (school = public.my_school())';
  execute 'drop trigger if exists z_stamp on public.favs';
  execute 'create trigger z_stamp before insert or update on public.favs for each row execute function private.stamp()';
  begin execute 'alter publication supabase_realtime add table public.favs';
  exception when duplicate_object or undefined_object then null; end;
end $$;
create policy r on public.favs for select to authenticated using (owner = auth.uid());
create policy i on public.favs for insert to authenticated with check (public.my_role() in ('supervisor','principal','teacher') and id like auth.uid()::text || '\_%');
create policy u on public.favs for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy d on public.favs for delete to authenticated using (owner = auth.uid());
