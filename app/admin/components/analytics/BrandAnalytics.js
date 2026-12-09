// app/components/analytics/BrandAnalytics.js
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

const BrandAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('totalMobiles');
  const [error, setError] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [brandsPerPage, setBrandsPerPage] = useState(15);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/dashboard/mobile-analytics', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to fetch analytics`);
      }

      const result = await response.json();
      if (result.status === 'success' && result.data) {
        setAnalytics(result.data);
        console.log('Analytics data loaded:', result.data);
      } else {
        throw new Error(result.error || 'Invalid response format');
      }
    } catch (error) {
      console.error('Analytics fetch error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading brand analytics...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <div className="text-red-600 mb-2">Error loading analytics:</div>
          <div className="text-red-500 text-sm">{error}</div>
        </div>
        <button 
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!analytics || !analytics.brandStats) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-600 mb-4">No analytics data available</div>
        <button 
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Reload
        </button>
      </div>
    );
  }

  // Safely filter brands based on selection
  let filteredBrands = [];
  if (analytics.brandStats && Array.isArray(analytics.brandStats)) {
    filteredBrands = [...analytics.brandStats];
    
    if (filterBy === 'outdated') {
      filteredBrands = analytics.brandStats.filter(b => b.yearsSinceLastRelease >= 3);
    } else if (filterBy === 'critical') {
      filteredBrands = analytics.brandStats.filter(b => b.priority === 'Critical');
    } else if (filterBy === 'needs-update') {
      filteredBrands = analytics.brandStats.filter(b => b.needsUpdateCount > 0);
    }
  }

  const sortedBrandStats = filteredBrands.sort((a, b) => {
    const aValue = a[sortBy] || 0;
    const bValue = b[sortBy] || 0;
    return bValue - aValue;
  });
  
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#EC4899'];
  
  // Compact pie chart data - top 6 brands only
  const pieData = sortedBrandStats.slice(0, 6).map((brand, index) => ({
    name: brand.brand,
    value: brand.totalMobiles || 0,
    color: colors[index % colors.length]
  }));

  // Compact health score data - top 8 brands only
  const healthScoreData = sortedBrandStats.slice(0, 8).map(brand => ({
    brand: brand.brand.length > 10 ? brand.brand.substring(0, 10) + '...' : brand.brand,
    healthScore: brand.healthScore || 0,
    totalMobiles: brand.totalMobiles || 0,
    yearsSince: brand.yearsSinceLastRelease || 0
  }));

  // Monthly trends data (if available)
  const monthlyTrendsData = analytics.monthlyTrends?.slice(-6) || [];

  // Safe calculations with fallbacks
  const totalBrands = analytics.brandStats?.length || 0;
  const outdatedBrands = analytics.outdatedBrands?.length || 0;
  const criticalBrands = analytics.brandStats?.filter(b => b.priority === 'Critical')?.length || 0;
  const avgHealthScore = totalBrands > 0 ? 
    Math.round(analytics.brandStats.reduce((sum, b) => sum + (b.healthScore || 0), 0) / totalBrands) : 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Brand Analytics Dashboard</h1>
          <p className="text-gray-600">Comprehensive brand performance analysis</p>
        </div>
        <div className="flex items-center gap-4">
          <select
            value={filterBy}
            onChange={(e) => setFilterBy(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="all">All Brands ({totalBrands})</option>
            <option value="outdated">Outdated Brands ({outdatedBrands})</option>
            <option value="critical">Critical Priority ({criticalBrands})</option>
            <option value="needs-update">Needs Updates</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value="totalMobiles">Total Mobiles</option>
            <option value="yearsSinceLastRelease">Years Since Release</option>
            <option value="needsUpdateCount">Needs Updates</option>
            <option value="healthScore">Health Score</option>
            <option value="avgViews">Average Views</option>
          </select>
          <select
            value={brandsPerPage}
            onChange={(e) => setBrandsPerPage(Number(e.target.value))}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm"
          >
            <option value={15}>Show 15</option>
            <option value={25}>Show 25</option>
            <option value={50}>Show 50</option>
            <option value={-1}>Show All</option>
          </select>
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Enhanced Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
          <h3 className="text-lg font-semibold text-gray-900">Total Brands</h3>
          <p className="text-3xl font-bold text-blue-600">{totalBrands}</p>
          <p className="text-sm text-gray-600">Active brands</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-red-500">
          <h3 className="text-lg font-semibold text-gray-900">Outdated Brands</h3>
          <p className="text-3xl font-bold text-red-600">{outdatedBrands}</p>
          <p className="text-sm text-gray-600">3+ years old releases</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
          <h3 className="text-lg font-semibold text-gray-900">Top Performer</h3>
          <p className="text-xl font-bold text-green-600">{sortedBrandStats[0]?.brand || 'N/A'}</p>
          <p className="text-sm text-gray-600">{sortedBrandStats[0]?.totalMobiles || 0} mobiles</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-orange-500">
          <h3 className="text-lg font-semibold text-gray-900">Critical Priority</h3>
          <p className="text-3xl font-bold text-orange-600">{criticalBrands}</p>
          <p className="text-sm text-gray-600">need immediate attention</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-purple-500">
          <h3 className="text-lg font-semibold text-gray-900">Avg Health Score</h3>
          <p className="text-3xl font-bold text-purple-600">{avgHealthScore}</p>
          <p className="text-sm text-gray-600">out of 100</p>
        </div>
      </div>

      {/* Critical Brands Alert */}
      {outdatedBrands > 0 && analytics.outdatedBrands && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Brands Requiring Immediate Attention</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>The following brands haven't released new mobiles in years:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {analytics.outdatedBrands.slice(0, 8).map(brand => (
                    <span key={brand.brand} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      {brand.brand} ({brand.latestReleaseYear || 'Unknown'})
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Brand Health Analysis - Compact */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Brand Health Analysis</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={healthScoreData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="brand" angle={-45} textAnchor="end" height={60} fontSize={10} />
              <YAxis fontSize={10} />
              <Tooltip 
                formatter={(value, name) => [
                  name === 'healthScore' ? `${value}%` : value,
                  name === 'healthScore' ? 'Health Score' : name === 'totalMobiles' ? 'Mobiles' : 'Years Since'
                ]}
              />
              <Bar dataKey="healthScore" fill="#10B981" name="Health Score" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Market Share - Compact */}
        <div className="bg-white p-4 rounded-lg shadow-md">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Market Share (Top 6)</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name.substring(0, 8)} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Activity Trends */}
        {monthlyTrendsData.length > 0 && (
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Recent Activity Trends</h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={monthlyTrendsData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" fontSize={10} />
                <YAxis fontSize={10} />
                <Tooltip />
                <Line type="monotone" dataKey="created" stroke="#3B82F6" strokeWidth={2} name="Created" />
                <Line type="monotone" dataKey="updated" stroke="#10B981" strokeWidth={2} name="Updated" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-4 rounded-lg text-white">
          <h3 className="text-sm font-medium">Total Mobile Devices</h3>
          <p className="text-2xl font-bold">{analytics.totalMobiles || 0}</p>
        </div>
        <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 rounded-lg text-white">
          <h3 className="text-sm font-medium">Active Devices</h3>
          <p className="text-2xl font-bold">{analytics.activeMobiles || 0}</p>
        </div>
        <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 p-4 rounded-lg text-white">
          <h3 className="text-sm font-medium">Need Updates</h3>
          <p className="text-2xl font-bold">{analytics.needsUpdate || 0}</p>
        </div>
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-4 rounded-lg text-white">
          <h3 className="text-sm font-medium">Recent Updates</h3>
          <p className="text-2xl font-bold">{analytics.recentlyUpdated || 0}</p>
        </div>
      </div>

      {/* Compact Brand Table */}
      {sortedBrandStats.length > 0 && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              Brand Overview ({filteredBrands.length} brands)
            </h2>
            <div className="flex items-center gap-2">
              {brandsPerPage !== -1 && sortedBrandStats.length > brandsPerPage && (
                <button
                  onClick={() => setShowAllBrands(!showAllBrands)}
                  className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                >
                  {showAllBrands ? 'Show Less' : `Show All ${sortedBrandStats.length}`}
                </button>
              )}
              <span className="text-sm text-gray-500">
                Displaying {brandsPerPage === -1 ? sortedBrandStats.length : 
                          showAllBrands ? sortedBrandStats.length : 
                          Math.min(brandsPerPage, sortedBrandStats.length)} brands
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Brand</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mobiles</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Latest</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Age</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Updates</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Health</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {(brandsPerPage === -1 || showAllBrands ? sortedBrandStats : sortedBrandStats.slice(0, brandsPerPage)).map((brand, index) => (
                  <tr key={brand.brand} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-600">#{index + 1}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900 text-sm">{brand.brand}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">{brand.totalMobiles || 0}</div>
                      <div className="text-xs text-gray-500">{brand.activeMobiles || 0} active</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {brand.latestReleaseYear || 'Unknown'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-semibold ${
                        (brand.yearsSinceLastRelease || 0) >= 4 ? 'text-red-600' :
                        (brand.yearsSinceLastRelease || 0) >= 2 ? 'text-orange-600' : 'text-green-600'
                      }`}>
                        {brand.yearsSinceLastRelease || 0}y
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-900">{brand.needsUpdateCount || 0}</div>
                      <div className="text-xs text-gray-500">
                        {(brand.totalMobiles || 0) > 0 ? 
                          Math.round(((brand.needsUpdateCount || 0) / brand.totalMobiles) * 100) : 0}%
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className="text-sm font-semibold text-gray-900">{brand.healthScore || 0}%</div>
                        <div className="ml-2 w-12 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              (brand.healthScore || 0) >= 70 ? 'bg-green-500' :
                              (brand.healthScore || 0) >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${brand.healthScore || 0}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        brand.status === 'Outdated' ? 'bg-red-100 text-red-800' :
                        brand.status === 'Active' ? 'bg-green-100 text-green-800' :
                        brand.status === 'Needs Attention' ? 'bg-orange-100 text-orange-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {brand.status || 'Unknown'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Table Footer with Summary */}
          <div className="bg-gray-50 px-4 py-3 flex justify-between items-center text-sm text-gray-600">
            <div>
              {brandsPerPage === -1 ? (
                <span>Showing all {sortedBrandStats.length} brands</span>
              ) : showAllBrands ? (
                <span>Showing all {sortedBrandStats.length} of {filteredBrands.length} brands</span>
              ) : (
                <span>Showing {Math.min(brandsPerPage, sortedBrandStats.length)} of {sortedBrandStats.length} brands</span>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span>Filter: {filterBy === 'all' ? 'All Brands' : filterBy.replace('-', ' ')}</span>
              <span>•</span>
              <span>Sort: {sortBy.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</span>
            </div>
          </div>
        </div>
      )}

      {/* Processing Time Footer */}
      <div className="text-center text-sm text-gray-500 border-t pt-4">
        <div className="flex justify-center items-center gap-4">
          <span>Data processed in {analytics.processingTime || 'N/A'}</span>
          <span>•</span>
          <span>Last updated: {
            analytics.timestamp ? new Date(analytics.timestamp).toLocaleString() : 'Unknown'
          }</span>
          <span>•</span>
          <span className="text-green-600">Live Data</span>
        </div>
      </div>
    </div>
  );
};

export default BrandAnalytics;