'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { 
  Trash2, X, MessageSquare, Send, Calendar, 
  User, Info, Eye, Edit3, RotateCcw, Hash, ShieldCheck, UserCircle, Clock, History
} from 'lucide-react';
import ArticleEditModal from './ArticleEditModal';

export default function ArticleManager() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  
  // Modals State
  const [editModal, setEditModal] = useState({ open: false, article: null });
  const [previewData, setPreviewData] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  
  // Remarks Modal State
  const [remarkModal, setRemarkModal] = useState({ open: false, articleId: null, history: [], title: '' });
  const [newRemark, setNewRemark] = useState('');
  const [isSubmittingRemark, setIsSubmittingRemark] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    author: '',
    status: 'all',
    approval: 'all',
    userType: 'all',
  });

  const approvalTabs = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'approved', label: 'Approved' },
    { id: 'rejected', label: 'Rejected' },
    { id: 'revision', label: 'Revision' }
  ];

  const statusTabs = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Active' },
    { id: 'inactive', label: 'Draft' }
  ];

  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  // Debounce Search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedFilters(filters), 500);
    return () => clearTimeout(timer);
  }, [filters]);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page: pagination.page,
        limit: 20,
        ...debouncedFilters
      });

      const res = await fetch(`/api/dashboard/articles-management?${query}`);
      const data = await res.json();

      if (data.success) {
        setArticles(data.articles);
        setPagination(data.pagination);
      } else {
        toast.error(data.error || "Failed to load");
      }
    } catch (err) {
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, debouncedFilters]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleEditClick = async (articleShort) => {
    const toastId = toast.loading("Fetching full content...");
    try {
      const res = await fetch(`/api/dashboard/articles-management?id=${articleShort._id}`);
      const data = await res.json();
      if (data.success) {
        toast.dismiss(toastId);
        setEditModal({ open: true, article: data.article }); 
      }
    } catch (err) {
      toast.error("Network error", { id: toastId });
    }
  };

  const handlePreview = async (id) => {
    setIsPreviewLoading(true);
    setPreviewData(null);
    try {
      const res = await fetch(`/api/dashboard/articles-management?id=${id}`);
      const data = await res.json();
      if (data.success) {
        setPreviewData(data.article);
      }
    } catch (e) {
      toast.error('Preview error');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const toggleStatus = async (id, currentStatus) => {
    try {
      const res = await fetch('/api/dashboard/articles-management', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_status', id, isActive: !currentStatus })
      });
      if ((await res.json()).success) {
        toast.success('Status Updated');
        fetchArticles();
      }
    } catch (e) { toast.error('Error updating status'); }
  };

  const updateApproval = async (id, status) => {
    try {
      const res = await fetch('/api/dashboard/articles-management', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_approval', id, isApproved: status === 'approved', approvalStatus: status })
      });
      if ((await res.json()).success) {
        toast.success(`Marked as ${status}`);
        fetchArticles();
      }
    } catch (e) { toast.error('Error updating approval'); }
  };

  const openRemarks = async (articleShort) => {
    const toastId = toast.loading("Loading remarks...");
    try {
      const res = await fetch(`/api/dashboard/articles-management?id=${articleShort._id}`);
      const data = await res.json();
      if (data.success) {
        toast.dismiss(toastId);
        setRemarkModal({ 
          open: true, 
          articleId: data.article._id, 
          history: data.article.remarks || [],
          title: data.article.title
        });
      }
    } catch (err) {
      toast.error("Network error", { id: toastId });
    }
  };

  const submitRemark = async () => {
    if (!newRemark.trim()) return;
    setIsSubmittingRemark(true);
    try {
      const res = await fetch('/api/dashboard/articles-management', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_remark', id: remarkModal.articleId, remark: newRemark })
      });
      if ((await res.json()).success) {
        toast.success('Remark added');
        const addedRemark = { text: newRemark, date: new Date(), adminId: 'You' };
        setRemarkModal(prev => ({ ...prev, history: [...prev.history, addedRemark] }));
        setNewRemark('');
        fetchArticles();
      }
    } catch (e) { toast.error('Failed to add remark'); }
    finally { setIsSubmittingRemark(false); }
  };

  const deleteRemark = async (remarkDate) => {
    if(!confirm("Delete this remark?")) return;
    try {
      const res = await fetch('/api/dashboard/articles-management', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_remark', id: remarkModal.articleId, remarkDate })
      });
      if ((await res.json()).success) {
        toast.success('Remark deleted');
        const updatedHistory = remarkModal.history.filter(r => r.date !== remarkDate);
        setRemarkModal(prev => ({ ...prev, history: updatedHistory }));
        fetchArticles();
      }
    } catch (e) { toast.error('Failed to delete remark'); }
  };

  return (
    <div className="min-h-screen min-w-0 bg-gray-50 p-3 font-sans text-xs text-slate-900 admin-theme sm:p-4 lg:p-6">
      <Toaster position="top-left" />

      {/* Header Section */}
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Article Management</h1>
            <p className="text-slate-500 font-medium tracking-wide">Review content from Staff and Guest Contributors</p>
          </div>
          <div className="bg-white admin-surface border shadow-sm px-4 py-2 rounded-xl flex items-center gap-3">
             <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
             <span className="font-bold text-slate-700">{pagination.total} Articles Total</span>
          </div>
        </div>

        {/* Top Tabs */}
        <div className="space-y-3 rounded-2xl border bg-white px-3 py-3 shadow-sm admin-surface">
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-16 shrink-0 text-[9px] font-black uppercase tracking-wider text-slate-400">Approval</span>
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 whitespace-nowrap">
            {approvalTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilters(prev => ({ ...prev, approval: tab.id }))}
                className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all ${
                  filters.approval === tab.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-16 shrink-0 text-[9px] font-black uppercase tracking-wider text-slate-400">Visibility</span>
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 whitespace-nowrap">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilters(prev => ({ ...prev, status: tab.id }))}
                className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all ${
                  filters.status === tab.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
            </div>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="bg-white admin-surface border rounded-2xl shadow-sm p-4 flex flex-col lg:flex-row gap-3">
          <input className="w-full lg:flex-1 bg-slate-50 border rounded-xl px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-medium" placeholder="Search Title or Slug..." value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})} />
          
          <select className="w-full lg:w-48 bg-slate-50 border rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold cursor-pointer" value={filters.userType} onChange={e => setFilters({...filters, userType: e.target.value})}>
            <option value="all">All Users</option>
            <option value="admin">Admins / Staff</option>
            <option value="guest">Guest Posts</option>
          </select>

          <select className="w-full lg:w-44 bg-slate-50 border rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold cursor-pointer" value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}>
            <option value="all">All Visibility</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select className="w-full lg:w-44 bg-slate-50 border rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold cursor-pointer" value={filters.approval} onChange={e => setFilters({...filters, approval: e.target.value})}>
            <option value="all">All Approval</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>

          <button onClick={() => setFilters({search:'', author:'', status:'all', approval:'all', userType:'all'})} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 font-bold text-slate-600 transition-all hover:bg-slate-200 lg:w-32">
            <RotateCcw size={14}/> Reset
          </button>
        </div>

        {/* Main Table */}
        <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">
          {/* Mobile Cards */}
          <div className="space-y-3 p-3 xl:hidden sm:p-4">
            {loading ? (
              <div className="p-6 text-center text-slate-400 font-medium">Fetching optimized list...</div>
            ) : articles.length === 0 ? (
              <div className="p-6 text-center text-slate-400">No matching articles found.</div>
            ) : (
              articles.map((art) => (
                <div key={art._id} className="border rounded-xl p-3 bg-white shadow-sm space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-800 line-clamp-2">{art.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-black text-[9px] uppercase border ${art.isGuest ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                          {art.isGuest ? <UserCircle size={10}/> : <ShieldCheck size={10}/>}
                          {art.isGuest ? 'Guest' : 'Staff'}
                        </span>
                        <span className="text-slate-400 font-bold tracking-tighter italic truncate">{art.authorName || 'Anonymous'}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">#{art._id?.slice(-4)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500">
                    <div className="flex items-center gap-1">
                      <Clock size={12} className="text-blue-500" />
                      <span>{new Date(art.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <History size={12} className="text-slate-300" />
                      <span>{new Date(art.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye size={12} className="text-slate-400" />
                      <span>{art.views || 0} views</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button onClick={() => toggleStatus(art._id, art.isActive)} className={`px-3 py-1 rounded-lg font-bold text-[9px] border transition-all ${art.isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                      {art.isActive ? 'PUBLISHED' : 'DRAFT'}
                    </button>
                    <select 
                      value={art.approvalStatus || (art.isApproved ? 'approved' : 'pending')} 
                      onChange={(e) => updateApproval(art._id, e.target.value)} 
                      className={`text-[10px] font-bold border rounded-lg px-2 py-1 outline-none cursor-pointer ${art.isApproved ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                      <option value="revision">Revision</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button onClick={() => handlePreview(art._id)} className="p-2 bg-slate-100 rounded-lg hover:bg-blue-600 hover:text-white transition-all"><Eye size={14}/></button>
                    <button onClick={() => handleEditClick(art)} className="p-2 bg-slate-100 rounded-lg hover:bg-indigo-600 hover:text-white transition-all"><Edit3 size={14}/></button>
                    <button onClick={() => openRemarks(art)} className="p-2 bg-slate-100 rounded-lg hover:bg-amber-500 hover:text-white transition-all relative">
                      <MessageSquare size={14}/>
                      {art.remarksCount > 0 && <span className="absolute -top-1 -right-1 bg-rose-500 text-white w-4 h-4 rounded-full flex items-center justify-center text-[8px] border-2 border-white font-black">{art.remarksCount}</span>}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto overscroll-x-contain xl:block">
            <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              <span aria-hidden="true">↔</span> Scroll horizontally for more columns
            </div>
            <table className="w-full min-w-[980px] table-fixed text-left">
              <thead className="bg-slate-50/95 text-slate-500 font-bold uppercase text-[9px] tracking-widest border-b sticky top-0 z-10 backdrop-blur">
                <tr>
                  <th className="px-6 py-4 w-10">#</th>
                  <th className="w-[42%] px-5 py-4">Article & Author</th>
                  <th className="w-44 px-5 py-4">Timeline</th>
                  <th className="px-6 py-4 text-center">Views</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Approval</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan="7" className="p-20 text-center text-slate-400 font-medium">Fetching optimized list...</td></tr>
                ) : articles.length === 0 ? (
                  <tr><td colSpan="7" className="p-20 text-center text-slate-400">No matching articles found.</td></tr>
                ) : articles.map((art, idx) => (
                  <tr key={art._id} className="hover:bg-blue-50/30 transition-all group">
                    <td className="px-6 py-4 text-slate-400 font-mono">{(pagination.page - 1) * 20 + idx + 1}</td>
                    <td className="px-5 py-4">
                        <div className="flex flex-col">
                            <span className="mb-1 line-clamp-2 whitespace-normal text-sm font-bold leading-5 text-slate-800">{art.title}</span>
                            <div className="flex items-center gap-2">
                               <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md font-black text-[9px] uppercase border ${art.isGuest ? 'bg-orange-50 text-orange-600 border-orange-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                                  {art.isGuest ? <UserCircle size={10}/> : <ShieldCheck size={10}/>}
                                  {art.isGuest ? 'Guest' : 'Staff'}
                               </span>
                               <span className="text-slate-400 font-bold tracking-tighter italic">{art.authorName || 'Anonymous'}</span>
                            </div>
                        </div>
                    </td>
                    {/* TIMELINE COLUMN */}
                    <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 text-slate-500 font-bold">
                                <Clock size={12} className="text-blue-500"/>
                                <span className="tracking-tight">{new Date(art.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-400 font-medium">
                                <History size={12} className="text-slate-300"/>
                                <span className="tracking-tight italic">{new Date(art.updatedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                            </div>
                        </div>
                    </td>
                    <td className="px-6 py-4 text-center font-mono font-bold text-slate-600">{art.views || 0}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => toggleStatus(art._id, art.isActive)} className={`px-3 py-1 rounded-lg font-bold text-[9px] border transition-all ${art.isActive ? 'bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100'}`}>
                        {art.isActive ? 'PUBLISHED' : 'DRAFT'}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <select 
                        value={art.approvalStatus || (art.isApproved ? 'approved' : 'pending')} 
                        onChange={(e) => updateApproval(art._id, e.target.value)} 
                        className={`text-[10px] font-bold border rounded-lg px-2 py-1 outline-none cursor-pointer ${art.isApproved ? 'bg-blue-50 text-blue-600 border-blue-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="revision">Revision</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        <button onClick={() => handlePreview(art._id)} className="p-2 bg-slate-100 rounded-xl hover:bg-blue-600 hover:text-white transition-all"><Eye size={14}/></button>
                        <button onClick={() => handleEditClick(art)} className="p-2 bg-slate-100 rounded-xl hover:bg-indigo-600 hover:text-white transition-all"><Edit3 size={14}/></button>
                        <button onClick={() => openRemarks(art)} className="p-2 bg-slate-100 rounded-xl hover:bg-amber-500 hover:text-white transition-all relative">
                           <MessageSquare size={14}/>
                           {art.remarksCount > 0 && <span className="absolute -top-1 -right-1 bg-rose-500 text-white w-4 h-4 rounded-full flex items-center justify-center text-[8px] border-2 border-white font-black">{art.remarksCount}</span>}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="flex flex-col gap-3 border-t bg-slate-50 px-4 py-4 font-bold text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
             <span>Page {pagination.page} of {pagination.totalPages}</span>
             <div className="flex gap-2">
               <button disabled={pagination.page===1} onClick={()=>setPagination(p=>({...p, page: p.page-1}))} className="px-4 py-2 bg-white border rounded-xl disabled:opacity-50 hover:bg-slate-50 transition-all">Previous</button>
               <button disabled={pagination.page===pagination.totalPages} onClick={()=>setPagination(p=>({...p, page: p.page+1}))} className="px-4 py-2 bg-white border rounded-xl disabled:opacity-50 hover:bg-slate-50 transition-all">Next</button>
             </div>
          </div>
        </div>
      </div>

      {/* --- PREVIEW MODAL --- */}
      {(previewData || isPreviewLoading) && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 admin-theme" data-theme={theme}>
          <div className="bg-white admin-surface w-full max-w-5xl h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            <div className="flex justify-between items-center p-6 border-b admin-surface shrink-0">
              <h2 className="font-black text-xl text-slate-900 tracking-tight">Content Intelligence Preview</h2>
              <button onClick={() => setPreviewData(null)} className="p-2 hover:bg-rose-50 hover:text-rose-500 rounded-full transition-all"><X size={24}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 sm:p-12">
              {isPreviewLoading ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4">
                   <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-blue-600"></div>
                   <span className="font-bold uppercase tracking-widest text-[10px]">Assembling Article Data...</span>
                </div>
              ) : (
                <div className="max-w-4xl mx-auto space-y-8">
                   <div className="space-y-4">
                      <h1 className="text-4xl font-black text-slate-900 leading-tight">{previewData.title}</h1>
                      <div className="flex flex-wrap gap-2">
                         {previewData.tags?.map((t,i) => <span key={i} className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-black text-[9px] uppercase tracking-wider border border-blue-100">#{t}</span>)}
                      </div>
                   </div>
                   {previewData.headerImage && (
                     <div className="rounded-3xl overflow-hidden border shadow-xl">
                        <img src={previewData.headerImage} alt="Header" className="w-full h-auto object-cover max-h-[500px]" />
                     </div>
                   )}
                   <div className="prose prose-slate prose-lg max-w-none text-slate-700 leading-relaxed font-medium" dangerouslySetInnerHTML={{ __html: previewData.content }} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- BEST REMARKS UI (CHAT STYLE) --- */}
      {remarkModal.open && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4 admin-theme" data-theme={theme}>
          <div className="bg-white admin-surface w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[85vh] sm:h-[600px] border border-slate-200">
            <div className="p-5 border-b bg-white admin-surface flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center shadow-inner"><MessageSquare size={20} /></div>
                 <div className="max-w-[250px]">
                    <h3 className="font-black text-slate-900 text-sm">Editorial Discussion</h3>
                    <p className="text-[10px] text-slate-500 font-bold truncate tracking-tight">{remarkModal.title}</p>
                 </div>
              </div>
              <button onClick={()=>setRemarkModal({...remarkModal, open:false})} className="p-2 hover:bg-slate-100 rounded-xl transition-all"><X size={20} className="text-slate-400"/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50/50">
              {remarkModal.history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3 opacity-40">
                   <div className="p-4 bg-slate-200 rounded-full"><MessageSquare size={40}/></div>
                   <p className="font-bold text-slate-500 italic">No notes found.</p>
                </div>
              ) : (
                remarkModal.history.map((r, i) => (
                  <div key={i} className="flex gap-3 group">
                     <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-black text-[9px] shrink-0 shadow-md">
                        {r.adminId?.substring(0, 1) || 'A'}
                     </div>
                     <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                           <span className="text-[10px] font-black text-slate-700">MODERATOR</span>
                           <span className="text-[9px] text-slate-400 font-bold">{new Date(r.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        <div className="bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm relative group/bubble">
                           <p className="text-slate-600 leading-relaxed font-bold">{r.text}</p>
                           <button 
                             onClick={() => deleteRemark(r.date)}
                             className="absolute -right-2 -bottom-2 p-1.5 bg-white border border-slate-100 text-slate-300 hover:text-rose-500 rounded-lg shadow-sm opacity-0 group-hover/bubble:opacity-100 transition-all transform hover:scale-110"
                           >
                             <Trash2 size={12} />
                           </button>
                        </div>
                     </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 bg-white border-t shrink-0">
              <div className="flex items-center gap-2 bg-slate-50 ring-1 ring-slate-200 rounded-2xl px-3 py-2 focus-within:ring-2 focus-within:ring-blue-500 transition-all shadow-inner">
                <input className="flex-1 bg-transparent border-none outline-none text-sm p-1 placeholder:text-slate-400 font-bold" placeholder="Add editorial note..." value={newRemark} onChange={e=>setNewRemark(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitRemark()} />
                <button onClick={submitRemark} disabled={isSubmittingRemark || !newRemark.trim()} className="p-2 bg-blue-600 text-white rounded-xl shadow-lg hover:bg-blue-700 disabled:opacity-30 transition-all active:scale-95"><Send size={16} /></button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ArticleEditModal isOpen={editModal.open} article={editModal.article} onClose={() => setEditModal({ open: false, article: null })} onRefresh={fetchArticles} />
    </div>
  );
}
