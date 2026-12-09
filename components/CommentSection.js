'use client';

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Globe2, Heart, MessageCircle, RefreshCw, X } from "lucide-react";
import Image from "next/image";
import { wsService } from "@/lib/websocket";
import { LoginDialog } from "@/components/client/AuthComponents";
import { useSearchParams } from "next/navigation";

const COMMENTS_PER_PAGE = 20;
const MAX_COMMENT_LENGTH = 500;
const INITIAL_VISIBLE_COMMENTS = 5;

const CONTENT_TYPE_PATHS = {
  article: "articles",
  news: "news",
  gadget: "gadgets",
  mobile: "mobiles",
  default: "mobiles",
};

const CommentSection = ({ slug, contentType = "default", user, pageUrl }) => {
  const resolvedPageUrl = pageUrl ||
    (typeof window !== "undefined" ? window.location.href : "") ||
    `https://www.devicedecode.com/${CONTENT_TYPE_PATHS[contentType] || "mobiles"}/${slug}`;
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [likeInProgress, setLikeInProgress] = useState(new Set());
  const [submitInProgress, setSubmitInProgress] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [expandedReplies, setExpandedReplies] = useState(new Set());
  const [replyingTo, setReplyingTo] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const observerRef = useRef(null);
  const lastCommentRef = useRef(null);
  const wsRef = useRef(null);
  const searchParams = useSearchParams();
  const highlightedCommentId = searchParams.get("comment");

  // LOGIC: Core fetch function
  const fetchComments = useCallback(
    async (pageNum = 1, replace = true) => {
      if (!slug) return;
      try {
        if (pageNum === 1) setLoading(true); else setLoadingMore(true);
        const response = await fetch(
          `/ClientApi/openapi/comments?slug=${encodeURIComponent(slug)}&contentType=${encodeURIComponent(contentType)}&sort=${sortBy}&page=${pageNum}&limit=${COMMENTS_PER_PAGE}`,
          { credentials: "include" }
        );
        const data = await response.json();
        if (data.success) {
          setComments((prev) => replace ? data.comments : [...prev, ...data.comments]);
          setHasMore(data.pagination?.hasMore ?? false);
          setPage(pageNum);
        }
      } catch (error) {
        setError("Failed to load comments.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [slug, contentType, sortBy]
  );

  // Allow unauthenticated users to type, but require login to post
  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!user) {
      setShowLoginDialog(true);
      return;
    }
    if (!newComment.trim() || submitInProgress) return;

    const content = newComment;
    const parentId = replyingTo;
    setSubmitInProgress(true);
    setNewComment("");

    try {
      const response = await fetch(`/ClientApi/openapi/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, contentType, content, parentId }),
        credentials: "include",
      });
      const data = await response.json();
      if (data.success) {
        setComments(prev => [data.comment, ...prev]);
        setReplyingTo(null);
        if (wsRef.current) {
          wsRef.current.send("new_comment", { comment: data.comment, slug, contentType });
        }
      }
    } catch (error) {
      setError("Failed to post comment.");
    } finally {
      setSubmitInProgress(false);
    }
  };
  // LOGIC: Handle manual refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchComments(1, true);
    setRefreshing(false);
  };

  // LOGIC: WebSocket Auto-Update Fix
// Inside CommentSection.jsx
useEffect(() => {
  if (!slug) return;
  
  const handleLiveComment = (payload) => {
    // Determine if this comment belongs to the current page
    const incomingSlug = payload.slug || (payload.comment && payload.comment.slug);
    
    if (incomingSlug === slug) {
      setComments((prev) => {
        // Prevent duplicates
        if (prev.some((c) => c._id === payload.comment._id)) return prev;
        
        const newCommentObj = {
          ...payload.comment,
          timeAgo: "Just now",
          likesCount: 0,
          isLiked: false
        };
        
        // Add to top if sorting by recent
        return sortBy === "recent" ? [newCommentObj, ...prev] : [...prev, newCommentObj];
      });
    }
  };

  const handleLiveLike = (payload) => {
    if (payload.slug === slug) {
      setComments((prev) => prev.map(c => 
        c._id === payload.commentId ? { ...c, likesCount: payload.likesCount } : c
      ));
    }
  };

  // Subscribe
  const unsubComment = wsService.subscribe("new_comment", handleLiveComment);
  const unsubLike = wsService.subscribe("comment_like", handleLiveLike);

  return () => {
    unsubComment();
    unsubLike();
  };
}, [slug, sortBy, contentType]);

  useEffect(() => { fetchComments(1, true); }, [fetchComments]);

  const handleUserAction = (action) => {
    if (!user) { setShowLoginDialog(true); return false; }
    return true;
  };

  const handleLikeComment = async (commentId) => {
    if (!handleUserAction("like") || likeInProgress.has(commentId)) return;
    setLikeInProgress((prev) => new Set(prev).add(commentId));

    // Optimistic Update
    setComments(prev => prev.map(c => c._id === commentId ? { ...c, isLiked: !c.isLiked, likesCount: c.isLiked ? c.likesCount - 1 : c.likesCount + 1 } : c));

    try {
      const response = await fetch(`/ClientApi/openapi/comments/${commentId}/like`, {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (data.success && wsRef.current) {
        wsRef.current.send("comment_like", { commentId, slug, likesCount: data.likesCount, userId: user._id });
      }
    } catch (error) {
        fetchComments(1, true); // Revert on fail
    } finally {
      setLikeInProgress((prev) => { const n = new Set(prev); n.delete(commentId); return n; });
    }
  };

  const organizeComments = () => {
    const topLevel = comments.filter(c => !c.parentId);
    const replies = comments.filter(c => c.parentId);
    return topLevel.map(tc => ({
      ...tc,
      replies: replies.filter(r => r.parentId.toString() === tc._id.toString())
    }));
  };

  const toggleReplies = (id) => {
    setExpandedReplies(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const getCommentUrl = (commentId) => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${window.location.pathname}#comment-${commentId}`;
    }
    return pageUrl ? `${pageUrl}#comment-${commentId}` : `#comment-${commentId}`;
  };

  const renderComment = (comment, isReply = false, index = 0, total = 0) => (
    <article
      key={comment._id}
      id={`comment-${comment._id}`}
      className={`py-3 border-b border-gray-100 last:border-b-0 ${isReply ? 'ml-4 sm:ml-8 pl-3 border-l-2 border-gray-200' : ''} ${
        highlightedCommentId === comment._id ? "bg-indigo-50 px-3" : ""
      }`}
      itemProp="comment"
      itemScope
      itemType="https://schema.org/Comment"
    >
      <meta itemProp="url" content={getCommentUrl(comment._id)} />
      <meta itemProp="datePublished" content={comment.createdAt ? new Date(comment.createdAt).toISOString() : new Date().toISOString()} />
      
      <div className="flex gap-2.5">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {comment.user?.avatar ? (
            <Image 
              src={comment.user.avatar} 
              alt={comment.user?.name || "User"} 
              width={36} 
              height={36} 
              className="rounded-full object-cover w-full h-full"
              unoptimized 
            />
          ) : (
            <span className="text-white text-sm font-bold">{comment.user?.name?.charAt(0)?.toUpperCase() || "?"}</span>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-sm font-semibold text-gray-900"
              itemProp="author"
              itemScope
              itemType="https://schema.org/Person"
            >
              <span itemProp="name">{comment.user?.name || "Anonymous"}</span>
              <meta itemProp="url" content={getCommentUrl(comment._id)} />
            </span>
            {comment.user?.country && (
              <span className="text-xs text-gray-500 flex items-center gap-1">
                <Globe2 size={12} className="text-gray-400" aria-hidden="true" />
                {comment.user.country}
              </span>
            )}
          </div>
          
          <p
            className="text-sm text-gray-700 leading-relaxed break-words whitespace-pre-wrap"
            itemProp="text"
          >
            {comment.content || " "}
          </p>
          
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
            <time dateTime={comment.createdAt ? new Date(comment.createdAt).toISOString() : ""}>{comment.timeAgo}</time>
            
            <button 
              onClick={() => handleLikeComment(comment._id)} 
              className={`flex items-center gap-1 font-medium transition-colors ${
                comment.isLiked ? "text-red-500" : "text-gray-500 hover:text-red-500"
              }`}
              aria-pressed={comment.isLiked}
            >
              <Heart size={14} className={comment.isLiked ? "fill-red-500" : ""} /> 
              {comment.likesCount > 0 && comment.likesCount}
            </button>
            
            {!isReply && (
              <button 
                onClick={() => { 
                  if(handleUserAction("reply")) { 
                    setReplyingTo(comment._id);
                  } 
                }} 
                className="font-medium text-gray-500 hover:text-indigo-600 transition-colors"
              >
                Reply
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );

  const organized = organizeComments();
  const visible = showAllComments ? organized : organized.slice(0, INITIAL_VISIBLE_COMMENTS);

  return (
    <section className="bg-white py-3 sm:py-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <MessageCircle className="w-5 h-5" /> 
          <span>Discussion</span>
          <span className="text-sm font-normal text-gray-500">({comments.length})</span>
        </h2>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh} 
            disabled={refreshing}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh comments"
          >
            <RefreshCw className={`w-4 h-4 text-gray-600 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)} 
            className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white hover:border-gray-400"
          >
            <option value="recent">Recent</option>
            <option value="likes">Popular</option>
          </select>
        </div>
      </div>

      {/* Comment Form */}
      <form onSubmit={handleSubmitComment} className="mb-4">
        <div className="flex gap-2.5">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center flex-shrink-0 overflow-hidden">
            {user?.avatar ? (
              <Image 
                src={user.avatar} 
                width={40} 
                height={40} 
                className="rounded-full h-10 w-10 object-cover"
                alt={user?.name || "Your avatar"} 
                unoptimized 
              />
            ) : (
              <span className="text-white text-sm font-bold">{user?.name?.charAt(0)?.toUpperCase() || "?"}</span>
            )}
          </div>
          
          <div className="flex-1">
            {replyingTo && (
              <div className="mb-2 flex items-center gap-2 bg-indigo-50 px-3 py-2 rounded-lg border border-indigo-200">
                <span className="text-sm text-indigo-700 font-medium">
                  Replying to {comments.find(c => c._id === replyingTo)?.user?.name || "user"}
                </span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="ml-auto p-1 hover:bg-indigo-100 rounded transition-colors"
                  title="Cancel reply"
                >
                  <X size={16} className="text-indigo-600" />
                </button>
              </div>
            )}
            
            <textarea 
              value={newComment}
              onChange={(e) => setNewComment(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
              placeholder={user ? "Share your thoughts..." : "Login to comment..."}
              className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none"
              rows={3}
            />
            
            <div className="flex justify-between items-center mt-2">
              <span className="text-xs text-gray-500">{newComment.length}/{MAX_COMMENT_LENGTH}</span>
              <button 
                type="submit"
                disabled={!newComment.trim() || submitInProgress}
                className="px-5 py-2 bg-indigo-600 text-white rounded-lg font-medium text-sm hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitInProgress ? "Posting..." : "Post"}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Comments List - Wrapped in DiscussionForumPosting for proper Schema.org nesting */}
      <div
        className="divide-y divide-gray-100"
        itemScope
        itemType="https://schema.org/DiscussionForumPosting"
      >
        <meta itemProp="headline" content="Discussion" />
        <meta itemProp="url" content={resolvedPageUrl} />
        <meta itemProp="datePublished" content={comments?.[0]?.createdAt ? new Date(comments[0].createdAt).toISOString() : new Date().toISOString()} />
        <meta itemProp="text" content="User discussion and comments" />
        <span itemProp="author" itemScope itemType="https://schema.org/Organization" className="hidden">
          <meta itemProp="name" content="DeviceDecode" />
          <meta itemProp="url" content="https://www.devicedecode.com" />
        </span>
        {loading ? (
          <div className="py-5 text-center text-sm text-gray-500">Loading discussion...</div>
        ) : comments.length === 0 ? (
          <div className="py-5 text-center text-sm text-gray-500">No comments yet. Be the first to share!</div>
        ) : (
          <div>
            {organizeComments()
              .slice(0, showAllComments ? undefined : INITIAL_VISIBLE_COMMENTS)
              .map((comment, index, arr) => (
                <div key={comment._id}>
                  {renderComment(comment, false, index, arr.length)}

                  {comment.replies?.length > 0 && (
                    <div className="ml-8 border-l-2 border-gray-200">
                      <button
                        onClick={() => toggleReplies(comment._id)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 mt-2 mb-2 transition-colors"
                      >
                        {expandedReplies.has(comment._id)
                          ? "Hide replies"
                          : `View ${comment.replies.length} ${comment.replies.length === 1 ? 'reply' : 'replies'}`
                        }
                      </button>
                      {expandedReplies.has(comment._id) && (
                        <div className="space-y-0">
                          {comment.replies.map(reply => renderComment(reply, true))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Load More */}
      {organizeComments().length > INITIAL_VISIBLE_COMMENTS && (
        <button 
          onClick={() => setShowAllComments(!showAllComments)} 
          className="w-full mt-6 py-3 px-4 text-indigo-600 font-semibold hover:bg-indigo-50 rounded-lg transition-colors border border-indigo-200"
        >
          {showAllComments ? "Show less" : `View all ${organizeComments().length} comments`}
        </button>
      )}

      <LoginDialog isOpen={showLoginDialog} onClose={() => setShowLoginDialog(false)} />
    </section>
  );
};

export default CommentSection;
