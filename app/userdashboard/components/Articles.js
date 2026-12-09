import { useState, useEffect } from 'react';
import ArticleList from './Articleslist';
import ArticleForm from './ArticleForm';

const ARTICLES_VIEW_KEY = 'articles_current_view';
// REMOVED: const ARTICLES_EDIT_DATA_KEY = 'articles_edit_data'; // <-- This was the cause of the crash

export default function Articles({ isGuestPost, onRefreshUserData }) {
  const [currentView, setCurrentView] = useState('list');
  const [articleToEdit, setArticleToEdit] = useState(null);

  // Load persisted view state on component mount
  useEffect(() => {
    const savedView = localStorage.getItem(ARTICLES_VIEW_KEY);
    
    if (savedView) {
      // If we were on the form view but refreshed, we lose the edit data (since it's RAM only now).
      // So we force back to list to avoid showing an empty form for an edit.
      if (savedView === 'form') {
         setCurrentView('list'); // Safer fallback
      } else {
         setCurrentView(savedView);
      }
    }
    
    // REMOVED: Loading big data from localStorage
  }, []);

  // Update localStorage whenever currentView changes
  const updateCurrentView = (view) => {
    setCurrentView(view);
    localStorage.setItem(ARTICLES_VIEW_KEY, view);
  };

  // FIX: This function now ONLY updates React State (RAM). No LocalStorage limit.
  const updateArticleToEdit = (articleData) => {
    setArticleToEdit(articleData);
    // REMOVED: localStorage.setItem(...) logic
  };

  const handleCreateNew = () => {
    updateArticleToEdit(null);
    updateCurrentView('form');
  };

  const handleEditArticle = (article) => {
    updateArticleToEdit(article);
    updateCurrentView('form');
  };

  const handleBackToList = () => {
    updateCurrentView('list');
    updateArticleToEdit(null);
  };

  const handleFormSubmitSuccess = () => {
    updateCurrentView('list');
    updateArticleToEdit(null);
    
    // Refresh the user data (quota) in the Navbar immediately
    if (onRefreshUserData) {
      onRefreshUserData();
    }
  };

  return (
    <div>
      {currentView === 'list' ? (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">Articles Management</h1>
            <button
              onClick={handleCreateNew}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Create New Article
            </button>
          </div>
          {/* Pass isGuestPost down to the list so it can hide buttons/show status */}
         <ArticleList 
            onEditArticle={handleEditArticle} 
            isGuestPost={isGuestPost} 
            onRefreshUserData={onRefreshUserData} 
          />
        </div>
      ) : (
        <div className="min-w-0">
          <div className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-indigo-600">Articles</p>
              <h1 className="text-2xl font-bold tracking-tight text-gray-950">
                {articleToEdit ? 'Edit article' : 'Create new article'}
              </h1>
              <p className="mt-1 text-sm text-gray-500">Write, optimize and publish long-form editorial content.</p>
            </div>
            <button
              onClick={handleBackToList}
              className="inline-flex w-fit items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-gray-400 hover:bg-gray-50"
            >
              ← Back to articles
            </button>
          </div>
          <ArticleForm 
            articleToEdit={articleToEdit} 
            onFormSubmitSuccess={handleFormSubmitSuccess}
          />
        </div>
      )}
    </div>
  );
}
