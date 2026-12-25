
const mongoose = require("mongoose");
const Match = require("../models/Match");
const Ball = require("../models/Ball");

let io = null;

const RECOVERY_BATCH_SIZE = 200;

const initializeSocket = (socketServer) => {
  io = socketServer;

  io.on("connection", (socket) => {
    console.log("Socket Connected:", socket.id);

    socket.emit("connection:ready", {
      success: true,
      message: "Connected to Krikbuzz Live!",
    });

    socket.on("match:join", async (data, callback) => {
      try {
        const matchId =
          typeof data === "string" ? data : data?.matchId;

        const since =
          typeof data === "object" && data !== null
            ? Number(data.since || 0)
            : 0;

        if (
          typeof matchId !== "string" ||
          !mongoose.Types.ObjectId.isValid(matchId) ||
          !Number.isInteger(since) ||
          since < 0
        ) {
          const result = {
            success: false,
            message: "Invalid match ID or sequence number.",
          };

          if (typeof callback === "function") {
            callback(result);
          } else {
            socket.emit("match:joined", result);
          }

          return;
        }

        const match = await Match.findById(matchId).lean();

        if (!match) {
          const result = {
            success: false,
            message: "Match not found.",
          };

          if (typeof callback === "function") {
            callback(result);
          } else {
            socket.emit("match:joined", result);
          }

          return;
        }

        const room = `match:${matchId}`;

        // Join before recovery so new live updates are not missed.
        await socket.join(room);

        const missedBalls = [];
        let lastSequence = since;

        while (true) {
          const batch = await Ball.find({
            match: matchId,
            sequenceNumber: { $gt: lastSequence },
          })
            .sort({ sequenceNumber: 1 })
            .limit(RECOVERY_BATCH_SIZE)
            .lean();

          if (batch.length === 0) {
            break;
          }

          missedBalls.push(...batch);

          lastSequence = Number(
            batch[batch.length - 1].sequenceNumber
          );

          if (batch.length < RECOVERY_BATCH_SIZE) {
            break;
          }
        }

        const result = {
          success: true,
          matchId,
          currentSequence: match.sequenceNumber || 0,
          score: match.score,
          status: match.status,
          currentInnings: match.currentInnings,
          teamA: match.teamA || null,
          teamB: match.teamB || null,
          matchType: match.matchType,
          missedBalls,
        };

        if (typeof callback === "function") {
          callback(result);
        } else {
          socket.emit("match:joined", result);
        }
      } catch (error) {
        console.error("Match Join Error:", error.message);

        socket.emit("socket:error", {
          message: "Unable to join match room.",
        });
      }
    });

    socket.on("match:leave", async (matchId) => {
      if (
        typeof matchId === "string" &&
        mongoose.Types.ObjectId.isValid(matchId)
      ) {
        await socket.leave(`match:${matchId}`);
      }
    });

    socket.on("disconnect", (reason) => {
      console.log("Socket Disconnected:", socket.id, reason);
    });
  });

  return io;
};

const emitMatchUpdate = (matchId, update) => {
  if (!io) return;

  io.to(`match:${matchId}`).emit("match:update", update);
};

const emitMatchNotification = (matchId, notification) => {
  if (!io) return;

  io.to(`match:${matchId}`).emit(
    "match:notification",
    notification
  );
};

module.exports = {
  initializeSocket,
  emitMatchUpdate,
  emitMatchNotification,
};
