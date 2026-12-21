// عامل خدمة سَنَد: يعرض تنبيهات المنصة على الجهاز، ويفتح الصفحة المناسبة عند الضغط على التنبيه.
// لا يخزّن الصفحات، حتى تصل التحديثات الجديدة فور نشرها.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const route = (e.notification.data && e.notification.data.route) || '';
  const url = new URL('./' + (route ? '#' + route : ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { if (route) c.postMessage({ route }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
