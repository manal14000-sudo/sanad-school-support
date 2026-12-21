-- ═══════════ تحديث 21 ديسمبر 2026 (2): لمن يظهر موعد التقويم ═══════════
-- aud: all للجميع (الافتراضي)، principal للمشرفة والمديرة، me لصاحبة الموعد فقط. آمن عند تكراره.
drop policy if exists r on public.events;
create policy r on public.events for select to authenticated using (public.is_member() and (coalesce(data->>'aud','all') = 'all' or owner = auth.uid() or (data->>'aud' = 'principal' and public.my_role() in ('supervisor','principal'))));
drop policy if exists v on public.events;
create policy v on public.events for select to authenticated using (public.my_role() = 'observer' and coalesce(data->>'aud','all') = 'all');
