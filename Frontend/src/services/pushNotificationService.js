
import api from "./api";

// Convert Base64 VAPID Key
const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat(
    (4 - (base64String.length % 4)) % 4
  );

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    [...rawData].map((char) => char.charCodeAt(0))
  );
};

// Subscribe to Push Notifications
export const subscribeToPushNotifications = async () => {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    throw new Error(
      "Browser does not support push notifications."
    );
  }

  const permission = await Notification.requestPermission();

  if (permission !== "granted") {
    throw new Error(
      "Notification permission was not granted."
    );
  }

  // Get Public VAPID Key
  const { data } = await api.get(
    "/notifications/public-key"
  );

  if (!data.success || !data.publicKey) {
    throw new Error(
      "Unable to retrieve VAPID public key."
    );
  }

  // Register Service Worker
  const registration =
    await navigator.serviceWorker.register("/sw.js", {
      scope: "/",
    });

  await navigator.serviceWorker.ready;

  // Get Existing Subscription
  let subscription =
    await registration.pushManager.getSubscription();

  // Create Subscription if Not Available
  if (!subscription) {
    subscription =
      await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey:
          urlBase64ToUint8Array(data.publicKey),
      });
  }

  // Save Subscription in Backend
  await api.post(
    "/notifications/subscribe",
    subscription.toJSON()
  );

  return subscription;
};

// Unsubscribe from Push Notifications
export const unsubscribeFromPushNotifications =
  async () => {
    const registration =
      await navigator.serviceWorker.getRegistration("/");

    if (!registration) return;

    const subscription =
      await registration.pushManager.getSubscription();

    if (!subscription) return;

    // Remove Subscription from Backend First
    await api.post(
      "/notifications/unsubscribe",
      {
        endpoint: subscription.endpoint,
      }
    );

    // Remove Browser Subscription
    const unsubscribed = await subscription.unsubscribe();

    if (!unsubscribed) {
      throw new Error(
        "Unable to unsubscribe from browser notifications."
      );
    }
  };
