
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { io } from "socket.io-client";

const SocketContext = createContext(null);

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5001";

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const activeMatchIdRef = useRef(null);
  const sequenceRef = useRef(0);

  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");

  const [liveScore, setLiveScore] = useState(null);
  const [lastBall, setLastBall] = useState(null);
  const [matchUpdates, setMatchUpdates] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [sequenceNumber, setSequenceNumber] = useState(0);

  // UPDATE SEQUENCE NUMBER
  const updateSequence = useCallback((value) => {
    const next = Number(value);

    if (!Number.isInteger(next) || next < 0) return;

    sequenceRef.current = Math.max(
      sequenceRef.current,
      next
    );

    setSequenceNumber(sequenceRef.current);
  }, []);

  // PROCESS BALL UPDATE
  const processBall = useCallback(
    (ball) => {
      if (!ball) return;

      const ballSequence = Number(ball.sequenceNumber);

      if (
        Number.isInteger(ballSequence) &&
        ballSequence > 0
      ) {
        if (ballSequence <= sequenceRef.current) return;

        updateSequence(ballSequence);
      }

      setLastBall(ball);

      setMatchUpdates((previous) => {
        if (
          ballSequence > 0 &&
          previous.some(
            (item) =>
              Number(item.sequenceNumber) === ballSequence
          )
        ) {
          return previous;
        }

        return [...previous, ball].slice(-100);
      });
    },
    [updateSequence]
  );

  // PROCESS MATCH JOIN RESPONSE
  const processJoinResponse = useCallback(
    (result) => {
      if (!result?.success) {
        console.error(
          "Match Join Failed:",
          result?.message || "Unknown error"
        );
        return;
      }

      setLiveScore((previous) => ({
        ...previous,
        matchId: result.matchId,
        score: result.score,
        status: result.status,
        currentInnings: result.currentInnings,
        teamA: result.teamA,
        teamB: result.teamB,
        matchType: result.matchType,
        inningsScores:
          result.inningsScores ?? previous?.inningsScores,
        result: result.result ?? previous?.result,
        currentSequence: result.currentSequence,
      }));

      const missedBalls = Array.isArray(result.missedBalls)
        ? [...result.missedBalls].sort(
            (a, b) =>
              Number(a.sequenceNumber) -
              Number(b.sequenceNumber)
          )
        : [];

      missedBalls.forEach(processBall);

      updateSequence(result.currentSequence || 0);

      console.log(
        "Match Joined. Current Sequence:",
        result.currentSequence
      );

      console.log(
        "Recovered Missed Balls:",
        missedBalls.length
      );
    },
    [processBall, updateSequence]
  );

  // JOIN MATCH
  const joinMatch = useCallback(
    (matchId) => {
      if (!matchId) return;

      activeMatchIdRef.current = matchId;

      const socketInstance = socketRef.current;

      if (!socketInstance?.connected) {
        console.log(
          "Socket not connected. Match will join after connection."
        );
        return;
      }

      socketInstance.emit(
        "match:join",
        {
          matchId,
          since: sequenceRef.current,
        },
        processJoinResponse
      );
    },
    [processJoinResponse]
  );

  // LEAVE MATCH
  const leaveMatch = useCallback((matchId) => {
    const targetMatchId =
      matchId || activeMatchIdRef.current;

    if (!targetMatchId) return;

    if (socketRef.current?.connected) {
      socketRef.current.emit(
        "match:leave",
        targetMatchId
      );
    }

    if (activeMatchIdRef.current === targetMatchId) {
      activeMatchIdRef.current = null;
    }
  }, []);

  // RECONNECT SOCKET
  const reconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.connect();
    }
  }, []);

  // RESET MATCH DATA
  const resetMatchData = useCallback(() => {
    sequenceRef.current = 0;

    setSequenceNumber(0);
    setLiveScore(null);
    setLastBall(null);
    setMatchUpdates([]);
    setNotifications([]);
  }, []);

  // SOCKET CONNECTION LIFECYCLE
  useEffect(() => {
    const socketInstance = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    socketRef.current = socketInstance;

    // Socket instance is exposed through Context.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSocket(socketInstance);

    const handleConnect = () => {
      console.log(
        "Krikbuzz Socket Connected:",
        socketInstance.id
      );

      setConnected(true);
      setConnectionError("");

      const activeMatchId = activeMatchIdRef.current;

      if (activeMatchId) {
        socketInstance.emit(
          "match:join",
          {
            matchId: activeMatchId,
            since: sequenceRef.current,
          },
          processJoinResponse
        );
      }
    };

    const handleConnectError = (error) => {
      console.error(
        "Socket Connection Error:",
        error.message
      );

      setConnected(false);
      setConnectionError(error.message);
    };

    const handleDisconnect = (reason) => {
      console.log("Socket Disconnected:", reason);
      setConnected(false);
    };

    const handleConnectionReady = (data) => {
      console.log(
        "Socket Ready:",
        data?.message
      );
    };

    const handleMatchUpdate = (data) => {
      if (!data) return;

      setLiveScore((previous) => ({
        ...previous,
        ...data,
      }));

      if (data.ball) {
        processBall(data.ball);
      } else if (data.sequenceNumber !== undefined) {
        updateSequence(data.sequenceNumber);
      }
    };

    const handleMatchNotification = (data) => {
      if (!data) return;

      setNotifications((previous) => [
        ...previous.slice(-49),
        data,
      ]);
    };

    const handleSocketError = (data) => {
      console.error(
        "Socket Server Error:",
        data?.message || data
      );
    };

    socketInstance.on("connect", handleConnect);
    socketInstance.on("connect_error", handleConnectError);
    socketInstance.on("disconnect", handleDisconnect);

    socketInstance.on(
      "connection:ready",
      handleConnectionReady
    );

    socketInstance.on(
      "match:update",
      handleMatchUpdate
    );

    socketInstance.on(
      "match:notification",
      handleMatchNotification
    );

    socketInstance.on(
      "socket:error",
      handleSocketError
    );

    return () => {
      socketInstance.off("connect", handleConnect);
      socketInstance.off("connect_error", handleConnectError);
      socketInstance.off("disconnect", handleDisconnect);

      socketInstance.off(
        "connection:ready",
        handleConnectionReady
      );

      socketInstance.off(
        "match:update",
        handleMatchUpdate
      );

      socketInstance.off(
        "match:notification",
        handleMatchNotification
      );

      socketInstance.off(
        "socket:error",
        handleSocketError
      );

      socketInstance.disconnect();

      if (socketRef.current === socketInstance) {
        socketRef.current = null;
      }

      setSocket((currentSocket) =>
        currentSocket === socketInstance ? null : currentSocket
      );
    };
  }, [
    processBall,
    processJoinResponse,
    updateSequence,
  ]);

  // CONTEXT VALUE
  const value = {
    socket,
    connected,
    connectionError,
    liveScore,
    lastBall,
    matchUpdates,
    notifications,
    sequenceNumber,
    joinMatch,
    leaveMatch,
    reconnect,
    resetMatchData,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error(
      "useSocket must be used inside SocketProvider"
    );
  }

  return context;
}

export default SocketContext;
