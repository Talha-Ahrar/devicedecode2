'use client';

import { useState, useEffect } from 'react';

export default function UserList({ 
  users, 
  selectedUser, 
  onUserSelect, 
  searchQuery, 
  onSearchChange, 
  loading 
}) {
  const [filteredUsers, setFilteredUsers] = useState([]);

  useEffect(() => {
    if (!users || users.length === 0) {
      setFilteredUsers([]);
      return;
    }

    const filtered = users.filter(user => {
      const name = user.name || '';
      const email = user.email || '';
      const query = searchQuery.toLowerCase();
      
      return name.toLowerCase().includes(query) || 
             email.toLowerCase().includes(query);
    });
    
    setFilteredUsers(filtered);
  }, [users, searchQuery]);

  const getUserActivityLevel = (totalActivity) => {
    if (totalActivity > 100) return { label: 'Very High', color: 'bg-red-100 text-red-800' };
    if (totalActivity > 50) return { label: 'High', color: 'bg-orange-100 text-orange-800' };
    if (totalActivity > 20) return { label: 'Medium', color: 'bg-yellow-100 text-yellow-800' };
    if (totalActivity > 0) return { label: 'Low', color: 'bg-blue-100 text-blue-800' };
    return { label: 'None', color: 'bg-gray-100 text-gray-800' };
  };

  const formatLastActive = (lastActive) => {
    if (!lastActive) return 'Never';
    
    const date = new Date(lastActive);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-fit">
      <div className="bg-gradient-to-r from-slate-50 to-slate-100 px-4 lg:px-6 py-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Users</h2>
          <span className="bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-0.5 rounded-full">
            {filteredUsers.length}
          </span>
        </div>
        
        {/* Search Input */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
          />
        </div>
      </div>
      
      <div className="max-h-[400px] lg:max-h-[600px] overflow-y-auto">
        {loading ? (
          <div className="p-6 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-50 rounded-full mb-3">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent"></div>
            </div>
            <p className="text-sm text-slate-600 font-medium">Loading users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-6 text-center text-slate-500">
            <svg className="mx-auto h-12 w-12 text-slate-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p className="text-sm font-medium mb-1">No users found</p>
            <p className="text-xs text-slate-400">Try adjusting your search query</p>
          </div>
        ) : (
          filteredUsers.map((user) => {
            const activityLevel = getUserActivityLevel(user.totalActivity || 0);
            const isSelected = selectedUser?._id === user._id;
            
            return (
              <div
                key={user._id}
                onClick={() => onUserSelect(user)}
                className={`p-3 lg:p-4 border-b border-slate-100 cursor-pointer transition-all duration-200 hover:bg-slate-50 ${
                  isSelected 
                    ? 'bg-blue-50 border-l-4 border-l-blue-500 shadow-sm' 
                    : 'hover:shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0">
                    <img
                      src={user.avatar || '/default-avatar.png'}
                      alt={user.name || 'User'}
                      className="w-10 h-10 lg:w-11 lg:h-11 rounded-full ring-2 ring-white shadow-sm object-cover"
                      onError={(e) => {
                        e.target.src = '/default-avatar.png';
                      }}
                    />
                    <div className={`absolute -bottom-1 -right-1 w-3 h-3 lg:w-4 lg:h-4 rounded-full ring-2 ring-white ${
                      user.lastActive ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}></div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {user.name || 'Unknown User'}
                      </p>
                      {isSelected && (
                        <svg className="w-4 h-4 text-blue-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    
                    <p className="text-xs text-slate-600 truncate mb-2">
                      {user.email || 'no-email@example.com'}
                    </p>
                    
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-500 font-medium">
                        Activity: {user.totalActivity || 0}
                      </span>
                      {(user.totalActivity || 0) > 0 && (
                        <span className={`text-xs px-1.5 py-0.5 rounded ${activityLevel.color}`}>
                          {activityLevel.label}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-3 lg:gap-4 text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="truncate">{user.country || 'Unknown'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="truncate">{formatLastActive(user.lastActive)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Activity Stats Preview */}
                {user.activityStats && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    <div className="grid grid-cols-5 gap-1 lg:gap-2 text-xs">
                      <div className="text-center">
                        <div className="text-blue-600 font-semibold">{user.activityStats.comments || 0}</div>
                        <div className="text-slate-500 text-[10px] lg:text-xs truncate">Comments</div>
                      </div>
                      <div className="text-center">
                        <div className="text-amber-600 font-semibold">{user.activityStats.reviews || 0}</div>
                        <div className="text-slate-500 text-[10px] lg:text-xs truncate">Reviews</div>
                      </div>
                      <div className="text-center">
                        <div className="text-rose-600 font-semibold">{user.activityStats.favorites || 0}</div>
                        <div className="text-slate-500 text-[10px] lg:text-xs truncate">Favorites</div>
                      </div>
                      <div className="text-center">
                        <div className="text-emerald-600 font-semibold">{user.activityStats.commentLikes || 0}</div>
                        <div className="text-slate-500 text-[10px] lg:text-xs truncate">Likes</div>
                      </div>
                      <div className="text-center">
                        <div className="text-purple-600 font-semibold">{user.activityStats.notifications || 0}</div>
                        <div className="text-slate-500 text-[10px] lg:text-xs truncate">Notifs</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
      
      {/* Footer with total count */}
      {!loading && filteredUsers.length > 0 && (
        <div className="bg-slate-50 border-t border-slate-200 px-4 lg:px-6 py-3">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Total: {filteredUsers.length}</span>
            <span>Active: {filteredUsers.filter(u => (u.totalActivity || 0) > 0).length}</span>
          </div>
        </div>
      )}
    </div>
  );
}