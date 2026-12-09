import React, { useState, useEffect, useCallback, useRef } from "react";
import { Star, ChevronDown, ChevronUp } from "lucide-react";
import toast from "react-hot-toast";
import Image from "next/image";
import { LoginDialog } from "@/components/client/AuthComponents";
import WriteReviewDialog from './WriteReviewDialog';

const ASPECT_GROUPS = {
  performance: {
    title: "Performance",
    aspects: ["processor", "gaming", "multitasking", "appLoading"],
    description: {
      processor: "Processing Power",
      gaming: "Gaming Experience",
      multitasking: "Multitasking Capability",
      appLoading: "App Loading Speed",
    },
  },
  display: {
    title: "Display",
    aspects: ["displayQuality", "brightness", "colorAccuracy", "viewingAngles"],
    description: {
      displayQuality: "Overall Display Quality",
      brightness: "Screen Brightness",
      colorAccuracy: "Color Accuracy",
      viewingAngles: "Viewing Angles",
    },
  },
  camera: {
    title: "Camera",
    aspects: ["mainCamera", "lowLight", "selfieCamera", "videoQuality"],
    description: {
      mainCamera: "Main Camera Quality",
      lowLight: "Low Light Performance",
      selfieCamera: "Selfie Camera",
      videoQuality: "Video Recording",
    },
  },
  battery: {
    title: "Battery",
    aspects: ["batteryLife", "chargingSpeed", "batteryDrain"],
    description: {
      batteryLife: "Overall Battery Life",
      chargingSpeed: "Charging Speed",
      batteryDrain: "Battery Drain Rate",
    },
  },
  build: {
    title: "Build Quality",
    aspects: ["buildQuality", "design", "durability"],
    description: {
      buildQuality: "Build Materials & Quality",
      design: "Design & Aesthetics",
      durability: "Overall Durability",
    },
  },
  software: {
    title: "Software",
    aspects: ["userInterface", "smoothness", "updates"],
    description: {
      userInterface: "User Interface",
      smoothness: "System Smoothness",
      updates: "Software Updates",
    },
  },
};

const ReviewSection = ({ mobileSlug, user, expectedReleaseDate }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [averageRatings, setAverageRatings] = useState(null);
  const [expandedReview, setExpandedReview] = useState(null);
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [visibleReviews, setVisibleReviews] = useState(2);
  const [loadError, setLoadError] = useState(false);
  const requestRef = useRef(null);

  const loadMoreReviews = () => {
    setVisibleReviews(prev => prev + 2);
  };

  const fetchReviews = useCallback(async () => {
    if (!mobileSlug) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12000);
    try {
      setLoading(true);
      setLoadError(false);
      const response = await fetch(
        `/ClientApi/openapi/reviews?mobileSlug=${encodeURIComponent(mobileSlug)}`,
        { signal: controller.signal }
      );
      const data = await response.json();

      if (!response.ok || !data.success || !Array.isArray(data.reviews)) {
        throw new Error(data.message || `Reviews request failed (${response.status})`);
      }
      if (controller.signal.aborted) return;
      setReviews(data.reviews);
      setAverageRatings(data.averageRatings);
      setVisibleReviews(2);
    } catch (error) {
      if (requestRef.current === controller && (!controller.signal.aborted || timedOut)) {
        console.error('Error fetching reviews:', error);
        setLoadError(true);
      }
    } finally {
      clearTimeout(timeout);
      if (requestRef.current === controller) {
        requestRef.current = null;
        if (!controller.signal.aborted || timedOut) setLoading(false);
      }
    }
  }, [mobileSlug]);

  useEffect(() => {
    fetchReviews();
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [fetchReviews]);

  const userId = user?.id || user?._id;
  const userReview = userId ? reviews.find((review) => String(review.userId) === String(userId)) : null;

  const handleWriteReview = () => {
    if (!user) {
      setShowLoginDialog(true);
      return;
    }
    if (userReview) {
      toast.error('You have already reviewed this device');
      return;
    }
    setShowReviewForm(true);
  };

  const renderStars = (rating) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <div
            key={star}
            className={`transition-transform ${
              star <= rating ? "text-yellow-400 fill-current" : "text-gray-300"
            }`}
          >
            <Star
              className={`w-4 h-4 ${star <= rating ? "fill-current" : ""}`}
            />
          </div>
        ))}
      </div>
    );
  };

  // Check if the device is released (expectedReleaseDate is empty or null)
  const canWriteReview = !expectedReleaseDate || expectedReleaseDate.trim() === '';

  if (loading) {
    return <div className="text-center py-4">Loading reviews...</div>;
  }

  if (loadError) {
    return (
      <div className="py-4 text-center text-sm text-gray-600" role="alert">
        <p>Reviews are temporarily unavailable.</p>
        <button type="button" onClick={fetchReviews} className="mt-2 text-blue-600 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-white rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Reviews & Ratings</h3>
        <div className="flex items-center space-x-4">
          {/* Conditionally render Write a Review button */}
          {canWriteReview && !userReview && (
            <button
              onClick={handleWriteReview}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              Write a Review
            </button>
          )}
          <div className="text-sm text-gray-500">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </div>
        </div>
      </div>

      {/* Overall Rating */}
      {reviews.length > 0 && averageRatings && (
        <div className="bg-white p-4 rounded-lg shadow-sm">
          <div className="text-center mb-6">
            <div className="text-3xl font-bold text-blue-600">
              {averageRatings.overall?.toFixed(1) || "0.0"}
            </div>
            <div className="scale-90 flex justify-center my-2">
              {renderStars(averageRatings.overall || 0)}
            </div>
            <div className="text-sm text-gray-500">Overall Rating</div>

            <button
              onClick={() => setShowDetails(!showDetails)}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors mt-4"
            >
              {showDetails ? (
                <>
                  Hide Details
                  <ChevronUp className="w-4 h-4 ml-1" />
                </>
              ) : (
                <>
                  More Details
                  <ChevronDown className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </div>

          {/* Aspect Groups Grid */}
          <div
            className={`transition-all duration-300 ${
              showDetails ? "opacity-100" : "opacity-0 h-0 overflow-hidden"
            }`}
          >
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {Object.entries(ASPECT_GROUPS).map(([group, data]) => {
                const aspects = data.aspects;
                const groupAverage =
                  aspects.reduce(
                    (sum, aspect) => sum + (averageRatings?.[aspect] || 0),
                    0
                  ) / aspects.length;

                return (
                  <div key={group} className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-sm font-medium text-center mb-1">
                      {data.title}
                    </div>
                    <div className="flex justify-center transform scale-75 origin-center">
                      {renderStars(groupAverage)}
                    </div>
                    <div className="text-center mt-1">
                      <span className="text-sm font-semibold text-blue-600">
                        {groupAverage.toFixed(1)}
                      </span>
                      <span className="text-xs text-gray-500">/5</span>
                    </div>
                    <div className="mt-2 h-1 bg-gray-200 rounded-full">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${(groupAverage / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4 max-h-[32rem] overflow-y-auto pr-2 custom-scrollbar">
        {reviews.length > 0 ? (
          <>
            {reviews.slice(0, visibleReviews).map((review, index) => (
              <React.Fragment key={review._id}>
                <div className="border-b pb-4">
                  <div className="flex items-start space-x-3">
                    <div className="relative w-10 h-10">
                      <Image
                        src={review.user?.avatar || "/images/loading.svg"}
                        alt={review.user?.name || "User"}
                        width={40}
                        height={40}
                        className="rounded-full"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-sm">{review.user.name}</h4>
                          <div className="flex items-center space-x-2 text-xs text-gray-500">
                            <span>{review.timeAgo}</span>
                            {review.user.country && (
                              <>
                                <span>•</span>
                                <span>{review.user.country}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {renderStars(review.overall)}
                          <span className="text-sm text-gray-500">
                            ({review.overall.toFixed(1)})
                          </span>
                        </div>
                      </div>

                      {review.comment && (
                        <p className="text-sm text-gray-600 mt-2">
                          {expandedReview === review._id
                            ? review.comment
                            : review.comment.slice(0, 150) +
                              (review.comment.length > 150 ? "..." : "")}
                        </p>
                      )}

                      {review.comment && review.comment.length > 150 && (
                        <button
                          onClick={() =>
                            setExpandedReview(
                              expandedReview === review._id ? null : review._id
                            )
                          }
                          className="text-blue-600 text-sm mt-2 flex items-center hover:text-blue-700"
                        >
                          {expandedReview === review._id ? (
                            <>
                              Show Less <ChevronUp className="w-4 h-4 ml-1" />
                            </>
                          ) : (
                            <>
                              Read More <ChevronDown className="w-4 h-4 ml-1" />
                            </>
                          )}
                        </button>
                      )}

                      {/* Detailed Ratings */}
                      {expandedReview === review._id && (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4 bg-gray-50 p-3 rounded-lg">
                          {Object.entries(ASPECT_GROUPS).map(([group, data]) => (
                            <div key={group} className="space-y-2">
                              <h5 className="text-sm font-medium">{data.title}</h5>
                              {data.aspects.map((aspect) => (
                                <div key={aspect} className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-gray-600">
                                      {data.description[aspect]}
                                    </span>
                                    <div className="scale-75 origin-right">
                                      {renderStars(review.ratings[aspect])}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            ))}

            {/* Load More Reviews Button */}
            {visibleReviews < reviews.length && (
              <div className="flex items-center justify-center py-4">
                <button 
                  onClick={loadMoreReviews}
                  className="text-blue-600 hover:text-blue-700 text-sm flex items-center"
                >
                  Load More Reviews <ChevronDown className="w-4 h-4 ml-1" />
                </button>
              </div>
            )}

            {/* Total Reviews Indicator */}
            {visibleReviews < reviews.length && (
              <div className="flex items-center justify-center py-2">
                <div className="text-sm text-gray-500">
                  {visibleReviews} of {reviews.length} reviews
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center text-gray-500 py-4">
            No reviews yet for this device
          </div>
        )}
      </div>

      {/* Review Dialog */}
      {showReviewForm && (
        <WriteReviewDialog
          isOpen={showReviewForm}
          onClose={() => setShowReviewForm(false)}
          mobileSlug={mobileSlug}
          user={user}
          onSuccess={fetchReviews}
          ASPECT_GROUPS={ASPECT_GROUPS}
        />
      )}

      {/* Login Dialog */}
      {showLoginDialog && (
        <LoginDialog
          isOpen={showLoginDialog}
          onClose={() => setShowLoginDialog(false)}
        />
      )}
    </div>
  );
};

export default ReviewSection;