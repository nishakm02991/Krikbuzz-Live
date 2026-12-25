
const ChatMessage = require("../models/ChatMessage");

let io;

const initializeChatSocket = (socketServer) => {
  io = socketServer;

  io.on("connection", (socket) => {
    // Join Match Chat Room
    socket.on("chat:join", (data, callback) => {
      const matchId =
        typeof data === "string" ? data : data?.matchId;

      if (
        typeof matchId !== "string" ||
        !/^[a-f\d]{24}$/i.test(matchId)
      ) {
        const response = {
          success: false,
          message: "Invalid match ID.",
        };

        if (typeof callback === "function") {
          callback(response);
        }

        return;
      }

      socket.join(`chat:${matchId}`);

      if (typeof callback === "function") {
        callback({
          success: true,
          message: "Joined match chat successfully.",
        });
      }
    });

    // Leave Match Chat Room
    socket.on("chat:leave", (matchId) => {
      if (
        typeof matchId === "string" &&
        /^[a-f\d]{24}$/i.test(matchId)
      ) {
        socket.leave(`chat:${matchId}`);
      }
    });
  });
};

// Broadcast Approved Message
const emitChatMessage = async (messageId) => {
  if (!io) {
    console.error("Chat Socket.IO is not initialized.");
    return;
  }

  const message = await ChatMessage.findById(messageId)
    .populate("user", "name")
    .lean();

  if (!message || message.moderationStatus !== "APPROVED") {
    return;
  }

  io.to(`chat:${message.match.toString()}`).emit(
    "chat:message",
    message
  );
};

module.exports = {
  initializeChatSocket,
  emitChatMessage,
};
