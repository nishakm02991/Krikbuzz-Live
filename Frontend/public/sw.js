
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let notification;

  try {
    notification = event.data.json();
  } catch {
    notification = {
      title: "Krikbuzz Live",
      body: event.data.text(),
    };
  }

  const title = notification.title || "Krikbuzz Live";

  const options = {
    body:
      notification.body ||
      notification.message ||
      "New cricket update available!",

    icon: "/vite.svg",
    badge: "/vite.svg",

    data: {
      matchId: notification.matchId || null,
      url: notification.matchId
        ? `/live/${encodeURIComponent(notification.matchId)}`
        : "/matches",
    },

    tag: notification.type || "krikbuzz-update",
    renotify: true,
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Handle Notification Click
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "/matches",
    self.location.origin
  ).href;

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin)) {
          await client.navigate(targetUrl);
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl);
    })
  );
});
