
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Shield,
  Search,
  RefreshCw,
  Trophy,
  Globe,
  AlertCircle,
  Radio,
  CalendarDays,
  CheckCircle,
} from "lucide-react";

import { getCricketMatches } from "../services/cricketService";
import "./Teams.css";

// ========================================
// GET CLEAN TEAM NAME
// ========================================

function getTeamName(team) {
  const rawName =
    typeof team === "string"
      ? team
      : team?.name ||
        team?.short_name ||
        team?.shortName ||
        team?.team_name ||
        team?.full_name ||
        "";

  return String(rawName)
    .trim()
    .replace(/\s+uid-[a-f0-9]+$/i, "")
    .trim();
}

// ========================================
// NORMALIZE TEAM KEY
// ========================================

function normalizeTeamKey(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// ========================================
// NORMALIZE MATCH STATUS
// ========================================

function normalizeMatchStatus(status) {
  const value = String(
    status?.name ||
      status?.description ||
      status ||
      ""
  )
    .trim()
    .toLowerCase();

  if (
    /live|in.?progress|ongoing|1st innings|2nd innings/.test(value)
  ) {
    return "live";
  }

  if (
    /completed|finished|result|ended|abandoned|cancelled|canceled/.test(
      value
    )
  ) {
    return "completed";
  }

  if (
    /scheduled|not.?started|upcoming|fixture|delayed|postponed/.test(
      value
    )
  ) {
    return "upcoming";
  }

  return "unknown";
}

// ========================================
// EXTRACT MATCHES
// ========================================

function extractMatches(response) {
  const payload =
    response?.data?.data ??
    response?.data ??
    response;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.matches)) {
    return payload.matches;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (payload && typeof payload === "object") {
    return [
      ...(Array.isArray(payload.live) ? payload.live : []),
      ...(Array.isArray(payload.upcoming) ? payload.upcoming : []),
      ...(Array.isArray(payload.completed) ? payload.completed : []),
    ];
  }

  return [];
}

// ========================================
// BUILD TEAM LIST
// ========================================

function buildTeams(matches) {
  const teamMap = new Map();

  matches.forEach((match) => {
    const status = normalizeMatchStatus(match.status);

    const matchTeams = [
      match.home || match.home_team,
      match.away || match.away_team,
    ];

    matchTeams.forEach((team) => {
      const name = getTeamName(team);

      if (!name) return;

      const key = normalizeTeamKey(name);

      if (!key) return;

      if (!teamMap.has(key)) {
        teamMap.set(key, {
          id: key,
          name,
          matches: 0,
          live: 0,
          upcoming: 0,
          completed: 0,
          unknown: 0,
        });
      }

      const teamData = teamMap.get(key);

      teamData.matches += 1;

      if (status === "live") {
        teamData.live += 1;
      } else if (status === "upcoming") {
        teamData.upcoming += 1;
      } else if (status === "completed") {
        teamData.completed += 1;
      } else {
        teamData.unknown += 1;
      }
    });
  });

  return Array.from(teamMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

// ========================================
// TEAMS PAGE
// ========================================

function Teams() {
  const [teams, setTeams] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ========================================
  // LOAD TEAMS
  // ========================================

  const loadTeams = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await getCricketMatches();

      const matches = extractMatches(response);
      const updatedTeams = buildTeams(matches);

      setTeams(updatedTeams);
    } catch (err) {
      console.error("Teams loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load teams. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ========================================
  // INITIAL LOAD AND AUTO REFRESH
  // ========================================

  useEffect(() => {
    const initialLoadTimer = setTimeout(() => {
      loadTeams();
    }, 0);

    const interval = setInterval(() => {
      loadTeams(true);
    }, 60000);

    return () => {
      clearTimeout(initialLoadTimer);
      clearInterval(interval);
    };
  }, [loadTeams]);

  // ========================================
  // SEARCH FILTER
  // ========================================

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return teams;

    return teams.filter((team) =>
      team.name.toLowerCase().includes(query)
    );
  }, [teams, search]);

  // ========================================
  // TEAM STATISTICS
  // ========================================

  const totalFixtures = useMemo(
    () => teams.reduce((sum, team) => sum + team.matches, 0) / 2,
    [teams]
  );

  const liveTeams = useMemo(
    () => teams.filter((team) => team.live > 0).length,
    [teams]
  );

  const upcomingTeams = useMemo(
    () => teams.filter((team) => team.upcoming > 0).length,
    [teams]
  );

  // ========================================
  // RENDER
  // ========================================

  return (
    <main className="teams-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <Shield size={30} />
        </div>

        <h1>International Cricket Teams</h1>

        <p>
          Explore cricket teams participating in matches available through
          the connected cricket data provider.
        </p>
      </section>

      {/* TEAM OVERVIEW */}

      <section className="teams-overview">
        <div className="team-overview-card">
          <Globe size={24} />

          <div>
            <h3>{teams.length}</h3>
            <p>Teams Found</p>
          </div>
        </div>

        <div className="team-overview-card">
          <Trophy size={24} />

          <div>
            <h3>{totalFixtures}</h3>
            <p>Unique Fixtures</p>
          </div>
        </div>

        <div className="team-overview-card">
          <Radio size={24} />

          <div>
            <h3>{liveTeams}</h3>
            <p>Teams in Live Matches</p>
          </div>
        </div>

        <div className="team-overview-card">
          <CalendarDays size={24} />

          <div>
            <h3>{upcomingTeams}</h3>
            <p>Teams with Upcoming Matches</p>
          </div>
        </div>
      </section>

      {/* SEARCH AND REFRESH */}

      <section className="teams-toolbar">
        <div className="teams-search">
          <Search size={19} />

          <input
            type="search"
            placeholder="Search cricket teams..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="teams-refresh-btn"
          onClick={() => loadTeams(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "spin" : ""}
          />

          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      {/* LOADING, ERROR AND TEAM LIST */}

      {loading ? (
        <div className="teams-message">
          <RefreshCw size={25} className="spin" />
          <p>Loading cricket teams...</p>
        </div>
      ) : error ? (
        <div className="teams-message">
          <AlertCircle size={25} />
          <p>{error}</p>

          <button
            type="button"
            onClick={() => loadTeams()}
          >
            Try Again
          </button>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="teams-message">
          <Shield size={30} />

          <p>
            {search
              ? "No teams match your search."
              : "No teams found in the current provider response."}
          </p>
        </div>
      ) : (
        <section className="teams-grid">
          {filteredTeams.map((team) => (
            <article
              className="team-card"
              key={team.id}
            >
              <div className="team-card-icon">
                <Shield size={30} />
              </div>

              <div className="team-card-info">
                <h2>{team.name}</h2>

                <p>
                  {team.matches}{" "}
                  {team.matches === 1
                    ? "fixture entry"
                    : "fixture entries"}
                </p>
              </div>

              <div className="team-card-stats">
                <span>
                  <Radio size={14} />
                  Live: {team.live}
                </span>

                <span>
                  <CalendarDays size={14} />
                  Upcoming: {team.upcoming}
                </span>

                <span>
                  <CheckCircle size={14} />
                  Completed: {team.completed}
                </span>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* INFORMATION NOTE */}

      <p className="teams-note">
        Team information and match counts are based on fixtures returned
        by the cricket data provider. This is not a complete global team
        directory. Counts may change as fixtures are updated.
      </p>
    </main>
  );
}

export default Teams;
