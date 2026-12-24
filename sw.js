/* Bright Minds: shows the "new homework" notification when the app is closed. It stores nothing and changes no page. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {};
  try { const p = e.data.json(); d = p.data || p.notification || {}; } catch (err) { /* still show something: phones require it */ }
  e.waitUntil(self.registration.showNotification(d.title || "Bright Minds", {
    body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || undefined, lang: d.lang || undefined,
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL("./#homework", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const w = list.find((c) => c.url.startsWith(self.registration.scope));
    if (!w) return self.clients.openWindow(url);
    w.postMessage({ open: "homework" });
    return w.focus();
  }));
});
