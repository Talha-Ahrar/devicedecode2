import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Eye,
  Heart,
  User,
  Filter,
  Smartphone,
  Newspaper,
  FileText,
  Laptop,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  CheckCircle,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  BarChart3,
  Users,
  Award,
  Layers,
  Clock
} from 'lucide-react';

// Gradient Stats Card Component
const StatsCard = ({ icon: Icon, title, value, subtitle, gradient, change }) => (
  <div className={`bg-gradient-to-br ${gradient} rounded-xl p-5 text-white shadow-lg`}>
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-white/80 text-xs font-medium uppercase tracking-wide">{title}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
        {subtitle && <p className="text-xs text-white/70 mt-1">{subtitle}</p>}
      </div>
      <div className="flex flex-col items-end gap-2">
        <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
          <Icon className="w-5 h-5" />
        </div>
        {change !== undefined && change !== null && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
            change >= 0 ? 'bg-white/20' : 'bg-red-500/30'
          }`}>
            {change >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
            {Math.abs(change)}%
          </div>
        )}
      </div>
    </div>
  </div>
);

// Content Type Card Component
const ContentTypeCard = ({ type, icon: Icon, stats, gradient, iconBg }) => {
  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num?.toString() || '0';
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      <div className={`bg-gradient-to-r ${gradient} p-4`}>
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 ${iconBg} rounded-xl flex items-center justify-center`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
          <div className="text-white">
            <h3 className="text-lg font-bold capitalize">{type}</h3>
            <p className="text-white/80 text-sm">{stats?.totalItems || 0} items total</p>
          </div>
        </div>
      </div>
      <div className="p-4 grid grid-cols-2 gap-4">
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-center gap-1 text-purple-600 mb-1">
            <Eye className="w-4 h-4" />
          </div>
          <p className="text-xl font-bold text-gray-800">{formatNumber(stats?.totalViews || 0)}</p>
          <p className="text-xs text-gray-500">Total Views</p>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-center gap-1 text-pink-600 mb-1">
            <Heart className="w-4 h-4" />
          </div>
          <p className="text-xl font-bold text-gray-800">{formatNumber(stats?.totalFavorites || 0)}</p>
          <p className="text-xs text-gray-500">Favorites</p>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-center gap-1 text-emerald-600 mb-1">
            <CheckCircle className="w-4 h-4" />
          </div>
          <p className="text-xl font-bold text-gray-800">{stats?.activeItems || 0}</p>
          <p className="text-xs text-gray-500">Active</p>
        </div>
        <div className="text-center p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-center gap-1 text-blue-600 mb-1">
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="text-xl font-bold text-gray-800">{Math.round(stats?.avgViews || 0)}</p>
          <p className="text-xs text-gray-500">Avg Views</p>
        </div>
      </div>
    </div>
  );
};

// Custom Tooltip for Charts
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 text-white px-3 py-2 rounded-lg shadow-xl text-sm">
        <p className="font-medium mb-1">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-xs" style={{ color: entry.color }}>
            {entry.name}: {entry.value?.toLocaleString()}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// Author Badge Component
const AuthorTypeBadge = ({ type }) => {
  const colors = {
    admin: 'bg-red-100 text-red-700',
    superuser: 'bg-purple-100 text-purple-700',
    editor: 'bg-blue-100 text-blue-700'
  };
  return (
    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${colors[type] || 'bg-gray-100 text-gray-600'}`}>
      {type}
    </span>
  );
};

// Content Type Badge Component
const ContentTypeBadge = ({ type }) => {
  const config = {
    mobiles: { color: 'bg-blue-100 text-blue-700', icon: Smartphone },
    news: { color: 'bg-red-100 text-red-700', icon: Newspaper },
    articles: { color: 'bg-green-100 text-green-700', icon: FileText },
    gadgets: { color: 'bg-purple-100 text-purple-700', icon: Laptop }
  };
  const { color, icon: Icon } = config[type] || { color: 'bg-gray-100 text-gray-600', icon: FileText };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${color}`}>
      <Icon className="w-3 h-3" />
      {type}
    </span>
  );
};

const ContentAnalyticsOverview = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    contentType: '',
    authorId: '',
    dateFrom: '',
    dateTo: '',
    minViews: '',
    maxViews: '',
    isActive: '',
    sortBy: 'views',
    sortOrder: 'desc',
    page: 1,
    limit: 20
  });
  const [showFilters, setShowFilters] = useState(false);
  const [authorsList, setAuthorsList] = useState([]);
  const [loadingAuthors, setLoadingAuthors] = useState(false);

  useEffect(() => {
    fetchAnalytics();
    loadAuthorsList();
  }, []);

  useEffect(() => {
    if (filters.page > 1) {
      fetchAnalytics();
    }
  }, [filters.page]);

  const loadAuthorsList = async () => {
    try {
      setLoadingAuthors(true);
      const response = await fetch('/api/dashboard/authors-list', {
        method: 'GET',
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setAuthorsList(result.authors || []);
        }
      }
    } catch {
      // Silent fail
    } finally {
      setLoadingAuthors(false);
    }
  };

  const fetchAnalytics = async (newFilters = null) => {
    try {
      setLoading(true);
      setError('');

      const currentFilters = newFilters || filters;
      const queryParams = new URLSearchParams();

      Object.entries(currentFilters).forEach(([key, value]) => {
        if (value !== '' && value !== null && value !== undefined) {
          queryParams.append(key, value);
        }
      });

      const response = await fetch(`/api/dashboard/content-analytics?${queryParams}`, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: Failed to fetch analytics`);
      }

      const result = await response.json();
      if (result.status === 'success' && result.data) {
        setAnalytics(result.data);
      } else {
        throw new Error(result.error || 'Invalid response format');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleFilterSubmit = () => {
    fetchAnalytics(filters);
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const clearFilters = () => {
    const resetFilters = {
      contentType: '',
      authorId: '',
      dateFrom: '',
      dateTo: '',
      minViews: '',
      maxViews: '',
      isActive: '',
      sortBy: 'views',
      sortOrder: 'desc',
      page: 1,
      limit: 20
    };
    setFilters(resetFilters);
    fetchAnalytics(resetFilters);
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num?.toString() || '0';
  };

  // Prepare chart data
  const getChartData = () => {
    if (!analytics?.summary) return [];
    return Object.entries(analytics.summary).map(([type, stats]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      views: stats.totalViews || 0,
      items: stats.totalItems || 0,
      favorites: stats.totalFavorites || 0
    }));
  };

  const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#8b5cf6'];

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-gray-500">Loading content analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-lg font-medium text-gray-800 mb-2">Failed to Load Analytics</h3>
          <p className="text-sm text-gray-500 mb-4">{error}</p>
          <button
            onClick={() => fetchAnalytics()}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Layers className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-700 mb-1">No Data Available</h3>
          <p className="text-sm text-gray-500 mb-4">Analytics data could not be loaded</p>
          <button
            onClick={() => fetchAnalytics()}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Load Data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Mobiles, News, Articles & Gadgets performance</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              showFilters ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          <button
            onClick={() => fetchAnalytics()}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          icon={Layers}
          title="Total Content"
          value={(analytics.totals?.totalItems || 0).toLocaleString()}
          subtitle={`${analytics.totals?.activeItems || 0} active items`}
          gradient="from-blue-500 to-blue-600 shadow-blue-500/25"
        />
        <StatsCard
          icon={Eye}
          title="Total Views"
          value={formatNumber(analytics.totals?.totalViews || 0)}
          subtitle={`${Math.round((analytics.totals?.totalViews || 0) / (analytics.totals?.totalItems || 1))} avg per item`}
          gradient="from-purple-500 to-purple-600 shadow-purple-500/25"
        />
        <StatsCard
          icon={Heart}
          title="Total Favorites"
          value={formatNumber(analytics.totals?.totalFavorites || 0)}
          subtitle={`${Math.round((analytics.totals?.totalFavorites || 0) / (analytics.totals?.totalItems || 1))} avg per item`}
          gradient="from-pink-500 to-pink-600 shadow-pink-500/25"
        />
        <StatsCard
          icon={Users}
          title="Active Authors"
          value={analytics.topAuthors?.length || 0}
          subtitle="Contributing content"
          gradient="from-emerald-500 to-emerald-600 shadow-emerald-500/25"
        />
      </div>

      {/* Content Type Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <ContentTypeCard
          type="mobiles"
          icon={Smartphone}
          stats={analytics.summary?.mobiles}
          gradient="from-blue-500 to-blue-600"
          iconBg="bg-blue-600"
        />
        <ContentTypeCard
          type="news"
          icon={Newspaper}
          stats={analytics.summary?.news}
          gradient="from-red-500 to-red-600"
          iconBg="bg-red-600"
        />
        <ContentTypeCard
          type="articles"
          icon={FileText}
          stats={analytics.summary?.articles}
          gradient="from-emerald-500 to-emerald-600"
          iconBg="bg-emerald-600"
        />
        <ContentTypeCard
          type="gadgets"
          icon={Laptop}
          stats={analytics.summary?.gadgets}
          gradient="from-purple-500 to-purple-600"
          iconBg="bg-purple-600"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Views by Content Type */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-gray-800">Views by Content Type</h2>
          </div>
          <div className="p-5">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={getChartData()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={formatNumber} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="views" fill="#3b82f6" name="Views" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Content Distribution */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600" />
            <h2 className="font-semibold text-gray-800">Content Distribution</h2>
          </div>
          <div className="p-5">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={getChartData()}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="items"
                  nameKey="name"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {getChartData().map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-4 mt-2">
              {getChartData().map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: COLORS[index] }}></div>
                  <span className="text-gray-600">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-blue-600" />
              <h2 className="font-semibold text-gray-800">Advanced Filters</h2>
            </div>
            <button onClick={() => setShowFilters(false)} className="p-1 hover:bg-gray-100 rounded-lg">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Content Type</label>
                <select
                  value={filters.contentType}
                  onChange={(e) => handleFilterChange('contentType', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="">All Types</option>
                  <option value="mobiles">Mobiles</option>
                  <option value="articles">Articles</option>
                  <option value="gadgets">Gadgets</option>
                  <option value="news">News</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Author</label>
                <select
                  value={filters.authorId}
                  onChange={(e) => handleFilterChange('authorId', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  disabled={loadingAuthors}
                >
                  <option value="">All Authors</option>
                  {authorsList.map((author) => (
                    <option key={author.id} value={author.id}>{author.displayName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Status</label>
                <select
                  value={filters.isActive}
                  onChange={(e) => handleFilterChange('isActive', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="">All</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Sort By</label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="views">Views</option>
                  <option value="createdAt">Created Date</option>
                  <option value="favorites">Favorites</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Date From</label>
                <input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Date To</label>
                <input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Min Views</label>
                <input
                  type="number"
                  value={filters.minViews}
                  onChange={(e) => handleFilterChange('minViews', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Max Views</label>
                <input
                  type="number"
                  value={filters.maxViews}
                  onChange={(e) => handleFilterChange('maxViews', e.target.value)}
                  placeholder="No limit"
                  className="w-full px-3 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleFilterSubmit}
                className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                Apply Filters
              </button>
              <button
                onClick={clearFilters}
                className="px-5 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Authors */}
      {analytics.topAuthors && analytics.topAuthors.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-yellow-500" />
              <h2 className="font-semibold text-gray-800">Top Content Authors</h2>
            </div>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              By total views
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Author</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Content</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Views</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Avg/Item</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Collections</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {analytics.topAuthors.slice(0, 10).map((author, idx) => (
                  <tr key={author.authorId || idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                        idx < 3 ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 text-white flex items-center justify-center font-bold text-sm">
                          {author.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{author.name}</p>
                          <p className="text-xs text-gray-500">{author.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <AuthorTypeBadge type={author.type} />
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-gray-800">{author.totalItems}</td>
                    <td className="px-4 py-3 text-center font-semibold text-purple-600">{author.totalViews?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-center text-gray-600">{author.avgViewsPerItem}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {author.collections?.map(col => (
                          <ContentTypeBadge key={col} type={col} />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Content Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-gray-800">Content Items</h2>
          </div>
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            {analytics.content?.length || 0} of {analytics.pagination?.totalItems || 0} items
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Content</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Author</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Views</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Favorites</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {analytics.content?.map((item, idx) => (
                <tr key={item._id || idx} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="max-w-xs">
                      <p className="font-medium text-gray-800 truncate">
                        {item.brand && item.model ? `${item.brand} ${item.model}` : item.title}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {item.metaDescription || item.seoTitle || 'No description'}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <ContentTypeBadge type={item.contentType} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
                        <User className="w-4 h-4 text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-800">{item.author?.name || 'Unknown'}</p>
                        <AuthorTypeBadge type={item.author?.type} />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Eye className="w-4 h-4 text-purple-500" />
                      <span className="font-semibold text-gray-800">{item.viewsCount || 0}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Heart className="w-4 h-4 text-pink-500" />
                      <span className="font-semibold text-gray-800">{item.favoritesCount || 0}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {item.isActive ? (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">Active</span>
                    ) : (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded-full">Inactive</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-gray-500 text-xs">
                      <Clock className="w-3 h-3" />
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {analytics.pagination && analytics.pagination.totalPages > 1 && (
          <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Page {analytics.pagination.currentPage} of {analytics.pagination.totalPages}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => handlePageChange(analytics.pagination.currentPage - 1)}
                disabled={analytics.pagination.currentPage <= 1}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              {Array.from({ length: Math.min(5, analytics.pagination.totalPages) }, (_, i) => {
                const pageNum = Math.max(1, analytics.pagination.currentPage - 2) + i;
                if (pageNum > analytics.pagination.totalPages) return null;
                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium ${
                      pageNum === analytics.pagination.currentPage
                        ? 'bg-blue-600 text-white'
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => handlePageChange(analytics.pagination.currentPage + 1)}
                disabled={analytics.pagination.currentPage >= analytics.pagination.totalPages}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-gray-400 py-2">
        Data processed in {analytics.processingTime} • Last updated: {
          analytics.timestamp ? new Date(analytics.timestamp).toLocaleString() : 'Unknown'
        }
      </div>
    </div>
  );
};

export default ContentAnalyticsOverview;
