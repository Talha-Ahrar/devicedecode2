import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { LoginDialog } from './client/AuthComponents';

const FavoriteButton = ({ mobileSlug, isAuthenticated = false }) => {
  const [state, setState] = useState({
    isFavorite: false,
    favoritesCount: 0,
    isLoading: false,
    isHovered: false
  });
  
  const [showLoginDialog, setShowLoginDialog] = useState(false);

  const formatCount = (count) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  // FETCH EFFECT: Refetches when slug OR login status changes
useEffect(() => {
  if (!mobileSlug) return;

  const fetchFavoriteStatus = async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      
      // Use a leading slash to ensure it's relative to the domain root
      const response = await fetch(
        `/ClientApi/openapi/mobiles/${mobileSlug}/favorite`, 
        {
          method: 'GET', // Explicitly set GET
          credentials: 'include',
          headers: { 
            'Accept': 'application/json',
            'Cache-Control': 'no-cache' 
          }
        }
      );

      if (!response.ok) {
        // Log the status to see if it's a 404 (wrong path) or 500 (server error)
        console.error(`Server responded with ${response.status}`);
        throw new Error('Failed to fetch');
      }
      
      const data = await response.json();
      if (data.success) {
        setState(prev => ({
          ...prev,
          isFavorite: data.isFavorite,
          favoritesCount: data.favoritesCount,
          isLoading: false
        }));
      }
    } catch (error) {
      console.error('Fetch Error:', error.message);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  fetchFavoriteStatus();
}, [mobileSlug, isAuthenticated]);
  const handleFavoriteClick = async () => {
    if (!isAuthenticated) {
      setShowLoginDialog(true);
      return;
    }

    if (!mobileSlug || state.isLoading) return;

    const originalState = { ...state };

    try {
      // Optimistic update
      const newFavoriteState = !state.isFavorite;
      setState(prev => ({
        ...prev,
        isFavorite: newFavoriteState,
        favoritesCount: newFavoriteState ? 
          prev.favoritesCount + 1 : 
          Math.max(0, prev.favoritesCount - 1)
      }));

      const response = await fetch(
        `/ClientApi/openapi/mobiles/${mobileSlug}/favorite`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Accept': 'application/json' }
        }
      );

      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message);

      // Finalize with actual server data
      setState(prev => ({
        ...prev,
        isFavorite: data.isFavorite,
        favoritesCount: data.favoritesCount,
        isLoading: false
      }));

    } catch (error) {
      console.error('Update failed:', error);
      setState(originalState); // Revert on error
    }
  };

  if (!mobileSlug) return null;

  return (
    <>
      <div 
        className="relative group inline-block"
        onMouseEnter={() => setState(prev => ({ ...prev, isHovered: true }))}
        onMouseLeave={() => setState(prev => ({ ...prev, isHovered: false }))}
      >
        <button
          onClick={handleFavoriteClick}
          className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 shadow-sm border
            ${state.isFavorite && isAuthenticated ? 'bg-red-50 border-red-100 hover:bg-red-100' : 'bg-white border-gray-200 hover:bg-gray-50'}
          `}
        >
          <Heart 
            className={`w-5 h-5 transition-all duration-300 
              ${state.isFavorite && isAuthenticated ? 'fill-red-500 text-red-500' : 'text-gray-400'}
              ${state.isLoading ? 'animate-pulse' : ''}
            `}
          />
          <span className={`text-sm font-bold
            ${state.isFavorite && isAuthenticated ? 'text-red-500' : 'text-gray-500'}
          `}>
            {formatCount(state.favoritesCount)}
          </span>
        </button>

        {state.isHovered && !isAuthenticated && (
          <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-3 py-1.5 rounded-md text-xs whitespace-nowrap z-50 shadow-xl">
            Sign in to add to favorites
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
          </div>
        )}
      </div>

      <LoginDialog isOpen={showLoginDialog} onClose={() => setShowLoginDialog(false)} />
    </>
  );
};

export default FavoriteButton;