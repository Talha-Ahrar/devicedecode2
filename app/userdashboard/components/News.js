import { useState, useEffect } from 'react';
import NewsList from './Newslist';
import NewsForm from './NewsForm';

const NEWS_VIEW_KEY = 'news_current_view';

export default function News({ isGuestPost, onRefreshUserData }) {
  const [currentView, setCurrentView] = useState('list');
  const [newsToEdit, setNewsToEdit] = useState(null);

  // Load persisted view state
  useEffect(() => {
    const savedView = localStorage.getItem(NEWS_VIEW_KEY);
    
    if (savedView) {
      // If we were on the form but refreshed, go back to list to avoid empty edit state
      if (savedView === 'form') {
         setCurrentView('list'); 
      } else {
         setCurrentView(savedView);
      }
    }
  }, []);

  // Update localStorage whenever currentView changes
  const updateCurrentView = (view) => {
    setCurrentView(view);
    localStorage.setItem(NEWS_VIEW_KEY, view);
  };

  // RAM only state for editing (prevents quota issues)
  const updateNewsToEdit = (newsData) => {
    setNewsToEdit(newsData);
  };

  const handleCreateNew = () => {
    updateNewsToEdit(null);
    updateCurrentView('form');
  };

  const handleEditNews = (news) => {
    updateNewsToEdit(news);
    updateCurrentView('form');
  };

  const handleBackToList = () => {
    updateCurrentView('list');
    updateNewsToEdit(null);
  };

  const handleFormSubmitSuccess = () => {
    updateCurrentView('list');
    updateNewsToEdit(null);
    
    // Refresh the user data (quota) in the Navbar
    if (onRefreshUserData) {
      onRefreshUserData();
    }
  };

  return (
    <div>
      {currentView === 'list' ? (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">News Management</h1>
            <button
              onClick={handleCreateNew}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Create New News
            </button>
          </div>
          <NewsList 
            onEditNews={handleEditNews} 
            isGuestPost={isGuestPost} 
            onRefreshUserData={onRefreshUserData}
          />
        </div>
      ) : (
        <div className="min-w-0">
          <div className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-indigo-600">News</p>
              <h1 className="text-2xl font-bold tracking-tight text-gray-950">
                {newsToEdit ? 'Edit news story' : 'Create news story'}
              </h1>
              <p className="mt-1 text-sm text-gray-500">Publish timely updates with complete search and social metadata.</p>
            </div>
            <button
              onClick={handleBackToList}
              className="inline-flex w-fit items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-gray-400 hover:bg-gray-50"
            >
              ← Back to news
            </button>
          </div>
          <NewsForm 
            NewsToEdit={newsToEdit} 
            onFormSubmitSuccess={handleFormSubmitSuccess}
          />
        </div>
      )}
    </div>
  );
}
