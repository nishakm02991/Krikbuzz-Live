
import { useState } from "react";
import {
  Save,
  Search,
  Plus,
  Trash2,
  Radio,
  Video,
  MessageSquare,
  PlayCircle,
} from "lucide-react";

import {
  getMatchMedia,
  updateMatchMedia,
} from "../services/matchMediaService";

import "./OfficialMediaManager.css";

const EMPTY_MEDIA = {
  matchId: "",
  homeTeam: "",
  awayTeam: "",
  liveStream: {
    videoUrl: "",
    sourceName: "",
  },
  commentary: {
    commentaryUrl: "",
    sourceName: "",
  },
  highlights: [],
};

function OfficialMediaManager() {
  const [matchId, setMatchId] = useState("");
  const [media, setMedia] = useState(EMPTY_MEDIA);
  const [highlightTitle, setHighlightTitle] = useState("");
  const [highlightUrl, setHighlightUrl] = useState("");
  const [highlightSource, setHighlightSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadMedia = async () => {
    if (!matchId.trim()) {
      setError("Please enter a match ID.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await getMatchMedia(matchId.trim());

      if (!response.success) {
        throw new Error(response.message || "Unable to load media.");
      }

      const data = response.data || {};

      setMedia({
        ...EMPTY_MEDIA,
        ...data,
        liveStream: {
          ...EMPTY_MEDIA.liveStream,
          ...(data.liveStream || {}),
        },
        commentary: {
          ...EMPTY_MEDIA.commentary,
          ...(data.commentary || {}),
        },
        highlights: data.highlights || [],
      });

      setMessage("Match media loaded successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load match media."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateLiveStream = (field, value) => {
    setMedia((previous) => ({
      ...previous,
      liveStream: {
        ...previous.liveStream,
        [field]: value,
      },
    }));
  };

  const updateCommentary = (field, value) => {
    setMedia((previous) => ({
      ...previous,
      commentary: {
        ...previous.commentary,
        [field]: value,
      },
    }));
  };

  const addHighlight = () => {
    if (
      !highlightTitle.trim() ||
      !highlightUrl.trim() ||
      !highlightSource.trim()
    ) {
      setError("Enter highlight title, YouTube URL and source name.");
      return;
    }

    if (media.highlights.length >= 20) {
      setError("Maximum 20 highlights are allowed.");
      return;
    }

    setMedia((previous) => ({
      ...previous,
      highlights: [
        ...previous.highlights,
        {
          title: highlightTitle.trim(),
          videoUrl: highlightUrl.trim(),
          sourceName: highlightSource.trim(),
        },
      ],
    }));

    setHighlightTitle("");
    setHighlightUrl("");
    setHighlightSource("");
    setError("");
  };

  const removeHighlight = (index) => {
    setMedia((previous) => ({
      ...previous,
      highlights: previous.highlights.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  };

  const saveMedia = async () => {
    if (!matchId.trim()) {
      setError("Please enter a match ID.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        homeTeam: media.homeTeam,
        awayTeam: media.awayTeam,
        liveStream: media.liveStream,
        commentary: media.commentary,
        highlights: media.highlights.map((item) => ({
          title: item.title,
          videoUrl: item.videoUrl,
          sourceName: item.sourceName,
          ...(item.publishedAt
            ? { publishedAt: item.publishedAt }
            : {}),
        })),
      };

      const response = await updateMatchMedia(
        matchId.trim(),
        payload
      );

      if (!response.success) {
        throw new Error(response.message || "Unable to save media.");
      }

      setMedia((previous) => ({
        ...previous,
        ...(response.data || {}),
      }));

      setMessage("Official match media saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to save match media."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="official-media-manager">
      <div className="omm-heading">
        <div>
          <span className="omm-eyebrow">ADMIN CONTROL</span>
          <h2>Official Media Management</h2>
          <p>
            Manage authorized live streams, commentary sources
            and match highlights.
          </p>
        </div>

        <div className="omm-heading-icon">
          <Radio size={25} />
        </div>
      </div>

      <div className="omm-match-search">
        <label>External Match ID</label>

        <div className="omm-search-row">
          <input
            value={matchId}
            onChange={(event) => setMatchId(event.target.value)}
            placeholder="Enter BigBalls API match ID"
          />

          <button
            type="button"
            onClick={loadMedia}
            disabled={loading}
          >
            <Search size={17} />
            {loading ? "Loading..." : "Load Match"}
          </button>
        </div>
      </div>

      <div className="omm-fields">
        <div className="omm-section-title">
          <Video size={19} />
          <h3>Match Information</h3>
        </div>

        <div className="omm-two-columns">
          <div className="omm-field">
            <label>Home Team</label>
            <input
              value={media.homeTeam}
              onChange={(event) =>
                setMedia((previous) => ({
                  ...previous,
                  homeTeam: event.target.value,
                }))
              }
              placeholder="Home team name"
            />
          </div>

          <div className="omm-field">
            <label>Away Team</label>
            <input
              value={media.awayTeam}
              onChange={(event) =>
                setMedia((previous) => ({
                  ...previous,
                  awayTeam: event.target.value,
                }))
              }
              placeholder="Away team name"
            />
          </div>
        </div>

        <div className="omm-divider" />

        <div className="omm-section-title">
          <Radio size={19} />
          <h3>Official Live Stream</h3>
        </div>

        <div className="omm-field">
          <label>YouTube Live / Video URL</label>
          <input
            value={media.liveStream.videoUrl}
            onChange={(event) =>
              updateLiveStream("videoUrl", event.target.value)
            }
            placeholder="https://www.youtube.com/watch?v=..."
          />
        </div>

        <div className="omm-field">
          <label>Official Source Name</label>
          <input
            value={media.liveStream.sourceName}
            onChange={(event) =>
              updateLiveStream("sourceName", event.target.value)
            }
            placeholder="Official broadcaster name"
          />
        </div>

        <div className="omm-divider" />

        <div className="omm-section-title">
          <MessageSquare size={19} />
          <h3>Commentary Source</h3>
        </div>

        <div className="omm-field">
          <label>Official Commentary URL</label>
          <input
            value={media.commentary.commentaryUrl}
            onChange={(event) =>
              updateCommentary("commentaryUrl", event.target.value)
            }
            placeholder="https://official-source.com/commentary"
          />
        </div>

        <div className="omm-field">
          <label>Commentary Source Name</label>
          <input
            value={media.commentary.sourceName}
            onChange={(event) =>
              updateCommentary("sourceName", event.target.value)
            }
            placeholder="Official commentary provider"
          />
        </div>

        <div className="omm-divider" />

        <div className="omm-section-title">
          <PlayCircle size={19} />
          <h3>Official Match Highlights</h3>
        </div>

        <div className="omm-highlight-form">
          <div className="omm-field">
            <label>Highlight Title</label>
            <input
              value={highlightTitle}
              onChange={(event) => setHighlightTitle(event.target.value)}
              placeholder="Match highlights"
            />
          </div>

          <div className="omm-field">
            <label>YouTube Video URL</label>
            <input
              value={highlightUrl}
              onChange={(event) => setHighlightUrl(event.target.value)}
              placeholder="https://youtu.be/..."
            />
          </div>

          <div className="omm-field">
            <label>Official Source Name</label>
            <input
              value={highlightSource}
              onChange={(event) => setHighlightSource(event.target.value)}
              placeholder="Official source"
            />
          </div>

          <button
            type="button"
            className="omm-add-button"
            onClick={addHighlight}
          >
            <Plus size={17} />
            Add Highlight
          </button>
        </div>

        {media.highlights.length > 0 && (
          <div className="omm-highlight-list">
            {media.highlights.map((item, index) => (
              <div className="omm-highlight-item" key={index}>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.sourceName}</span>
                </div>

                <button
                  type="button"
                  onClick={() => removeHighlight(index)}
                  aria-label="Remove highlight"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="omm-notice">
          Only authorized, publicly embeddable official video sources
          should be added. A URL alone does not guarantee that a
          broadcaster permits embedding.
        </div>

        {error && (
          <div className="omm-message omm-error">{error}</div>
        )}

        {message && (
          <div className="omm-message omm-success">{message}</div>
        )}

        <button
          type="button"
          className="omm-save-button"
          onClick={saveMedia}
          disabled={saving}
        >
          <Save size={18} />
          {saving ? "Saving..." : "Save Official Media"}
        </button>
      </div>
    </section>
  );
}

export default OfficialMediaManager;
