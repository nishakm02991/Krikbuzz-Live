
import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5001";

export const connectMatchSocket = (
  matchId,
  since = 0,
  onJoined,
  onUpdate
) => {
  let lastSequence = Number(since) || 0;

  const socket = io(SOCKET_URL, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
  });

  const updateSequence = (sequenceNumber) => {
    const sequence = Number(sequenceNumber);

    if (
      Number.isInteger(sequence) &&
      sequence > lastSequence
    ) {
      lastSequence = sequence;
      return true;
    }

    return false;
  };

  socket.on("connect", () => {
    console.log(
      "Match Socket Connected:",
      socket.id
    );

    socket.emit(
      "match:join",
      {
        matchId,
        since: lastSequence,
      },
      (response) => {
        if (!response?.success) {
          console.error(
            "Unable to join match:",
            response?.message
          );
          return;
        }

        const missedBalls = Array.isArray(
          response.missedBalls
        )
          ? response.missedBalls
          : [];

        const currentSequence = Number(
          response.currentSequence
        );

        if (
          Number.isInteger(currentSequence) &&
          currentSequence >= lastSequence
        ) {
          lastSequence = currentSequence;
        }

        onJoined?.({
          ...response,
          missedBalls,
        });
      }
    );
  });

  socket.on("match:update", (update) => {
    if (
      !update ||
      update.sequenceNumber === undefined
    ) {
      return;
    }

    if (!updateSequence(update.sequenceNumber)) {
      return;
    }

    onUpdate?.(update);
  });

  socket.on("socket:error", (error) => {
    console.error(
      "Match Socket Error:",
      error?.message
    );
  });

  socket.on("connect_error", (error) => {
    console.error(
      "Match Socket Connection Error:",
      error.message
    );
  });

  socket.on("disconnect", (reason) => {
    console.log(
      "Match Socket Disconnected:",
      reason
    );
  });

  socket.connect();

  return socket;
};
