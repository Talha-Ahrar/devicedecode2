// app/components/MobileSearchForm.js
import React from 'react';

const MobileSearchForm = ({ 
  searchForm, 
  setSearchForm, 
  onSubmit, 
  onReset, 
  allUsers = [], 
  userAccess = {}, 
  filterOptions = { brands: [], models: [] } // Default values to prevent errors
}) => {

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSearchForm(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 mb-8">
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 rounded-t-xl">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center">
          <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Advanced Search & Filters
        </h2>
      </div>
      
      <form onSubmit={onSubmit} className="p-6">
        
        {/* --- NEW: Global Smart Search --- */}
        <div className="mb-6">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
            Smart Search
          </label>
          <div className="relative">
            <input
              type="text"
              name="search"
              value={searchForm.search}
              onChange={handleChange}
              placeholder="Type anything... (e.g. 'SamsungGalaxy' or 'Note 20 Ultra')"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm text-gray-700"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-xs text-gray-400 mt-1 ml-1">
            Matches Brand, Model, SEO Titles, or Tags (ignores spaces).
          </p>
        </div>

        <div className="border-t border-gray-100 my-6"></div>

        {/* --- Specific Filters Grid --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* 1. Brand Dropdown */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Brand</label>
            <select
              name="brand"
              value={searchForm.brand}
              onChange={(e) => {
                // When brand changes, clear model to avoid confusion
                setSearchForm(prev => ({ ...prev, brand: e.target.value, model: '' }));
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white"
            >
              <option value="">All Brands</option>
              {filterOptions?.brands?.map((brand, index) => (
                <option key={index} value={brand}>{brand}</option>
              ))}
            </select>
          </div>
          
          {/* 2. Model Datalist (Searchable Dropdown) */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Model</label>
            <input
              list="models-list"
              type="text"
              name="model"
              placeholder="Select or type model..."
              value={searchForm.model}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
            <datalist id="models-list">
              {filterOptions?.models?.map((model, index) => (
                <option key={index} value={model} />
              ))}
            </datalist>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Status</label>
            <select
              name="isActive"
              value={searchForm.isActive}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              <option value="">All Status</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
          </div>

          {/* Technical Specifications */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">RAM (GB)</label>
            <input
              type="text"
              name="ram"
              placeholder="e.g., 8"
              value={searchForm.ram}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Storage (GB)</label>
            <input
              type="text"
              name="storage"
              placeholder="e.g., 128"
              value={searchForm.storage}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Release Status</label>
            <select
              name="releaseDate"
              value={searchForm.releaseDate}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              <option value="">All Releases</option>
              <option value="coming_soon">Coming Soon</option>
              <option value="released">Released</option>
            </select>
          </div>

          {/* User Filters - ONLY SHOW FOR ADMINS */}
          {userAccess.canViewUserInfo && (
            <>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 flex items-center">
                  Created By 
                  <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] uppercase font-bold rounded-full">Admin</span>
                </label>
                <select
                  name="createdBy"
                  value={searchForm.createdBy}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="">All Creators</option>
                  <optgroup label="Admin Users (xadmins)">
                    {allUsers.filter(user => user.collection === 'xadmins').map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Regular Users (usersadmin)">
                    {allUsers.filter(user => user.collection === 'usersadmin').map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.username})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 flex items-center">
                  Updated By
                  <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] uppercase font-bold rounded-full">Admin</span>
                </label>
                <select
                  name="updatedBy"
                  value={searchForm.updatedBy}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="">All Updaters</option>
                  <optgroup label="Admin Users (xadmins)">
                    {allUsers.filter(user => user.collection === 'xadmins').map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Regular Users (usersadmin)">
                    {allUsers.filter(user => user.collection === 'usersadmin').map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.username})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </>
          )}

          {/* Views Filters */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Views Range</label>
            <div className="flex gap-2">
              <input
                type="number"
                name="minViews"
                placeholder="Min"
                value={searchForm.minViews}
                onChange={handleChange}
                className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="number"
                name="maxViews"
                placeholder="Max"
                value={searchForm.maxViews}
                onChange={handleChange}
                className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
           {/* Favorites Filters */}
           <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Favorites Range</label>
            <div className="flex gap-2">
              <input
                type="number"
                name="minFavorites"
                placeholder="Min"
                value={searchForm.minFavorites}
                onChange={handleChange}
                className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="number"
                name="maxFavorites"
                placeholder="Max"
                value={searchForm.maxFavorites}
                onChange={handleChange}
                className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Date Range Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-gray-200">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Release Date Range</label>
            <div className="flex gap-3 items-center">
              <input
                type="date"
                name="releaseDateStart"
                value={searchForm.releaseDateStart}
                onChange={handleChange}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-400 font-medium">-</span>
              <input
                type="date"
                name="releaseDateEnd"
                value={searchForm.releaseDateEnd}
                onChange={handleChange}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Created Date Range</label>
            <div className="flex gap-3 items-center">
              <input
                type="date"
                name="createdDateStart"
                value={searchForm.createdDateStart}
                onChange={handleChange}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-gray-400 font-medium">-</span>
              <input
                type="date"
                name="createdDateEnd"
                value={searchForm.createdDateEnd}
                onChange={handleChange}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end items-center gap-4 mt-8 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onReset}
            className="px-6 py-2.5 bg-white text-gray-700 rounded-lg hover:bg-gray-50 hover:text-gray-900 border border-gray-300 font-medium transition-all duration-200"
          >
            Reset Filters
          </button>
          <button
            type="submit"
            className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 focus:ring-4 focus:ring-blue-300 focus:ring-offset-0 transition-all duration-200 shadow-md hover:shadow-lg flex items-center font-semibold tracking-wide"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Search Mobiles
          </button>
        </div>
      </form>
    </div>
  );
};

export default MobileSearchForm;