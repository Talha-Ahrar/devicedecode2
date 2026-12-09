'use client';

import React, { memo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, ChevronUp } from 'lucide-react';

// Skeleton component for brand cards
const BrandSkeleton = memo(() => (
  <div className="bg-white rounded-lg border border-gray-200 p-3 text-center animate-pulse">
    <div className="w-10 h-10 mx-auto mb-2 bg-gray-200 rounded"></div>
    <div className="h-3 bg-gray-200 rounded w-3/4 mx-auto"></div>
  </div>
));

BrandSkeleton.displayName = 'BrandSkeleton';

// Brand card component
const BrandCard = memo(({ brand }) => (
  <Link 
    key={brand.id} 
    href={`/mobiles?brand=${encodeURIComponent(brand.name)}`}
    className="bg-white rounded-lg border border-gray-200 p-3 text-center hover:shadow-md hover:border-indigo-300 transition-all group"
    prefetch={false}
  >
    {brand.logo && (
      <div className="w-10 h-10 mx-auto mb-2 flex items-center justify-center">
        <Image 
          src={brand.logo} 
          alt={`${brand.name}`} 
          width={40}
          height={40}
          className="object-contain group-hover:scale-110 transition-transform"
          loading="lazy"
        />
      </div>
    )}
    <div className="text-xs font-bold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
      {brand.name}
    </div>
  </Link>
));

BrandCard.displayName = 'BrandCard';

const BrandGrid = memo(({ 
  brands, 
  isLoading, 
  showAllBrands, 
  onToggleShowAll 
}) => {
  const brandsToShow = showAllBrands ? brands : brands.slice(0, 12);
  const skeletonCount = 12;

  return (
    <div className="text-center">
      <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
        Browse by Brand
      </h2>
      <p className="text-sm text-gray-600 mb-8">
        Compare mobile specs from top brands
      </p>

      {/* ✅ FIXED: Always render grid container with fixed dimensions */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3 min-h-[140px]">
        {isLoading ? (
          Array(skeletonCount).fill(null).map((_, i) => (
            <BrandSkeleton key={`skeleton-${i}`} />
          ))
        ) : brands.length > 0 ? (
          brandsToShow.map((brand) => (
            <BrandCard key={brand.id} brand={brand} />
          ))
        ) : (
          <div className="col-span-full py-8 text-gray-500">
            No brands available
          </div>
        )}
      </div>

      {/* ✅ FIXED: Reserve space for button with fixed height */}
      <div className="h-14 mt-8 flex items-center justify-center">
        {!isLoading && brands.length > 12 && (
          <button 
            onClick={() => onToggleShowAll(!showAllBrands)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 transition text-sm"
          >
            {showAllBrands ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                View All {brands.length}
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
});

BrandGrid.displayName = 'BrandGrid';

export default BrandGrid;
