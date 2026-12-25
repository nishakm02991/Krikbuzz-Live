
const {
  emitMatchNotification,
} = require("./socketService");

const {
  broadcastPushNotification,
} = require("./pushBroadcastService");

// Send Match Event Notification
const sendMatchNotification = async (matchId, ball, match) => {
  if (!matchId || !ball || !match) {
    return;
  }

  let notification = null;

  if (ball.isWicket) {
    notification = {
      type: "WICKET",
      title: "WICKET!",
      message: `${ball.batsman} is out!`,
    };
  } else if (ball.runs === 6) {
    notification = {
      type: "SIX",
      title: "SIX!",
      message: `${ball.batsman} hits a massive six!`,
    };
  } else if (ball.runs === 4) {
    notification = {
      type: "FOUR",
      title: "FOUR!",
      message: `${ball.batsman} hits a boundary!`,
    };
  } else if (match.status === "COMPLETED") {
    notification = {
      type: "MATCH_COMPLETED",
      title: "Match Completed",
      message: "The match has ended.",
    };
  }

  if (!notification) {
    return;
  }

  const payload = {
    ...notification,
    matchId: matchId.toString(),
    score: match.score,
    sequenceNumber: match.sequenceNumber,
    createdAt: new Date(),
  };

  // Real-Time Socket Notification
  emitMatchNotification(matchId, payload);

  // Browser Push Notification
  try {
    const result = await broadcastPushNotification(payload);

    console.log(
      "Push Notification Result:",
      result
    );
  } catch (error) {
    console.error(
      "Push Broadcast Failed:",
      error.message
    );
  }
};

module.exports = {
  sendMatchNotification,
};
