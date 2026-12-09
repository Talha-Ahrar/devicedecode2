// app/components/MobilesList.js
'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import Mobiles from './Mobiles';
import MobileSearchForm from './MobileSearchForm';
import MobileItem from './MobileItem';
import MobilePagination from './MobilePagination';

const MobilesList = () => {
  const [mobiles, setMobiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMobileId, setEditMobileId] = useState(null);
  const [modalDataSaved, setModalDataSaved] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  // NEW: State for Dropdown Options (Brands/Models)
  const [filterOptions, setFilterOptions] = useState({ brands: [], models: [] });

  const [userAccess, setUserAccess] = useState({
    isAdmin: false,
    canEdit: false,
    canCreate: false,
    canDelete: false,
    canToggle: false,
    role: null
  });
  
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0
  });
  
  // Separate search form state from actual query parameters
  const [searchForm, setSearchForm] = useState({
    search: '',
    brand: '',
    model: '',
    ram: '',
    storage: '',
    releaseDate: '',
    releaseDateStart: '',
    releaseDateEnd: '',
    expectedReleaseDate: '',
    createdDateStart: '',
    createdDateEnd: '',
    minViews: '',
    maxViews: '',
    minFavorites: '',
    maxFavorites: '',
    isActive: 'true',
    createdBy: '',
    updatedBy: ''
  });

  const [searchParams, setSearchParams] = useState({
    search: '',
    brand: '',
    model: '',
    ram: '',
    storage: '',
    releaseDate: '',
    releaseDateStart: '',
    releaseDateEnd: '',
    expectedReleaseDate: '',
    createdDateStart: '',
    createdDateEnd: '',
    minViews: '',
    maxViews: '',
    minFavorites: '',
    maxFavorites: '',
    isActive: 'true',
    createdBy: '',
    updatedBy: '',
    page: 1,
    limit: 10
  });


  // Create query string with only non-empty values
  const createQueryString = useCallback((params) => {
    const filteredParams = {};
    Object.keys(params).forEach(key => {
      if (params[key] !== '' && params[key] !== null && params[key] !== undefined) {
        filteredParams[key] = params[key];
      }
    });
    return new URLSearchParams(filteredParams).toString();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch('/api/dashboard/user/current', {
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setCurrentUser(result.user);
          console.log('Current user:', result.user);
        }
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  const fetchMobiles = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      const queryString = createQueryString(searchParams);
      console.log('🔍 Fetching with query:', queryString);
      
      const response = await fetch(`/api/dashboard/mobiles/list?${queryString}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('📥 API Response:', result);
      
      if (result.status === 'success' && result.data) {
        setMobiles(result.data.mobiles || []);
        setPagination(result.data.pagination || {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0
        });
        setUserAccess(result.data.userAccess || {});
        setAllUsers(result.data.allUsers || []);

        // NEW: Update Filter Options (Brands/Models)
        if (result.data.filterOptions) {
            setFilterOptions(result.data.filterOptions);
        }

        console.log('✅ User access level:', result.data.userAccess);
        console.log('👥 All users:', result.data.allUsers);
      } else {
        const errorMessage = result.message || result.error || 'Failed to load mobiles';
        setError(errorMessage);
        toast.error(errorMessage, { id: 'mobilesFetchError' });
      }
    } catch (error) {
      console.error('❌ Fetch Error:', error);
      const errorMessage = error.message === 'Failed to fetch' 
        ? 'Connection error. Please check your internet connection.' 
        : error.message || 'An unexpected error occurred';
      
      setError(errorMessage);
      toast.error(errorMessage, { id: 'connectionError' });
    } finally {
      setLoading(false);
    }
  }, [searchParams, createQueryString]);

  // Only fetch on initial load and when searchParams change (not searchForm)
  useEffect(() => {
    fetchMobiles();
    fetchCurrentUser();
  }, [fetchMobiles]);

  const handleSearch = (e) => {
    e.preventDefault();
    // Apply search form values to search params and reset to page 1
    setSearchParams(prev => ({ 
      ...prev, 
      ...searchForm,
      page: 1 
    }));
  };

  const handleEdit = (mobileId) => {
    if (!userAccess.canEdit) {
      toast.error('You do not have permission to edit mobiles.');
      return;
    }
    setEditMobileId(mobileId);
    setModalDataSaved(false);
    setShowModal(true);
  };

  const handleCreate = () => {
    if (!userAccess.canCreate) {
      toast.error('You do not have permission to create new mobiles.');
      return;
    }
    setEditMobileId(null);
    setModalDataSaved(false);
    setShowModal(true);
  };

  const handleToggleActive = async (mobileId, currentStatus) => {
    if (!userAccess.canToggle) {
      toast.error('You do not have permission to change mobile status.');
      return;
    }

    try {
      const response = await fetch(`/api/dashboard/mobiles/toggleActive/${mobileId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const data = await response.json();

      if (response.ok && data.status === 'success') {
        toast.success(data.message);
        // Update the mobile in the current list without refetching
        setMobiles(prevMobiles => 
          prevMobiles.map(mobile => 
            mobile._id === mobileId 
              ? { ...mobile, isActive: !mobile.isActive }
              : mobile
          )
        );
      } else {
        toast.error(data.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Failed to update status');
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditMobileId(null);
    // Only refresh the list if data was actually saved
    if (modalDataSaved) {
      setModalDataSaved(false);
      // Don't fetch immediately, just stay on same page
      // The modal will handle updating the data if needed
    }
  };

  const handleModalDataSaved = () => {
    setModalDataSaved(true);
    // Refresh the current page data without changing pagination
    fetchMobiles();
  };

  const resetSearch = () => {
    const resetValues = {
      search: '',
      brand: '',
      model: '',
      ram: '',
      storage: '',
      releaseDate: '',
      releaseDateStart: '',
      releaseDateEnd: '',
      expectedReleaseDate: '',
      createdDateStart: '',
      createdDateEnd: '',
      minViews: '',
      maxViews: '',
      minFavorites: '',
      maxFavorites: '',
      isActive: 'true',
      createdBy: '',
      updatedBy: ''
    };
    
    setSearchForm(resetValues);
    setSearchParams(prev => ({
      ...resetValues,
      page: 1,
      limit: prev.limit
    }));
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages && newPage !== pagination.page) {
      setSearchParams(prev => ({ ...prev, page: newPage }));
    }
  };

  const handleLimitChange = (newLimit) => {
    setSearchParams(prev => ({ 
      ...prev, 
      limit: newLimit, 
      page: 1
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading mobiles...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-4">{error}</div>
        <button 
          onClick={() => fetchMobiles()}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 bg-gray-50 admin-theme">
      <Toaster 
        position="top-left"
        toastOptions={{
          duration: 3000,
          success: {
            style: {
              background: '#4caf50',
              color: 'white',
            },
          },
          error: {
            style: {
              background: '#f44336',
              color: 'white',
            },
          },
        }}
      />
      
      <br />
      <br />
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mobile Devices Management</h1>
          <div className="flex items-center gap-4 mt-2">
            {userAccess.role && (
              <p className="text-sm text-gray-600">
                Access Level: <span className="font-semibold capitalize bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{userAccess.role}</span>
              </p>
            )}
            {currentUser && (
              <p className="text-sm text-gray-600">
                Current User: <span className="font-semibold bg-green-100 text-green-800 px-2 py-1 rounded-full">{currentUser.name} ({currentUser.collection})</span>
              </p>
            )}
          </div>
        </div>
        {userAccess.canCreate && (
          <button
            onClick={handleCreate}
            className="py-3 px-6 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            + Create New Mobile
          </button>
        )}
      </div>

      {/* Search Form - UPDATED to receive filterOptions */}
      <MobileSearchForm 
        searchForm={searchForm}
        setSearchForm={setSearchForm}
        onSubmit={handleSearch}
        onReset={resetSearch}
        allUsers={allUsers}
        filterOptions={filterOptions}
        userAccess={userAccess}
      />

      {/* Results Info and Items Per Page */}
      {mobiles.length > 0 && (
        <div className="flex justify-between items-center mb-6 bg-gray-50 admin-surface-2 px-4 py-3 rounded-lg">
          <div className="text-xs text-gray-700 font-medium">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of <span className="font-semibold text-blue-600">{pagination.total}</span> results
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs text-gray-600 font-medium">Items per page:</label>
            <select
              value={searchParams.limit}
              onChange={(e) => handleLimitChange(parseInt(e.target.value))}
              className="px-2 py-1 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
      )}

      {/* Results */}
      {mobiles.length > 0 ? (
        <>
          <div className="space-y-3">
            {mobiles.map(mobile => (
              <div key={mobile._id} className="bg-white admin-surface p-4 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-all duration-200 hover:border-blue-200">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <img
                      src={mobile.headerImage || '/placeholder-mobile.png'}
                      alt={mobile.model}
                      className="w-20 h-20 object-cover rounded-lg shadow-sm"
                      onError={(e) => {
                        e.target.src = '/placeholder-mobile.png';
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{mobile.brand} {mobile.model}</h3>
                        <p className="text-gray-600 text-sm leading-relaxed">{mobile.seoTitle}</p>
                      </div>
                      <div className="flex gap-2 ml-4">
                        {userAccess.canToggle && (
                          <button
                            onClick={() => handleToggleActive(mobile._id, mobile.isActive)}
                            className={`px-3 py-1 rounded-md text-xs font-medium transition-all duration-200 ${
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
                            onClick={() => handleEdit(mobile._id)}
                            className="px-3 py-1 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-all duration-200 border border-blue-200 font-medium text-xs"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                    
                    {/* RAM/Storage Configurations */}
                    <div className="mb-3">
                      <div className="flex flex-wrap gap-2">
                        {mobile.ramStorage?.map((rs, index) => (
                          <span key={index} className="px-2 py-1 bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 rounded-full text-xs font-medium border border-blue-200">
                            {rs.ram}GB / {rs.storage}GB
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* User Information */}
                    <div className="mb-3 p-2 bg-gray-50 rounded-md border text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <svg className="w-3 h-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                            </svg>
                            <span className="font-medium text-gray-700">Created:</span>
                          </div>
                          {mobile.createdByInfo ? (
                            <div className="ml-4">
                              <div className="font-medium text-gray-900">{mobile.createdByInfo.name}</div>
                              <div className="text-gray-600">{mobile.createdByInfo.email}</div>
                              {mobile.createdByInfo.role && (
                                <span className="inline-block px-1 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full mt-1">
                                  {mobile.createdByInfo.role}
                                </span>
                              )}
                              <div className="text-gray-500 text-xs mt-1">
                                {new Date(mobile.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="ml-4 text-gray-500">Unknown user</div>
                          )}
                        </div>
                        
                        <div>
                          <div className="flex items-center gap-1 mb-1">
                            <svg className="w-3 h-3 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            <span className="font-medium text-gray-700">Last Updated:</span>
                          </div>
                          {mobile.updatedByInfo ? (
                            <div className="ml-4">
                              <div className="font-medium text-gray-900">{mobile.updatedByInfo.name}</div>
                              <div className="text-gray-600">{mobile.updatedByInfo.email}</div>
                              {mobile.updatedByInfo.role && (
                                <span className="inline-block px-1 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full mt-1">
                                  {mobile.updatedByInfo.role}
                                </span>
                              )}
                              <div className="text-gray-500 text-xs mt-1">
                                {mobile.updatedAt ? new Date(mobile.updatedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                }) : 'No updates'}
                              </div>
                            </div>
                          ) : mobile.createdByInfo ? (
                            <div className="ml-4">
                              <div className="font-medium text-gray-900">{mobile.createdByInfo.name}</div>
                              <div className="text-gray-600">{mobile.createdByInfo.email}</div>
                              {mobile.createdByInfo.role && (
                                <span className="inline-block px-1 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full mt-1">
                                  {mobile.createdByInfo.role}
                                </span>
                              )}
                              <div className="text-gray-500 text-xs mt-1">
                                {new Date(mobile.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="ml-4 text-gray-500">No updates</div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Stats and Status */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-xs text-gray-600">
                        <div className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          <span className="font-medium">{mobile.views?.default || 0}</span> views
                        </div>
                        <div className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          <span className="font-medium">{mobile.favorites?.default || 0}</span> favorites
                        </div>
                        <div className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{mobile.releaseDate ? new Date(mobile.releaseDate).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          }) : 'Not specified'}</span>
                        </div>
                      </div>
                      
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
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
            ))}
          </div>

          {/* Pagination */}
          <MobilePagination 
            pagination={pagination}
            onPageChange={handlePageChange}
          />
        </>
      ) : (
        <div className="text-center py-16 bg-white admin-surface rounded-xl shadow-lg border border-gray-200">
          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.034 0-3.9.785-5.291 2.063M4 7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7z" />
          </svg>
          <div className="text-gray-600 text-lg mb-4 font-medium">No mobile devices found</div>
          <p className="text-gray-500 mb-6">Try adjusting your search criteria or reset the filters</p>
          <button
            onClick={resetSearch}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors shadow-lg"
          >
            Clear All Filters
          </button>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
          <div className="bg-white admin-surface rounded-lg w-full max-w-4xl max-h-[90vh] overflow-auto relative">
            <div className="sticky top-0 bg-white admin-surface p-4 border-b flex justify-between items-center z-10">
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  form="mobile-info-form"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
                >
                  {editMobileId ? 'Update' : 'Save'}
                </button>
                <h2 className="text-xl font-semibold text-gray-900">
                  {editMobileId ? 'Edit Mobile Info' : 'Create Mobile Info'}
                </h2>
              </div>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <span className="text-2xl">×</span>
              </button>
            </div>
            <div className="p-4">
              <Mobiles 
                mobileId={editMobileId} 
                onClose={handleCloseModal}
                onDataSaved={handleModalDataSaved}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MobilesList;