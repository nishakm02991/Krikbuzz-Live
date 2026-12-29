
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  AlertCircle,
  CalendarDays,
  ClipboardList,
  Clock3,
  MapPin,
  Maximize,
  MessageSquare,
  Radio,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Video,
} from "lucide-react";

import {
  getCricketMatches,
  getCricketMatchState,
  getCricketMatchScorecard,
} from "../services/cricketService";

import {
  getMatchMedia,
  getAutoYouTubeLive,
  getOfficialCricketVideos,
} from "../services/matchMediaService";

import "./LiveWatch.css";

const REFRESH_INTERVAL = 60000;

function getMatchId(match) {
  return String(match?.id ?? match?.match_id ?? "");
}

function getTeamName(team) {
  if (!team) return "Team unavailable";
  if (typeof team === "string") return team;

  return (
    team.name ||
    team.team_name ||
    team.short_name ||
    team.code ||
    "Team unavailable"
  );
}

function getMatchStatus(status) {
  const value = String(status || "").toLowerCase().trim();

  if (
    [
      "live",
      "in_progress",
      "in progress",
      "ongoing",
      "1st innings",
      "2nd innings",
      "innings break",
    ].includes(value)
  ) {
    return "LIVE";
  }

  if (
    [
      "completed",
      "finished",
      "result",
      "ended",
      "abandoned",
      "cancelled",
    ].includes(value)
  ) {
    return "COMPLETED";
  }

  return "UPCOMING";
}

function getScore(match, side) {
  const scoreData = match?.score;

  const score =
    side === "home"
      ? scoreData?.home ??
        match?.home_score ??
        match?.team1_score ??
        match?.score1
      : scoreData?.away ??
        match?.away_score ??
        match?.team2_score ??
        match?.score2;

  if (score === undefined || score === null || score === "") {
    return "Score unavailable";
  }

  if (typeof score === "object") {
    const runs = score.runs ?? score.score;
    const wickets = score.wickets;
    const overs = score.overs;

    if (runs === undefined || runs === null) {
      return "Score unavailable";
    }

    return `${runs}${
      wickets !== undefined && wickets !== null ? `/${wickets}` : ""
    }${
      overs !== undefined && overs !== null ? ` (${overs} ov)` : ""
    }`;
  }

  return String(score);
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return String(date);

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getMatches(response) {
  const root = response?.data ?? response ?? {};
  const data = root?.data ?? root;

  const allMatches = [
    ...(Array.isArray(data.live) ? data.live : []),
    ...(Array.isArray(data.upcoming) ? data.upcoming : []),
    ...(Array.isArray(data.completed) ? data.completed : []),
    ...(Array.isArray(data.live_matches) ? data.live_matches : []),
    ...(Array.isArray(data.upcoming_matches) ? data.upcoming_matches : []),
    ...(Array.isArray(data.completed_matches) ? data.completed_matches : []),
  ];

  const unique = new Map();

  allMatches.forEach((match) => {
    const id = getMatchId(match);
    if (id) unique.set(id, match);
  });

  return Array.from(unique.values());
}

function getResponseData(response) {
  let data = response?.data ?? response ?? {};

  if (data?.data !== undefined) {
    data = data.data;
  }

  return data;
}

function getYouTubeVideoId(url) {
  if (!url || typeof url !== "string") return "";

  try {
    const parsed = new URL(url.trim());

    if (parsed.protocol !== "https:") return "";

    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    let videoId = "";

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
    } else if (
      [
        "youtube.com",
        "m.youtube.com",
        "youtube-nocookie.com",
      ].includes(host)
    ) {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v") || "";
      } else {
        const parts = parsed.pathname.split("/").filter(Boolean);

        if (["embed", "live", "shorts"].includes(parts[0])) {
          videoId = parts[1] || "";
        }
      }
    }

    return /^[a-zA-Z0-9_-]{11}$/.test(videoId) ? videoId : "";
  } catch {
    return "";
  }
}

/* Official YouTube player */
function getYouTubeEmbedUrl(url, autoplay = false) {
  const videoId = getYouTubeVideoId(url);

  if (!videoId) return "";

  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    mute: autoplay ? "1" : "0",
    playsinline: "1",
    rel: "0",
    controls: "1",
    enablejsapi: "1",
  });

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

function getHighlightUrl(highlight) {
  return (
    highlight?.videoUrl ||
    highlight?.video_url ||
    highlight?.url ||
    ""
  );
}

/* -----------------------------------------
   SCORECARD DATA NORMALIZATION
----------------------------------------- */

function getInningsData(scorecard) {
  if (!scorecard) return [];

  const data = scorecard?.data ?? scorecard;

  const possibleArrays = [
    data?.innings,
    data?.data?.innings,
    data?.scorecard?.innings,
    data?.scorecard?.data?.innings,
    data?.result?.innings,
  ];

  return possibleArrays.find(Array.isArray) || [];
}

function getInningsScore(inning) {
  const runs =
    inning?.runs ??
    inning?.total_runs ??
    inning?.score ??
    inning?.total?.runs ??
    "—";

  const wickets =
    inning?.wickets ??
    inning?.total_wickets ??
    inning?.total?.wickets ??
    "—";

  const overs =
    inning?.overs ??
    inning?.total_overs ??
    inning?.total?.overs ??
    "—";

  return `${runs}/${wickets} (${overs} overs)`;
}

function getLineScore(match, side) {
  const linescore = match?.linescore;

  if (!linescore) return null;

  if (Array.isArray(linescore)) {
    return (
      linescore.find(
        (item) =>
          String(item?.team_id) ===
          String(
            side === "home"
              ? match?.home?.id
              : match?.away?.id
          )
      ) || linescore[side === "home" ? 0 : 1] || null
    );
  }

  if (typeof linescore === "object") {
    return (
      linescore[side] ||
      linescore[side === "home" ? "team1" : "team2"] ||
      linescore[side === "home" ? "home_team" : "away_team"] ||
      null
    );
  }

  return null;
}

function getLineScoreText(match, side) {
  const line = getLineScore(match, side);

  if (line === null || line === undefined) {
    return getScore(match, side);
  }

  if (typeof line !== "object") {
    return String(line);
  }

  const runs =
    line.runs ??
    line.score ??
    line.total_runs ??
    line.points;

  const wickets =
    line.wickets ??
    line.total_wickets;

  const overs =
    line.overs ??
    line.total_overs;

  if (runs === undefined || runs === null) {
    return getScore(match, side);
  }

  return `${runs}${
    wickets !== undefined && wickets !== null ? `/${wickets}` : ""
  }${
    overs !== undefined && overs !== null ? ` (${overs} ov)` : ""
  }`;
}

/* -----------------------------------------
   COMMENTARY DATA NORMALIZATION
----------------------------------------- */

function getMatchStateObject(matchState) {
  if (!matchState) return {};

  const data = matchState?.data ?? matchState;

  return data?.state ?? data;
}

function getRecentBalls(matchState) {
  const state = getMatchStateObject(matchState);

  const possibleArrays = [
    state?.recentBalls,
    state?.recent_balls,
    state?.deliveries,
    state?.commentary,
    state?.ball_by_ball,
    state?.balls,
  ];

  const balls = possibleArrays.find(Array.isArray);

  return balls || [];
}

function getBallText(ball) {
  return (
    ball?.commentary ||
    ball?.description ||
    ball?.text ||
    ball?.event ||
    ball?.summary ||
    ""
  );
}

function getBallLabel(ball, index) {
  const over = ball?.overNumber ?? ball?.over_number ?? ball?.over;
  const ballNumber =
    ball?.ballNumber ?? ball?.ball_number ?? ball?.ball;

  if (over !== undefined && ballNumber !== undefined) {
    return `${over}.${ballNumber}`;
  }

  if (over !== undefined) return `Over ${over}`;

  return `Update ${index + 1}`;
}

function getStateValue(state, keys) {
  for (const key of keys) {
    if (
      state?.[key] !== undefined &&
      state?.[key] !== null &&
      state?.[key] !== ""
    ) {
      return state[key];
    }
  }

  return null;
}

function getHighlightList(matchMedia) {
  const possible = [
    matchMedia?.highlights,
    matchMedia?.data?.highlights,
    matchMedia?.media?.highlights,
  ];

  return possible.find(Array.isArray) || [];
}

/* -----------------------------------------
   MAIN LIVE WATCH COMPONENT
----------------------------------------- */

function LiveWatch() {
  const playerContainerRef = useRef(null);
  const detailsRequestRef = useRef(0);

  const [matches, setMatches] = useState([]);
  const [selectedMatchId, setSelectedMatchId] = useState("");

  const [matchState, setMatchState] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [matchMedia, setMatchMedia] = useState(null);

  const [autoLiveVideo, setAutoLiveVideo] = useState(null);
  const [autoVideoLoading, setAutoVideoLoading] = useState(false);

  const [officialVideos, setOfficialVideos] = useState([]);
  const [officialVideosLoading, setOfficialVideosLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [mediaError, setMediaError] = useState("");

  /* -----------------------------------------
     LOAD MATCHES
  ----------------------------------------- */

  const loadMatches = useCallback(async (manual = false) => {
    try {
      if (manual) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await getCricketMatches();
      const availableMatches = getMatches(response);

      setMatches(availableMatches);

      setSelectedMatchId((previous) => {
        if (
          previous &&
          availableMatches.some(
            (match) => getMatchId(match) === previous
          )
        ) {
          return previous;
        }

        const liveMatch = availableMatches.find(
          (match) =>
            getMatchStatus(
              match.status || match.match_status
            ) === "LIVE"
        );

        return getMatchId(liveMatch || availableMatches[0]);
      });
    } catch (err) {
      console.error("Live Watch Error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load cricket matches."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      loadMatches();
    }, 0);

    const interval = setInterval(() => {
      loadMatches(true);
    }, REFRESH_INTERVAL);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [loadMatches]);

  const selectedMatch = useMemo(
    () =>
      matches.find(
        (match) => getMatchId(match) === selectedMatchId
      ) || null,
    [matches, selectedMatchId]
  );

  const status = getMatchStatus(
    selectedMatch?.status || selectedMatch?.match_status
  );

  const liveMatches = useMemo(
    () =>
      matches.filter(
        (match) =>
          getMatchStatus(
            match.status || match.match_status
          ) === "LIVE"
      ),
    [matches]
  );

  const upcomingMatches = useMemo(
    () =>
      matches.filter(
        (match) =>
          getMatchStatus(
            match.status || match.match_status
          ) === "UPCOMING"
      ),
    [matches]
  );

  const completedMatches = useMemo(
    () =>
      matches.filter(
        (match) =>
          getMatchStatus(
            match.status || match.match_status
          ) === "COMPLETED"
      ),
    [matches]
  );

  /* -----------------------------------------
     LOAD SELECTED MATCH DETAILS + VIDEOS
  ----------------------------------------- */

  const loadSelectedMatchDetails = useCallback(async () => {
    const requestId = ++detailsRequestRef.current;

    if (!selectedMatchId) {
      setMatchState(null);
      setScorecard(null);
      setMatchMedia(null);
      setAutoLiveVideo(null);
      setOfficialVideos([]);
      setOfficialVideosLoading(false);
      setAutoVideoLoading(false);
      setDetailsLoading(false);
      return;
    }

    const shouldLoadOfficialVideos =
      status === "LIVE" || status === "COMPLETED";

    setDetailsLoading(true);
    setMediaError("");
    setAutoLiveVideo(null);
    setOfficialVideos([]);
    setOfficialVideosLoading(shouldLoadOfficialVideos);

    const homeTeam = getTeamName(
      selectedMatch?.home ||
        selectedMatch?.home_team ||
        selectedMatch?.team1
    );

    const awayTeam = getTeamName(
      selectedMatch?.away ||
        selectedMatch?.away_team ||
        selectedMatch?.team2
    );

    const mediaPromise = getMatchMedia(selectedMatchId);

    const statePromise =
      status === "LIVE"
        ? getCricketMatchState(selectedMatchId)
        : Promise.resolve(null);

    const scorecardPromise =
      status === "UPCOMING"
        ? Promise.resolve(null)
        : getCricketMatchScorecard(selectedMatchId);

    const shouldSearchLive =
      status === "LIVE" &&
      homeTeam !== "Team unavailable" &&
      awayTeam !== "Team unavailable";

    const autoVideoPromise = shouldSearchLive
      ? getAutoYouTubeLive(
          selectedMatchId,
          homeTeam,
          awayTeam
        )
      : Promise.resolve(null);

    // Only LIVE and COMPLETED matches search for official videos.
    // Upcoming matches do not trigger YouTube video search.
    const officialVideosPromise = shouldLoadOfficialVideos
      ? getOfficialCricketVideos(
          homeTeam !== "Team unavailable" ? homeTeam : "",
          awayTeam !== "Team unavailable" ? awayTeam : "",
          12
        )
      : Promise.resolve(null);

    setAutoVideoLoading(shouldSearchLive);

    const results = await Promise.allSettled([
      mediaPromise,
      statePromise,
      scorecardPromise,
      autoVideoPromise,
      officialVideosPromise,
    ]);

    if (requestId !== detailsRequestRef.current) return;

    if (results[0].status === "fulfilled") {
      setMatchMedia(getResponseData(results[0].value));
    } else {
      console.error("Match Media Error:", results[0].reason);
      setMatchMedia(null);
      setMediaError("Match media could not be loaded.");
    }

    setMatchState(
      results[1].status === "fulfilled"
        ? getResponseData(results[1].value)
        : null
    );

    setScorecard(
      results[2].status === "fulfilled"
        ? getResponseData(results[2].value)
        : null
    );

    if (results[3].status === "fulfilled") {
      const automaticResponse = results[3].value;
      const automaticVideo =
        automaticResponse?.data ?? automaticResponse;

      setAutoLiveVideo(
        automaticVideo?.available === true &&
          automaticVideo?.isOfficial === true &&
          automaticVideo?.videoUrl
          ? automaticVideo
          : null
      );
    } else {
      console.error(
        "Automatic YouTube Live Search Error:",
        results[3].reason
      );

      setAutoLiveVideo(null);
    }

    /*
      IMPORTANT:
      Only match-specific videos are stored for the Highlights section.
      General official cricket videos are deliberately excluded.
    */
    if (
      shouldLoadOfficialVideos &&
      results[4].status === "fulfilled"
    ) {
      const videoResponse = results[4].value;
      const videoData =
        videoResponse?.data ?? videoResponse;

      const videos = Array.isArray(videoData?.videos)
        ? videoData.videos.filter(
            (video) =>
              video?.isOfficial === true &&
              video?.isMatchSpecific === true &&
              Boolean(
                getYouTubeVideoId(getHighlightUrl(video))
              )
          )
        : [];

      setOfficialVideos(videos);
    } else {
      if (
        shouldLoadOfficialVideos &&
        results[4].status === "rejected"
      ) {
        console.error(
          "Official Cricket Videos Error:",
          results[4].reason
        );
      }

      setOfficialVideos([]);
    }

    setOfficialVideosLoading(false);
    setAutoVideoLoading(false);
    setDetailsLoading(false);
  }, [selectedMatchId, status, selectedMatch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSelectedMatchDetails();
    }, 0);

    return () => {
      clearTimeout(timer);
      detailsRequestRef.current += 1;
    };
  }, [loadSelectedMatchDetails]);

  /* -----------------------------------------
     MATCH INFORMATION
  ----------------------------------------- */

  const homeName = getTeamName(
    selectedMatch?.home ||
      selectedMatch?.home_team ||
      selectedMatch?.team1
  );

  const awayName = getTeamName(
    selectedMatch?.away ||
      selectedMatch?.away_team ||
      selectedMatch?.team2
  );

  const competition =
    selectedMatch?.league ||
    selectedMatch?.competition?.name ||
    selectedMatch?.competition_name ||
    selectedMatch?.series_name ||
    selectedMatch?.series ||
    "Competition unavailable";

  const venue =
    selectedMatch?.venue?.name ||
    selectedMatch?.venue_name ||
    selectedMatch?.venue ||
    "Venue unavailable";

  const matchDate =
    selectedMatch?.kickoff_utc ||
    selectedMatch?.date ||
    selectedMatch?.starting_at ||
    selectedMatch?.start_time;

  /* -----------------------------------------
     SCORECARD + COMMENTARY
  ----------------------------------------- */

  const innings = useMemo(
    () => getInningsData(scorecard),
    [scorecard]
  );

  const stateData = useMemo(
    () => getMatchStateObject(matchState),
    [matchState]
  );

  const recentBalls = useMemo(
    () => getRecentBalls(matchState),
    [matchState]
  );

  /* -----------------------------------------
     OFFICIAL LIVE VIDEO PLAYER
  ----------------------------------------- */

  const liveStream = matchMedia?.liveStream || {};

  const officialVideoUrl =
    liveStream?.isOfficial === true && liveStream?.videoUrl
      ? liveStream.videoUrl
      : autoLiveVideo?.videoUrl || "";

  const liveVideoEmbed = getYouTubeEmbedUrl(
    officialVideoUrl,
    true
  );

  const videoSourceName =
    liveStream?.isOfficial === true && liveStream?.videoUrl
      ? liveStream.sourceName || "Admin configured official source"
      : autoLiveVideo?.channelTitle || "Verified official channel";

  /* -----------------------------------------
     MATCH-SPECIFIC OFFICIAL HIGHLIGHTS ONLY
  ----------------------------------------- */

  const highlights = useMemo(() => {
    if (status === "UPCOMING") return [];

    /*
      Admin highlights are attached to this selected match.
      API videos must explicitly be marked match-specific.
      General cricket videos are never added here.
    */
    const adminHighlights = getHighlightList(matchMedia).filter(
      (video) =>
        video?.isOfficial === true &&
        Boolean(getYouTubeVideoId(getHighlightUrl(video)))
    );

    const matchSpecificVideos = officialVideos.filter(
      (video) =>
        video?.isOfficial === true &&
        video?.isMatchSpecific === true &&
        Boolean(getYouTubeVideoId(getHighlightUrl(video)))
    );

    const combinedVideos = [
      ...adminHighlights,
      ...matchSpecificVideos,
    ];

    const uniqueVideos = new Map();

    combinedVideos.forEach((video) => {
      const originalUrl = getHighlightUrl(video);
      const videoId = getYouTubeVideoId(originalUrl);

      if (
        video?.isOfficial === true &&
        videoId &&
        !uniqueVideos.has(videoId)
      ) {
        uniqueVideos.set(videoId, video);
      }
    });

    return Array.from(uniqueVideos.values());
  }, [matchMedia, officialVideos, status]);

  /* -----------------------------------------
     CURRENT MATCH STATE
  ----------------------------------------- */

  const stateRuns = getStateValue(stateData, [
    "runs_scored",
    "runs",
    "score",
  ]);

  const stateWickets = getStateValue(stateData, [
    "wickets_fallen",
    "wickets",
  ]);

  const stateOvers = getStateValue(stateData, [
    "overs_bowled",
    "overs",
  ]);

  const stateRunRate = getStateValue(stateData, [
    "current_run_rate",
    "run_rate",
    "runRate",
  ]);

  const battingTeam = getStateValue(stateData, [
    "batting_team",
    "battingTeam",
    "current_batting_team",
  ]);

  const inningsNumber = getStateValue(stateData, [
    "innings_number",
    "innings",
  ]);

  const stateTarget = getStateValue(stateData, [
    "target",
  ]);

  const stateSummaryAvailable =
    stateRuns !== null ||
    stateWickets !== null ||
    stateOvers !== null ||
    stateRunRate !== null;

  /* -----------------------------------------
     FULLSCREEN
  ----------------------------------------- */

  const handleFullscreen = async () => {
    const player = playerContainerRef.current;

    if (!player || !liveVideoEmbed) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await player.requestFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen Error:", err);
    }
  };

  const handleMatchSelection = (id) => {
    setSelectedMatchId(id);
  };

  /* -----------------------------------------
     LOADING SCREEN
  ----------------------------------------- */

  if (loading) {
    return (
      <div className="watch-page-message">
        <RefreshCw className="watch-spin" size={34} />
        <h2>Loading Live Watch</h2>
        <p>Fetching available cricket matches...</p>
      </div>
    );
  }

  /* -----------------------------------------
     MAIN UI
  ----------------------------------------- */

  return (
    <div className="live-watch-page">
      <header className="watch-header">
        <div>
          <span className="watch-eyebrow">
            KRIKBUZZ LIVE / WORLD CRICKET
          </span>

          <h1>Live Watch</h1>

          <p>
            Watch authorized cricket video, follow live match
            updates, scorecards and official highlights.
          </p>
        </div>

        <button
          type="button"
          className="watch-refresh-button"
          onClick={() => loadMatches(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "watch-spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {/* MATCH STATISTICS */}

      <section className="watch-stats">
        <div className="watch-stat-card">
          <Radio size={21} />
          <div>
            <strong>{liveMatches.length}</strong>
            <span>Live Matches</span>
          </div>
        </div>

        <div className="watch-stat-card">
          <CalendarDays size={21} />
          <div>
            <strong>{upcomingMatches.length}</strong>
            <span>Upcoming</span>
          </div>
        </div>

        <div className="watch-stat-card">
          <Trophy size={21} />
          <div>
            <strong>{completedMatches.length}</strong>
            <span>Completed</span>
          </div>
        </div>

        <div className="watch-stat-card">
          <Activity size={21} />
          <div>
            <strong>{matches.length}</strong>
            <span>Total Available</span>
          </div>
        </div>
      </section>

      {error && (
        <div className="watch-error">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button type="button" onClick={() => loadMatches(true)}>
            Retry
          </button>
        </div>
      )}

      <div className="watch-layout">
        <main className="watch-main">

          {/* SEPARATE OFFICIAL LIVE VIDEO PLAYER */}

          <section className="watch-player-card">
            <div className="watch-section-heading">
              <h2>
                <Video size={20} />
                Cricket Video Player
              </h2>

              <span className="watch-source-label">
                <ShieldCheck size={14} />
                Official Sources Only
              </span>
            </div>

            <div
              className="watch-video-container"
              ref={playerContainerRef}
            >
              {liveVideoEmbed ? (
                <iframe
                  key={liveVideoEmbed}
                  className="watch-video-iframe"
                  src={liveVideoEmbed}
                  title={`${homeName} vs ${awayName} official cricket stream`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="eager"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <div className="watch-video-unavailable">
                  <div className="watch-video-icon">
                    {autoVideoLoading ? (
                      <RefreshCw
                        size={42}
                        className="watch-spin"
                      />
                    ) : (
                      <Video size={42} />
                    )}
                  </div>

                  <h3>
                    {autoVideoLoading
                      ? "Finding Official Live Stream"
                      : "Official Live Stream Unavailable"}
                  </h3>

                  <p>
                    {autoVideoLoading
                      ? "Searching approved official YouTube channels for this live match..."
                      : status !== "LIVE"
                        ? "Automatic live video search will run when this match is live."
                        : "No authorized official live stream was found for this selected match."}
                  </p>

                  <span>
                    <ShieldCheck size={15} />
                    Protected broadcast content
                  </span>
                </div>
              )}
            </div>

            <div className="watch-player-controls">
              <div className="watch-player-left">
                <span>
                  <ShieldCheck size={16} />
                  YouTube Player Controls
                </span>
              </div>

              <div className="watch-player-right">
                <button
                  type="button"
                  onClick={handleFullscreen}
                  title="Fullscreen"
                  disabled={!liveVideoEmbed}
                >
                  <Maximize size={18} />
                </button>
              </div>
            </div>

            <p className="watch-player-note">
              {liveVideoEmbed
                ? `Official source: ${videoSourceName}. Muted autoplay is attempted.`
                : autoVideoLoading
                  ? "Searching for an official live broadcast..."
                  : "No approved official live broadcast is currently available."}
            </p>
          </section>

          {/* SELECTED MATCH */}

          <section className="watch-match-card">
            <div className="watch-section-heading">
              <h2>
                <Activity size={20} />
                Selected Match
              </h2>

              {selectedMatch && (
                <span className={`watch-status ${status.toLowerCase()}`}>
                  {status === "LIVE" && <span />}
                  {status}
                </span>
              )}
            </div>

            {selectedMatch ? (
              <>
                <div className="watch-match-teams">
                  <div>
                    <strong>{homeName}</strong>
                    <span>{getScore(selectedMatch, "home")}</span>
                  </div>

                  <span className="watch-vs">VS</span>

                  <div>
                    <strong>{awayName}</strong>
                    <span>{getScore(selectedMatch, "away")}</span>
                  </div>
                </div>

                <div className="watch-match-meta">
                  <span>
                    <Trophy size={15} />
                    {competition}
                  </span>

                  <span>
                    <MapPin size={15} />
                    {venue}
                  </span>

                  <span>
                    <Clock3 size={15} />
                    {formatDate(matchDate)}
                  </span>
                </div>
              </>
            ) : (
              <div className="watch-empty">
                <Radio size={25} />
                <p>No match is currently selected.</p>
              </div>
            )}
          </section>

          {/* COMMENTARY */}

          <section
            className="watch-information-card"
            id="watch-commentary"
          >
            <div className="watch-information-heading">
              <h2>
                <MessageSquare size={21} />
                Live Commentary
              </h2>
              <span>Match Updates</span>
            </div>

            <div className="watch-section-content">
              {detailsLoading ? (
                <div className="watch-section-loading">
                  <RefreshCw className="watch-spin" size={25} />
                  <p>Loading live commentary...</p>
                </div>
              ) : (
                <>
                  {status === "LIVE" && stateSummaryAvailable && (
                    <div className="watch-commentary-feed">
                      <article className="watch-commentary-item">
                        <div className="watch-commentary-ball">
                          <Radio size={17} />
                        </div>

                        <div className="watch-commentary-details">
                          <strong>Current Match Situation</strong>

                          <p>
                            {battingTeam
                              ? `${getTeamName(battingTeam)} batting`
                              : "Live match update received from cricket provider."}
                          </p>

                          <div className="watch-commentary-meta">
                            {inningsNumber !== null && (
                              <span>Innings {inningsNumber}</span>
                            )}

                            {stateOvers !== null && (
                              <span>{stateOvers} Overs</span>
                            )}

                            {stateRunRate !== null && (
                              <span>RR {stateRunRate}</span>
                            )}
                          </div>

                          <div className="watch-commentary-score">
                            <strong>
                              {stateRuns ?? "—"}/{stateWickets ?? "—"}
                            </strong>

                            {stateTarget !== null && (
                              <span>Target: {stateTarget}</span>
                            )}
                          </div>
                        </div>
                      </article>
                    </div>
                  )}

                  {recentBalls.length > 0 && (
                    <div className="watch-commentary-feed">
                      <h3 className="watch-subsection-title">
                        Ball-by-Ball Updates
                      </h3>

                      {recentBalls.map((ball, index) => {
                        const text = getBallText(ball);

                        return (
                          <article
                            className="watch-commentary-item"
                            key={
                              ball.id ||
                              ball.delivery_id ||
                              `${getBallLabel(ball, index)}-${index}`
                            }
                          >
                            <div className="watch-commentary-ball">
                              {getBallLabel(ball, index)}
                            </div>

                            <div className="watch-commentary-details">
                              <strong>
                                {ball?.event ||
                                  ball?.type ||
                                  "Ball update"}
                              </strong>

                              <p>
                                {text ||
                                  "Ball update received from provider."}
                              </p>

                              {ball?.batsman && (
                                <span>
                                  Batsman: {getTeamName(ball.batsman)}
                                </span>
                              )}

                              {ball?.bowler && (
                                <span>
                                  Bowler: {getTeamName(ball.bowler)}
                                </span>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {status !== "LIVE" && (
                    <div className="watch-media-info">
                      <div className="watch-info-icon">
                        <MessageSquare size={30} />
                      </div>

                      <h3>
                        {status === "COMPLETED"
                          ? "Match Commentary"
                          : "Commentary Not Started"}
                      </h3>

                      <p>
                        {status === "COMPLETED"
                          ? "Live commentary updates are no longer being received for this match."
                          : "Commentary will appear here when the match starts and the provider supplies updates."}
                      </p>
                    </div>
                  )}

                  {status === "LIVE" &&
                    !stateSummaryAvailable &&
                    recentBalls.length === 0 && (
                      <div className="watch-media-info">
                        <div className="watch-info-icon">
                          <MessageSquare size={30} />
                        </div>

                        <h3>Live Commentary Feed Unavailable</h3>

                        <p>
                          The connected cricket provider has not
                          supplied ball-by-ball commentary for this
                          match. Available live match updates will
                          appear here when received.
                        </p>
                      </div>
                    )}
                </>
              )}
            </div>
          </section>

          {/* SCORECARD */}

          <section
            className="watch-information-card"
            id="watch-scorecard"
          >
            <div className="watch-information-heading">
              <h2>
                <Trophy size={21} />
                Match Scorecard
              </h2>
              <span>Innings Details</span>
            </div>

            <div className="watch-section-content">
              {detailsLoading ? (
                <div className="watch-section-loading">
                  <RefreshCw className="watch-spin" size={25} />
                  <p>Loading scorecard...</p>
                </div>
              ) : selectedMatch ? (
                <>
                  <div className="watch-innings-list">
                    <div className="watch-innings-item">
                      <div>
                        <strong>{homeName}</strong>
                        <small>Match score</small>
                      </div>

                      <span>
                        {getLineScoreText(selectedMatch, "home")}
                      </span>
                    </div>

                    <div className="watch-innings-item">
                      <div>
                        <strong>{awayName}</strong>
                        <small>Match score</small>
                      </div>

                      <span>
                        {getLineScoreText(selectedMatch, "away")}
                      </span>
                    </div>
                  </div>

                  {innings.length > 0 ? (
                    <div className="watch-innings-list">
                      <h3 className="watch-subsection-title">
                        Detailed Innings
                      </h3>

                      {innings.map((inning, index) => (
                        <div
                          className="watch-innings-item"
                          key={
                            inning.id ||
                            inning.innings_id ||
                            index
                          }
                        >
                          <div>
                            <strong>
                              {inning.name ||
                                inning.team_name ||
                                inning.team?.name ||
                                `Innings ${index + 1}`}
                            </strong>

                            {inning.status && (
                              <small>{inning.status}</small>
                            )}
                          </div>

                          <span>{getInningsScore(inning)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="watch-scorecard-note">
                      <ClipboardList size={19} />

                      <p>
                        {status === "UPCOMING"
                          ? "Detailed batting and bowling figures will appear when the provider publishes the scorecard."
                          : "Detailed batting and bowling figures are not available from the provider yet. The available match scores are shown above."}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="watch-media-info">
                  <h3>Scorecard Unavailable</h3>
                  <p>Select a match to view its scorecard.</p>
                </div>
              )}
            </div>
          </section>

          {/* SEPARATE MATCH-SPECIFIC HIGHLIGHTS SECTION */}

          <section
            className="watch-information-card"
            id="watch-highlights"
          >
            <div className="watch-information-heading">
              <h2>
                <Video size={21} />
                Cricket Highlights
              </h2>

              <span>
                {status === "UPCOMING"
                  ? "Available after match"
                  : status === "COMPLETED"
                    ? "Completed match highlights"
                    : "Selected match highlights"}
              </span>
            </div>

            <div className="watch-section-content">
              {status === "UPCOMING" ? (
                <div className="watch-media-info">
                  <div className="watch-info-icon">
                    <Video size={30} />
                  </div>

                  <h3>Highlights Not Available Yet</h3>

                  <p>
                    Official highlights will be displayed here when
                    verified highlights for this match become available.
                  </p>
                </div>
              ) : detailsLoading || officialVideosLoading ? (
                <div className="watch-section-loading">
                  <RefreshCw className="watch-spin" size={25} />
                  <p>Finding official match highlights...</p>
                </div>
              ) : highlights.length > 0 ? (
                <>
                  <div className="watch-highlights-grid">
                    {highlights.map((highlight, index) => {
                      const originalUrl = getHighlightUrl(highlight);
                      const embedUrl =
                        getYouTubeEmbedUrl(originalUrl);

                      return (
                        <article
                          className="watch-highlight-card"
                          key={
                            highlight._id ||
                            highlight.id ||
                            getYouTubeVideoId(originalUrl) ||
                            index
                          }
                        >
                          <div className="watch-highlight-video">
                            <iframe
                              src={embedUrl}
                              title={
                                highlight.title ||
                                `Official match highlight ${index + 1}`
                              }
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                              allowFullScreen
                              loading="lazy"
                              referrerPolicy="strict-origin-when-cross-origin"
                            />
                          </div>

                          <div className="watch-highlight-info">
                            <h3>
                              {highlight.title ||
                                `Official Match Highlight ${index + 1}`}
                            </h3>

                            <p>
                              {highlight.channelTitle ||
                                highlight.sourceName ||
                                "Verified official source"}
                            </p>

                            {highlight.publishedAt && (
                              <small>
                                Published: {formatDate(highlight.publishedAt)}
                              </small>
                            )}

                            <small>
                              Verified match-specific official highlight
                            </small>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="watch-scorecard-note">
                    <ShieldCheck size={19} />
                    <p>
                      Only verified official highlights related to
                      the selected match are displayed here.
                    </p>
                  </div>
                </>
              ) : (
                <div className="watch-media-info">
                  <div className="watch-info-icon">
                    <Video size={30} />
                  </div>

                  <h3>
                    {status === "COMPLETED"
                      ? "No Official Match Highlights Available"
                      : "No Official Highlights Available"}
                  </h3>

                  <p>
                    No verified match-specific highlights were found
                    for {homeName} vs {awayName}. General cricket
                    videos and videos from unrelated matches are
                    intentionally not displayed here.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* SIDEBAR */}

        <aside className="watch-sidebar">
          <section className="watch-match-list-card">
            <div className="watch-section-heading">
              <h2>
                <Radio size={19} />
                Available Matches
              </h2>

              <span>{matches.length}</span>
            </div>

            {matches.length === 0 ? (
              <div className="watch-empty">
                <AlertCircle size={25} />
                <p>No matches are available from the provider.</p>
              </div>
            ) : (
              <div className="watch-match-list">
                {matches.map((match) => {
                  const id = getMatchId(match);

                  const matchStatus = getMatchStatus(
                    match.status || match.match_status
                  );

                  const home = getTeamName(
                    match.home ||
                      match.home_team ||
                      match.team1
                  );

                  const away = getTeamName(
                    match.away ||
                      match.away_team ||
                      match.team2
                  );

                  return (
                    <button
                      type="button"
                      key={id}
                      className={`watch-match-item ${
                        selectedMatchId === id ? "selected" : ""
                      }`}
                      onClick={() => handleMatchSelection(id)}
                    >
                      <div className="watch-match-item-top">
                        <span
                          className={`watch-list-status ${matchStatus.toLowerCase()}`}
                        >
                          {matchStatus === "LIVE" && <span />}
                          {matchStatus}
                        </span>

                        <span className="watch-match-date">
                          {formatDate(
                            match.kickoff_utc ||
                              match.date ||
                              match.start_time
                          )}
                        </span>
                      </div>

                      <strong>{home}</strong>
                      <span className="watch-list-vs">vs</span>
                      <strong>{away}</strong>

                      <div className="watch-match-item-bottom">
                        <span>{getScore(match, "home")}</span>
                        <span>{getScore(match, "away")}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="watch-provider-card">
            <ShieldCheck size={22} />

            <div>
              <strong>Verified Coverage</strong>

              <p>
                Live broadcasts and highlights are displayed only
                from authorized sources. Match data is supplied by
                the connected cricket provider.
              </p>
            </div>
          </section>

          <section className="watch-update-card">
            <div className="watch-section-heading">
              <h2>
                <RefreshCw size={18} />
                Data Updates
              </h2>
            </div>

            <p>
              Match listings refresh automatically every 60 seconds.
            </p>

            <p>
              {matchState
                ? "Selected match state has been received from the provider."
                : "Selected match state is not currently available."}
            </p>

            {mediaError && (
              <p className="watch-media-error">{mediaError}</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

export default LiveWatch;
