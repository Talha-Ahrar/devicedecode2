import React, { memo, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Calendar, ArrowRight, Smartphone } from 'lucide-react';

// --- Mobile Card Component ---
export const MobileCard = memo(({ mobile, priority = false }) => {
  
  // Memoize status logic to prevent calculation on every scroll/render
  const releaseStatus = useMemo(() => {
    if (!mobile?.releaseDate) return null;
    
    if (mobile.releaseDate === 'Coming Soon') {
      return { 
        text: 'Coming Soon', 
        className: 'bg-violet-100 text-violet-700 ring-1 ring-violet-500/20',
      };
    }
    
    const today = new Date();
    const releaseDate = new Date(mobile.releaseDate);
    
    // Check if date is valid
    if (!isNaN(releaseDate.getTime())) {
      const daysDiff = Math.floor((today - releaseDate) / (1000 * 60 * 60 * 24));
      
      if (daysDiff <= 30 && daysDiff >= 0) {
        return { 
          text: 'New Release', 
          className: 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-500/20',
        };
      }
    }
    return null;
  }, [mobile?.releaseDate]);

  // Format date helper
  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return `${d.toLocaleString('en-US', { month: 'short' })} ${d.getFullYear()}`;
  };

  if (!mobile) return null;

  return (
    <Link 
      href={`/mobiles/${mobile.slug}`}
      className="group block h-full w-full outline-none"
      aria-label={`View full specs for ${mobile.brand} ${mobile.model}`}
    >
      {/* Keep cards as semantic articles. Product rich-result markup belongs on
          detail pages only when real review or offer data is available. */}
      <article 
        className="relative flex h-full w-full flex-col overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-blue-200"
      >
        
        {/* --- Image Section --- */}
        <div className="relative aspect-square w-full overflow-hidden bg-gray-50 p-4">
          
          {/* Release Status Badge */}
          {releaseStatus && (
            <span className={`absolute left-2 top-2 z-10 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm backdrop-blur-md ${releaseStatus.className}`}>
              {releaseStatus.text}
            </span>
          )}

          <Image 
            src={mobile.headerImage || "/images/loading.svg"} 
            alt={`${mobile.brand} ${mobile.model} Smartphone`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain transition-transform duration-500 ease-out group-hover:scale-110 mix-blend-multiply"
            priority={priority}
            loading={priority ? undefined : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            placeholder="blur"
            blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9IiNmM2Y0ZjYiLz48L3N2Zz4="
          />
        </div>

        {/* --- Content Section --- */}
        <div className="flex flex-1 flex-col p-3">
          
          {/* Title */}
          <h3 className="mb-2 line-clamp-2 text-sm font-bold text-gray-900 leading-tight group-hover:text-blue-600 transition-colors min-h-[2.5em]">
            {mobile.brand} {mobile.model}
          </h3>

          <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
            <div className="flex items-center gap-1" title="Favorites">
              <Heart className="h-3.5 w-3.5 text-red-400" />
              <span>{mobile.favoriteCount ? mobile.favoriteCount.toLocaleString() : 0}</span>
            </div>
          </div>

          {/* RAM/Storage Badge (Highlighted) */}
          {mobile.ramStorage?.[0] && (
            <div className="mb-3 inline-flex items-center gap-1.5 self-start rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100">
              <Smartphone className="h-3 w-3" />
              <span>{mobile.ramStorage[0].ram} / {mobile.ramStorage[0].storage}</span>
            </div>
          )}

          {/* Divider Line */}
          <div className="mt-auto border-t border-gray-100 pt-2">
            <div className="flex items-center justify-between">
              
              {/* Release Date */}
              <div className="flex items-center gap-1 text-[11px] font-medium text-gray-500">
                <Calendar className="h-3 w-3" />
                <time dateTime={mobile.releaseDate}>
                   {mobile.releaseDate === 'Coming Soon' 
                     ? `Exp: ${formatDate(mobile.expectedReleaseDate)}`
                     : formatDate(mobile.releaseDate)}
                </time>
              </div>

              {/* Call to Action (Visual cue for click) */}
              <div className="flex items-center text-[10px] font-bold text-blue-600 group-hover:underline">
                View <ArrowRight className="ml-0.5 h-3 w-3" />
              </div>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
});

// Assign display name for debugging
MobileCard.displayName = 'MobileCard';

// --- Skeleton Loader (Matches new design dimensions) ---
export const MobileCardSkeleton = () => (
  <div className="relative flex h-full w-full flex-col overflow-hidden rounded-xl bg-white border border-gray-100 shadow-sm animate-pulse">
    <div className="aspect-square w-full bg-gray-100"></div>
    <div className="p-3 space-y-2 flex-1">
      <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
      <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
      <div className="flex gap-2 mt-2">
        <div className="h-3 w-10 bg-gray-200 rounded"></div>
        <div className="h-3 w-10 bg-gray-200 rounded"></div>
      </div>
      <div className="h-6 w-24 bg-gray-200 rounded mt-2"></div>
      <div className="mt-auto pt-2 border-t border-gray-100 flex justify-between">
        <div className="h-3 w-16 bg-gray-200 rounded"></div>
      </div>
    </div>
  </div>
);

// --- Grid Container ---
export const MobileGrid = ({ children }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
    {children}
  </div>
);

export default MobileCard;
