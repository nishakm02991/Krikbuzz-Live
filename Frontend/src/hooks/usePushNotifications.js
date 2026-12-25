
import { useCallback, useEffect, useState } from "react";

function usePushNotifications() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState("default");
  const [subscribed, setSubscribed] = useState(false);
  const [checking, setChecking] = useState(true);

  const refreshStatus = useCallback(async () => {
    const isSupported =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;

    setSupported(isSupported);

    if (!isSupported) {
      setPermission("unsupported");
      setSubscribed(false);
      setChecking(false);
      return;
    }

    setPermission(Notification.permission);

    try {
      const registration =
        await navigator.serviceWorker.getRegistration();

      if (!registration) {
        setSubscribed(false);
        return;
      }

      const subscription =
        await registration.pushManager.getSubscription();

      setSubscribed(Boolean(subscription));
    } catch (error) {
      console.error("Push Status Error:", error);
      setSubscribed(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (!cancelled) {
        refreshStatus();
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [refreshStatus]);

  return {
    supported,
    permission,
    subscribed,
    checking,
    refreshStatus,
  };
}

export default usePushNotifications;
