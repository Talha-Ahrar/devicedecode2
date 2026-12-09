import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'react-hot-toast';
const WriteReviewDialog = ({ isOpen, onClose, mobileSlug, user, onSuccess, ASPECT_GROUPS }) => {
  const [ratings, setRatings] = useState(
    Object.entries(ASPECT_GROUPS).reduce((acc, [_, group]) => {
      group.aspects.forEach(aspect => {
        acc[aspect] = 0;
      });
      return acc;
    }, {})
  );
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);
  const calculateOverall = () => {
    const values = Object.values(ratings);
    return values.reduce((a, b) => a + b, 0) / values.length;
  };
  const handleRatingChange = (aspect, value) => {
    setRatings(prev => ({ ...prev, [aspect]: value }));
  };
  const renderStars = (rating, aspect) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => handleRatingChange(aspect, star)}
            className="cursor-pointer hover:scale-110 transition-transform"
            type="button"
          >
            <Star 
              className={`w-4 h-4 ${star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
            />
          </button>
        ))}
      </div>
    );
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please login to submit a review');
      return;
    }
    if (Object.values(ratings).some(rating => rating === 0)) {
      toast.error('Please rate all aspects');
      return;
    }
    try {
      setIsSubmitting(true);
      const response = await fetch('/ClientApi/openapi/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobileSlug,
          ratings,
          comment: comment.trim(),
          overall: calculateOverall()
        }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Review submitted successfully');
        onSuccess();
        onClose();
        setComment('');
        setRatings(Object.entries(ASPECT_GROUPS).reduce((acc, [_, group]) => {
          group.aspects.forEach(aspect => {
            acc[aspect] = 0;
          });
          return acc;
        }, {}));
      } else {
        toast.error(data.message || 'Failed to submit review');
      }
    } catch (error) {
      toast.error('Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity z-[9998]" onClick={onClose}></div>
      <div className="flex min-h-full items-center justify-center p-4 relative z-[9999]">
        <div className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="bg-white px-4 pb-4 pt-5 sm:p-6">
            <div className="flex items-center justify-between pb-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">Write Your Review</h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-6">
              {Object.entries(ASPECT_GROUPS).map(([group, data]) => (
                <div key={group} className="space-y-4">
                  <h4 className="font-medium text-gray-800">{data.title}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.aspects.map(aspect => (
                      <div key={aspect} className="flex items-center justify-between bg-gray-50 p-3 rounded">
                        <span className="text-sm text-gray-600">{data.description[aspect]}</span>
                        {renderStars(ratings[aspect], aspect)}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Your Experience
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-1 focus:ring-blue-500 resize-none"
                  placeholder="Share your experience with this device..."
                />
              </div>
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
export default WriteReviewDialog;