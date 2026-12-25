
const webpush = require("web-push");

// Configure Web Push
const configurePushNotifications = () => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    console.warn(
      "Push notifications are not configured. VAPID keys are missing."
    );
    return false;
  }

  webpush.setVapidDetails(
    subject,
    publicKey,
    privateKey
  );

  return true;
};

// Send Browser Push Notification
const sendPushNotification = async (
  subscription,
  payload
) => {
  try {
    if (!subscription || !payload) {
      throw new Error("Subscription and payload are required.");
    }

    const configured = configurePushNotifications();

    if (!configured) {
      return {
        success: false,
        message: "Push notifications are not configured.",
      };
    }

    await webpush.sendNotification(
      subscription,
      JSON.stringify(payload)
    );

    return {
      success: true,
      message: "Push notification sent successfully.",
    };
  } catch (error) {
    console.error(
      "Push Notification Error:",
      error.message
    );

    return {
      success: false,
      message: "Unable to send push notification.",
      statusCode: error.statusCode || null,
    };
  }
};

module.exports = {
  configurePushNotifications,
  sendPushNotification,
};
