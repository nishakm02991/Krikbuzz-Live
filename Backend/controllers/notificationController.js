
const webpush = require("web-push");

const PushSubscription = require("../models/PushSubscription");

const getVapidConfig = () => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT || "mailto:admin@krikbuzzlive.com";

  if (!publicKey || !privateKey) {
    throw new Error("VAPID keys are missing from Backend .env");
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  return { publicKey };
};

// Get VAPID Public Key
const getPublicKey = async (req, res) => {
  try {
    const { publicKey } = getVapidConfig();

    return res.status(200).json({
      success: true,
      publicKey,
    });
  } catch (error) {
    console.error("VAPID configuration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Push notification configuration is unavailable.",
    });
  }
};

// Save Browser Subscription
const subscribe = async (req, res) => {
  try {
    const { endpoint, keys } = req.body;

    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({
        success: false,
        message: "Invalid push subscription data.",
      });
    }

    const subscription = await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        user: req.user._id,
        endpoint,
        keys: {
          p256dh: keys.p256dh,
          auth: keys.auth,
        },
        isActive: true,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Push notifications enabled successfully.",
      data: {
        id: subscription._id,
        isActive: subscription.isActive,
      },
    });
  } catch (error) {
    console.error("Push subscription error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save push subscription.",
    });
  }
};

// Remove Browser Subscription
const unsubscribe = async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: "Subscription endpoint is required.",
      });
    }

    await PushSubscription.findOneAndUpdate(
      {
        endpoint,
        user: req.user._id,
      },
      {
        isActive: false,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Push notifications disabled successfully.",
    });
  } catch (error) {
    console.error("Push unsubscribe error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to unsubscribe from notifications.",
    });
  }
};

// Send Push Notification to a User
const sendPushNotification = async (userId, notification) => {
  try {
    getVapidConfig();

    const subscriptions = await PushSubscription.find({
      user: userId,
      isActive: true,
    });

    const payload = JSON.stringify({
      title: notification.title || "Krikbuzz Live",
      message:
        notification.message ||
        notification.body ||
        "New cricket update available!",
      type: notification.type || "krikbuzz-update",
      matchId: notification.matchId || null,
    });

    const results = await Promise.allSettled(
      subscriptions.map(async (item) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: item.endpoint,
              keys: item.keys,
            },
            payload
          );
        } catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await PushSubscription.findByIdAndUpdate(item._id, {
              isActive: false,
            });
          }

          throw error;
        }
      })
    );

    return {
      total: subscriptions.length,
      sent: results.filter(
        (result) => result.status === "fulfilled"
      ).length,
      failed: results.filter(
        (result) => result.status === "rejected"
      ).length,
    };
  } catch (error) {
    console.error("Push notification sending error:", error.message);
    throw error;
  }
};

module.exports = {
  getPublicKey,
  subscribe,
  unsubscribe,
  sendPushNotification,
};
