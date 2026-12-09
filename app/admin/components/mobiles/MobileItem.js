// app/components/MobileItem.js
import React from 'react';

const MobileItem = ({ mobile, userAccess, onEdit, onToggleActive }) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-200 hover:border-blue-200">
      <div className="flex items-start gap-6">
        <div className="flex-shrink-0">
          <img
            src={mobile.headerImage || '/placeholder-mobile.png'}
            alt={mobile.model}
            className="w-28 h-28 object-cover rounded-lg shadow-md"
            onError={(e) => {
              e.target.src = '/placeholder-mobile.png';
            }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-3">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">{mobile.brand} {mobile.model}</h2>
              <p className="text-gray-600 text-sm leading-relaxed">{mobile.seoTitle}</p>
            </div>
            <div className="flex gap-2 ml-4">
              {userAccess.canToggle && (
                <button
                  onClick={() => onToggleActive(mobile._id, mobile.isActive)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    mobile.isActive 
                      ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                      : 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                  }`}
                >
                  {mobile.isActive ? 'Deactivate' : 'Activate'}
                </button>
              )}
              {userAccess.canEdit && (
                <button
                  onClick={() => onEdit(mobile._id)}
                  className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-all duration-200 border border-blue-200 font-medium"
                >
                  Edit Details
                </button>
              )}
            </div>
          </div>
          
          {/* RAM/Storage Configurations */}
          <div className="mb-4">
            <div className="flex flex-wrap gap-2">
              {mobile.ramStorage?.map((rs, index) => (
                <span key={index} className="px-3 py-1 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 rounded-full text-sm font-medium border border-blue-200">
                  {rs.ram}GB / {rs.storage}GB
                </span>
              ))}
            </div>
          </div>
          
          {/* Stats and Status */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span className="font-medium">{mobile.views?.default || 0}</span> views
              </div>
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span className="font-medium">{mobile.favorites?.default || 0}</span> favorites
              </div>
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{mobile.releaseDate || 'Not specified'}</span>
              </div>
            </div>
            
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
              mobile.isActive 
                ? 'bg-green-100 text-green-800 border border-green-200' 
                : 'bg-red-100 text-red-800 border border-red-200'
            }`}>
              {mobile.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MobileItem;