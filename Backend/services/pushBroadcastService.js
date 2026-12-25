
const PushSubscription = require("../models/PushSubscription");

const {
  sendPushNotification,
} = require("./pushNotificationService");

// Send Push Notification to All Active Subscribers
const broadcastPushNotification = async (payload) => {
  try {
    const subscriptions = await PushSubscription.find({
      isActive: true,
    });

    const results = await Promise.allSettled(
      subscriptions.map(async (item) => {
        const subscription = {
          endpoint: item.endpoint,
          keys: item.keys,
        };

        const result = await sendPushNotification(
          subscription,
          payload
        );

        // Remove expired or invalid subscriptions
        if (
          !result.success &&
          [404, 410].includes(result.statusCode)
        ) {
          item.isActive = false;
          await item.save();
        }

        return result;
      })
    );

    return {
      totalSubscribers: subscriptions.length,
      successful: results.filter(
        (result) =>
          result.status === "fulfilled" &&
          result.value.success
      ).length,
      failed: results.filter(
        (result) =>
          result.status === "rejected" ||
          !result.value?.success
      ).length,
    };
  } catch (error) {
    console.error(
      "Push Broadcast Error:",
      error.message
    );

    throw error;
  }
};

module.exports = {
  broadcastPushNotification,
};
