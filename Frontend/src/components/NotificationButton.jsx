
import { useState } from "react";
import { Bell, BellOff, RefreshCw } from "lucide-react";

import {
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} from "../services/pushNotificationService";

import usePushNotifications from "../hooks/usePushNotifications";

function NotificationButton() {
  const {
    supported,
    permission,
    subscribed,
    checking,
    refreshStatus,
  } = usePushNotifications();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const handleToggle = async () => {
    if (loading || checking) return;

    try {
      setLoading(true);
      setMessage("");
      setMessageType("");

      if (subscribed) {
        await unsubscribeFromPushNotifications();

        setMessage("Notifications disabled successfully.");
        setMessageType("success");
      } else {
        if (permission === "denied") {
          setMessage(
            "Notifications are blocked. Allow them in your browser settings first."
          );
          setMessageType("error");
          return;
        }

        await subscribeToPushNotifications();

        setMessage("Notifications enabled successfully!");
        setMessageType("success");
      }

      await refreshStatus();
    } catch (error) {
      console.error("Notification update error:", error);

      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Unable to update notifications."
      );

      setMessageType("error");

      await refreshStatus();
    } finally {
      setLoading(false);
    }
  };

  if (!supported) {
    return (
      <div className="notification-control">
        <p>
          Push notifications are not supported by this browser.
        </p>
      </div>
    );
  }

  return (
    <div className="notification-control">
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading || checking || permission === "denied"}
      >
        {loading || checking ? (
          <RefreshCw size={18} className="spin" />
        ) : subscribed ? (
          <BellOff size={18} />
        ) : (
          <Bell size={18} />
        )}

        {checking
          ? "Checking..."
          : loading
            ? "Please wait..."
            : subscribed
              ? "Turn Off Notifications"
              : permission === "denied"
                ? "Notifications Blocked"
                : "Turn On Notifications"}
      </button>

      {permission === "denied" && (
        <p>
          Notifications are blocked in browser settings.
          Allow notification permission from your browser's site settings.
        </p>
      )}

      {message && (
        <p className={messageType}>
          {message}
        </p>
      )}
    </div>
  );
}

export default NotificationButton;
