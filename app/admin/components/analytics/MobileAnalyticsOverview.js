import { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Area
} from 'recharts';
import {
  Smartphone,
  TrendingUp,
  AlertTriangle,
  Calendar,
  Activity,
  Clock,
  CheckCircle,
  Eye,
  Heart,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Star,
  AlertCircle,
  BarChart3,
  Users,
  Zap,
  Shield,
  Target,
  Award,
  FileWarning,
  ChevronRight,
  ExternalLink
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

// Progress Bar Component
const ProgressBar = ({ value, color, label }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-xs">
      <span className="text-gray-600">{label}</span>
      <span className="font-semibold text-gray-800">{value}%</span>
    </div>
    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={`h-full ${color} rounded-full transition-all duration-500`}
        style={{ width: `${value}%` }}
      />
    </div>
  </div>
);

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

// Priority Badge Component
const PriorityBadge = ({ priority }) => {
  const colors = {
    Critical: 'bg-red-100 text-red-700 border-red-200',
    High: 'bg-orange-100 text-orange-700 border-orange-200',
    Medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    Low: 'bg-green-100 text-green-700 border-green-200'
  };
  return (
    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${colors[priority] || colors.Medium}`}>
      {priority}
    </span>
  );
};

// Status Badge Component
const StatusBadge = ({ status }) => {
  const colors = {
    Active: 'bg-emerald-100 text-emerald-700',
    Stable: 'bg-blue-100 text-blue-700',
    'Needs Attention': 'bg-yellow-100 text-yellow-700',
    Outdated: 'bg-red-100 text-red-700'
  };
  return (
    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  );
};

const MobileAnalyticsOverview = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="w-12 h-12 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-gray-500">Loading mobile analytics...</p>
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
            onClick={fetchAnalytics}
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
            <Smartphone className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-700 mb-1">No Data Available</h3>
          <p className="text-sm text-gray-500 mb-4">Analytics data could not be loaded</p>
          <button
            onClick={fetchAnalytics}
            className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Load Data
          </button>
        </div>
      </div>
    );
  }

  const criticalInsights = analytics.insights?.filter(i => i.type === 'critical') || [];
  const warningInsights = analytics.insights?.filter(i => i.type === 'warning') || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mobile Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Database insights and content management</p>
        </div>
        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Critical Alerts */}
      {criticalInsights.length > 0 && (
        <div className="space-y-3">
          {criticalInsights.map((insight, index) => (
            <div key={index} className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-red-800">{insight.title}</h3>
                <p className="text-sm text-red-600 mt-0.5">{insight.message}</p>
                {insight.brands && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {insight.brands.slice(0, 5).map(brand => (
                      <span key={brand} className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                        {brand}
                      </span>
                    ))}
                    {insight.brands.length > 5 && (
                      <span className="px-2 py-0.5 bg-red-200 text-red-800 text-xs font-medium rounded-full">
                        +{insight.brands.length - 5} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Warning Alerts */}
      {warningInsights.length > 0 && (
        <div className="space-y-3">
          {warningInsights.map((insight, index) => (
            <div key={index} className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-amber-800">{insight.title}</h3>
                <p className="text-sm text-amber-600 mt-0.5">{insight.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          icon={Smartphone}
          title="Total Mobiles"
          value={analytics.totalMobiles?.toLocaleString() || '0'}
          subtitle={`${analytics.activeMobiles || 0} active, ${analytics.inactiveMobiles || 0} inactive`}
          gradient="from-blue-500 to-blue-600 shadow-blue-500/25"
        />
        <StatsCard
          icon={Calendar}
          title="Upcoming Releases"
          value={analytics.upcomingReleases || '0'}
          subtitle="Expected in next 90 days"
          gradient="from-emerald-500 to-emerald-600 shadow-emerald-500/25"
        />
        <StatsCard
          icon={AlertTriangle}
          title="Needs Update"
          value={analytics.needsUpdate || '0'}
          subtitle="Not updated in 6+ months"
          gradient="from-amber-500 to-amber-600 shadow-amber-500/25"
        />
        <StatsCard
          icon={Clock}
          title="Old Releases"
          value={analytics.oldReleases || '0'}
          subtitle="Released before 2023"
          gradient="from-red-500 to-red-600 shadow-red-500/25"
        />
      </div>

      {/* Performance Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          icon={Eye}
          title="Total Views"
          value={(analytics.totalViews || 0).toLocaleString()}
          subtitle={`Avg: ${analytics.avgViews || 0} per mobile`}
          gradient="from-purple-500 to-purple-600 shadow-purple-500/25"
        />
        <StatsCard
          icon={Heart}
          title="Total Favorites"
          value={(analytics.totalFavorites || 0).toLocaleString()}
          subtitle={`Avg: ${analytics.avgFavorites || 0} per mobile`}
          gradient="from-pink-500 to-pink-600 shadow-pink-500/25"
        />
        <StatsCard
          icon={CheckCircle}
          title="Recently Updated"
          value={analytics.recentlyUpdated || '0'}
          subtitle="Last 3 months"
          gradient="from-teal-500 to-teal-600 shadow-teal-500/25"
        />
        <StatsCard
          icon={Award}
          title="Total Brands"
          value={analytics.brandStats?.length || '0'}
          subtitle={`${analytics.outdatedBrands?.length || 0} need attention`}
          gradient="from-indigo-500 to-indigo-600 shadow-indigo-500/25"
        />
      </div>

      {/* Monthly Activity Trends */}
      {analytics.monthlyTrends && analytics.monthlyTrends.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <h2 className="font-semibold text-gray-800">Monthly Activity Trends</h2>
            </div>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">Last 12 months</span>
          </div>
          <div className="p-5">
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={analytics.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="activity"
                  fill="#3b82f620"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  name="Total Activity"
                />
                <Bar dataKey="created" fill="#10b981" name="Created" radius={[4, 4, 0, 0]} />
                <Bar dataKey="updated" fill="#8b5cf6" name="Updated" radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-6 mt-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-emerald-500"></div>
                <span className="text-gray-600">Created</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-purple-500"></div>
                <span className="text-gray-600">Updated</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-blue-500"></div>
                <span className="text-gray-600">Total Activity</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Content Quality & Data Issues Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Content Quality Metrics */}
        {analytics.contentQuality && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-600" />
              <h2 className="font-semibold text-gray-800">Content Quality</h2>
            </div>
            <div className="p-5 space-y-4">
              <ProgressBar
                label="Images"
                value={analytics.contentQuality.imageCompleteness || 0}
                color="bg-gradient-to-r from-blue-500 to-blue-600"
              />
              <ProgressBar
                label="Specifications"
                value={analytics.contentQuality.specsCompleteness || 0}
                color="bg-gradient-to-r from-emerald-500 to-emerald-600"
              />
              <ProgressBar
                label="SEO Data"
                value={analytics.contentQuality.seoCompleteness || 0}
                color="bg-gradient-to-r from-purple-500 to-purple-600"
              />
              <ProgressBar
                label="Tags"
                value={analytics.contentQuality.tagsCompleteness || 0}
                color="bg-gradient-to-r from-orange-500 to-orange-600"
              />
              <div className="pt-3 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Overall Quality Score</span>
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${
                      analytics.contentQuality.overallQuality >= 80 ? 'bg-emerald-500' :
                      analytics.contentQuality.overallQuality >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-lg font-bold text-gray-800">
                      {analytics.contentQuality.overallQuality || 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Data Validation Issues */}
        {analytics.dataValidationIssues && analytics.dataValidationIssues.totalIssues > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileWarning className="w-5 h-5 text-red-600" />
                <h2 className="font-semibold text-gray-800">Data Issues</h2>
              </div>
              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                {analytics.dataValidationIssues.totalIssues} issues
              </span>
            </div>
            <div className="divide-y divide-gray-50">
              {analytics.dataValidationIssues.futureReleaseDates?.length > 0 && (
                <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-red-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">Future Release Dates</p>
                      <p className="text-xs text-gray-500">Release dates set in the future</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-red-50 text-red-700 font-semibold rounded-lg">
                    {analytics.dataValidationIssues.futureReleaseDates.length}
                  </span>
                </div>
              )}
              {analytics.dataValidationIssues.invalidExpectedDates?.length > 0 && (
                <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">Invalid Expected Dates</p>
                      <p className="text-xs text-gray-500">Non-parseable date strings</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-orange-50 text-orange-700 font-semibold rounded-lg">
                    {analytics.dataValidationIssues.invalidExpectedDates.length}
                  </span>
                </div>
              )}
              {analytics.dataValidationIssues.missingExpectedDates?.length > 0 && (
                <div className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-5 h-5 text-yellow-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">Missing Expected Dates</p>
                      <p className="text-xs text-gray-500">"Coming Soon" without expected date</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-yellow-50 text-yellow-700 font-semibold rounded-lg">
                    {analytics.dataValidationIssues.missingExpectedDates.length}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Top Performers & Low Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        {analytics.topPerformers && analytics.topPerformers.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                <h2 className="font-semibold text-gray-800">Top Performers</h2>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">By views</span>
            </div>
            <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
              {analytics.topPerformers.slice(0, 10).map((mobile, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                      idx < 3 ? 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {idx + 1}
                    </span>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{mobile.brand} {mobile.model}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {mobile.views?.toLocaleString()}
                        </span>
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Heart className="w-3 h-3" /> {mobile.favorites?.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  {mobile.isActive ? (
                    <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
                  ) : (
                    <span className="w-2 h-2 bg-gray-300 rounded-full"></span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Low Performers */}
        {analytics.lowPerformers && analytics.lowPerformers.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-red-500" />
                <h2 className="font-semibold text-gray-800">Low Performers</h2>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">{"<10 views"}</span>
            </div>
            <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
              {analytics.lowPerformers.slice(0, 10).map((mobile, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-red-100 flex items-center justify-center">
                      <Smartphone className="w-4 h-4 text-red-500" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{mobile.brand} {mobile.model}</p>
                      <span className="text-xs text-gray-500">
                        {mobile.views} views • {mobile.daysSinceCreated} days old
                      </span>
                    </div>
                  </div>
                  {!mobile.isActive && (
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">Inactive</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Brand Health Overview */}
      {analytics.brandStats && analytics.brandStats.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <h2 className="font-semibold text-gray-800">Brand Overview</h2>
            </div>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {analytics.brandStats.length} brands
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Brand</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Mobiles</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Views</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Needs Update</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Latest Year</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Health</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {analytics.brandStats.slice(0, 15).map((brand, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-xs">
                          {brand.brand?.charAt(0)}
                        </span>
                        <span className="font-medium text-gray-800">{brand.brand}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-gray-700">
                      {brand.totalMobiles}
                      <span className="text-xs text-gray-400 ml-1">({brand.activeMobiles} active)</span>
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-purple-600">
                      {brand.totalViews?.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {brand.needsUpdateCount > 0 ? (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full">
                          {brand.needsUpdateCount}
                        </span>
                      ) : (
                        <span className="text-emerald-500">✓</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{brand.latestReleaseYear}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              brand.healthScore >= 70 ? 'bg-emerald-500' :
                              brand.healthScore >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${brand.healthScore}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-gray-500 w-8">{brand.healthScore}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={brand.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upcoming & Overdue Releases */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Releases */}
        {analytics.expectedReleases && analytics.expectedReleases.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                <h2 className="font-semibold text-gray-800">Upcoming Releases</h2>
              </div>
              <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">
                {analytics.expectedReleases.length} expected
              </span>
            </div>
            <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
              {analytics.expectedReleases.slice(0, 8).map((mobile, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{mobile.brand} {mobile.model}</p>
                      <p className="text-xs text-gray-500">{mobile.expectedReleaseDate}</p>
                    </div>
                  </div>
                  <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-lg">
                    {mobile.daysUntilRelease} days
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Overdue Releases */}
        {analytics.overdueReleases && analytics.overdueReleases.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <h2 className="font-semibold text-gray-800">Overdue Releases</h2>
              </div>
              <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                {analytics.overdueReleases.length} overdue
              </span>
            </div>
            <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
              {analytics.overdueReleases.slice(0, 8).map((mobile, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-red-500 to-orange-600 text-white flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{mobile.brand} {mobile.model}</p>
                      <p className="text-xs text-gray-500">Expected: {mobile.expectedReleaseDate}</p>
                    </div>
                  </div>
                  <span className="px-2 py-1 bg-red-50 text-red-700 text-xs font-medium rounded-lg">
                    {mobile.daysPastDue} days late
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Urgent Updates */}
      {analytics.urgentUpdates && analytics.urgentUpdates.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-600" />
              <h2 className="font-semibold text-gray-800">Urgent Updates Required</h2>
            </div>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              {analytics.urgentUpdates.length} mobiles
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Mobile</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Release</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Days Since Update</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Views</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {analytics.urgentUpdates.slice(0, 15).map((mobile, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800">{mobile.brand}</span>
                        <span className="text-gray-500">{mobile.model}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600 text-xs">
                      {mobile.releaseYear === 'Coming Soon' ? 'Coming Soon' : mobile.releaseYear}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-semibold ${
                        mobile.daysSinceUpdate > 365 ? 'text-red-600' :
                        mobile.daysSinceUpdate > 180 ? 'text-amber-600' : 'text-gray-600'
                      }`}>
                        {mobile.daysSinceUpdate}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{mobile.views}</td>
                    <td className="px-4 py-3 text-center">
                      <PriorityBadge priority={mobile.priority} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="text-center text-xs text-gray-400 py-2">
        Data processed in {analytics.processingTime} • Last updated: {
          analytics.timestamp ? new Date(analytics.timestamp).toLocaleString() : 'Unknown'
        }
      </div>
    </div>
  );
};

export default MobileAnalyticsOverview;
