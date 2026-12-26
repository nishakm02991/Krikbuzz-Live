
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useParams,
  useLocation,
} from "react-router-dom";

import {
  Activity,
  Trophy,
  RefreshCw,
  ClipboardList,
  Shield,
  Target,
  AlertCircle,
  Award,
} from "lucide-react";

import "./Scorecard.css";

import api from "../services/api";

import {
  getCricketMatches,
  getCricketMatchScorecard,
} from "../services/cricketService";

const DEMO_MATCH_ID = "6b2a3deaaa77c9bb11101212";

// =========================================
// HELPERS
// =========================================

const isInvalidMatchId = (id) => {
  const value = String(id ?? "").trim().toLowerCase();

  return (
    !value ||
    [
      "...",
      "match_id",
      "undefined",
      "null",
      "nan",
    ].includes(value)
  );
};

const getTeamName = (team) => {
  if (typeof team === "string") return team;

  return (
    team?.name ||
    team?.short_name ||
    "Team"
  );
};

const getStatus = (status) => {
  const value = String(status || "").toLowerCase();

  if (
    [
      "live",
      "in_progress",
      "ongoing",
      "in progress",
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
    ].includes(value)
  ) {
    return "COMPLETED";
  }

  return "UPCOMING";
};

const getScore = (score) => {
  if (score == null) {
    return "Score unavailable";
  }

  if (
    typeof score === "string" ||
    typeof score === "number"
  ) {
    return String(score);
  }

  const runs =
    score.runs ??
    score.score ??
    score.total;

  const wickets = score.wickets;
  const overs = score.overs;

  if (runs == null) {
    return "Score unavailable";
  }

  return `${runs}${
    wickets != null ? `/${wickets}` : ""
  }${
    overs != null ? ` (${overs} ov)` : ""
  }`;
};

const getArray = (...values) => {
  const arrays = values.filter(Array.isArray);

  return (
    arrays.find((item) => item.length > 0) ||
    arrays[0] ||
    []
  );
};

const normalizePlayers = (players) => {
  if (!Array.isArray(players)) return [];

  return players.map((player, index) => ({
    name:
      player.name ||
      player.player_name ||
      player.batter ||
      player.bowler ||
      `Player ${index + 1}`,

    runs:
      player.runs ??
      player.r ??
      0,

    ballsFaced:
      player.ballsFaced ??
      player.balls_faced ??
      player.balls ??
      player.b ??
      0,

    fours:
      player.fours ??
      player.four ??
      0,

    sixes:
      player.sixes ??
      player.six ??
      0,

    strikeRate:
      player.strikeRate ??
      player.strike_rate ??
      player.sr ??
      0,

    isOut:
      player.isOut ??
      player.is_out ??
      player.dismissed ??
      false,

    dismissal:
      player.dismissal ||
      player.how_out ||
      player.dismissal_text ||
      "",

    overs:
      player.overs ??
      player.o ??
      0,

    maidens:
      player.maidens ??
      player.m ??
      0,

    runsConceded:
      player.runsConceded ??
      player.runs_conceded ??
      player.runs_given ??
      player.r ??
      0,

    wickets:
      player.wickets ??
      player.w ??
      0,

    economy:
      player.economy ??
      player.economy_rate ??
      player.eco ??
      0,
  }));
};

const normalizeInnings = (item, index) => {
  return {
    id:
      item.id ||
      item.innings_id ||
      index,

    name:
      item.team?.name ||
      item.team_name ||
      item.name ||
      `Innings ${index + 1}`,

    runs:
      item.runs ??
      item.total_runs ??
      item.score,

    wickets:
      item.wickets ??
      item.total_wickets,

    overs:
      item.overs ??
      item.total_overs,

    batting: normalizePlayers(
      getArray(
        item.batting,
        item.batsmen,
        item.batters,
        item.batting_scorecard
      )
    ),

    bowling: normalizePlayers(
      getArray(
        item.bowling,
        item.bowlers,
        item.bowling_scorecard
      )
    ),

    fallOfWickets: getArray(
      item.fall_of_wickets,
      item.fallOfWickets,
      item.fow
    ),

    extras: item.extras || null,
    runRate: item.runRate ?? item.run_rate ?? null,
  };
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatOvers = (score) => {
  if (!score) return "0.0";

  if (typeof score.overs === "string") {
    return score.overs;
  }

  return `${Number(score.overs) || 0}.${
    Number(score.balls) || 0
  }`;
};

// =========================================
// SCORECARD COMPONENT
// =========================================

function Scorecard() {
  const { matchId } = useParams();
  const location = useLocation();

  const isRealMatch =
    location.pathname.startsWith("/scorecard/real/");

  // Real matches must have their actual route ID.
  // Demo ID is only used for the normal demo route.
  const selectedMatchId = isRealMatch
    ? matchId
    : matchId || DEMO_MATCH_ID;

  const [match, setMatch] = useState(null);
  const [scorecard, setScorecard] = useState(null);

  const [innings, setInnings] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [scorecardAvailable, setScorecardAvailable] =
    useState(true);

  const [providerNote, setProviderNote] = useState("");

  // =========================================
  // LOAD SCORECARD
  // =========================================

  const loadScorecard = useCallback(
    async (manual = false) => {
      // Reject invalid IDs before making API requests.
      if (isInvalidMatchId(selectedMatchId)) {
        setError(
          "Invalid match ID. Please go back and select a valid match."
        );

        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (manual) {
        setRefreshing(true);
      }

      try {
        setError("");

        if (isRealMatch) {
          const [matchesResult, scorecardResult] =
            await Promise.allSettled([
              getCricketMatches(),
              getCricketMatchScorecard(selectedMatchId),
            ]);

          let realMatch = null;

          if (matchesResult.status === "fulfilled") {
            const matchData =
              matchesResult.value?.data || {};

            const allMatches = [
              ...getArray(matchData.live),
              ...getArray(matchData.upcoming),
              ...getArray(matchData.completed),
            ];

            realMatch =
              allMatches.find(
                (item) =>
                  String(item.id || item.match_id) ===
                  String(selectedMatchId)
              ) || null;
          }

          if (scorecardResult.status === "rejected") {
            throw scorecardResult.reason;
          }

          const response =
            scorecardResult.value || {};

          const responseBody =
            response.data || response;

          const providerData =
            responseBody.data || responseBody;

          const providerMeta =
            responseBody.meta ||
            providerData.meta ||
            {};

          const providerInnings = getArray(
            providerData.innings,
            providerData.scorecard?.innings,
            providerData.data?.innings,
            responseBody.innings
          );

          const normalizedInnings =
            providerInnings.map(normalizeInnings);

          const matchInfo =
            providerData.match ||
            providerData.match_info ||
            providerData.fixture ||
            providerData;

          const teams = matchInfo.teams || {};

          const homeTeam =
            realMatch?.home ||
            matchInfo.home ||
            matchInfo.teamA ||
            matchInfo.team_a ||
            teams.home ||
            teams.teamA ||
            (Array.isArray(teams) ? teams[0] : null);

          const awayTeam =
            realMatch?.away ||
            matchInfo.away ||
            matchInfo.teamB ||
            matchInfo.team_b ||
            teams.away ||
            teams.teamB ||
            (Array.isArray(teams) ? teams[1] : null);

          const homeName = getTeamName(homeTeam);
          const awayName = getTeamName(awayTeam);

          setMatch({
            teamA: {
              name:
                homeName !== "Team"
                  ? homeName
                  : "Team A",
            },

            teamB: {
              name:
                awayName !== "Team"
                  ? awayName
                  : "Team B",
            },

            matchType:
              realMatch?.match_type ||
              realMatch?.format ||
              matchInfo.match_type ||
              matchInfo.format ||
              matchInfo.league ||
              "Cricket",

            venue:
              realMatch?.venue ||
              matchInfo.venue ||
              "Venue unavailable",

            status:
              realMatch?.status ||
              matchInfo.status ||
              "UNKNOWN",

            score:
              realMatch?.score ||
              matchInfo.score ||
              {},

            linescore:
              realMatch?.linescore ||
              matchInfo.linescore ||
              {},

            kickoff:
              realMatch?.kickoff_utc ||
              matchInfo.kickoff_utc ||
              matchInfo.start_time ||
              null,

            league:
              realMatch?.league ||
              matchInfo.league ||
              "Not available",

            result:
              realMatch?.result ||
              matchInfo.result ||
              null,
          });

          setScorecard({
            innings: normalizedInnings,
            batting: [],
            bowling: [],
          });

          setScorecardAvailable(
            providerMeta.available === false
              ? false
              : normalizedInnings.length > 0
          );

          setProviderNote(
            providerMeta.note || ""
          );

          setInnings((previous) => {
            if (
              normalizedInnings.length > 0 &&
              previous > normalizedInnings.length
            ) {
              return 1;
            }

            return previous;
          });
        } else {
          // =====================================
          // DEMO SCORECARD
          // =====================================

          const { data } = await api.get(
            `/scorecard/${selectedMatchId}?innings=${innings}`
          );

          if (!data.success) {
            throw new Error(
              data.message || "Unable to load scorecard."
            );
          }

          setMatch(data.match);
          setScorecard(data.scorecard);
          setScorecardAvailable(true);
          setProviderNote("");
        }
      } catch (err) {
        console.error("Scorecard Error:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load scorecard."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isRealMatch, selectedMatchId, innings]
  );

  // =========================================
  // INITIAL LOAD AND AUTO REFRESH
  // =========================================

  useEffect(() => {
    // Invalid ID: show error without making API requests.
    if (isInvalidMatchId(selectedMatchId)) {
      const timer = setTimeout(() => {
        setError(
          "Invalid match ID. Please go back and select a valid match."
        );

        setLoading(false);
        setRefreshing(false);
      }, 0);

      return () => clearTimeout(timer);
    }

    let isActive = true;

    // Defer initial loading outside the effect's synchronous execution.
    const initialTimer = setTimeout(() => {
      if (isActive) {
        loadScorecard();
      }
    }, 0);

    const interval = setInterval(() => {
      if (isActive) {
        loadScorecard();
      }
    }, isRealMatch ? 60000 : 5000);

    return () => {
      isActive = false;
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [loadScorecard, isRealMatch, selectedMatchId]);

  // =========================================
  // MATCH DATA
  // =========================================

  const teamA =
    match?.teams?.teamA?.name ||
    match?.teamA?.name ||
    "Team A";

  const teamB =
    match?.teams?.teamB?.name ||
    match?.teamB?.name ||
    "Team B";

  const status = getStatus(match?.status);

  const inningsScores = match?.inningsScores || [];

  const firstInnings = inningsScores[0] || {};
  const secondInnings = inningsScores[1] || {};

  const demoBatting = normalizePlayers(
    scorecard?.batting
  );

  const demoBowling = normalizePlayers(
    scorecard?.bowling
  );

  const realInnings = useMemo(
    () => scorecard?.innings || [],
    [scorecard]
  );

  const currentRealInnings =
    realInnings[innings - 1] || null;

  const battingPlayers = isRealMatch
    ? currentRealInnings?.batting || []
    : demoBatting;

  const bowlingPlayers = isRealMatch
    ? currentRealInnings?.bowling || []
    : demoBowling;

  const currentBattingTeam = isRealMatch
    ? currentRealInnings?.name || `Innings ${innings}`
    : innings === 1
      ? teamA
      : teamB;

  const fallOfWickets = isRealMatch
    ? currentRealInnings?.fallOfWickets || []
    : scorecard?.fallOfWickets || [];

  const currentInningsScore =
    inningsScores[innings - 1] || {};

  const currentExtras =
    isRealMatch
      ? currentRealInnings?.extras
      : scorecard?.extras;

  // =========================================
  // MATCH RESULT
  // =========================================

  const result = match?.result;

  const hasResult =
    status === "COMPLETED" &&
    Boolean(result?.summary);

  // =========================================
  // INNINGS TABS
  // =========================================

  const inningsTabs = isRealMatch
    ? realInnings.map((_, index) => index + 1)
    : [1, 2];

  // =========================================
  // LOADING STATE
  // =========================================

  if (loading && !match) {
    return (
      <main className="scorecard-page">
        <div className="scorecard-empty-state">
          <Activity size={30} />

          <h2>Loading Scorecard...</h2>

          <p>
            Fetching match and innings information.
          </p>
        </div>
      </main>
    );
  }

  // =========================================
  // ERROR STATE
  // =========================================

  if (error && !match) {
    return (
      <main className="scorecard-page">
        <div className="scorecard-empty-state">
          <AlertCircle size={30} />

          <h2>Scorecard Unavailable</h2>

          <p>{error}</p>

          <button
            type="button"
            onClick={() => loadScorecard(true)}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!match) return null;

  // =========================================
  // PAGE UI
  // =========================================

  return (
    <main className="scorecard-page scorecard-dashboard">

      {/* HEADER */}

      <header className="scorecard-heading">
        <div>
          <p className="admin-eyebrow">
            KRIKBUZZ LIVE · MATCH CENTRE
          </p>

          <h1>Match Scorecard</h1>

          <p>
            {teamA} vs {teamB}
          </p>
        </div>

        <div className="scorecard-header-actions">
          <span
            className={`scorecard-status ${status.toLowerCase()}`}
          >
            {status}
          </span>

          <button
            type="button"
            onClick={() => loadScorecard(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={
                refreshing ? "scorecard-spinning" : ""
              }
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      {/* MATCH SUMMARY */}

      <section className="scorecard-match-summary">
        <div className="scorecard-summary-icon">
          <Trophy size={25} />
        </div>

        <div className="scorecard-summary-content">
          <h2>
            {teamA} vs {teamB}
          </h2>

          <p>
            {match.matchType || "Cricket"} ·{" "}
            {match.venue || "Venue unavailable"}
          </p>

          {match.kickoff && (
            <span>{formatDate(match.kickoff)}</span>
          )}
        </div>
      </section>

      {/* FINAL MATCH RESULT */}

      {hasResult && (
        <section className="scorecard-section">
          <div className="scorecard-section-heading">
            <h2>
              <Award size={20} />
              Match Result
            </h2>
          </div>

          <div className="scorecard-match-summary">
            <div className="scorecard-summary-icon">
              <Trophy size={25} />
            </div>

            <div className="scorecard-summary-content">
              <h2>{result.summary}</h2>

              {result.resultType === "TIE" && (
                <p>Both teams finished with equal scores.</p>
              )}

              {result.resultType === "NO_RESULT" && (
                <p>No result was declared.</p>
              )}

              {match.completedAt && (
                <span>
                  Completed: {formatDate(match.completedAt)}
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* INNINGS SUMMARY */}

      <section className="scorecard-section">
        <div className="scorecard-section-heading">
          <h2>
            <Activity size={19} />
            Innings Summary
          </h2>
        </div>

        <div className="innings-summary-grid">

          <article className="innings-summary-card">
            <span>1st Innings</span>

            <h3>{teamA}</h3>

            <strong>
              {isRealMatch
                ? getScore(
                    match.score?.home ??
                    match.linescore?.home
                  )
                : firstInnings.runs != null
                  ? `${firstInnings.runs}/${firstInnings.wickets ?? 0}`
                  : "Score unavailable"}
            </strong>

            {!isRealMatch &&
              firstInnings.runs != null && (
                <p>
                  {formatOvers(firstInnings)} overs
                </p>
              )}
          </article>

          <article className="innings-summary-card">
            <span>2nd Innings</span>

            <h3>{teamB}</h3>

            <strong>
              {isRealMatch
                ? getScore(
                    match.score?.away ??
                    match.linescore?.away
                  )
                : secondInnings.runs != null
                  ? `${secondInnings.runs}/${secondInnings.wickets ?? 0}`
                  : "Yet to bat"}
            </strong>

            {!isRealMatch &&
              secondInnings.runs != null && (
                <p>
                  {formatOvers(secondInnings)} overs
                </p>
              )}
          </article>

        </div>
      </section>

      {/* DETAILED SCORECARD */}

      <section className="scorecard-section">

        <div className="scorecard-section-heading">
          <h2>
            <ClipboardList size={19} />
            Detailed Scorecard
          </h2>
        </div>

        {/* INNINGS TABS */}

        <div className="scorecard-innings-tabs">
          {inningsTabs.map((number) => (
            <button
              type="button"
              key={number}
              className={
                innings === number ? "active" : ""
              }
              onClick={() => setInnings(number)}
            >
              {number === 1
                ? "1st Innings"
                : number === 2
                  ? "2nd Innings"
                  : `${number}th Innings`}
            </button>
          ))}
        </div>

        {/* SELECTED INNINGS SUMMARY */}

        {!isRealMatch && (
          <div className="scorecard-section">
            <p>
              <strong>Score:</strong>{" "}
              {scorecard?.totalRuns ?? currentInningsScore.runs ?? 0}/
              {scorecard?.totalWickets ?? currentInningsScore.wickets ?? 0}
            </p>

            <p>
              <strong>Overs:</strong>{" "}
              {scorecard?.totalOvers ?? formatOvers(currentInningsScore)}
            </p>

            <p>
              <strong>Run Rate:</strong>{" "}
              {scorecard?.runRate ?? "0.00"}
            </p>
          </div>
        )}

        {/* BATTING */}

        <div className="scorecard-section">
          <h2>
            <Target size={19} />
            {currentBattingTeam} - Batting
          </h2>

          {battingPlayers.length > 0 ? (
            <div className="scorecard-table-wrapper">
              <table className="scorecard-table">
                <thead>
                  <tr>
                    <th>Batter</th>
                    <th>R</th>
                    <th>B</th>
                    <th>4s</th>
                    <th>6s</th>
                    <th>SR</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {battingPlayers.map((player, index) => (
                    <tr key={`${player.name}-${index}`}>
                      <td>
                        <strong>{player.name}</strong>

                        {player.dismissal && (
                          <small>{player.dismissal}</small>
                        )}
                      </td>

                      <td>{player.runs}</td>
                      <td>{player.ballsFaced}</td>
                      <td>{player.fours}</td>
                      <td>{player.sixes}</td>
                      <td>{player.strikeRate}</td>

                      <td>
                        {player.isOut ? "Out" : "Not Out"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="scorecard-empty">
              Batting information is not available for this innings.
            </p>
          )}
        </div>

        {/* BOWLING */}

        <div className="scorecard-section">
          <h2>
            <Shield size={19} />
            Bowling Figures
          </h2>

          {bowlingPlayers.length > 0 ? (
            <div className="scorecard-table-wrapper">
              <table className="scorecard-table">
                <thead>
                  <tr>
                    <th>Bowler</th>
                    <th>O</th>
                    <th>M</th>
                    <th>R</th>
                    <th>W</th>
                    <th>ECON</th>
                  </tr>
                </thead>

                <tbody>
                  {bowlingPlayers.map((player, index) => (
                    <tr key={`${player.name}-${index}`}>
                      <td>
                        <strong>{player.name}</strong>
                      </td>

                      <td>{player.overs}</td>
                      <td>{player.maidens}</td>
                      <td>{player.runsConceded}</td>
                      <td>{player.wickets}</td>
                      <td>{player.economy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="scorecard-empty">
              Bowling information is not available for this innings.
            </p>
          )}
        </div>

        {/* EXTRAS */}

        {currentExtras && (
          <div className="scorecard-section">
            <h2>Extras</h2>

            <p>
              Wides: {currentExtras.wides || 0} ·{" "}
              No Balls: {currentExtras.noBalls || 0} ·{" "}
              Byes: {currentExtras.byes || 0} ·{" "}
              Leg Byes: {currentExtras.legByes || 0} ·{" "}
              Total: {currentExtras.total || 0}
            </p>
          </div>
        )}

        {/* FALL OF WICKETS */}

        <div className="scorecard-section">
          <h2>
            <Activity size={19} />
            Fall of Wickets
          </h2>

          {fallOfWickets.length > 0 ? (
            <div className="fall-of-wickets-list">
              {fallOfWickets.map((item, index) => (
                <div
                  key={item.id || index}
                  className="fall-of-wickets-item"
                >
                  <strong>
                    {item.score ??
                      item.runs ??
                      item.total ??
                      "-"}
                  </strong>

                  <span>
                    {item.batsman ||
                      item.player ||
                      item.player_name ||
                      item.name ||
                      `Wicket ${index + 1}`}
                  </span>

                  <small>
                    {item.overs || item.over || ""}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="scorecard-empty">
              Fall of wickets information is not available.
            </p>
          )}
        </div>

      </section>

      {/* REAL PROVIDER LIMITATION */}

      {isRealMatch && !scorecardAvailable && (
        <section className="scorecard-provider-note">
          <AlertCircle size={20} />

          <div>
            <h3>Detailed Scorecard Unavailable</h3>

            <p>
              {providerNote ||
                "The cricket provider has not supplied complete innings, batting and bowling data for this match. Available match scores are displayed above. Detailed information will appear when the provider makes it available."}
            </p>
          </div>
        </section>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <p className="scorecard-empty">
          {error}
        </p>
      )}

    </main>
  );
}

export default Scorecard;
