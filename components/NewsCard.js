// components/NewsCard.js
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

const NewsCard = ({ news }) => {
  // Fixed date formatting function
  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      
      // Ensure we're working with valid dates
      if (isNaN(date.getTime())) {
        return 'Date unavailable';
      }
      
      // Calculate time difference in milliseconds
      const diffTime = now.getTime() - date.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
      const diffMinutes = Math.floor(diffTime / (1000 * 60));
      
      // Handle different time ranges
      if (diffMinutes < 1) {
        return 'Just now';
      } else if (diffMinutes < 60) {
        return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
      } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      } else if (diffDays === 0) {
        // Same day but more than 24 hours ago (edge case)
        return 'Today';
      } else if (diffDays === 1) {
        return 'Yesterday';
      } else if (diffDays < 7) {
        return `${diffDays} days ago`;
      } else {
        // For older dates, show the actual date
        return date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }
    } catch (error) {
      console.error('Date formatting error:', error);
      return 'Date unavailable';
    }
  };

  // Alternative: More accurate same-day detection
  const formatDateAccurate = (dateString) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      
      if (isNaN(date.getTime())) {
        return 'Date unavailable';
      }
      
      // Check if it's the same calendar day
      const isSameDay = date.toDateString() === now.toDateString();
      
      if (isSameDay) {
        const diffMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffMinutes < 1) return 'Just now';
        if (diffMinutes < 60) return `${diffMinutes} min ago`;
        
        const diffHours = Math.floor(diffMinutes / 60);
        return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      }
      
      // Check if it was yesterday
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const isYesterday = date.toDateString() === yesterday.toDateString();
      
      if (isYesterday) {
        return 'Yesterday';
      }
      
      // For older dates
      const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
      if (diffDays < 7) {
        return `${diffDays} days ago`;
      }
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Date formatting error:', error);
      return 'Date unavailable';
    }
  };

  // Use API route for image to avoid base64 in SSR payload
  const imageUrl = `/api/news-image/${news.slug}`;

  return (
    <article className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Image - loaded from API route */}
      <div className="relative h-56 w-full bg-gray-100">
        <Image
          src={imageUrl}
          alt={news.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
      </div>
      
      {/* Content */}
      <div className="p-5">
        <h2 className="text-xl font-semibold text-gray-900 mb-3 line-clamp-2">
          <Link 
            href={`/news/${news.slug}`} 
            className="hover:text-blue-600 transition-colors"
          >
            {news.title}
          </Link>
        </h2>
        
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
          {news.metaDescription}
        </p>
        
        {/* Tags */}
        {news.tags && news.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {news.tags.slice(0, 3).map((tag, index) => (
              <span 
                key={index}
                className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        
        {/* Meta info */}
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>
            {formatDateAccurate(news.createdAt)} {/* Use the fixed function */}
          </span>
          <div className="flex items-center space-x-4">
            {news.views !== undefined && (
              <span className="flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z"/>
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd"/>
                </svg>
                {news.views}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default NewsCard;