import React, { createContext, useContext, useState, useCallback } from 'react';

const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const [favoriteStates, setFavoriteStates] = useState({});

  const updateFavoriteState = useCallback((mobileId, isFavorite, favoritesCount) => {
    setFavoriteStates(prev => ({
      ...prev,
      [mobileId]: { isFavorite, favoritesCount }
    }));
  }, []);

  return (
    <FavoritesContext.Provider value={{ favoriteStates, updateFavoriteState }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};