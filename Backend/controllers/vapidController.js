
const getVapidPublicKey = (req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;

  if (!publicKey) {
    return res.status(503).json({
      success: false,
      message: "Push notifications are not configured.",
    });
  }

  return res.status(200).json({
    success: true,
    publicKey,
  });
};

module.exports = {
  getVapidPublicKey,
};
