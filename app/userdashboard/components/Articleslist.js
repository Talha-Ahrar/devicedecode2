import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast, { Toaster } from 'react-hot-toast';

export default function ArticleList({ onEditArticle, isGuestPost, onRefreshUserData }) {
  const [articles, setArticles] = useState([]);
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
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  
  // New State for Remarks
  const [showRemarksDialog, setShowRemarksDialog] = useState(false);
  const [selectedRemarks, setSelectedRemarks] = useState([]);

  // Debounce search input
  const searchTimeoutRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Memoize query params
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

  const fetchArticles = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    
    try {
      setLoading(true);
      const response = await fetch(`/api/userapi/articles/my-articles?${queryParams}`, {
        signal: abortControllerRef.current.signal
      });
      
      if (!response.ok) throw new Error('Failed to fetch');
      
      const data = await response.json();
      setArticles(Array.isArray(data.articles) ? data.articles : []);
      setTotalPages(Math.ceil(data.total / filters.limit));
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Error fetching articles:', error);
        toast.error('Failed to fetch articles');
      }
    } finally {
      setLoading(false);
    }
  }, [queryParams, filters.limit]);

  useEffect(() => {
    fetchArticles();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchArticles]);

 const handleDelete = useCallback(async (id) => {
    if (!confirm('Delete this article?')) return;

    const toastId = toast.loading('Deleting...');
    try {
      const response = await fetch(`/api/userapi/articles/${id}`, { method: 'DELETE' });

      if (response.ok) {
        setArticles(prev => prev.filter(a => a._id !== id));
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
      fetchArticles(); 
    }
  }, [fetchArticles, onRefreshUserData]);

  const toggleActive = useCallback(async (id, currentStatus) => {
    setArticles(prev => prev.map(a => 
      a._id === id ? { ...a, isActive: !currentStatus } : a
    ));

    const toastId = toast.loading('Updating...');
    try {
      const response = await fetch(`/api/userapi/articles/${id}`, {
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
      setArticles(prev => prev.map(a => 
        a._id === id ? { ...a, isActive: currentStatus } : a
      ));
    }
  }, []);

  const fetchFullArticleDetails = async (id) => {
    const response = await fetch(`/api/userapi/articles/${id}`);
    if (!response.ok) throw new Error('Failed to load details');
    return await response.json();
  };

  const proceedToEdit = useCallback(async (articleId) => {
    const toastId = toast.loading('Loading editor...');
    try {
      const articleData = await fetchFullArticleDetails(articleId);
      toast.dismiss(toastId);
      
      try {
        onEditArticle(articleData);
      } catch (err) {
        console.error("Error invoking onEditArticle:", err);
        if (err.name === 'QuotaExceededError' || err.message?.includes('quota')) {
            toast.error('Browser Storage Full: Article is too large to edit safely.');
        } else {
            toast.error('Failed to open editor.');
        }
      }
      
    } catch (error) {
      toast.dismiss(toastId);
      console.error('Error fetching article details:', error);
      toast.error('Failed to load article');
    }
  }, [onEditArticle]);

  const handleEditClick = (article) => {
    if (isGuestPost) {
      toast((t) => (
        <div className="flex flex-col gap-2 min-w-[300px]">
          <div className="font-semibold text-gray-800">
            Edit Warning
          </div>
          <div className="text-sm text-gray-600">
            If you edit this article, it will become <span className="font-bold text-red-500">inactive</span> and will require admin approval again.
          </div>
          <div className="text-sm font-medium text-gray-800 mt-1">
            Do you want to continue?
          </div>
          <div className="flex gap-2 mt-2 pt-2 border-t">
            <button 
              onClick={() => {
                toast.dismiss(t.id);
                proceedToEdit(article._id);
              }}
              className="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded text-sm hover:bg-blue-700 transition-colors"
            >
              Continue
            </button>
            <button 
              onClick={() => toast.dismiss(t.id)}
              className="flex-1 bg-gray-200 text-gray-800 px-3 py-1.5 rounded text-sm hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ), { 
        duration: Infinity, 
        position: 'top-center',
        style: {
          background: '#fff',
          border: '1px solid #e2e8f0',
          padding: '16px',
        }
      });
    } else {
      proceedToEdit(article._id);
    }
  };

  const handleViewClick = async (articleId) => {
    if (viewLoading) return;
    
    setViewLoading(true);
    const toastId = toast.loading('Loading details...');
    
    try {
      const fullArticleData = await fetchFullArticleDetails(articleId);
      setSelectedArticle(fullArticleData);
      setShowViewDialog(true);
      toast.dismiss(toastId);
    } catch (error) {
      toast.dismiss(toastId);
      toast.error('Could not load article details');
    } finally {
      setViewLoading(false);
    }
  };

  // Logic to view only remarks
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

  // --- NEW: Remarks Dialog ---
  const RemarksDialog = ({ remarks, onClose }) => {
    return (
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
  };

  // Detailed View Modal
  const ViewDialog = ({ article, onClose }) => {
    const viewCount = typeof article.views === 'object' ? article.views.default || 0 : (typeof article.views === 'number' ? article.views : 0);

    return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 z-50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6" onClick={e => e.stopPropagation()}>
        
        {/* Header with Close Button */}
        <div className="flex justify-between items-start mb-6 border-b pb-4">
          <h3 className="text-xl font-bold text-gray-900 pr-4">{article.title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 text-3xl leading-none">&times;</button>
        </div>

        <div className="space-y-6">
          {/* Top Section: Image and Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Image */}
            <div className="md:col-span-1">
              {article.headerImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={article.headerImage} 
                  alt={article.title} 
                  className="w-full h-48 object-cover rounded-lg border shadow-sm"
                />
              ) : (
                <div className="w-full h-48 bg-gray-100 rounded-lg border flex items-center justify-center text-gray-400 flex-col gap-2">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>No Image</span>
                </div>
              )}
            </div>

            {/* Meta Details */}
            <div className="md:col-span-2 space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm border p-4 rounded-lg bg-gray-50">
                <div className="col-span-2">
                  <span className="font-semibold text-gray-700 block mb-1">Slug:</span>
                  <span className="text-gray-600 bg-white px-2 py-1 rounded border block w-full truncate">{article.slug || 'N/A'}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700 block mb-1">Views:</span>
                  <span className="text-gray-600">{viewCount}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-700 block mb-1">Status:</span>
                  <span className={`px-2 py-0.5 rounded text-xs inline-block ${article.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {article.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {/* Approval Status in View */}
                <div>
                   <span className="font-semibold text-gray-700 block mb-1">Approval:</span>
                   <span className={`px-2 py-0.5 rounded text-xs inline-block ${article.isApproved ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                     {article.isApproved ? 'Approved' : 'Pending'}
                   </span>
                </div>
                <div className="col-span-2">
                  <span className="font-semibold text-gray-700 block mb-1">SEO Title:</span>
                  <span className="text-gray-600 block">{article.seoTitle || 'N/A'}</span>
                </div>
                <div className="col-span-2">
                  <span className="font-semibold text-gray-700 block mb-1">Meta Description:</span>
                  <p className="text-gray-600 text-xs">{article.metaDescription || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
              Tags
            </h4>
            <div className="flex flex-wrap gap-2">
              {article.tags && article.tags.length > 0 ? (
                article.tags.map((tag, index) => (
                  <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium border border-blue-100">
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-gray-500 text-sm italic">No tags associated</span>
              )}
            </div>
          </div>
          
          {/* Remarks Section inside View */}
          {article.remarks && article.remarks.length > 0 && (
             <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
                  Admin Remarks / Feedback
                </h4>
                <div className="space-y-2">
                    {article.remarks.map((r, i) => (
                        <div key={i} className="text-sm bg-white p-2 rounded border border-yellow-100">
                            <span className="text-xs text-gray-400 block mb-1">{new Date(r.date).toLocaleString()}</span>
                            <span className="text-gray-800">{r.text}</span>
                        </div>
                    ))}
                </div>
             </div>
          )}

          {/* Content */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2 border-t pt-4">Content</h4>
            <div className="prose prose-sm max-w-none bg-gray-50 p-6 rounded-lg border min-h-[200px]">
              <div dangerouslySetInnerHTML={{ __html: article.content }} />
            </div>
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t flex justify-end">
           <button 
             onClick={onClose}
             className="px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-900"
           >
             Close
           </button>
        </div>
      </div>
    </div>
  )};

  return (
    <div className="max-w-full">
      <Toaster position="top-center" />
      <h2 className="text-sm font-medium mb-3">My Articles</h2>

      {/* Guest User Review Note */}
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
              Admin will review your post and approved 1-4 hours. Once approved, it will be live on the site.
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-3 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
        <input
          type="text"
          placeholder="Search..."
          className="border rounded px-2 py-1 text-xs"
          defaultValue={filters.search}
          onChange={(e) => updateSearchFilter(e.target.value)}
        />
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
        <select
          className="border rounded px-2 py-1 text-xs"
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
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

      {/* Loading State */}
      {loading && (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <p className="mt-2 text-xs text-gray-600">Loading articles...</p>
        </div>
      )}

      {/* Table */}
      {!loading && (
        <>
          <div className="overflow-x-auto border rounded shadow-sm">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Title</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Type</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Created</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Updated</th>
                  
                  {/* Approval Column - ONLY for Guest Users */}
                  {isGuestPost && (
                    <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Approval</th>
                  )}
                  
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Views</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Status</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {articles.length === 0 ? (
                  <tr>
                    <td colSpan={isGuestPost ? 8 : 7} className="px-3 py-8 text-center text-gray-500">
                      No articles found
                    </td>
                  </tr>
                ) : (
                  articles.map((article) => (
                    <tr key={article._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 py-2">
                        <div className="font-medium text-gray-900 truncate max-w-xs" title={article.title}>
                          {article.title || 'Untitled'}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-gray-500">{article.contentType || 'N/A'}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-gray-500">
                          {article.createdAt ? new Date(article.createdAt).toLocaleDateString() : '-'}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-gray-500">
                          {article.updatedAt ? new Date(article.updatedAt).toLocaleDateString() : '-'}
                        </div>
                      </td>

                      {/* Approval Status Cell - ONLY for Guest Users */}
                      {isGuestPost && (
                        <td className="px-3 py-2">
                            <span className={`px-2 py-1 text-xs font-medium rounded ${article.isApproved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-800'}`}>
                            {article.isApproved ? 'Approved' : 'Pending'}
                          </span>
                        </td>
                      )}

                      <td className="px-3 py-2">
                        <div className="text-gray-500">
                          {typeof article.views === 'object' ? article.views.default || 0 : (typeof article.views === 'number' ? article.views : 0)}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded ${article.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {article.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex gap-2 items-center">
                          <button
                            onClick={() => handleViewClick(article._id)}
                            disabled={viewLoading}
                            className={`text-blue-600 hover:text-blue-800 font-medium ${viewLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            View
                          </button>
                          
                          {/* Remarks Button - Shows if remarks exist */}
                          {article.remarks && article.remarks.length > 0 && (
                             <button 
                                onClick={() => handleViewRemarks(article.remarks)}
                                className="text-purple-600 hover:text-purple-800 font-medium relative"
                                title="View Admin Remarks"
                             >
                                Remarks
                                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full">
                                    {article.remarks.length}
                                </span>
                             </button>
                          )}

                          <button
                            onClick={() => handleEditClick(article)}
                            className="text-indigo-600 hover:text-indigo-800 font-medium"
                          >
                            Edit
                          </button>
                          
                          {/* Toggle Button - COMPLETELY HIDDEN for Guest Users */}
                          {!isGuestPost && (
                            <button
                              onClick={() => toggleActive(article._id, article.isActive)}
                              className="text-yellow-600 hover:text-yellow-800 font-medium"
                            >
                              Toggle
                            </button>
                          )}

                          <button
                            onClick={() => handleDelete(article._id)}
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

          {/* Pagination */}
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

      {/* View Dialog */}
      {showViewDialog && selectedArticle && (
        <ViewDialog
          article={selectedArticle}
          onClose={() => {
            setShowViewDialog(false);
            setSelectedArticle(null);
          }}
        />
      )}

      {/* Remarks Dialog */}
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