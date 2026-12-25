
import { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  RefreshCw,
  Radio,
  AlertCircle,
  Bot,
  Clock,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import { getAICommentary } from "../services/aiService";
import "./Commentary.css";

const DEMO_MATCH_ID = "6b2a3deaaa77c9bb11101212";

function extractCommentary(response) {
  let data =
    response?.data?.data ??
    response?.data ??
    response;

  if (!data) return [];

  if (typeof data === "string") {
    return [{ id: "commentary-1", text: data }];
  }

  if (Array.isArray(data)) {
    return data
      .map((item, index) => ({
        id: item.id || item._id || `commentary-${index}`,
        text:
          typeof item === "string"
            ? item
            : item.commentary ||
              item.content ||
              item.message ||
              item.text ||
              "",
        time: item.time || item.createdAt || item.timestamp,
      }))
      .filter((item) => item.text);
  }

  const entries =
    data.commentaries ||
    data.comments ||
    data.entries ||
    data.history;

  if (Array.isArray(entries)) {
    return extractCommentary(entries);
  }

  const text =
    data.commentary ||
    data.summary ||
    data.content ||
    data.message ||
    data.text;

  return text
    ? [
        {
          id: data.id || data._id || "commentary-1",
          text,
          time: data.createdAt || data.timestamp,
        },
      ]
    : [];
}

function formatTime(value) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function Commentary() {
  const [commentary, setCommentary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadCommentary = useCallback(async () => {
    try {
      setError("");

      const response = await getAICommentary(DEMO_MATCH_ID);

      const entries = extractCommentary(response);

      setCommentary(entries);
    } catch (err) {
      console.error("Commentary loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load AI commentary."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load commentary after the component mounts
  useEffect(() => {
    const initialTimer = setTimeout(() => {
      loadCommentary();
    }, 0);

    return () => {
      clearTimeout(initialTimer);
    };
  }, [loadCommentary]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadCommentary();
  };

  return (
    <main className="commentary-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <MessageSquare size={30} />
        </div>

        <h1>AI Cricket Commentary</h1>

        <p>
          Understand match moments with AI-generated cricket
          analysis and insights.
        </p>
      </section>

      <section className="commentary-match-banner">
        <div className="commentary-live-icon">
          <Radio size={24} />
        </div>

        <div>
          <span>DEMO MATCH CENTRE</span>
          <h2>India vs Australia</h2>
          <p>AI commentary demonstration</p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "spin" : ""}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      <section className="commentary-content">
        <div className="commentary-section-heading">
          <Bot size={23} />
          <h2>AI Match Analysis</h2>
        </div>

        {loading ? (
          <div className="commentary-loading">
            <RefreshCw size={27} className="spin" />
            <p>Loading AI commentary...</p>
          </div>
        ) : error ? (
          <div className="commentary-error">
            <AlertCircle size={22} />
            <p>{error}</p>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              Try Again
            </button>
          </div>
        ) : commentary.length > 0 ? (
          <div className="commentary-list">
            {commentary.map((entry) => (
              <article
                className="commentary-result"
                key={entry.id}
              >
                <div className="commentary-entry-heading">
                  <Bot size={19} />
                  <span>AI Commentary</span>

                  {entry.time && (
                    <span className="commentary-time">
                      <Clock size={14} />
                      {formatTime(entry.time)}
                    </span>
                  )}
                </div>

                <ReactMarkdown>
                  {entry.text}
                </ReactMarkdown>
              </article>
            ))}
          </div>
        ) : (
          <div className="commentary-empty">
            <MessageSquare size={36} />
            <h3>Commentary Unavailable</h3>
            <p>
              The AI service did not return commentary for
              this match.
            </p>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              Try Again
            </button>
          </div>
        )}
      </section>

      <p className="commentary-disclaimer">
        This page currently uses the demo match AI commentary
        service. It does not represent verified live,
        ball-by-ball commentary for real-world fixtures.
      </p>
    </main>
  );
}

export default Commentary;
