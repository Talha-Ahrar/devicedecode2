'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import Image from 'next/image';

const formatBytes = (bytes, decimals = 2) => {
  if (!+bytes) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

export default function ImageHostingManager() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [theme, setTheme] = useState('dark');
  
  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentEditImg, setCurrentEditImg] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', tags: '' });

  // Filters State
  const [filters, setFilters] = useState({
    searchName: '',
    searchCreator: '',
    searchTags: '',
    userType: 'all'
  });

  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  // Load theme from localStorage
  useEffect(() => {
    const savedTheme = typeof window !== 'undefined' ? localStorage.getItem('adminTheme') : 'dark';
    setTheme(savedTheme || 'dark');
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 500);
    return () => clearTimeout(timer);
  }, [filters]);

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: pagination.page,
        limit: 15,
        searchName: debouncedFilters.searchName,
        searchCreator: debouncedFilters.searchCreator,
        searchTags: debouncedFilters.searchTags,
        userType: debouncedFilters.userType
      });

      const response = await fetch(`/api/dashboard/images?${queryParams}`);
      const data = await response.json();

      if (data.success) {
        setImages(data.images);
        setPagination(data.pagination);
      } else {
        toast.error(data.error || 'Failed to load images');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Network error');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, debouncedFilters]);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
  }, [debouncedFilters]);

  // --- Edit Logic ---
  const openEditModal = (img) => {
    setCurrentEditImg(img);
    setEditForm({
      name: img.originalName,
      tags: Array.isArray(img.tags) ? img.tags.join(', ') : ''
    });
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setCurrentEditImg(null);
  };

  const handleUpdate = async () => {
    if (!editForm.name.trim()) return toast.error("Name cannot be empty");
    
    // Convert comma separated tags to array
    const tagsArray = editForm.tags.split(',').map(t => t.trim()).filter(t => t !== '');

    try {
      const response = await fetch('/api/dashboard/images', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          imageId: currentEditImg._id, 
          newName: editForm.name,
          newTags: tagsArray
        })
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Image updated successfully');
        closeEditModal();
        fetchImages();
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  };

  // --- Delete Logic ---
  const handleDelete = async (imageId) => {
    if (!confirm('Are you sure? This action is permanent.')) return;

    try {
      const response = await fetch('/api/dashboard/images', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId })
      });

      const data = await response.json();
      
      if (data.success) {
        toast.success('Deleted successfully');
        fetchImages();
      } else {
        // Specific error handling for "In Use"
        if (data.error.includes("in use")) {
           toast.error(
             <div className="flex flex-col">
               <span className="font-bold">Cannot Delete!</span>
               <span className="text-xs mt-1">{data.error}</span>
             </div>,
             { duration: 5000 }
           );
           // Optional: Mark this image visually in local state as non-deletable
        } else {
           toast.error(data.error);
        }
      }
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Link copied');
  };

  return (
    <div className="min-h-screen bg-gray-50 admin-theme" data-theme={theme}>
      <Toaster position="top-left" />
      
      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 admin-theme" data-theme={theme}>
          <div className="bg-white admin-surface rounded-xl shadow-2xl w-full max-w-md overflow-hidden\">
            <div className="bg-gray-50 admin-surface-2 px-6 py-4 border-b border-gray-100 flex justify-between items-center\">
              <h3 className="font-bold text-gray-900\">Edit Details</h3>
              <button onClick={closeEditModal} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Filename</label>
                <input 
                  type="text" 
                  value={editForm.name}
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Tags (Comma separated)</label>
                <input 
                  type="text" 
                  value={editForm.tags}
                  onChange={(e) => setEditForm({...editForm, tags: e.target.value})}
                  placeholder="tech, gadget, review"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                <p className="text-[10px] text-gray-400 mt-1">Example: mobile, samsung, review</p>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 admin-surface-2 border-t border-gray-100 flex justify-end gap-2">
              <button onClick={closeEditModal} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg">Cancel</button>
              <button onClick={handleUpdate} className="px-4 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow-md">Save Changes</button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Image Manager</h1>
          <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold border border-blue-100">
            {pagination.total} Assets
          </span>
        </div>

        {/* Professional Filters */}
        <div className="bg-white admin-surface rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-3">
            <input
              type="text"
              placeholder="Search file..."
              value={filters.searchName}
              onChange={(e) => setFilters({...filters, searchName: e.target.value})}
              className="lg:col-span-2 px-3 py-2 bg-white admin-surface-2 text-gray-900 border border-gray-200 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            />
            <input
              type="text"
              placeholder="Filter by Tag..."
              value={filters.searchTags}
              onChange={(e) => setFilters({...filters, searchTags: e.target.value})}
              className="lg:col-span-2 px-3 py-2 bg-white admin-surface-2 text-gray-900 border border-gray-200 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            />
            <input
              type="text"
              placeholder="Uploader..."
              value={filters.searchCreator}
              onChange={(e) => setFilters({...filters, searchCreator: e.target.value})}
              className="lg:col-span-2 px-3 py-2 bg-white admin-surface-2 text-gray-900 border border-gray-200 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            />
            <select
              value={filters.userType}
              onChange={(e) => setFilters({...filters, userType: e.target.value})}
              className="lg:col-span-1 px-3 py-2 bg-white admin-surface-2 text-gray-900 border border-gray-200 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="all">All Users</option>
              <option value="guest">Guest</option>
              <option value="verified">Verified</option>
            </select>
            <button
              onClick={() => setFilters({ searchName: '', searchCreator: '', searchTags: '', userType: 'all' })}
              className="lg:col-span-1 py-2 bg-white admin-surface-2 text-gray-700 rounded text-sm hover:bg-gray-200 transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-gray-400 text-sm animate-pulse">Loading library...</div>
          ) : images.length === 0 ? (
            <div className="p-12 text-center text-gray-400 text-sm">No images found matching your filters.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 text-[11px] uppercase text-gray-500 font-bold tracking-wider">
                  <tr>
                    <th className="px-4 py-3 w-20">Preview</th>
                    <th className="px-4 py-3">Filename / Tags</th>
                    <th className="px-4 py-3 w-24">Size</th>
                    <th className="px-4 py-3 w-40">Uploader</th>
                    <th className="px-4 py-3 w-32">Date</th>
                    <th className="px-4 py-3 w-24 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {images.map((img) => (
                    <tr key={img._id} className="hover:bg-blue-50/20 group transition-colors">
                      {/* Preview */}
                      <td className="px-4 py-3">
                        <div className="relative h-12 w-16 rounded overflow-hidden border border-gray-200 bg-gray-100 shadow-sm">
                          <Image
                            src={img.fileUrl}
                            alt="preview"
                            fill
                            className="object-cover"
                          />
                        </div>
                      </td>

                      {/* Info & Tags */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1 max-w-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-800 truncate" title={img.originalName}>
                              {img.originalName}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {img.tags && img.tags.length > 0 ? (
                                img.tags.map((tag, idx) => (
                                    <span key={idx} className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-[10px] rounded border border-gray-200">
                                        #{tag}
                                    </span>
                                ))
                            ) : (
                                <span className="text-[10px] text-gray-400 italic">No tags</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Size */}
                      <td className="px-4 py-3 text-xs text-gray-500 font-mono">
                        {formatBytes(img.fileSize)}
                      </td>

                      {/* Uploader */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col">
                          <span className="text-xs font-medium text-gray-700 truncate w-32">
                            {img.uploaderName || img.uploaderUsername || 'Unknown'}
                          </span>
                          <span className={`text-[9px] uppercase font-bold ${
                            img.isGuestUploader ? 'text-orange-500' : 'text-blue-600'
                          }`}>
                            {img.isGuestUploader ? 'Guest' : 'Admin'}
                          </span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {new Date(img.createdAt).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                           <button 
                            onClick={() => openEditModal(img)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors"
                            title="Edit Details"
                          >
                            ✎
                          </button>
                          <button
                            onClick={() => copyToClipboard(img.fileUrl)}
                            className="p-1.5 text-gray-400 hover:text-green-600 rounded hover:bg-green-50 transition-colors"
                            title="Copy Link"
                          >
                            📋
                          </button>
                          <button
                            onClick={() => handleDelete(img._id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {images.length > 0 && (
            <div className="border-t border-gray-200 px-4 py-3 flex items-center justify-between bg-gray-50 text-xs">
              <span className="text-gray-500">
                Page <span className="font-medium">{pagination.page}</span> of <span className="font-medium">{pagination.totalPages}</span>
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="px-3 py-1 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                  className="px-3 py-1 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}