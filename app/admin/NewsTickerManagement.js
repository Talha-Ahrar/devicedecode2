import React, { useState, useEffect, useMemo } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { countries as countryList } from 'countries-list';

// Constants
const ITEMS_PER_PAGE = 5;

// Utility Components
const StatusBadge = ({ isActive, type }) => {
  const getStatusClasses = (active, itemType) => {
    if (itemType === 'ticker') {
      return active 
        ? 'bg-green-100 text-green-700' 
        : 'bg-red-100 text-red-700';
    }
    return active 
      ? 'bg-blue-100 text-blue-700' 
      : 'bg-purple-100 text-purple-700';
  };

  return (
    <span className={`px-3 py-1 inline-flex text-xs font-medium rounded-full ${
      getStatusClasses(isActive, type)
    }`}>
      {type === 'ticker' 
        ? (isActive ? 'Active' : 'Inactive') 
        : (isActive ? 'Internal' : 'Promotional')
      }
    </span>
  );
};


const TickerDetails = ({ ticker }) => {
  // Helper function to truncate text
  const truncate = (text, maxLength = 10) => {
    if (!text) return '';
    return text.length > maxLength 
      ? `${text.slice(0, maxLength)}...` 
      : text;
  };

  return (
    <td className="px-6 py-4">
      <div className="text-sm font-medium text-gray-900" title={ticker.title}>
        {truncate(ticker.title)}
      </div>
      <div className="text-sm text-gray-500" title={ticker.description}>
        {truncate(ticker.description)}
      </div>
      {ticker.link && (
        <a 
          href={ticker.link} 
          target="_blank" 
          rel="noopener"
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {truncate(ticker.link)}
        </a>
      )}
    </td>
  );
};
const TickerDuration = ({ startDate, endDate }) => {
  const isExpired = new Date() > new Date(endDate);
  return (
    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
      <div>From: {new Date(startDate).toLocaleDateString()}</div>
      <div>To: {new Date(endDate).toLocaleDateString()}</div>
      {isExpired && (
        <span className="text-xs text-red-600 font-medium">Expired</span>
      )}
    </td>
  );
};

const CompanyInfo = ({ ticker }) => {
  if (ticker.tickerType !== 'promotional') return null;
  
  return (
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="text-sm text-gray-500">
        <div className="font-medium">{ticker.companyName}</div>
        <div>{ticker.companyEmail}</div>
        {ticker.companyContact && (
          <div className="text-xs">{ticker.companyContact}</div>
        )}
      </div>
    </td>
  );
};

const TickerActions = ({ 
  ticker, 
  onEdit, 
  onToggleStatus, 
  onDelete 
}) => (
  <td className="px-6 py-4 whitespace-nowrap text-sm">
    <div className="flex space-x-3">
      <button
        onClick={() => onEdit(ticker)}
        className="text-blue-600 hover:text-blue-900 transition-colors"
      >
        Edit
      </button>
      <button
        onClick={() => onToggleStatus(ticker._id, ticker.isActive)}
        className="text-indigo-600 hover:text-indigo-900 transition-colors"
      >
        Toggle Status
      </button>
      <button
        onClick={() => onDelete(ticker._id)}
        className="text-red-600 hover:text-red-900 transition-colors"
      >
        Delete
      </button>
    </div>
  </td>
);

const Pagination = ({ 
  currentPage, 
  totalPages, 
  filteredTickers, 
  itemsPerPage, 
  onPageChange 
}) => {
  if (totalPages <= 0) return null;

  return (
    <div className="flex items-center justify-between bg-white px-4 py-3 border-t border-gray-200 sm:px-6 admin-surface">
      <div className="flex items-center">
        <p className="text-sm text-gray-700">
          Showing{' '}
          <span className="font-medium">
            {(currentPage - 1) * itemsPerPage + 1}
          </span>
          {' '}-{' '}
          <span className="font-medium">
            {Math.min(currentPage * itemsPerPage, filteredTickers.length)}
          </span>
          {' '}of{' '}
          <span className="font-medium">{filteredTickers.length}</span> results
        </p>
      </div>
      
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
          disabled={currentPage === 1}
          className="px-3 py-1 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Previous
        </button>
        
        <div className="flex gap-1">
          {[...Array(totalPages)].map((_, index) => (
            <button
              key={index + 1}
              onClick={() => onPageChange(index + 1)}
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
          onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
          disabled={currentPage === totalPages}
          className="px-3 py-1 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default function NewsTickerManagement() {
  const [tickers, setTickers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchQueryCountry, setSearchQueryCountry] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTicker, setEditingTicker] = useState(null);

  // Country Options Memoization
  const countryOptions = useMemo(() => {
    const options = Object.entries(countryList).map(([code, data]) => ({
      code,
      name: data.name
    }));
    return [{ code: 'ALL', name: 'Worldwide' }, ...options.sort((a, b) => a.name.localeCompare(b.name))];
  }, []);

  const [filteredCountries, setFilteredCountries] = useState(countryOptions);

  // Initial Form Data
  const [formData, setFormData] = useState({
    title: '',
    link: '',
    description: '',
    isActive: true,
    startDate: '',
    endDate: '',
    companyEmail: '',
    companyName: '',
    companyContact: '',
    tickerType: 'internal',
    countries: ['ALL']
  });

  // Fetch Tickers on Component Mount
  useEffect(() => {
    fetchTickers();
  }, []);

  // API Calls
  const fetchTickers = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/dashboard/news-tickers?action=list');
      const data = await response.json();
      if (response.ok) {
        setTickers(data.tickers || []);
      } else {
        toast.error(data.error || 'Failed to fetch tickers');
      }
    } catch (error) {
      console.error('Fetch Tickers Error:', error);
      toast.error('Failed to fetch tickers');
    } finally {
      setLoading(false);
    }
  };

  // Form Submission Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.title.trim() || !formData.description.trim() || !formData.startDate || !formData.endDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    const startDate = new Date(formData.startDate);
    const endDate = new Date(formData.endDate);
    if (endDate < startDate) {
      toast.error('End date cannot be before start date');
      return;
    }

    if (formData.tickerType === 'promotional' && (!formData.companyEmail || !formData.companyName)) {
      toast.error('Company email and name are required for promotional tickers');
      return;
    }

    // API Call
    setLoading(true);
    try {
      const response = await fetch('/api/dashboard/news-tickers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          action: editingTicker ? 'update' : 'create',
          tickerId: editingTicker?._id
        })
      });

      const data = await response.json();
      if (response.ok) {
        toast.success(editingTicker ? 'Ticker updated successfully' : 'Ticker created successfully');
        resetForm();
        fetchTickers();
      } else {
        toast.error(data.error || 'Operation failed');
      }
    } catch (error) {
      toast.error(editingTicker ? 'Failed to update ticker' : 'Failed to create ticker');
    } finally {
      setLoading(false);
    }
  };

  // Form Reset
  const resetForm = () => {
    setFormData({
      title: '',
      link: '',
      description: '',
      isActive: true,
      startDate: '',
      endDate: '',
      companyEmail: '',
      companyName: '',
      companyContact: '',
      tickerType: 'internal',
      countries: ['ALL']
    });
    setEditingTicker(null);
    setShowCreateForm(false);
  };

  // Edit Ticker
  const handleEdit = (ticker) => {
    setEditingTicker(ticker);
    setFormData({
      title: ticker.title || '',
      link: ticker.link || '',
      description: ticker.description || '',
      isActive: Boolean(ticker.isActive),
      startDate: ticker.startDate ? new Date(ticker.startDate).toISOString().split('T')[0] : '',
      endDate: ticker.endDate ? new Date(ticker.endDate).toISOString().split('T')[0] : '',
      companyEmail: ticker.companyEmail || '',
      companyName: ticker.companyName || '',
      companyContact: ticker.companyContact || '',
      tickerType: ticker.tickerType || 'internal',
      countries: ticker.countries || ['ALL']
    });
    setShowCreateForm(true);
  };

  // Update Ticker Status
  const handleUpdateStatus = async (tickerId, isActive) => {
    try {
      const response = await fetch('/api/dashboard/news-tickers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateStatus', tickerId, isActive: !isActive })
      });

      if (response.ok) {
        toast.success('Status updated successfully');
        fetchTickers();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to update status');
      }
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  // Delete Ticker
  const handleDelete = async (tickerId) => {
    if (!window.confirm('Are you sure you want to delete this ticker?')) return;
    
    try {
      const response = await fetch('/api/dashboard/news-tickers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', tickerId })
      });

      if (response.ok) {
        toast.success('Ticker deleted successfully');
        fetchTickers();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete ticker');
      }
    } catch (error) {
      toast.error('Failed to delete ticker');
    }
  };

  // Create Form Toggle
  const handleCreateClick = () => {
    setShowCreateForm(prev => !prev);
    if (showCreateForm) {
      resetForm();
    } else {
      setEditingTicker(null);
      setFormData({
        title: '',
        link: '',
        description: '',
        isActive: true,
        startDate: '',
        endDate: '',
        companyEmail: '',
        companyName: '',
        companyContact: '',
        tickerType: 'internal',
        countries: ['ALL']
      });
    }
  };

  // Country Search Handler
  const handleCountrySearch = (query) => {
    setSearchQueryCountry(query);
    if (!query.trim()) {
      setFilteredCountries(countryOptions);
      return;
    }
    
    const searchValue = query.toLowerCase();
    const filtered = countryOptions.filter(country => 
      country.code === 'ALL' || country.name.toLowerCase().includes(searchValue)
    );
    setFilteredCountries(filtered);
  };

  // Filtered Tickers
  const filteredTickers = useMemo(() => {
    if (!Array.isArray(tickers)) return [];
    return tickers.filter(ticker =>
      (ticker.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ticker.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ticker.companyName || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [tickers, searchQuery]);

  // Pagination Calculations
  const totalPages = Math.ceil(filteredTickers.length / ITEMS_PER_PAGE);
  const paginatedTickers = filteredTickers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-gray-50 admin-theme">
      <Toaster position="top-left" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            News Ticker Management
          </h1>
          
          <div className="flex gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none md:w-64">
              <input
                type="text"
                placeholder="Search tickers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-4 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <span className="absolute right-3 top-2.5 text-gray-400">🔍</span>
            </div>
            
            <button
              onClick={handleCreateClick}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {showCreateForm ? '✕ Close' : '+ Create New'}
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-5 gap-8">
          {showCreateForm && (
            <div className="md:col-span-2">
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 admin-surface">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  {editingTicker ? 'Edit News Ticker' : 'Create News Ticker'}
                </h2>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter ticker title"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Link (Optional)</label>
                    <input
                      type="url"
                      value={formData.link}
                      onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter related link"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter ticker description"
                      rows={3}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
                      <input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
                      <input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search countries..."
                      value={searchQueryCountry}
                      onChange={(e) => handleCountrySearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    />
                    <span className="absolute left-3 top-2.5 text-gray-400">
                      🔍
                    </span>
                  </div>
  
                  <div className="border border-gray-300 rounded-lg bg-white admin-surface">
                    <div className="p-2 border-b border-gray-200 admin-surface-2">
                      <label className="flex items-center space-x-2 p-2 hover:bg-blue-50 rounded transition-colors">
                        <input
                          type="checkbox"
                          checked={formData.countries?.includes('ALL')}
                          onChange={(e) => {
                            const isChecked = e.target.checked;
                            setFormData({ 
                              ...formData, 
                              countries: isChecked ? ['ALL'] : [] 
                            });
                          }}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm font-medium text-gray-900">Worldwide (All Countries)</span>
                      </label>
                    </div>

                    <div className="divide-y divide-gray-100 max-h-48 overflow-y-auto">
                      <div className="p-1">
                        {filteredCountries
                          .filter(country => country.code !== 'ALL')
                          .map((country) => (
                            <label 
                              key={country.code} 
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded-md transition-colors cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={formData.countries?.includes(country.code)}
                                onChange={(e) => {
                                  const isChecked = e.target.checked;
                                  let newCountries;

                                  if (isChecked) {
                                    newCountries = [
                                      ...(formData.countries || []).filter(c => c !== 'ALL'),
                                      country.code
                                    ];
                                  } else {
                                    newCountries = (formData.countries || []).filter(
                                      c => c !== country.code && c !== 'ALL'
                                    );
                                  }

                                  setFormData({ ...formData, countries: newCountries });
                                }}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
                              />
                              <div className="flex items-center space-x-2">
                                <span className="text-sm text-gray-700">{country.name}</span>
                                <span className="text-xs text-gray-400">({country.code})</span>
                              </div>
                            </label>
                          ))}
                      </div>
                    </div>
                  </div>
  
                  <div className="text-xs text-gray-500 mt-1">
                    {formData.countries?.includes('ALL') 
                      ? 'Selected: Worldwide' 
                      : `Selected: ${formData.countries?.length || 0} countries`
                    }
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Ticker Type</label>
                    <select
                      value={formData.tickerType}
                      onChange={(e) => setFormData({ ...formData, tickerType: e.target.value })}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="internal">Internal</option>
                      <option value="promotional">Promotional</option>
                    </select>
                  </div>

                  {formData.tickerType === 'promotional' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Company Name</label>
                        <input
                          type="text"
                          value={formData.companyName}
                          onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter company name"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Company Email</label>
                        <input
                          type="email"
                          value={formData.companyEmail}
                          onChange={(e) => setFormData({ ...formData, companyEmail: e.target.value })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                          placeholder="Enter company email"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Company Contact (Optional)</label>
                        <input
                          type="text"
                          value={formData.companyContact}
                          onChange={(e) => setFormData({ ...formData, companyContact: e.target.value })}
                          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                          placeholder="Enter contact person/number"
                        />
                      </div>
                    </>
                  )}

                  <div className="flex items-center">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Active</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : editingTicker ? 'Update Ticker' : 'Create Ticker'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Table Section */}
          <div className={showCreateForm ? "md:col-span-3" : "md:col-span-5"}>
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden admin-surface">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr className="bg-gray-50 admin-surface-2">
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company Info</th>
                      <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {paginatedTickers.map((ticker, index) => (
                      <tr key={ticker._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {(currentPage - 1) * ITEMS_PER_PAGE + index + 1}
                        </td>
                        <TickerDetails ticker={ticker} />
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge 
                            isActive={ticker.tickerType === 'internal'} 
                            type="type" 
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge 
                            isActive={ticker.isActive} 
                            type="ticker" 
                          />
                        </td>
                        <TickerDuration 
                          startDate={ticker.startDate} 
                          endDate={ticker.endDate} 
                        />
                        <CompanyInfo ticker={ticker} />
                        <TickerActions 
                          ticker={ticker} 
                          onEdit={handleEdit}
                          onToggleStatus={handleUpdateStatus}
                          onDelete={handleDelete}
                        />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <Pagination 
                currentPage={currentPage}
                totalPages={totalPages}
                filteredTickers={filteredTickers}
                itemsPerPage={ITEMS_PER_PAGE}
                onPageChange={setCurrentPage}
              />
            </div>
            </div>
        </div>
      </div>
      </div>
  

  );
}