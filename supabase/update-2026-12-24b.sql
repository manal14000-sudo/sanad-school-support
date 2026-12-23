-- ختم المدرسة (الإلكتروني أو المرفوع): تراه وتستخدمه المديرة وحدها
-- سياسة مقيِّدة على صف «stamp» فقط: لا يقرؤه ولا يكتبه أي دور آخر، ومنه مشرفة الدعم ومشرف التنفيذ والمعلمات
drop policy if exists stamp_only on public.settings;
create policy stamp_only on public.settings as restrictive for all to public
  using (id <> 'stamp' or public.my_role() = 'principal')
  with check (id <> 'stamp' or public.my_role() = 'principal');

-- المديرة تحفظ ختمها وتغيّره وتحذفه (بقية الإعدادات كما هي)
drop policy if exists stmi on public.settings;
drop policy if exists stmu on public.settings;
drop policy if exists stmd on public.settings;
create policy stmi on public.settings for insert to authenticated with check (public.my_role() = 'principal' and id = 'stamp');
create policy stmu on public.settings for update to authenticated using (public.my_role() = 'principal' and id = 'stamp') with check (public.my_role() = 'principal' and id = 'stamp');
create policy stmd on public.settings for delete to authenticated using (public.my_role() = 'principal' and id = 'stamp');
