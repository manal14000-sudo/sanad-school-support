-- يسمح لمديرة المدرسة بحفظ نصوص ملف الخطة فقط (صف book في جدول الإعدادات): المقدمة والرؤية والرسالة والخاتمة
-- لا يغيّر صلاحياتها على بقية الإعدادات. يُشغَّل مرة واحدة في SQL Editor بعد موافقة صاحبة المنصة.
drop policy if exists bki on public.settings;
drop policy if exists bku on public.settings;
create policy bki on public.settings for insert to authenticated with check (public.my_role() = 'principal' and id = 'book');
create policy bku on public.settings for update to authenticated using (public.my_role() = 'principal' and id = 'book') with check (public.my_role() = 'principal' and id = 'book');
