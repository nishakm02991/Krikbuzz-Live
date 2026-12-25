
const webpush = require("web-push");

// Generate VAPID Keys
const generateVapidKeys = () => {
  const vapidKeys = webpush.generateVAPIDKeys();

  return {
    publicKey: vapidKeys.publicKey,
    privateKey: vapidKeys.privateKey,
  };
};

module.exports = {
  generateVapidKeys,
};
