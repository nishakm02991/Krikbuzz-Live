
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Brain,
  RefreshCw,
  Trophy,
  Target,
  AlertCircle,
  CalendarDays,
  Sparkles,
  Radio,
  CheckCircle,
} from "lucide-react";

import { getCricketMatches } from "../services/cricketService";
import { getAIPrediction } from "../services/aiPredictionService";
import "./AIPredictions.css";

function getTeamName(team) {
  if (typeof team === "string") return team;

  return (
    team?.name ||
    team?.short_name ||
    team?.team_name ||
    "Unknown Team"
  );
}

function getMatchId(match) {
  return match?.id || match?._id || match?.match_id || "";
}

function extractMatches(response) {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.matches)) return payload.matches;
  if (Array.isArray(payload?.data)) return payload.data;

  return [
    ...(Array.isArray(payload?.live) ? payload.live : []),
    ...(Array.isArray(payload?.upcoming) ? payload.upcoming : []),
    ...(Array.isArray(payload?.completed) ? payload.completed : []),
  ];
}

function removeDuplicateMatches(matches) {
  const unique = new Map();

  matches.forEach((match) => {
    const id = getMatchId(match);
    if (!id) return;

    const key = String(id);

    if (!unique.has(key)) {
      unique.set(key, match);
    }
  });

  return Array.from(unique.values());
}

function getMatchStatus(status) {
  const value = String(status || "").toLowerCase();

  if (["live", "in_progress", "in progress", "ongoing"].includes(value)) {
    return "Live";
  }

  if (["completed", "finished", "result", "ended"].includes(value)) {
    return "Completed";
  }

  return "Upcoming";
}

function formatLabel(value) {
  return String(value)
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

function PredictionValue({ value }) {
  if (value === null || value === undefined || value === "") {
    return <p>Not available.</p>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p>No details available.</p>;
    }

    return (
      <ul>
        {value.map((item, index) => (
          <li key={index}>
            {typeof item === "object"
              ? JSON.stringify(item, null, 2)
              : String(item)}
          </li>
        ))}
      </ul>
    );
  }

  if (typeof value === "object") {
    return <pre>{JSON.stringify(value, null, 2)}</pre>;
  }

  return <p>{String(value)}</p>;
}

function getPredictionEntries(prediction) {
  if (
    prediction === null ||
    prediction === undefined ||
    prediction === ""
  ) {
    return [];
  }

  if (typeof prediction !== "object") {
    return [["AI Prediction", prediction]];
  }

  if (Array.isArray(prediction)) {
    return [["Prediction Details", prediction]];
  }

  return Object.entries(prediction).filter(
    ([, value]) =>
      value !== null &&
      value !== undefined &&
      value !== ""
  );
}

function AIPredictions() {
  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState("");

  const loadMatches = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await getCricketMatches();
      const data = removeDuplicateMatches(extractMatches(response));

      setMatches(data);

      setSelectedMatch((current) => {
        const exists = data.some(
          (match) => String(getMatchId(match)) === String(current)
        );

        return exists ? current : String(getMatchId(data[0]) || "");
      });

      setPrediction(null);
    } catch (err) {
      console.error("Match loading error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load cricket matches. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial match loading
  useEffect(() => {
    const timer = setTimeout(() => {
      loadMatches();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadMatches]);

  const selectedMatchData = useMemo(
    () =>
      matches.find(
        (match) => String(getMatchId(match)) === String(selectedMatch)
      ),
    [matches, selectedMatch]
  );

  const generatePrediction = async () => {
    if (!selectedMatch) {
      setError("Please select a cricket match.");
      return;
    }

    try {
      setPredicting(true);
      setPrediction(null);
      setError("");

      const response = await getAIPrediction(selectedMatch);

      const result =
        response?.data?.prediction ??
        response?.prediction ??
        response?.data ??
        response;

      if (
        result === null ||
        result === undefined ||
        result === ""
      ) {
        setError(
          "The AI service did not return a prediction for this match."
        );
        return;
      }

      setPrediction(result);
    } catch (err) {
      console.error("AI prediction error:", err);

      setError(
        err.response?.data?.message ||
        "AI prediction is not available for this match yet."
      );
    } finally {
      setPredicting(false);
    }
  };

  const predictionEntries = getPredictionEntries(prediction);

  return (
    <main className="ai-predictions-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <Brain size={30} />
        </div>

        <h1>AI Match Predictions</h1>

        <p>
          Explore match insights and AI-powered cricket predictions.
        </p>
      </section>

      <section className="prediction-intro">
        <Sparkles size={28} />

        <div>
          <h2>Smart Cricket Analysis</h2>

          <p>
            Select a match to request its available AI prediction.
            Predictions depend on actual match data and backend analysis.
          </p>
        </div>
      </section>

      <section className="prediction-overview">
        <div className="prediction-overview-card">
          <Trophy size={23} />
          <div>
            <h3>{matches.length}</h3>
            <p>Available Matches</p>
          </div>
        </div>

        <div className="prediction-overview-card">
          <Radio size={23} />
          <div>
            <h3>
              {matches.filter(
                (match) => getMatchStatus(match.status) === "Live"
              ).length}
            </h3>
            <p>Live Matches</p>
          </div>
        </div>

        <div className="prediction-overview-card">
          <CheckCircle size={23} />
          <div>
            <h3>{prediction ? "1" : "0"}</h3>
            <p>Generated Prediction</p>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="prediction-message">
          <RefreshCw size={25} className="spin" />
          <p>Loading cricket matches...</p>
        </div>
      ) : (
        <>
          <section className="prediction-selector">
            <label htmlFor="prediction-match">
              Select Cricket Match
            </label>

            <select
              id="prediction-match"
              value={selectedMatch}
              onChange={(event) => {
                setSelectedMatch(event.target.value);
                setPrediction(null);
                setError("");
              }}
              disabled={matches.length === 0 || predicting}
            >
              {matches.length === 0 && (
                <option value="">No matches available</option>
              )}

              {matches.map((match) => (
                <option
                  key={getMatchId(match)}
                  value={String(getMatchId(match))}
                >
                  {getTeamName(match.home)} vs {getTeamName(match.away)}
                  {" - "}
                  {getMatchStatus(match.status)}
                </option>
              ))}
            </select>

            <div className="prediction-actions">
              <button
                type="button"
                onClick={generatePrediction}
                disabled={!selectedMatch || predicting}
              >
                {predicting ? (
                  <RefreshCw size={18} className="spin" />
                ) : (
                  <Brain size={18} />
                )}

                {predicting ? "Analyzing..." : "Generate Prediction"}
              </button>

              <button
                type="button"
                onClick={() => loadMatches(true)}
                disabled={refreshing || predicting}
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "spin" : ""}
                />
                Refresh Matches
              </button>
            </div>
          </section>

          {selectedMatchData && (
            <section className="prediction-match-card">
              <div>
                <CalendarDays size={19} />

                <span>
                  {selectedMatchData.kickoff_utc
                    ? new Date(
                        selectedMatchData.kickoff_utc
                      ).toLocaleString()
                    : "Match date unavailable"}
                </span>
              </div>

              <h2>
                {getTeamName(selectedMatchData.home)}
                <span> VS </span>
                {getTeamName(selectedMatchData.away)}
              </h2>

              <p>
                {selectedMatchData.league?.name ||
                  selectedMatchData.competition?.name ||
                  selectedMatchData.match_type ||
                  "Cricket Match"}
              </p>

              <span className="prediction-match-status">
                {getMatchStatus(selectedMatchData.status)}
              </span>
            </section>
          )}
        </>
      )}

      {error && (
        <div className="prediction-message prediction-error">
          <AlertCircle size={23} />
          <p>{error}</p>
        </div>
      )}

      {predicting && (
        <div className="prediction-message">
          <RefreshCw size={25} className="spin" />
          <p>AI is analyzing available match information...</p>
        </div>
      )}

      {prediction && !predicting && (
        <section className="prediction-result">
          <div className="prediction-result-heading">
            <Trophy size={25} />
            <h2>AI Prediction Result</h2>
          </div>

          <div className="prediction-result-content">
            {predictionEntries.map(([key, value]) => (
              <article key={key}>
                <h3>{formatLabel(key)}</h3>
                <PredictionValue value={value} />
              </article>
            ))}
          </div>
        </section>
      )}

      {!loading && matches.length === 0 && !error && (
        <div className="prediction-message">
          <Target size={27} />
          <p>No cricket matches are currently available.</p>
        </div>
      )}

      <p className="prediction-disclaimer">
        AI predictions are estimates, not guaranteed match results.
        Do not treat confidence estimates as guaranteed outcomes.
      </p>
    </main>
  );
}

export default AIPredictions;
