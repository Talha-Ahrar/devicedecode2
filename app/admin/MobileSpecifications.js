import React, { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';

const ITEMS_PER_PAGE = 5;

export default function MobileSpecifications() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    subnames: [''],
    isActive: true
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard/mobile-specs-heading?action=list');
      const data = await res.json();
      if (data.success) {
        setCategories(data.categories);
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to fetch categories');
    }
    setLoading(false);
  };

  const handleAddSubname = () => {
    setFormData(prev => ({
      ...prev,
      subnames: [...prev.subnames, '']
    }));
  };

  const handleRemoveSubname = (index) => {
    setFormData(prev => ({
      ...prev,
      subnames: prev.subnames.filter((_, i) => i !== index)
    }));
  };

  const handleSubnameChange = (index, value) => {
    setFormData(prev => ({
      ...prev,
      subnames: prev.subnames.map((subname, i) => (i === index ? value : subname))
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Category name is required');
      return;
    }
    if (formData.subnames.some(subname => !subname.trim())) {
      toast.error('All sub-specifications must have a name');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/dashboard/mobile-specs-heading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          action: editingCategory ? 'update' : 'create',
          categoryId: editingCategory?._id
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(editingCategory ? 'Category updated successfully' : 'Category created successfully');
        setFormData({ name: '', subnames: [''], isActive: true });
        setEditingCategory(null);
        setShowCreateForm(false);
        fetchCategories();
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error(editingCategory ? 'Failed to update category' : 'Failed to create category');
    }
    setLoading(false);
  };

  const handleEdit = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      subnames: category.subnames,
      isActive: category.isActive
    });
    setShowCreateForm(true);
  };

  const handleUpdateStatus = async (categoryId, isActive) => {
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard/mobile-specs-heading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateStatus', categoryId, isActive: !isActive })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Status updated successfully');
        fetchCategories();
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
    setLoading(false);
  };

  const handleDelete = async (categoryId) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    
    setLoading(true);
    try {
      const res = await fetch('/api/dashboard/mobile-specs-heading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', categoryId })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Category deleted successfully');
        fetchCategories();
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to delete category');
    }
    setLoading(false);
  };

  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredCategories.length / ITEMS_PER_PAGE);
  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-gray-50 admin-theme">
      <Toaster position="top-left" />
    

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Mobile Specifications
          </h1>
          
          <div className="flex gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none md:w-64">
              <input
                type="text"
                placeholder="Search categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              />
              <span className="absolute right-3 top-2.5 text-gray-400">🔍</span>
            </div>
            
            <button
              onClick={() => {
                setShowCreateForm(!showCreateForm);
                if (!showCreateForm) {
                  setEditingCategory(null);
                  setFormData({ name: '', subnames: [''], isActive: true });
                }
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2"
            >
              {showCreateForm ? '✕ Close' : '+ Create New'}
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-5 gap-8">
          {/* Form Section */}
          {showCreateForm && (
            <div className="md:col-span-2">
              <div className="bg-white admin-surface rounded-xl shadow-lg p-6 border border-gray-100">
                <h2 className="text-xl font-semibold text-gray-800 mb-6">
                  {editingCategory ? 'Edit Category' : 'Create Category'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category Name</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="Enter category name"
                      required
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="block text-sm font-medium text-gray-700">Sub-specifications</label>
                      <button
                        type="button"
                        onClick={handleAddSubname}
                        className="inline-flex items-center px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-all"
                      >
                        + Add New
                      </button>
                    </div>
                    
                    {formData.subnames.map((subname, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="text"
                          value={subname}
                          onChange={(e) => handleSubnameChange(index, e.target.value)}
                          className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                          placeholder="Enter sub-specification"
                          required
                        />
                        {formData.subnames.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSubname(index)}
                            className="px-3 text-red-500 hover:text-red-600 transition-all"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Active Status</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : editingCategory ? 'Update Category' : 'Create Category'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Table Section */}
          <div className={showCreateForm ? "md:col-span-3" : "md:col-span-5"}>
            <div className="bg-white admin-surface rounded-xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr className="bg-gray-50 admin-surface-2">
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sub-specifications</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {paginatedCategories.map((category, index) => (
                      <tr key={category._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{category.name}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-2">
                            {category.subnames.map((subname, index) => (
                              <span
                                key={index}
                                className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm"
                              >
                                {subname}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 inline-flex text-xs font-medium rounded-full ${
                            category.isActive 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {category.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="flex space-x-3">
                            <button
                              onClick={() => handleEdit(category)}
                              className="text-blue-600 hover:text-blue-900 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(category._id, category.isActive)}
                              className="text-indigo-600 hover:text-indigo-900 transition-colors"
                            >
                              Toggle Status
                            </button>
                            <button
                              onClick={() => handleDelete(category._id)}
                              className="text-red-600 hover:text-red-900 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
               {/* Pagination */}
               {totalPages > 0 && (
                <div className="flex items-center justify-between bg-white admin-surface px-4 py-3 border-t border-gray-200 sm:px-6">
                  <div className="flex items-center">
                    <p className="text-sm text-gray-700">
                      Showing{' '}
                      <span className="font-medium">
                        {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                      </span>
                      {' '}-{' '}
                      <span className="font-medium">
                        {Math.min(currentPage * ITEMS_PER_PAGE, filteredCategories.length)}
                      </span>
                      {' '}of{' '}
                      <span className="font-medium">{filteredCategories.length}</span> results
                    </p>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    
                    <div className="flex gap-1">
                      {[...Array(totalPages)].map((_, index) => (
                        <button
                          key={index + 1}
                          onClick={() => setCurrentPage(index + 1)}
                          className={`px-3 py-1 rounded-lg text-sm font-medium ${
                            currentPage === index + 1
                              ? 'bg-blue-600 text-white'
                              : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {index + 1}
                        </button>
                      ))}
                    </div>
                    
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}