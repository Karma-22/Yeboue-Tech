/*
 * Le service qui reçoit les notifications sur les téléphones du personnel, même
 * quand le site est fermé (ARCHITECTURE.md §6.6). Il ne touche à aucune page :
 * il n'intercepte rien et ne garde rien en mémoire.
 */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Un message illisible : on prévient quand même qu'il se passe quelque chose.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Nouvelle commande", {
      body: message.body || "",
      // La même commande ne s'empile pas : sa relance remplace l'annonce, et sonne de nouveau.
      tag: message.tag || "commande",
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 120, 300, 120, 300],
      icon: "/brand/app-192.png",
      badge: "/brand/badge-96.png",
      data: { url: message.url || "/app" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // Seulement vers une page de ce site.
  const url = new URL(event.notification.data?.url ?? "/app", self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((tabs) => {
      const open = tabs.find((tab) => tab.url.startsWith(url.href));
      return open ? open.focus() : self.clients.openWindow(url.href);
    }),
  );
});
