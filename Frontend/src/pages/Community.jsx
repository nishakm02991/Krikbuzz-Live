
import { useCallback, useEffect, useState } from "react";
import {
  MessageCircle,
  Heart,
  Send,
  RefreshCw,
  Users,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
  getCommunityPosts,
  createCommunityPost,
  toggleCommunityLike,
  addCommunityComment,
} from "../services/communityService";

import "./Community.css";

function extractPosts(response) {
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.posts)) return payload.posts;

  return [];
}

function getPostId(post) {
  return post?._id || post?.id || "";
}

function getUserName(value) {
  if (typeof value === "object" && value !== null) {
    return value.name || value.username || "Cricket Fan";
  }

  return "Cricket Fan";
}

function getUserId(value) {
  if (typeof value === "object" && value !== null) {
    return value._id || value.id || "";
  }

  return value || "";
}

function Community() {
  const { user } = useAuth();

  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [commentInputs, setCommentInputs] = useState({});
  const [likingPosts, setLikingPosts] = useState({});
  const [commentingPosts, setCommentingPosts] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const currentUserId = user?._id || user?.id;

  const loadPosts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await getCommunityPosts();
      const postData = extractPosts(response);

      setPosts(postData);
    } catch (err) {
      console.error("Community loading error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load community posts. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial loading and automatic refresh every 60 seconds
  useEffect(() => {
    const initialTimer = setTimeout(() => {
      loadPosts();
    }, 0);

    const interval = setInterval(() => {
      loadPosts(true);
    }, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [loadPosts]);

  const handleCreatePost = async (event) => {
    event.preventDefault();

    const postContent = content.trim();

    if (!postContent || posting) return;

    if (!user) {
      setError("Please login to publish a community post.");
      return;
    }

    try {
      setPosting(true);
      setError("");

      await createCommunityPost(postContent);

      setContent("");
      await loadPosts(true);
    } catch (err) {
      console.error("Post creation error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to publish your post. Please try again."
      );
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId) => {
    if (!user) {
      setError("Please login to like a post.");
      return;
    }

    if (likingPosts[postId]) return;

    try {
      setError("");

      setLikingPosts((previous) => ({
        ...previous,
        [postId]: true,
      }));

      await toggleCommunityLike(postId);
      await loadPosts(true);
    } catch (err) {
      console.error("Like update error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to update like. Please try again."
      );
    } finally {
      setLikingPosts((previous) => ({
        ...previous,
        [postId]: false,
      }));
    }
  };

  const handleComment = async (event, postId) => {
    event.preventDefault();

    const commentText = commentInputs[postId]?.trim();

    if (!commentText || commentingPosts[postId]) return;

    if (!user) {
      setError("Please login to comment.");
      return;
    }

    try {
      setError("");

      setCommentingPosts((previous) => ({
        ...previous,
        [postId]: true,
      }));

      await addCommunityComment(postId, commentText);

      setCommentInputs((previous) => ({
        ...previous,
        [postId]: "",
      }));

      await loadPosts(true);
    } catch (err) {
      console.error("Comment creation error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to add comment. Please try again."
      );
    } finally {
      setCommentingPosts((previous) => ({
        ...previous,
        [postId]: false,
      }));
    }
  };

  const hasLiked = (post) => {
    if (!currentUserId || !Array.isArray(post.likes)) {
      return false;
    }

    return post.likes.some((like) => {
      return String(getUserId(like)) === String(currentUserId);
    });
  };

  const formatDate = (date) => {
    if (!date) return "Recently";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Recently";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <main className="community-page">
      <section className="page-heading">
        <div className="page-heading-icon">
          <Users size={30} />
        </div>

        <h1>Fan Community</h1>

        <p>
          Connect with cricket fans, share your opinions
          and discuss every exciting moment.
        </p>
      </section>

      {error && (
        <div className="community-error">
          <AlertCircle size={19} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="community-create">
        <div className="community-create-heading">
          <MessageSquare size={22} />
          <h2>Share Your Thoughts</h2>
        </div>

        <form onSubmit={handleCreatePost}>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder={
              user
                ? "What's happening in the cricket world?"
                : "Login to share your thoughts..."
            }
            maxLength={2000}
            rows={4}
            disabled={!user || posting}
          />

          <div className="community-create-footer">
            <span>{content.length}/2000 characters</span>

            <button
              type="submit"
              disabled={!user || posting || !content.trim()}
            >
              {posting ? (
                <RefreshCw size={17} className="spin" />
              ) : (
                <Send size={17} />
              )}

              {posting ? "Publishing..." : "Publish Post"}
            </button>
          </div>
        </form>

        {!user && (
          <p className="community-login-note">
            Please login to create posts, like and comment.
          </p>
        )}
      </section>

      <section className="community-feed">
        <div className="community-feed-heading">
          <div>
            <h2>Community Feed</h2>
            <p>Latest discussions from cricket fans</p>
          </div>

          <button
            type="button"
            onClick={() => loadPosts(true)}
            disabled={loading || refreshing}
            aria-label="Refresh posts"
          >
            <RefreshCw
              size={18}
              className={refreshing ? "spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="community-loading">
            <RefreshCw size={28} className="spin" />
            <p>Loading community posts...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="community-empty">
            <MessageCircle size={42} />
            <h3>No Posts Yet</h3>
            <p>
              Be the first to start a cricket discussion!
            </p>
          </div>
        ) : (
          <div className="community-post-list">
            {posts.map((post) => {
              const postId = getPostId(post);
              const authorName = getUserName(post.user);
              const liked = hasLiked(post);
              const likesCount = Array.isArray(post.likes)
                ? post.likes.length
                : 0;

              const postComments = Array.isArray(post.comments)
                ? post.comments
                : [];

              return (
                <article
                  className="community-post"
                  key={postId}
                >
                  <div className="community-post-header">
                    <div className="community-avatar">
                      {authorName.charAt(0).toUpperCase()}
                    </div>

                    <div className="community-post-author">
                      <strong>{authorName}</strong>
                      <span>{formatDate(post.createdAt)}</span>
                    </div>
                  </div>

                  <p className="community-post-content">
                    {post.content}
                  </p>

                  <div className="community-post-actions">
                    <button
                      type="button"
                      className={liked ? "liked" : ""}
                      onClick={() => handleLike(postId)}
                      disabled={!user || likingPosts[postId]}
                    >
                      {likingPosts[postId] ? (
                        <RefreshCw size={18} className="spin" />
                      ) : (
                        <Heart
                          size={18}
                          fill={liked ? "currentColor" : "none"}
                        />
                      )}

                      {likesCount} Likes
                    </button>

                    <span>
                      <MessageCircle size={18} />
                      {postComments.length} Comments
                    </span>
                  </div>

                  <div className="community-comments">
                    {postComments.map((comment, index) => (
                      <div
                        className="community-comment"
                        key={comment._id || `${postId}-comment-${index}`}
                      >
                        <strong>
                          {getUserName(comment.user)}
                        </strong>

                        <p>{comment.text}</p>
                      </div>
                    ))}

                    <form
                      onSubmit={(event) =>
                        handleComment(event, postId)
                      }
                      className="community-comment-form"
                    >
                      <input
                        type="text"
                        placeholder={
                          user
                            ? "Write a comment..."
                            : "Login to comment..."
                        }
                        value={commentInputs[postId] || ""}
                        onChange={(event) =>
                          setCommentInputs((previous) => ({
                            ...previous,
                            [postId]: event.target.value,
                          }))
                        }
                        maxLength={1000}
                        disabled={!user || commentingPosts[postId]}
                      />

                      <button
                        type="submit"
                        disabled={
                          !user ||
                          commentingPosts[postId] ||
                          !commentInputs[postId]?.trim()
                        }
                        aria-label="Send comment"
                      >
                        {commentingPosts[postId] ? (
                          <RefreshCw size={17} className="spin" />
                        ) : (
                          <Send size={17} />
                        )}
                      </button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Community;
