'use client';
import React, { useState } from 'react';
import NewsList from './components/Newslist';
import NewsForm from './components/NewsForm';
import { Plus, X } from 'lucide-react';

const News = () => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingNews, setEditingNews] = useState(null);
  
  const handleEditClick = (news) => {
    setEditingNews(news);
    setShowCreateForm(true);
  };
  
  const handleCloseForm = () => {
    setShowCreateForm(false);
    setEditingNews(null);
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">News</h1>
        <button
          onClick={() => {
            if (showCreateForm) {
              handleCloseForm();
            } else {
              setShowCreateForm(true);
            }
          }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          {showCreateForm ? (
            <>
              <X size={20} />
              Close Form
            </>
          ) : (
            <>
              <Plus size={20} />
              Create News
            </>
          )}
        </button>
      </div>
      
      {showCreateForm && (
        <div className="mb-8 bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-6">
            {editingNews ? 'Edit News' : 'Create New News'}
          </h2>
          <NewsForm NewsToEdit={editingNews} onFormSubmitSuccess={handleCloseForm} />
        </div>
      )}
      
      <div className={`transition-all duration-300 ${showCreateForm ? 'opacity-50' : 'opacity-100'}`}>
        <NewsList onEditNews={handleEditClick} />
      </div>
    </div>
  );
};

export default News;