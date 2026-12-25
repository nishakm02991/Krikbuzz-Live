
const PushSubscription = require("../models/PushSubscription");

// Subscribe Browser for Push Notifications
const subscribeToPushNotifications = async (req, res) => {
  try {
    const { endpoint, keys } = req.body;

    if (
      !endpoint ||
      !keys ||
      !keys.p256dh ||
      !keys.auth
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid push subscription details are required.",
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
        returnDocument: "after",
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Push notifications subscription saved!",
      subscriptionId: subscription._id,
    });
  } catch (error) {
    console.error("Push Subscribe Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to subscribe to push notifications.",
    });
  }
};

// Unsubscribe Browser from Push Notifications
const unsubscribeFromPushNotifications = async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: "Subscription endpoint is required.",
      });
    }

    const subscription = await PushSubscription.findOneAndUpdate(
      {
        endpoint,
        user: req.user._id,
      },
      {
        isActive: false,
      },
      {
        returnDocument: "after",
      }
    );

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "Push subscription not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Push notifications unsubscribed successfully.",
    });
  } catch (error) {
    console.error("Push Unsubscribe Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to unsubscribe from push notifications.",
    });
  }
};

module.exports = {
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
};
