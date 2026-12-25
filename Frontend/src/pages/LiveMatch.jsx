
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Activity,
  RefreshCw,
  Radio,
  Video,
  MessageSquare,
  MapPin,
  CalendarDays,
  Trophy,
  Clock3,
  ClipboardList,
  AlertCircle,
  Wifi,
  ShieldCheck,
  ExternalLink,
  PlayCircle,
  Film,
} from "lucide-react";

import {
  getCricketMatches,
  getCricketMatchState,
  getCricketMatchScorecard,
} from "../services/cricketService";

import { getMatchMedia } from "../services/matchMediaService";

import "./LiveMatch.css";

// =========================================
// MATCH DATA HELPERS
// =========================================

function getTeamName(team) {
  if (!team) return "Team";

  if (typeof team === "string") return team;

  return (
    team.name ||
    team.team_name ||
    team.short_name ||
    team.shortName ||
    team.code ||
    "Team"
  );
}

function getScore(match, side) {
  if (!match) return "Score unavailable";

  const providerScore = match.score?.[side];

  if (
    providerScore !== undefined &&
    providerScore !== null &&
    providerScore !== ""
  ) {
    return String(providerScore);
  }

  const team =
    side === "home"
      ? match.home || match.home_team || match.team1
      : match.away || match.away_team || match.team2;

  const score =
    side === "home"
      ? match.home_score ||
        match.team1_score ||
        match.score1 ||
        team?.score
      : match.away_score ||
        match.team2_score ||
        match.score2 ||
        team?.score;

  if (score && typeof score === "object") {
    const runs = score.runs ?? score.score;
    const wickets = score.wickets;
    const overs = score.overs;

    if (runs !== undefined && runs !== null) {
      return `${runs}${wickets !== undefined ? `/${wickets}` : ""}${
        overs !== undefined ? ` (${overs} ov)` : ""
      }`;
    }
  }

  if (score !== undefined && score !== null && score !== "") {
    return String(score);
  }

  return "Score unavailable";
}

function normalizeStatus(status) {
  const value = String(status || "").trim().toLowerCase();

  if (
    [
      "live",
      "in_progress",
      "in progress",
      "ongoing",
      "innings",
      "1st innings",
      "2nd innings",
      "first innings",
      "second innings",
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
      "complete",
      "abandoned",
    ].includes(value)
  ) {
    return "COMPLETED";
  }

  return "UPCOMING";
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return String(date);
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInnings(scorecard) {
  if (Array.isArray(scorecard)) return scorecard;

  if (Array.isArray(scorecard?.innings)) {
    return scorecard.innings;
  }

  if (Array.isArray(scorecard?.data?.innings)) {
    return scorecard.data.innings;
  }

  if (Array.isArray(scorecard?.data?.data?.innings)) {
    return scorecard.data.data.innings;
  }

  return [];
}

function getInitials(name) {
  return String(name || "T")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function getMatchId(match) {
  return String(match?.id || match?.match_id || match?._id || "");
}

function getMatchCollections(response) {
  const data = response?.data || response || {};

  return [
    ...(Array.isArray(data.live) ? data.live : []),
    ...(Array.isArray(data.live_matches) ? data.live_matches : []),
    ...(Array.isArray(data.upcoming) ? data.upcoming : []),
    ...(Array.isArray(data.upcoming_matches) ? data.upcoming_matches : []),
    ...(Array.isArray(data.completed) ? data.completed : []),
    ...(Array.isArray(data.completed_matches) ? data.completed_matches : []),
  ];
}

function getInningsName(innings, index) {
  return (
    innings?.name ||
    innings?.inning_name ||
    innings?.team_name ||
    `Innings ${index + 1}`
  );
}

function getInningsSummary(innings) {
  const runs = innings?.runs ?? innings?.total_runs;
  const wickets = innings?.wickets ?? innings?.total_wickets;
  const overs = innings?.overs ?? innings?.total_overs;

  if (runs === undefined && wickets === undefined && overs === undefined) {
    return null;
  }

  return `${runs ?? "—"}${wickets !== undefined ? `/${wickets}` : ""}${
    overs !== undefined ? ` (${overs} overs)` : ""
  }`;
}

function getCompetition(match) {
  const competition = match?.competition;

  if (typeof competition === "string") {
    return competition;
  }

  return (
    competition?.name ||
    match?.league ||
    match?.competition_name ||
    match?.series_name ||
    match?.series ||
    "Competition information unavailable"
  );
}

function getMatchFormat(match) {
  const value =
    match?.format ||
    match?.match_format ||
    match?.type ||
    match?.league ||
    "";

  const text = String(value).toUpperCase();

  if (text.includes("T20I")) return "T20I";
  if (text.includes("T20")) return "T20";
  if (text.includes("ODI")) return "ODI";
  if (text.includes("TEST")) return "TEST";

  return "Match format unavailable";
}

function getVenue(match) {
  const venue = match?.venue;

  if (typeof venue === "string") {
    return venue || "Venue information unavailable";
  }

  return (
    venue?.name ||
    venue?.venue_name ||
    match?.venue_name ||
    match?.location?.name ||
    "Venue information unavailable"
  );
}

function getMatchDate(match) {
  return (
    match?.date ||
    match?.match_date ||
    match?.kickoff_utc ||
    match?.starting_at ||
    match?.start_time ||
    null
  );
}

// =========================================
// MEDIA HELPERS
// =========================================

function getMediaResponse(response) {
  return (
    response?.data?.data ||
    response?.data ||
    response ||
    {}
  );
}

function getYouTubeVideoId(url) {
  if (!url || typeof url !== "string") return "";

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") return "";

    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      return parsed.pathname.split("/").filter(Boolean)[0] || "";
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname === "/watch") {
        return parsed.searchParams.get("v") || "";
      }

      const parts = parsed.pathname.split("/").filter(Boolean);

      if (
        ["embed", "shorts", "live"].includes(parts[0])
      ) {
        return parts[1] || "";
      }
    }
  } catch {
    return "";
  }

  return "";
}

function getOfficialHighlights(media) {
  if (!Array.isArray(media?.highlights)) return [];

  return media.highlights.filter((item) => {
    if (typeof item === "string") return false;

    return (
      item?.isOfficial === true &&
      (item?.url || item?.videoUrl || item?.video_url)
    );
  });
}

function getHighlightUrl(item) {
  return item?.url || item?.videoUrl || item?.video_url || "";
}

// =========================================
// LIVE MATCH COMPONENT
// =========================================

function LiveMatch() {
  const { matchId } = useParams();

  const [match, setMatch] = useState(null);
  const [matchState, setMatchState] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [matchMedia, setMatchMedia] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [stateError, setStateError] = useState("");
  const [scorecardError, setScorecardError] = useState("");
  const [mediaError, setMediaError] = useState("");

  const loadLiveMatch = useCallback(
    async (isManualRefresh = false) => {
      if (!matchId) {
        setError("Match ID is missing.");
        setLoading(false);
        return;
      }

      try {
        if (isManualRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const matchesResponse = await getCricketMatches();
        const allMatches = getMatchCollections(matchesResponse);

        const selectedMatch = allMatches.find(
          (item) => getMatchId(item) === String(matchId)
        );

        if (!selectedMatch) {
          throw new Error(
            "Match not found in the available match list."
          );
        }

        setMatch(selectedMatch);

        // Load official media independently.
        // Media failure must not break the Match Centre.
        try {
          const mediaResponse = await getMatchMedia(matchId);
          const media = getMediaResponse(mediaResponse);

          setMatchMedia(media);
          setMediaError("");
        } catch (mediaErr) {
          console.error("Match media loading error:", mediaErr);
          setMatchMedia(null);
          setMediaError(
            "Official match media could not be loaded."
          );
        }

        const status = normalizeStatus(
          selectedMatch.status || selectedMatch.match_status
        );

        if (status === "LIVE") {
          const [stateResult, scorecardResult] =
            await Promise.allSettled([
              getCricketMatchState(matchId),
              getCricketMatchScorecard(matchId),
            ]);

          if (stateResult.status === "fulfilled") {
            setMatchState(stateResult.value);
            setStateError("");
          } else {
            setMatchState(null);
            setStateError(
              "Live match state is currently unavailable."
            );
          }

          if (scorecardResult.status === "fulfilled") {
            setScorecard(scorecardResult.value);
            setScorecardError("");
          } else {
            setScorecard(null);
            setScorecardError(
              "Scorecard data is currently unavailable."
            );
          }
        } else {
          setMatchState(null);
          setScorecard(null);
          setStateError("");
          setScorecardError("");
        }
      } catch (err) {
        console.error("Live match loading error:", err);
        setError(
          err.message || "Unable to load match details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [matchId]
  );

  // =========================================
  // INITIAL LOAD AND AUTOMATIC REFRESH
  // =========================================

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      loadLiveMatch();
    }, 0);

    const refreshInterval = setInterval(() => {
      loadLiveMatch(true);
    }, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(refreshInterval);
    };
  }, [loadLiveMatch]);

  // =========================================
  // NORMALIZED MATCH INFORMATION
  // =========================================

  const homeName = getTeamName(
    match?.home ||
    match?.home_team ||
    match?.team1 ||
    match?.localteam
  );

  const awayName = getTeamName(
    match?.away ||
    match?.away_team ||
    match?.team2 ||
    match?.visitorteam
  );

  const homeScore = getScore(match, "home");
  const awayScore = getScore(match, "away");

  const status = normalizeStatus(
    match?.status || match?.match_status
  );

  const innings = useMemo(
    () => getInnings(scorecard),
    [scorecard]
  );

  const competition = getCompetition(match);
  const format = getMatchFormat(match);
  const venue = getVenue(match);
  const matchDate = getMatchDate(match);

  const matchStateAvailable =
    matchState !== null && matchState !== undefined;

  // =========================================
  // OFFICIAL MEDIA INFORMATION
  // =========================================

  const liveStream = matchMedia?.liveStream || {};
  const commentary = matchMedia?.commentary || {};

  const officialVideoUrl =
    liveStream?.isOfficial === true
      ? liveStream?.videoUrl || ""
      : "";

  const officialCommentaryUrl =
    commentary?.isOfficial === true
      ? commentary?.commentaryUrl || ""
      : "";

  const youtubeVideoId = getYouTubeVideoId(officialVideoUrl);

  const officialHighlights = useMemo(
    () => getOfficialHighlights(matchMedia),
    [matchMedia]
  );

  // =========================================
  // LOADING SCREEN
  // =========================================

  if (loading) {
    return (
      <div className="live-page-message">
        <RefreshCw
          className="live-loading-icon"
          size={34}
        />
        <h2>Loading Match Centre</h2>
        <p>
          Fetching the latest available match information...
        </p>
      </div>
    );
  }

  // =========================================
  // ERROR SCREEN
  // =========================================

  if (error || !match) {
    return (
      <div className="live-page-message">
        <AlertCircle size={42} />
        <h2>Unable to Load Match</h2>
        <p>{error || "Match information is unavailable."}</p>
        <button onClick={() => loadLiveMatch(true)}>
          Try Again
        </button>
      </div>
    );
  }

  // =========================================
  // MAIN PAGE
  // =========================================

  return (
    <div className="live-match-page">

      {/* PAGE HEADER */}

      <div className="live-match-heading">
        <div>
          <div className="live-page-label">
            KRIKBUZZ LIVE / MATCH CENTRE
          </div>

          <h1>Match Centre</h1>

          <p>
            Follow match information, official coverage,
            highlights and available live updates.
          </p>
        </div>

        <button
          className="live-refresh-btn"
          onClick={() => loadLiveMatch(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "live-spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* SCOREBOARD */}

      <section className="live-score-panel">

        <div className="live-status-row">
          <div
            className={`live-status live-status-${status.toLowerCase()}`}
          >
            <span className="live-status-dot" />

            {status === "LIVE"
              ? "LIVE MATCH"
              : status === "COMPLETED"
              ? "MATCH COMPLETED"
              : "UPCOMING MATCH"}
          </div>

          <span className="live-match-id">
            Match ID: {matchId}
          </span>
        </div>

        <div className="live-competition">
          <Trophy size={15} />
          <span>{competition}</span>
          <span className="live-format-tag">{format}</span>
        </div>

        <div className="live-teams-score">

          <div className="live-team-score">
            <div className="live-team-avatar">
              {getInitials(homeName)}
            </div>

            <h2>{homeName}</h2>
            <strong>{homeScore}</strong>
          </div>

          <div className="live-versus">
            <span>VS</span>
          </div>

          <div className="live-team-score">
            <div className="live-team-avatar">
              {getInitials(awayName)}
            </div>

            <h2>{awayName}</h2>
            <strong>{awayScore}</strong>
          </div>

        </div>

        <div className="live-match-info">
          <span>
            <MapPin size={15} />
            {venue}
          </span>

          <span>
            <CalendarDays size={15} />
            {formatDate(matchDate)}
          </span>
        </div>

        {status !== "LIVE" && (
          <div className="live-match-notice">
            <Clock3 size={16} />

            {status === "COMPLETED"
              ? "This match has been completed. Live updates are not available."
              : "This match has not started yet. Live updates will appear when available."}
          </div>
        )}

      </section>

      {/* MAIN CONTENT */}

      <div className="live-content-grid">

        <div className="live-main-column">

          {/* OFFICIAL VIDEO COVERAGE */}

          <section className="live-video-panel">
            <div className="live-section-heading">
              <h2>
                <Video size={19} />
                Official Match Video
              </h2>

              <span className="live-section-tag">
                VIDEO
              </span>
            </div>

            {youtubeVideoId ? (
              <div className="live-official-video">
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    aspectRatio: "16 / 9",
                    background: "#080b12",
                    borderRadius: "12px",
                    overflow: "hidden",
                  }}
                >
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                      youtubeVideoId
                    )}`}
                    title="Official Match Video"
                    width="100%"
                    height="100%"
                    style={{
                      position: "absolute",
                      inset: 0,
                      border: 0,
                    }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                </div>

                <div className="live-official-media-caption">
                  <ShieldCheck size={15} />
                  <span>
                    Official source:{" "}
                    {liveStream.sourceName || "YouTube"}
                  </span>
                </div>

                <a
                  href={officialVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="live-official-media-link"
                >
                  Open original video
                  <ExternalLink size={15} />
                </a>
              </div>
            ) : officialVideoUrl ? (
              <div className="live-video-placeholder">
                <div className="live-video-icon">
                  <Video size={34} />
                </div>

                <h3>Official Video Available</h3>

                <p>
                  This official video link cannot be embedded
                  here. Open the original source to watch it.
                </p>

                <a
                  href={officialVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="live-official-media-link"
                >
                  Watch official video
                  <ExternalLink size={15} />
                </a>

                <span>
                  <ShieldCheck size={14} />
                  {liveStream.sourceName || "Official source"}
                </span>
              </div>
            ) : (
              <div className="live-video-placeholder">
                <div className="live-video-icon">
                  <Video size={34} />
                </div>

                <h3>Match Video Not Available</h3>

                <p>
                  An official video stream has not been added
                  for this match yet.
                </p>

                <span>
                  <ShieldCheck size={14} />
                  Official stream only
                </span>
              </div>
            )}
          </section>

          {/* OFFICIAL COMMENTARY */}

          <section className="live-commentary-panel">
            <div className="live-section-heading">
              <h2>
                <MessageSquare size={19} />
                Match Commentary
              </h2>

              <span className="live-section-tag">
                COMMENTARY
              </span>
            </div>

            {officialCommentaryUrl ? (
              <div className="live-official-commentary">
                <div className="live-state-summary">
                  <div className="live-state-icon">
                    <MessageSquare size={20} />
                  </div>

                  <div>
                    <strong>Official commentary source available</strong>
                    <p>
                      {commentary.sourceName ||
                        "Official commentary provider"}
                    </p>
                  </div>
                </div>

                <a
                  href={officialCommentaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="live-official-media-link"
                >
                  Open commentary
                  <ExternalLink size={15} />
                </a>

                <p className="live-media-disclaimer">
                  Commentary opens on the official provider's
                  website. Ball-by-ball commentary will appear
                  here only when an authorized delivery-level
                  data source is connected.
                </p>
              </div>
            ) : (
              <div className="live-empty-state">
                <div className="live-empty-icon">
                  <Activity size={27} />
                </div>

                <h3>Commentary Not Available</h3>

                <p>
                  An official commentary source has not been
                  added for this match yet.
                </p>
              </div>
            )}
          </section>

          {/* OFFICIAL HIGHLIGHTS */}

          <section className="live-commentary-panel live-highlights-panel">
            <div className="live-section-heading">
              <h2>
                <Film size={19} />
                Match Highlights
              </h2>

              <span className="live-section-tag">
                HIGHLIGHTS
              </span>
            </div>

            {officialHighlights.length > 0 ? (
              <div className="live-official-highlights">
                {officialHighlights.map((highlight, index) => {
                  const url = getHighlightUrl(highlight);

                  return (
                    <div
                      className="live-highlight-card"
                      key={highlight?._id || highlight?.id || index}
                    >
                      <div className="live-highlight-icon">
                        <PlayCircle size={25} />
                      </div>

                      <div className="live-highlight-content">
                        <strong>
                          {highlight?.title ||
                            highlight?.name ||
                            `Match Highlight ${index + 1}`}
                        </strong>

                        <span>
                          {highlight?.sourceName ||
                            "Official video source"}
                        </span>
                      </div>

                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open official highlight"
                      >
                        <ExternalLink size={17} />
                      </a>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="live-empty-state">
                <div className="live-empty-icon">
                  <Film size={27} />
                </div>

                <h3>No Highlights Available</h3>

                <p>
                  Official match highlights will appear here
                  when they are added by the administrator.
                </p>
              </div>
            )}
          </section>

          {/* SCORECARD */}

          <section className="live-commentary-panel live-scorecard-panel">
            <div className="live-section-heading">
              <h2>
                <ClipboardList size={19} />
                Innings Scorecard
              </h2>

              <span className="live-section-tag">
                SCORECARD
              </span>
            </div>

            {scorecardError ? (
              <div className="live-empty-state">
                <AlertCircle size={27} />
                <h3>Scorecard Unavailable</h3>
                <p>{scorecardError}</p>
              </div>
            ) : innings.length > 0 ? (
              <div className="live-innings-list">
                {innings.map((inning, index) => {
                  const summary = getInningsSummary(inning);

                  return (
                    <div
                      className="live-innings-card"
                      key={inning?.id || index}
                    >
                      <div className="live-innings-number">
                        <span>INNINGS {index + 1}</span>

                        <strong>
                          {getInningsName(inning, index)}
                        </strong>
                      </div>

                      {summary ? (
                        <div className="live-innings-score">
                          {summary}
                        </div>
                      ) : (
                        <div className="live-innings-unavailable">
                          Detailed batting and bowling figures
                          are not available in this response.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="live-empty-state">
                <ClipboardList size={27} />
                <h3>No Scorecard Available</h3>

                <p>
                  Innings scorecard information has not been
                  provided by the connected data source.
                </p>
              </div>
            )}
          </section>

          {/* MEDIA LOAD ERROR */}

          {mediaError && (
            <div className="live-media-error">
              <AlertCircle size={16} />
              <span>{mediaError}</span>
            </div>
          )}

        </div>

        {/* RIGHT SIDEBAR */}

        <aside className="live-side-column">

          {/* MATCH DETAILS */}

          <section className="live-details-panel">
            <div className="live-section-heading">
              <h2>
                <Trophy size={18} />
                Match Details
              </h2>
            </div>

            <div className="live-detail-row">
              <span>Competition</span>
              <strong>{competition}</strong>
            </div>

            <div className="live-detail-row">
              <span>Format</span>
              <strong>{format}</strong>
            </div>

            <div className="live-detail-row">
              <span>Venue</span>
              <strong>{venue}</strong>
            </div>

            <div className="live-detail-row">
              <span>Date & Time</span>
              <strong>{formatDate(matchDate)}</strong>
            </div>

            <div className="live-detail-row">
              <span>Match Status</span>
              <strong
                className={`live-detail-status ${status.toLowerCase()}`}
              >
                {status}
              </strong>
            </div>
          </section>

          {/* LIVE STATE */}

          <section className="live-details-panel">
            <div className="live-section-heading">
              <h2>
                <Radio size={18} />
                Live Match State
              </h2>

              <span className="live-section-tag">
                API
              </span>
            </div>

            {stateError ? (
              <div className="live-sidebar-empty">
                <AlertCircle size={19} />
                <p>{stateError}</p>
              </div>
            ) : matchStateAvailable ? (
              <div className="live-state-summary">
                <div className="live-state-icon">
                  <Wifi size={20} />
                </div>

                <div>
                  <strong>Match state received</strong>

                  <p>
                    The provider returned match-state information.
                  </p>
                </div>
              </div>
            ) : (
              <div className="live-sidebar-empty">
                <Activity size={20} />
                <p>Live match state is not available.</p>
              </div>
            )}
          </section>

          {/* MEDIA AVAILABILITY */}

          <section className="live-details-panel">
            <div className="live-section-heading">
              <h2>
                <Video size={18} />
                Media Availability
              </h2>
            </div>

            <div className="live-detail-row">
              <span>Official Video</span>
              <strong>
                {officialVideoUrl ? "Available" : "Not added"}
              </strong>
            </div>

            <div className="live-detail-row">
              <span>Commentary</span>
              <strong>
                {officialCommentaryUrl ? "Available" : "Not added"}
              </strong>
            </div>

            <div className="live-detail-row">
              <span>Highlights</span>
              <strong>
                {officialHighlights.length}
              </strong>
            </div>

            <p className="live-media-disclaimer">
              Media availability depends on official sources
              added for this match.
            </p>
          </section>

          {/* DATA UPDATES */}

          <section className="live-details-panel">
            <div className="live-section-heading">
              <h2>
                <Clock3 size={18} />
                Data Updates
              </h2>
            </div>

            <div className="live-update-info">
              <div className="live-update-indicator">
                <span />
                Automatic refresh enabled
              </div>

              <p>
                Match information and official media details
                are refreshed automatically every 60 seconds.
              </p>

              <p>
                You can also use the Refresh button to request
                the latest available information.
              </p>
            </div>
          </section>

          {/* DATA TRANSPARENCY */}

          <section className="live-provider-note">
            <ShieldCheck size={20} />

            <div>
              <strong>Data Transparency</strong>

              <p>
                Scores and match information depend on the
                connected cricket data provider. Video,
                commentary and highlights are displayed only
                when official media links are available.
              </p>
            </div>
          </section>

        </aside>
      </div>
    </div>
  );
}

export default LiveMatch;
