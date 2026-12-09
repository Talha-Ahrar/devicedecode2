import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast, { Toaster } from 'react-hot-toast';

export default function NewsList({ onEditNews, isGuestPost, onRefreshUserData }) {
  const [News, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewLoading, setViewLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    viewsMin: '',
    viewsMax: '',
    isFavorite: false,
    page: 1,
    limit: 20
  });
  const [totalPages, setTotalPages] = useState(0);
  const [selectedNews, setSelectedNews] = useState(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  
  // Remarks State
  const [showRemarksDialog, setShowRemarksDialog] = useState(false);
  const [selectedRemarks, setSelectedRemarks] = useState([]);
  
  const searchTimeoutRef = useRef(null);
  const abortControllerRef = useRef(null);

  const queryParams = useMemo(() => {
    const params = new URLSearchParams({
      page: filters.page,
      limit: filters.limit,
    });
    
    if (filters.search) params.set('search', filters.search);
    if (filters.status) params.set('status', filters.status);
    if (filters.viewsMin) params.set('viewsMin', filters.viewsMin);
    if (filters.viewsMax) params.set('viewsMax', filters.viewsMax);
    if (filters.isFavorite) params.set('isFavorite', filters.isFavorite);
    
    return params.toString();
  }, [filters]);

  const fetchNews = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    
    try {
      setLoading(true);
      const response = await fetch(`/api/userapi/news?${queryParams}`, {
        signal: abortControllerRef.current.signal
      });
      
      if (!response.ok) throw new Error('Failed to fetch');
      
      const data = await response.json();
      setNews(Array.isArray(data.news) ? data.news : []);
      setTotalPages(Math.ceil(data.total / filters.limit));
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Error fetching News:', error);
        toast.error('Failed to fetch News');
      }
    } finally {
      setLoading(false);
    }
  }, [queryParams, filters.limit]);

  useEffect(() => {
    fetchNews();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchNews]);

  const handleDelete = useCallback(async (id) => {
    if (!confirm('Delete this news?')) return;

    const toastId = toast.loading('Deleting...');
    try {
      const response = await fetch(`/api/userapi/news/${id}`, { method: 'DELETE' });

      if (response.ok) {
        setNews(prev => prev.filter(n => n._id !== id));
        toast.dismiss(toastId);
        toast.success('Deleted');
        
        if (onRefreshUserData) {
          onRefreshUserData();
        }
      } else {
        throw new Error('Delete failed');
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Delete failed');
      fetchNews();
    }
  }, [fetchNews, onRefreshUserData]);

  const toggleActive = useCallback(async (id, currentStatus) => {
    setNews(prev => prev.map(n => 
      n._id === id ? { ...n, isActive: !currentStatus } : n
    ));

    const toastId = toast.loading('Updating...');
    try {
      const response = await fetch(`/api/userapi/news/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentStatus }),
      });

      toast.dismiss(toastId);
      if (response.ok) {
        toast.success('Updated');
      } else {
        throw new Error('Update failed');
      }
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Update failed');
      setNews(prev => prev.map(n => 
        n._id === id ? { ...n, isActive: currentStatus } : n
      ));
    }
  }, []);

  const fetchFullNewsDetails = async (id) => {
    const response = await fetch(`/api/userapi/news/${id}`);
    if (!response.ok) throw new Error('Failed to load details');
    return await response.json();
  };

  const handleEditClick = async (newsId) => {
      const toastId = toast.loading('Loading editor...');
      try {
          // 1. Fetch Full Data (Ensures Content is loaded)
          const fullData = await fetchFullNewsDetails(newsId);
          toast.dismiss(toastId);

          const proceed = () => {
             onEditNews(fullData);
          };

          // 2. Guest Check
          if (isGuestPost) {
            toast((t) => (
                <div className="flex flex-col gap-2 min-w-[300px]">
                  <div className="font-semibold text-gray-800">Edit Warning</div>
                  <div className="text-sm text-gray-600">
                    Editing will make this news <span className="font-bold text-red-500">inactive</span> requiring re-approval.
                  </div>
                  <div className="flex gap-2 mt-2 pt-2 border-t">
                    <button 
                      onClick={() => { toast.dismiss(t.id); proceed(); }}
                      className="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700"
                    >
                      Continue
                    </button>
                    <button 
                      onClick={() => toast.dismiss(t.id)}
                      className="flex-1 bg-gray-200 text-gray-800 px-3 py-1.5 rounded text-sm hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
            ), { duration: Infinity, position: 'top-center' });
          } else {
            proceed();
          }
      } catch(e) {
          toast.dismiss(toastId);
          toast.error("Failed to load news for editing");
          console.error(e);
      }
  };

  const handleViewClick = async (newsId) => {
    if (viewLoading) return;
    setViewLoading(true);
    const toastId = toast.loading('Loading details...');
    try {
        const fullData = await fetchFullNewsDetails(newsId);
        setSelectedNews(fullData);
        setShowViewDialog(true);
        toast.dismiss(toastId);
    } catch(e) {
        toast.dismiss(toastId);
        toast.error('Could not load details');
    } finally {
        setViewLoading(false);
    }
  };

  const handleViewRemarks = (remarks) => {
    setSelectedRemarks(remarks || []);
    setShowRemarksDialog(true);
  };

  const updateSearchFilter = useCallback((value) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
  }, []);

  const updateFilter = useCallback((key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  }, []);

  const updatePage = useCallback((newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // --- Dialog Components ---
  const RemarksDialog = ({ remarks, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
         <div className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-lg">
            <h3 className="font-bold text-gray-800">Admin Remarks</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-red-500 font-bold text-xl">&times;</button>
         </div>
         <div className="p-4 space-y-3">
            {remarks.length === 0 ? (
                <p className="text-gray-500 text-sm text-center italic py-4">No remarks found.</p>
            ) : (
                remarks.map((remark, idx) => (
                    <div key={idx} className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm">
                        <div className="flex justify-between items-center mb-1">
                            <span className="font-semibold text-blue-800 text-xs">Admin</span>
                            <span className="text-gray-400 text-[10px]">{new Date(remark.date).toLocaleString()}</span>
                        </div>
                        <p className="text-gray-700">{remark.text}</p>
                    </div>
                ))
            )}
         </div>
         <div className="p-3 border-t bg-gray-50 rounded-b-lg text-right">
            <button onClick={onClose} className="px-3 py-1.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 text-xs font-medium">Close</button>
         </div>
      </div>
    </div>
  );

  const ViewDialog = ({ News, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 z-50" onClick={onClose}>
      <div className="bg-white rounded max-w-4xl w-full max-h-[95vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-6 border-b pb-4">
          <h3 className="text-xl font-bold text-gray-900 pr-4">{News.title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 text-3xl leading-none">&times;</button>
        </div>
        
        {/* Remarks in View */}
        {News.remarks && News.remarks.length > 0 && (
             <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-yellow-800 mb-2">Admin Remarks</h4>
                <div className="space-y-2">
                    {News.remarks.map((r, i) => (
                        <div key={i} className="text-sm bg-white p-2 rounded border border-yellow-100">
                            <span className="text-xs text-gray-400 block mb-1">{new Date(r.date).toLocaleString()}</span>
                            <span className="text-gray-800">{r.text}</span>
                        </div>
                    ))}
                </div>
             </div>
        )}

        <div dangerouslySetInnerHTML={{ __html: News.content }} className="prose prose-sm max-w-none" />
      </div>
    </div>
  );

  return (
    <div className="max-w-full">
      <Toaster position="top-center" />
      <h2 className="text-sm font-medium mb-3">My News</h2>

      {/* Guest Banner */}
      {isGuestPost && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-yellow-800">Submission Under Review</h3>
            <p className="text-xs text-yellow-700 mt-1">
              News submissions are reviewed by admins. Once approved, they will appear live.
            </p>
          </div>
        </div>
      )}

      <div className="mb-3 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
        <input
          type="text"
          placeholder="Search..."
          className="border rounded px-2 py-1 text-xs"
          defaultValue={filters.search}
          onChange={(e) => updateSearchFilter(e.target.value)}
        />
        <select
          className="border rounded px-2 py-1 text-xs"
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <input
          type="number"
          placeholder="Min views"
          className="border rounded px-2 py-1 text-xs"
          value={filters.viewsMin}
          onChange={(e) => updateFilter('viewsMin', e.target.value)}
        />
        <input
          type="number"
          placeholder="Max views"
          className="border rounded px-2 py-1 text-xs"
          value={filters.viewsMax}
          onChange={(e) => updateFilter('viewsMax', e.target.value)}
        />
        <label className="flex items-center text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={filters.isFavorite}
            onChange={(e) => updateFilter('isFavorite', e.target.checked)}
            className="mr-1 scale-75"
          />
          Favorites Only
        </label>
      </div>

      {loading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="mt-2 text-xs text-gray-600">Loading news...</p>
        </div>
      )}

      {!loading && (
        <>
          <div className="overflow-x-auto border rounded shadow-sm">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Title</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Type</th>
                  
                  {isGuestPost && (
                    <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Approval</th>
                  )}

                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Views</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Status</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {News.length === 0 ? (
                  <tr>
                    <td colSpan={isGuestPost ? 6 : 5} className="px-3 py-8 text-center text-gray-500">
                      No news found
                    </td>
                  </tr>
                ) : (
                  News.map((news) => (
                    <tr key={news._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 py-2">
                        <div className="font-medium text-gray-900 truncate max-w-xs" title={news.title}>
                          {news.title || 'Untitled'}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-gray-500">{news.NewsType || 'N/A'}</div>
                      </td>

                      {isGuestPost && (
                         <td className="px-3 py-2">
                            <span className={`px-2 py-1 text-xs font-medium rounded ${news.isApproved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-800'}`}>
                                {news.isApproved ? 'Approved' : 'Pending'}
                            </span>
                         </td>
                      )}

                      <td className="px-3 py-2">
                        <div className="text-gray-500">
                          {typeof news.views === 'object' ? news.views.default || 0 : (typeof news.views === 'number' ? news.views : 0)}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded ${news.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {news.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex gap-2 items-center">
                          <button
                            onClick={() => handleViewClick(news._id)}
                            disabled={viewLoading}
                            className={`text-blue-600 hover:text-blue-800 font-medium ${viewLoading ? 'opacity-50' : ''}`}
                          >
                            View
                          </button>

                          {/* Remarks Button */}
                          {news.remarks && news.remarks.length > 0 && (
                            <button 
                                onClick={() => handleViewRemarks(news.remarks)}
                                className="text-purple-600 hover:text-purple-800 font-medium relative"
                            >
                                Remarks
                                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full">
                                    {news.remarks.length}
                                </span>
                            </button>
                          )}

                          <button
                            onClick={() => handleEditClick(news._id)}
                            className="text-indigo-600 hover:text-indigo-800 font-medium"
                          >
                            Edit
                          </button>
                          
                          {/* Toggle Button: COMPLETELY REMOVED FOR GUESTS */}
                          {!isGuestPost && (
                            <button
                                onClick={() => toggleActive(news._id, news.isActive)}
                                className="text-yellow-600 hover:text-yellow-800 font-medium"
                            >
                                Toggle
                            </button>
                          )}

                          <button
                            onClick={() => handleDelete(news._id)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex justify-center items-center gap-2 text-xs">
            <button
              onClick={() => updatePage(1)}
              disabled={filters.page === 1}
              className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-50 disabled:cursor-not-allowed"
            >
              First
            </button>
            <button
              onClick={() => updatePage(filters.page - 1)}
              disabled={filters.page === 1}
              className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-50 disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <span className="px-3 py-1 bg-gray-100 rounded font-medium">
              {filters.page} / {totalPages || 1}
            </span>
            <button
              onClick={() => updatePage(filters.page + 1)}
              disabled={filters.page === totalPages || totalPages === 0}
              className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
            <button
              onClick={() => updatePage(totalPages)}
              disabled={filters.page === totalPages || totalPages === 0}
              className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-50 disabled:cursor-not-allowed"
            >
              Last
            </button>
          </div>
        </>
      )}

      {showViewDialog && selectedNews && (
        <ViewDialog
          News={selectedNews}
          onClose={() => {
            setShowViewDialog(false);
            setSelectedNews(null);
          }}
        />
      )}

      {showRemarksDialog && (
         <RemarksDialog 
            remarks={selectedRemarks}
            onClose={() => {
                setShowRemarksDialog(false);
                setSelectedRemarks([]);
            }}
         />
      )}
    </div>
  );
}