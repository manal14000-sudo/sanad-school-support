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
