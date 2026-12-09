// components/GadgetCard.js
import React, { memo } from 'react';
import Link from 'next/link';
import Image from 'next/image';

const GadgetCard = memo(({ gadget, priority = false }) => {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    }).format(date);
  };

  // Optimized image handling
  const getImageProps = () => {
    if (gadget.headerImage && gadget.headerImage.startsWith('data:image')) {
      return {
        src: gadget.headerImage,
        blurDataURL: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q==',
        placeholder: 'blur'
      };
    }
    
    if (gadget.headerImage && !gadget.headerImage.startsWith('data:image')) {
      return {
        src: gadget.headerImage,
        blurDataURL: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q==',
        placeholder: 'blur'
      };
    }
    
    return {
      src: '/images/placeholder-gadget.jpg',
      blurDataURL: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q==',
      placeholder: 'blur'
    };
  };

  // Truncate text efficiently
  const truncateText = (text, maxLength = 140) => {
    if (!text) return '';
    const plainText = text.replace(/<[^>]*>/g, '').trim();
    return plainText.length <= maxLength ? plainText : `${plainText.substring(0, maxLength)}...`;
  };

  // Generate SEO-friendly URL
  const getGadgetLink = () => {
    return gadget.slug ? `/gadgets/${gadget.slug}` : `/gadgets/${gadget._id}`;
  };

  // Get category name with fallback
  const getCategoryName = () => {
    if (gadget.categoryName && gadget.categoryName !== "Uncategorized") {
      return gadget.categoryName;
    }
    if (gadget.category?.name) {
      return gadget.category.name;
    }
    return "Tech";
  };

  // Format view count
  const formatViews = (views) => {
    if (!views || views === 0) return '0';
    if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`;
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`;
    return views.toString();
  };

  // Calculate reading time
  const getReadingTime = () => {
    const contentLength = gadget.content?.replace(/<[^>]*>/g, '').length || 500;
    return Math.max(1, Math.ceil(contentLength / 200));
  };

  const imageProps = getImageProps();
  const gadgetLink = getGadgetLink();
  const categoryName = getCategoryName();
  const readingTime = getReadingTime();

  return (
    <>
      <article 
        className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 group border border-gray-100"
        itemScope 
        itemType="https://schema.org/Product"
      >
        <Link href={gadgetLink} className="block">
          <div className="relative h-56 w-full overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200">
            {imageProps.src !== '/images/placeholder-gadget.jpg' ? (
              <Image
                src={imageProps.src}
                alt={`${gadget.title} - Complete Specifications and Features | DeviceDecode`}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                priority={priority}
                placeholder={imageProps.placeholder}
                blurDataURL={imageProps.blurDataURL}
                quality={85}
                onError={(e) => {
                  e.target.src = '/images/placeholder-gadget.jpg';
                  e.target.alt = `${gadget.title} - Device Specifications`;
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-100 via-blue-50 to-indigo-100">
                <div className="text-center">
                  <svg className="w-16 h-16 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"></path>
                  </svg>
                  <span className="text-xs text-gray-500 font-medium">DeviceDecode</span>
                </div>
              </div>
            )}
            
            {/* Category badge with enhanced styling */}
            <div className="absolute top-3 right-3 z-10">
              <span className="bg-gradient-to-r from-purple-600 to-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm border border-white/20">
                {categoryName}
              </span>
            </div>

            {/* Reading time badge */}
            <div className="absolute bottom-3 left-3 z-10">
              <span className="bg-black/70 text-white text-xs font-medium px-2.5 py-1 rounded-full backdrop-blur-sm flex items-center">
                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                {readingTime} min read
              </span>
            </div>

            {/* Popular badge for high-view items */}
            {gadget.views > 50 && (
              <div className="absolute top-3 left-3 z-10">
                <span className="bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-lg animate-pulse">
                  🔥 Popular
                </span>
              </div>
            )}
          </div>
        </Link>
        
        <div className="p-6">
          <Link href={gadgetLink}>
            <h2 
              className="text-xl font-bold text-gray-900 mb-3 hover:text-purple-600 transition-colors line-clamp-2 leading-tight group-hover:text-purple-700"
              itemProp="name"
            >
              {gadget.title}
            </h2>
          </Link>
          
          {/* Enhanced meta information */}
          <div className="flex items-center justify-between text-gray-500 text-sm mb-4 flex-wrap gap-2">
            <div className="flex items-center space-x-4">
              <time 
                className="flex items-center hover:text-gray-700 transition-colors" 
                dateTime={gadget.createdAt}
              >
                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                {formatDate(gadget.createdAt)}
              </time>
              
              {gadget.views !== undefined && (
                <span className="flex items-center hover:text-blue-600 transition-colors">
                  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                  </svg>
                  {formatViews(gadget.views)}
                </span>
              )}
            </div>
            
            {gadget.favorites > 0 && (
              <span className="flex items-center text-red-500 hover:text-red-600 transition-colors">
                <svg className="w-4 h-4 mr-1.5" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd"></path>
                </svg>
                {gadget.favorites}
              </span>
            )}
          </div>
          
          {/* Enhanced description with better styling */}
          <p 
            className="text-gray-600 mb-5 line-clamp-3 leading-relaxed text-sm"
            itemProp="description"
          >
            {truncateText(gadget.metaDescription || gadget.content, 150)}
          </p>

          {/* Tags section for better SEO */}
          {gadget.tags && gadget.tags.length > 0 && (
            <div className="mb-4">
              <div className="flex flex-wrap gap-1.5">
                {gadget.tags.slice(0, 3).map((tag, index) => (
                  <span 
                    key={index} 
                    className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-md hover:bg-purple-100 hover:text-purple-700 transition-colors cursor-default"
                  >
                    #{tag}
                  </span>
                ))}
                {gadget.tags.length > 3 && (
                  <span className="text-xs text-gray-500 py-1">
                    +{gadget.tags.length - 3} more
                  </span>
                )}
              </div>
            </div>
          )}
          
          {/* Enhanced CTA button */}
          <Link href={gadgetLink}>
            <span className="inline-flex items-center justify-center w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-200 transform hover:scale-105 hover:shadow-lg group">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
              </svg>
              View Specifications
              <svg className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
              </svg>
            </span>
          </Link>

          {/* Quality indicators */}
          <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-3">
              <span className="flex items-center">
                <svg className="w-3 h-3 mr-1 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                </svg>
                Verified Specs
              </span>
              {gadget.updatedAt !== gadget.createdAt && (
                <span className="flex items-center">
                  <svg className="w-3 h-3 mr-1 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd"></path>
                </svg>
                Updated
              </span>
              )}
            </div>
            <span className="text-purple-600 font-medium">DeviceDecode</span>
          </div>
        </div>
        
        {/* Hidden meta data for SEO */}
        <div className="sr-only">
          <span itemProp="brand">DeviceDecode</span>
          <span itemProp="category">{categoryName}</span>
        </div>
      </article>

      {/* Structured Data for individual gadget card - PRODUCT SCHEMA */}
      <script 
        type="application/ld+json" 
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            "name": gadget.title,
            "description": gadget.metaDescription || truncateText(gadget.content, 200),
            "category": categoryName,
            "image": imageProps.src !== '/images/placeholder-gadget.jpg' ? imageProps.src : undefined,
            "url": `https://devicedecode.com${gadgetLink}`,
            "identifier": gadget._id,
            "brand": {
              "@type": "Brand",
              "name": categoryName
            },
            "manufacturer": {
              "@type": "Organization",
              "name": "Various"
            },
            "offers": {
              "@type": "AggregateOffer",
              "availability": "https://schema.org/InStock",
              "priceCurrency": "USD"
            },
            "additionalProperty": gadget.tags ? gadget.tags.map(tag => ({
              "@type": "PropertyValue",
              "name": "Feature",
              "value": tag
            })) : [],
            "mainEntityOfPage": {
              "@type": "WebPage",
              "@id": `https://devicedecode.com${gadgetLink}`
            },
            "dateCreated": gadget.createdAt,
            "dateModified": gadget.updatedAt || gadget.createdAt,
            "publisher": {
              "@type": "Organization",
              "name": "DeviceDecode",
              "url": "https://devicedecode.com",
              "logo": {
                "@type": "ImageObject",
                "url": "https://devicedecode.com/logo.png"
              }
            },
            "interactionStatistic": [
              {
                "@type": "InteractionCounter",
                "interactionType": "https://schema.org/ViewAction",
                "userInteractionCount": gadget.views || 0
              },
              ...(gadget.favorites > 0 ? [{
                "@type": "InteractionCounter",
                "interactionType": "https://schema.org/LikeAction", 
                "userInteractionCount": gadget.favorites
              }] : [])
            ],
            "keywords": gadget.tags ? gadget.tags.join(', ') : `${categoryName}, specifications, features, tech specs`,
            "about": {
              "@type": "Thing",
              "name": `${gadget.title} Specifications`
            }
          })
        }}
      />
    </>
  );
});

GadgetCard.displayName = 'GadgetCard';

export default GadgetCard;