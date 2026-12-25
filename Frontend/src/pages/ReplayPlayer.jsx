
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  History,
  Trophy,
  CalendarDays,
  MapPin,
  RefreshCw,
  AlertCircle,
  Volume2,
  VolumeX,
  FastForward,
  Rewind,
  Target,
  Clock,
} from "lucide-react";

import { getReplayMatchDetails } from "../services/replayService";

import "./ReplayPlayer.css";

// =========================================
// HELPER FUNCTIONS
// =========================================

function formatOvers(overs, balls) {
  if (
    overs === null ||
    overs === undefined ||
    balls === null ||
    balls === undefined
  ) {
    return "—";
  }

  return `${Number(overs)}.${Number(balls)}`;
}

function formatMatchDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDeliveryNumber(delivery, index) {
  if (delivery?.delivery) {
    return String(delivery.delivery);
  }

  if (delivery?.actualDelivery) {
    return String(delivery.actualDelivery);
  }

  const over = delivery?.over;
  const ball = delivery?.ball;

  if (over !== undefined && ball !== undefined) {
    return `${over}.${ball}`;
  }

  return `Delivery ${index + 1}`;
}

function getTeamName(teams, index) {
  if (!Array.isArray(teams)) {
    return null;
  }

  const team = teams[index];

  return typeof team === "string" && team.trim()
    ? team
    : null;
}

function getCommentary(delivery) {
  const batter = delivery?.batter || "Batter";
  const bowler = delivery?.bowler || "Bowler";

  const runs = Number(delivery?.totalRuns);

  if (delivery?.isWicket) {
    const wicket = Array.isArray(delivery.wickets)
      ? delivery.wickets[0]
      : null;

    const playerOut =
      wicket?.playerOut || delivery?.playerOut || batter;

    const wicketKind =
      wicket?.kind || delivery?.wicketKind;

    return `Wicket! ${playerOut} is out.${
      wicketKind ? ` Dismissal: ${wicketKind}.` : ""
    }`;
  }

  if (!Number.isFinite(runs)) {
    return "Delivery information is unavailable.";
  }

  if (runs === 0) {
    return `${bowler} bowls to ${batter}. No runs scored.`;
  }

  if (runs === 4) {
    return `Four! ${batter} hits the ball for four runs.`;
  }

  if (runs === 6) {
    return `Six! Fantastic shot by ${batter}.`;
  }

  return `${bowler} bowls to ${batter}. ${runs} runs scored.`;
}

function getRunLabel(delivery) {
  if (delivery?.isWicket) return "WICKET";

  const runs = Number(delivery?.totalRuns);

  if (!Number.isFinite(runs)) {
    return "N/A";
  }

  if (runs === 4) return "FOUR";
  if (runs === 6) return "SIX";
  if (runs === 0) return "DOT";

  return `${runs} RUN${runs === 1 ? "" : "S"}`;
}

function getMatchWinner(match) {
  return (
    match?.outcome?.winner ||
    match?.winner ||
    null
  );
}

// =========================================
// MAIN COMPONENT
// =========================================

function ReplayPlayer() {
  const { matchId } = useParams();
  const navigate = useNavigate();

  const requestIdRef = useRef(0);

  const [match, setMatch] = useState(null);
  const [innings, setInnings] = useState([]);

  const [selectedInnings, setSelectedInnings] = useState(0);
  const [currentBallIndex, setCurrentBallIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1500);

  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const voiceSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =========================================
  // LOAD REPLAY
  // =========================================

  const loadReplay = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      setLoading(true);
      setError("");
      setIsPlaying(false);

      window.speechSynthesis?.cancel();

      const response = await getReplayMatchDetails(matchId);

      if (requestId !== requestIdRef.current) return;

      if (!response?.success || !response?.data) {
        throw new Error(
          response?.message || "Historical replay data not found."
        );
      }

      const data = response.data;

      const availableInnings = Array.isArray(data.innings)
        ? data.innings
        : [];

      setMatch(data.match || null);
      setInnings(availableInnings);

      setSelectedInnings(0);
      setCurrentBallIndex(0);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Replay loading error:", err);

      setError(
        err.message || "Unable to load historical replay."
      );

      setMatch(null);
      setInnings([]);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [matchId]);

  // =========================================
  // INITIAL LOAD AND CLEANUP
  // =========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReplay();
    }, 0);

    return () => {
      clearTimeout(timer);
      requestIdRef.current += 1;
      window.speechSynthesis?.cancel();
    };
  }, [loadReplay]);

  // =========================================
  // CURRENT INNINGS
  // =========================================

  const currentInnings = innings[selectedInnings] || null;

  const deliveries = useMemo(() => {
    return Array.isArray(currentInnings?.deliveries)
      ? currentInnings.deliveries
      : [];
  }, [currentInnings]);

  const totalBalls = deliveries.length;

  const currentBall = deliveries[currentBallIndex] || null;

  const currentBallNumber = currentBall
    ? getDeliveryNumber(currentBall, currentBallIndex)
    : "—";

  // =========================================
  // CURRENT SCORE
  // =========================================

  const currentScore = currentBall?.score ?? null;

  const currentWickets =
    currentBall?.wicketsFallen ?? null;

  const currentOvers =
    currentBall?.oversCompleted ?? null;

  const ballsInCurrentOver =
    currentBall?.ballsInCurrentOver ?? null;

  const currentTotalRuns =
    currentBall?.totalRuns ?? null;

  const currentBatterRuns =
    currentBall?.batterRuns ?? null;

  const currentExtraRuns =
    currentBall?.extraRuns ?? null;

  const progress =
    totalBalls > 0
      ? ((currentBallIndex + 1) / totalBalls) * 100
      : 0;

  // =========================================
  // PLAYBACK
  // =========================================

  useEffect(() => {
    if (!isPlaying || totalBalls === 0) {
      return;
    }

    if (currentBallIndex >= totalBalls - 1) {
      const timer = setTimeout(() => {
        setIsPlaying(false);
      }, 0);

      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      setCurrentBallIndex((previous) =>
        Math.min(previous + 1, totalBalls - 1)
      );
    }, speed);

    return () => clearTimeout(timer);
  }, [isPlaying, currentBallIndex, totalBalls, speed]);

  // =========================================
  // VOICE COMMENTARY
  // =========================================

  useEffect(() => {
    if (!voiceEnabled || !currentBall || !voiceSupported) {
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
      getCommentary(currentBall)
    );

    utterance.lang = "en-IN";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [voiceEnabled, currentBall, voiceSupported]);

  // =========================================
  // INNINGS NAVIGATION
  // =========================================

  const handleInningsChange = (index) => {
    if (index < 0 || index >= innings.length) return;

    setIsPlaying(false);
    window.speechSynthesis?.cancel();

    setSelectedInnings(index);
    setCurrentBallIndex(0);
  };

  // =========================================
  // BALL NAVIGATION
  // =========================================

  const handleNextBall = () => {
    if (totalBalls === 0) return;

    setIsPlaying(false);

    setCurrentBallIndex((previous) =>
      Math.min(previous + 1, totalBalls - 1)
    );
  };

  const handlePreviousBall = () => {
    if (totalBalls === 0) return;

    setIsPlaying(false);

    setCurrentBallIndex((previous) =>
      Math.max(previous - 1, 0)
    );
  };

  const handleRestart = () => {
    setIsPlaying(false);
    setCurrentBallIndex(0);
    window.speechSynthesis?.cancel();
  };

  const handleSeek = (event) => {
    setIsPlaying(false);
    setCurrentBallIndex(
      Math.max(
        0,
        Math.min(Number(event.target.value), totalBalls - 1)
      )
    );
  };

  // =========================================
  // OVER NAVIGATION
  // =========================================

  const handleNextOver = () => {
    if (!currentBall || totalBalls === 0) return;

    setIsPlaying(false);

    const currentOver = Number(currentBall.over);

    if (!Number.isFinite(currentOver)) return;

    const nextIndex = deliveries.findIndex((delivery) => {
      return Number(delivery?.over) > currentOver;
    });

    if (nextIndex !== -1) {
      setCurrentBallIndex(nextIndex);
    }
  };

  const handlePreviousOver = () => {
    if (!currentBall || totalBalls === 0) return;

    setIsPlaying(false);

    const currentOver = Number(currentBall.over);

    if (!Number.isFinite(currentOver) || currentOver <= 0) {
      setCurrentBallIndex(0);
      return;
    }

    const previousOverIndex = deliveries.findIndex(
      (delivery) => Number(delivery?.over) >= currentOver - 1
    );

    if (previousOverIndex !== -1) {
      setCurrentBallIndex(previousOverIndex);
    }
  };

  // =========================================
  // PLAY / PAUSE
  // =========================================

  const handlePlayPause = () => {
    if (totalBalls === 0) return;

    if (currentBallIndex >= totalBalls - 1) {
      setCurrentBallIndex(0);
    }

    setIsPlaying((previous) => !previous);
  };

  // =========================================
  // VOICE TOGGLE
  // =========================================

  const handleVoiceToggle = () => {
    if (!voiceSupported) return;

    if (voiceEnabled) {
      window.speechSynthesis?.cancel();
      setVoiceEnabled(false);
    } else {
      setVoiceEnabled(true);
    }
  };

  // =========================================
  // MATCH INFORMATION
  // =========================================

  const matchTeams = match?.teams || [];

  const battingTeam =
    currentInnings?.team || "Team unavailable";

  const inningsNumber =
    currentInnings?.inningsNumber ?? selectedInnings + 1;

  const winner = getMatchWinner(match);

  // =========================================
  // LOADING SCREEN
  // =========================================

  if (loading) {
    return (
      <main className="replay-page replay-center">
        <RefreshCw
          className="replay-loading-icon"
          size={35}
        />

        <h2>Loading Historical Replay...</h2>

        <p>
          Please wait while match data is loading.
        </p>
      </main>
    );
  }

  // =========================================
  // ERROR SCREEN
  // =========================================

  if (error) {
    return (
      <main className="replay-page replay-center">
        <AlertCircle size={40} />

        <h2>Replay Unavailable</h2>

        <p>{error}</p>

        <button
          type="button"
          onClick={loadReplay}
          className="replay-action-btn"
        >
          <RefreshCw size={17} />
          Try Again
        </button>

        <button
          type="button"
          onClick={() => navigate("/replay")}
          className="replay-back-btn"
        >
          <ArrowLeft size={17} />
          Back to Historical Matches
        </button>
      </main>
    );
  }

  // =========================================
  // NO INNINGS SCREEN
  // =========================================

  if (!currentInnings) {
    return (
      <main className="replay-page replay-center">
        <History size={40} />

        <h2>No Innings Available</h2>

        <p>
          Ball-by-ball data is unavailable for this match.
        </p>

        <button
          type="button"
          onClick={() => navigate("/replay")}
          className="replay-back-btn"
        >
          <ArrowLeft size={17} />
          Back to Historical Matches
        </button>
      </main>
    );
  }

  // =========================================
  // MAIN UI
  // =========================================

  return (
    <main className="replay-page">

      {/* HEADER */}

      <header className="replay-header">
        <button
          type="button"
          className="replay-back-btn"
          onClick={() => navigate("/replay")}
        >
          <ArrowLeft size={18} />
          Historical Matches
        </button>

        <div className="replay-label">
          <History size={17} />
          HISTORICAL BALL-BY-BALL REPLAY
        </div>
      </header>

      {/* MATCH INFORMATION */}

      <section className="replay-match-info">
        <div className="replay-match-heading">
          <div>
            <span className="replay-format">
              {match?.matchType || "Format unavailable"} CRICKET
            </span>

            <h1>
              {getTeamName(matchTeams, 0) || "Team unavailable"}
              <span> VS </span>
              {getTeamName(matchTeams, 1) || "Team unavailable"}
            </h1>

            <p>
              {match?.event || "Event not specified"}
            </p>
          </div>

          <div className="replay-history-badge">
            <History size={16} />
            Historical Replay
          </div>
        </div>

        <div className="replay-match-meta">
          <span>
            <CalendarDays size={16} />
            {formatMatchDate(match?.date)}
          </span>

          <span>
            <MapPin size={16} />
            {match?.venue || "Venue unavailable"}
          </span>

          <span>
            <Trophy size={16} />
            {winner ? `${winner} won` : "Result unavailable"}
          </span>
        </div>
      </section>

      {/* INNINGS SELECTOR */}

      <section className="replay-innings-section">
        <h3>Select Innings</h3>

        <div className="replay-innings-tabs">
          {innings.map((item, index) => (
            <button
              type="button"
              key={`${item.team || "innings"}-${index}`}
              className={
                selectedInnings === index ? "active" : ""
              }
              onClick={() => handleInningsChange(index)}
            >
              {item.team || `Innings ${index + 1}`}
            </button>
          ))}
        </div>
      </section>

      {/* SCOREBOARD */}

      <section className="replay-scoreboard">
        <div className="replay-score-team">
          <span>Batting Team</span>
          <h2>{battingTeam}</h2>
        </div>

        <div className="replay-score-numbers">
          <h1>
            {currentBall
              ? `${currentScore ?? "—"}/${currentWickets ?? "—"}`
              : "Score unavailable"}
          </h1>

          <p>
            Overs:{" "}
            {currentBall
              ? formatOvers(currentOvers, ballsInCurrentOver)
              : "—"}
          </p>
        </div>

        <div className="replay-score-team replay-score-right">
          <span>Innings</span>
          <h2>{inningsNumber}</h2>
        </div>
      </section>

      {/* BALL COMMENTARY */}

      <section className="replay-ball-section">
        <div className="replay-section-heading">
          <h2>Ball-by-Ball Commentary</h2>

          <span>
            Delivery {totalBalls ? currentBallIndex + 1 : 0} of{" "}
            {totalBalls}
          </span>
        </div>

        {currentBall ? (
          <div className="replay-current-ball">
            <div className="replay-ball-number">
              {currentBallNumber}
            </div>

            <div className="replay-ball-details">
              <h3>
                {currentBall.batter || "Batter unavailable"}
                <span> vs </span>
                {currentBall.bowler || "Bowler unavailable"}
              </h3>

              <p>{getCommentary(currentBall)}</p>

              <div className="replay-ball-stats">
                <span>
                  Batter Runs: {currentBatterRuns ?? "—"}
                </span>

                <span>
                  Extras: {currentExtraRuns ?? "—"}
                </span>

                <span>
                  Total: {currentTotalRuns ?? "—"}
                </span>
              </div>
            </div>

            <div
              className={`replay-run-badge ${
                currentBall.isWicket ? "wicket" : ""
              }`}
            >
              {currentBall.isWicket
                ? "W"
                : currentTotalRuns ?? "—"}
            </div>
          </div>
        ) : (
          <p>No delivery data available.</p>
        )}
      </section>

      {/* REPLAY CONTROLS */}

      <section className="replay-controls">
        <div className="replay-progress-info">
          <span>Replay Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>

        <div className="replay-progress-track">
          <div
            className="replay-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* BALL SEEKER */}

        <div className="replay-seek-control">
          <input
            type="range"
            min="0"
            max={Math.max(totalBalls - 1, 0)}
            value={currentBallIndex}
            onChange={handleSeek}
            disabled={totalBalls === 0}
            aria-label="Seek replay ball"
          />

          <div className="replay-seek-labels">
            <span>Start</span>
            <span>{currentBallNumber}</span>
            <span>End</span>
          </div>
        </div>

        {/* PLAYBACK BUTTONS */}

        <div className="replay-control-buttons">
          <button
            type="button"
            onClick={handleRestart}
            title="Restart replay"
          >
            <RefreshCw size={19} />
          </button>

          <button
            type="button"
            onClick={handlePreviousOver}
            disabled={currentBallIndex === 0}
            title="Previous over"
          >
            <Rewind size={19} />
          </button>

          <button
            type="button"
            onClick={handlePreviousBall}
            disabled={currentBallIndex === 0}
            title="Previous ball"
          >
            <SkipBack size={20} />
          </button>

          <button
            type="button"
            className="replay-play-btn"
            onClick={handlePlayPause}
            disabled={totalBalls === 0}
            title={isPlaying ? "Pause replay" : "Play replay"}
          >
            {isPlaying ? (
              <Pause size={23} />
            ) : (
              <Play size={23} />
            )}
          </button>

          <button
            type="button"
            onClick={handleNextBall}
            disabled={currentBallIndex >= totalBalls - 1}
            title="Next ball"
          >
            <SkipForward size={20} />
          </button>

          <button
            type="button"
            onClick={handleNextOver}
            disabled={currentBallIndex >= totalBalls - 1}
            title="Next over"
          >
            <FastForward size={19} />
          </button>
        </div>

        {/* EXTRA CONTROLS */}

        <div className="replay-extra-controls">
          <button
            type="button"
            className="replay-voice-btn"
            onClick={handleVoiceToggle}
            disabled={!voiceSupported}
            title={
              voiceSupported
                ? "Toggle voice commentary"
                : "Voice commentary is not supported by this browser"
            }
          >
            {voiceEnabled ? (
              <>
                <Volume2 size={18} />
                Voice ON
              </>
            ) : (
              <>
                <VolumeX size={18} />
                {voiceSupported ? "Enable Voice" : "Voice Unavailable"}
              </>
            )}
          </button>

          <div className="replay-speed-control">
            <label htmlFor="replay-speed">
              <Clock size={15} />
              Playback Speed
            </label>

            <select
              id="replay-speed"
              value={speed}
              onChange={(event) =>
                setSpeed(Number(event.target.value))
              }
            >
              <option value={3000}>0.5x - Slow</option>
              <option value={1500}>1x - Normal</option>
              <option value={750}>2x - Fast</option>
              <option value={400}>3x - Very Fast</option>
            </select>
          </div>
        </div>
      </section>

      {/* CURRENT BALL SUMMARY */}

      {currentBall && (
        <section className="replay-ball-summary">
          <div>
            <Target size={19} />
            <span>Current Delivery</span>
          </div>

          <h3>{getRunLabel(currentBall)}</h3>

          <p>
            {currentBall.batter || "Batter unavailable"} scored{" "}
            {currentBatterRuns ?? "—"} run(s), with{" "}
            {currentExtraRuns ?? "—"} extra(s).
          </p>
        </section>
      )}

      {/* CRICSHEET ATTRIBUTION */}

      <footer className="replay-attribution">
        Historical ball-by-ball data provided by{" "}

        <a
          href="https://cricsheet.org/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Cricsheet
        </a>

        . Data made available under the{" "}

        <a
          href="https://opendatacommons.org/licenses/by/1-0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          ODC Attribution License
        </a>.
      </footer>
    </main>
  );
}

export default ReplayPlayer;
