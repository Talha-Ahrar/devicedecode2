import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, Eye, Heart, Calendar, Clock, 
  Smartphone, Newspaper, Zap, FileText, RefreshCw, Activity,
  Users, BarChart3, Target, Flame, Star, ArrowUp, ArrowDown,
  Monitor, Filter, Download, Share
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS - Data formatting and calculations
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Safely convert any value to a number, return 0 if invalid
 * @param {*} num - Value to convert
 * @returns {number} Safe number
 */
const safeNumber = (num) => {
  const parsed = Number(num);
  return isNaN(parsed) || !isFinite(parsed) ? 0 : parsed;
};

/**
 * Format number with K/M suffix (1000 → 1K, 1000000 → 1M)
 */
const formatNumber = (num) => {
  const safe = safeNumber(num);
  if (safe >= 1000000) return (safe / 1000000).toFixed(1) + 'M';
  if (safe >= 1000) return (safe / 1000).toFixed(1) + 'K';
  return safe.toLocaleString();
};

/**
 * Format percentage with +/- sign
 */
const formatPercent = (value) => {
  const safe = safeNumber(value);
  return `${safe >= 0 ? '+' : ''}${safe}%`;
};

/**
 * Get Tailwind color classes based on growth direction
 */
const getGrowthColor = (growth) => {
  const safe = safeNumber(growth);
  if (safe > 0) return 'text-green-600 bg-green-50';
  if (safe < 0) return 'text-red-600 bg-red-50';
  return 'text-gray-600 bg-gray-50';
};

/**
 * Get arrow icon component based on growth direction
 */
const getGrowthIcon = (growth) => {
  const safe = safeNumber(growth);
  if (safe > 0) return <ArrowUp className="w-3 h-3" />;
  if (safe < 0) return <ArrowDown className="w-3 h-3" />;
  return <Activity className="w-3 h-3" />;
};

// ═══════════════════════════════════════════════════════════════════════════
// CHART COMPONENTS - Reusable visualization components
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Simple horizontal bar chart with labels and values
 */
const BarChart = ({ data, maxValue = null }) => {
  const max = maxValue || Math.max(...data.map(d => safeNumber(d.value)));
  
  return (
    <div className="space-y-2">
      {data.map((item, index) => (
        <div key={index} className="flex items-center space-x-2">
          <div className="w-16 text-xs text-gray-600">{item.label}</div>
          <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
            <div 
              className="h-4 rounded-full transition-all duration-300"
              style={{ 
                width: max > 0 ? `${(safeNumber(item.value) / max) * 100}%` : '0%',
                backgroundColor: item.color || '#3b82f6'
              }}
            />
            <span className="absolute right-2 top-0 text-xs text-white font-medium leading-4">
              {formatNumber(item.value)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Line chart using SVG polyline
 */
const LineChart = ({ data, height = 120 }) => {
  if (!data || data.length === 0) return <div className="text-center text-gray-500 text-xs">No data</div>;
  
  const maxValue = Math.max(...data.map(d => safeNumber(d.value)));
  const minValue = Math.min(...data.map(d => safeNumber(d.value)));
  const range = maxValue - minValue || 1;
  
  return (
    <div className="relative" style={{ height: `${height}px` }}>
      <svg width="100%" height="100%" className="absolute inset-0">
        <polyline
          points={data.map((point, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - (((safeNumber(point.value) - minValue) / range) * 80 + 10);
            return `${x},${y}`;
          }).join(' ')}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          className="drop-shadow-sm"
        />
        {data.map((point, index) => {
          const x = (index / (data.length - 1)) * 100;
          const y = 100 - (((safeNumber(point.value) - minValue) / range) * 80 + 10);
          return (
            <circle
              key={index}
              cx={`${x}%`}
              cy={`${y}%`}
              r="3"
              fill="#3b82f6"
              className="hover:r-4 transition-all"
            />
          );
        })}
      </svg>
      <div className="flex justify-between text-xs text-gray-500 mt-2">
        {data.map((point, index) => (
          <span key={index}>{point.label}</span>
        ))}
      </div>
    </div>
  );
};

/**
 * Donut chart showing distribution with legend
 */
const DonutChart = ({ data, size = 120 }) => {
  const total = data.reduce((sum, item) => sum + safeNumber(item.value), 0);
  if (total === 0) return <div className="text-center text-gray-500 text-xs">No data</div>;
  
  const radius = size / 2 - 10;
  const innerRadius = radius * 0.6;
  let currentAngle = 0;
  
  return (
    <div className="flex items-center space-x-4">
      <svg width={size} height={size}>
        {data.map((item, index) => {
          const value = safeNumber(item.value);
          const percentage = value / total;
          const angle = percentage * 2 * Math.PI;
          
          const x1 = size/2 + Math.cos(currentAngle) * radius;
          const y1 = size/2 + Math.sin(currentAngle) * radius;
          const x2 = size/2 + Math.cos(currentAngle + angle) * radius;
          const y2 = size/2 + Math.sin(currentAngle + angle) * radius;
          
          const x3 = size/2 + Math.cos(currentAngle) * innerRadius;
          const y3 = size/2 + Math.sin(currentAngle) * innerRadius;
          const x4 = size/2 + Math.cos(currentAngle + angle) * innerRadius;
          const y4 = size/2 + Math.sin(currentAngle + angle) * innerRadius;
          
          const largeArc = angle > Math.PI ? 1 : 0;
          
          const pathData = `
            M ${x1} ${y1}
            A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
            L ${x4} ${y4}
            A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x3} ${y3}
            Z
          `;
          
          currentAngle += angle;
          
          return (
            <path
              key={index}
              d={pathData}
              fill={item.color || '#3b82f6'}
              stroke="#ffffff"
              strokeWidth="2"
            />
          );
        })}
        <text 
          x={size/2} 
          y={size/2} 
          textAnchor="middle" 
          dominantBaseline="middle" 
          className="text-sm font-bold fill-gray-700"
        >
          {formatNumber(total)}
        </text>
      </svg>
      <div className="space-y-1">
        {data.map((item, index) => (
          <div key={index} className="flex items-center space-x-2">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: item.color || '#3b82f6' }}
            />
            <span className="text-xs text-gray-600">{item.label}</span>
            <span className="text-xs font-medium">{formatNumber(item.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// STAT CARD COMPONENTS - Display individual metrics
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Quick stat card for each content type (Mobile, News, Gadgets, Articles)
 */
const StatCard = ({ category, growth }) => {
  const icon = {
    mobiles: <Smartphone className="w-3 h-3" />,
    news: <Newspaper className="w-3 h-3" />,
    gadgets: <Zap className="w-3 h-3" />,
    articles: <FileText className="w-3 h-3" />
  }[category.type];

  return (
    <div className="bg-white border rounded-lg p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="w-6 h-6 rounded-full flex items-center justify-center" 
             style={{ backgroundColor: (category.color || '#gray') + '20' }}>
          <span style={{ color: category.color }}>
            {icon}
          </span>
        </div>
        <div className={`px-1 py-0.5 rounded text-xs flex items-center ${getGrowthColor(growth)}`}>
          {getGrowthIcon(growth)}
          <span className="ml-1">{formatPercent(growth)}</span>
        </div>
      </div>
      <div>
        <p className="text-lg font-bold" style={{ color: category.color }}>
          {formatNumber(category.count || 0)}
        </p>
        <p className="text-xs text-gray-600 capitalize">{category.type || 'Unknown'}</p>
        <div className="flex justify-between mt-1">
          <span className="flex items-center text-xs text-gray-500">
            <Eye className="w-3 h-3 mr-1" />
            {formatNumber(category.totalViews || 0)}
          </span>
          <span className="flex items-center text-xs text-gray-500">
            <Heart className="w-3 h-3 mr-1" />
            {formatNumber(category.totalFavorites || 0)}
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Metric box with icon, title, and value
 */
const MetricBox = ({ icon: Icon, title, value, subtitle, gradient }) => (
  <div className={`bg-gradient-to-br ${gradient} border rounded-lg p-3`}>
    <div className="flex items-center justify-between">
      <Icon className="w-5 h-5" />
      <span className="text-xs font-medium">{title}</span>
    </div>
    <p className="text-xl font-bold mt-1">{formatNumber(value || 0)}</p>
    <p className="text-xs">{subtitle}</p>
  </div>
);

/**
 * Engagement level badge (High/Medium/Low performers)
 */
const EngagementBadge = ({ level, count, percentage, color }) => (
  <div className={`flex items-center justify-between p-3 ${color} rounded`}>
    <div>
      <p className={`text-sm font-medium ${color.replace('bg-', 'text-').replace('-50', '-800')}`}>
        {level}
      </p>
      <p className={`text-xs ${color.replace('bg-', 'text-').replace('-50', '-600')}`}>
        {level === 'High Performers' && '100+ views'}
        {level === 'Medium Performers' && '10-100 views'}
        {level === 'Low Performers' && '<10 views'}
      </p>
    </div>
    <div className="text-right">
      <p className={`text-lg font-bold ${color.replace('bg-', 'text-').replace('-50', '-600')}`}>
        {safeNumber(count)}
      </p>
      <p className={`text-xs ${color.replace('bg-', 'text-').replace('-50', '-600')}`}>
        {safeNumber(percentage)}%
      </p>
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════
// VIEW COMPONENTS - Different dashboard views
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Overview Tab - Main dashboard view with trends and distribution
 */
const OverviewView = ({ categoriesArray, chartData, summary, engagementMetrics, recentEngagement }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
    {/* Trends Chart */}
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">📊 Views Trends</h3>
      <LineChart 
        data={chartData.map(item => ({
          label: item.time || item.date || item.month,
          value: item.total
        }))}
        height={180}
      />
    </div>

    {/* Content Distribution */}
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">🔄 Content Distribution</h3>
      <DonutChart 
        data={categoriesArray.map(cat => ({
          label: cat.type,
          value: cat.count,
          color: cat.color
        }))}
      />
    </div>

    {/* Performance by Category */}
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">⭐ Performance by Category</h3>
      <BarChart 
        data={categoriesArray.map(cat => ({
          label: cat.type,
          value: cat.totalViews,
          color: cat.color
        }))}
      />
    </div>

    {/* Recent Activity */}
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">🔔 Recent Activity</h3>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {recentEngagement.slice(0, 8).map((item, index) => (
          <div key={index} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
            <div className="flex items-center flex-1 min-w-0">
              <div className="w-2 h-2 rounded-full mr-2 bg-blue-500"></div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-900 truncate">{item.title || 'Unknown Item'}</p>
                <p className="text-xs text-gray-500">{item.activity || 'activity'} • {item.timeAgo || 'time unknown'}</p>
              </div>
            </div>
            <span className="flex items-center text-xs text-gray-500">
              <Eye className="w-3 h-3 mr-1" />
              {safeNumber(item.views) || 0}
            </span>
          </div>
        ))}
        {recentEngagement.length === 0 && (
          <div className="text-center py-4 text-xs text-gray-500">No recent activity</div>
        )}
      </div>
    </div>
  </div>
);

/**
 * Trends Tab - Growth analysis and trend charts
 */
const TrendsView = ({ chartData, growthIndicators }) => (
  <div className="space-y-4">
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">📈 Content Trends Over Time</h3>
      <BarChart 
        data={chartData.map(item => ({
          label: item.time || item.date || item.month,
          value: item.total,
          color: '#3b82f6'
        }))}
      />
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Object.entries(growthIndicators?.daily?.growth || {}).map(([type, growth]) => (
        <div key={type} className="bg-white border rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-2 capitalize">📊 {type} Growth</h4>
          <div className={`text-2xl font-bold ${getGrowthColor(growth).split(' ')[0]}`}>
            {formatPercent(growth)}
          </div>
          <div className="flex items-center mt-1">
            {getGrowthIcon(growth)}
            <span className="ml-1 text-xs text-gray-500">Daily change</span>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/**
 * Performance Tab - Top content and engagement distribution
 */
const PerformanceView = ({ topContent, engagementMetrics }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">🏆 Top Performing Content</h3>
      <div className="space-y-3">
        {Object.entries(topContent).map(([type, items]) => (
          <div key={type}>
            <h4 className="text-xs font-medium text-gray-700 mb-2 capitalize">📱 {type}</h4>
            <div className="space-y-1">
              {(items || []).slice(0, 3).map((item, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900 truncate">{item.title || 'Unknown Title'}</p>
                    <p className="text-xs text-gray-500">
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Date unknown'}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="flex items-center text-blue-600">
                      <Eye className="w-3 h-3 mr-1" />
                      {formatNumber(item.views || 0)}
                    </span>
                    <span className="flex items-center text-red-600">
                      <Heart className="w-3 h-3 mr-1" />
                      {safeNumber(item.favorites) || 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>

    <div className="bg-white border rounded-lg p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">📊 Engagement Distribution</h3>
      <div className="space-y-3">
        <EngagementBadge 
          level="High Performers"
          count={engagementMetrics.engagementDistribution?.high?.count}
          percentage={engagementMetrics.engagementDistribution?.high?.percentage}
          color="bg-green-50"
        />
        <EngagementBadge 
          level="Medium Performers"
          count={engagementMetrics.engagementDistribution?.medium?.count}
          percentage={engagementMetrics.engagementDistribution?.medium?.percentage}
          color="bg-yellow-50"
        />
        <EngagementBadge 
          level="Low Performers"
          count={engagementMetrics.engagementDistribution?.low?.count}
          percentage={engagementMetrics.engagementDistribution?.low?.percentage}
          color="bg-red-50"
        />
      </div>
    </div>
  </div>
);

/**
 * Brands Tab - Brand performance insights
 */
const BrandsView = ({ brandInsights }) => (
  <div className="bg-white border rounded-lg p-4">
    <h3 className="text-sm font-semibold text-gray-900 mb-3">🔝 Brand Performance Rankings</h3>
    <div className="space-y-2">
      {(brandInsights || []).slice(0, 10).map((brand, index) => (
        <div key={brand.brand || index} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
          <div className="flex items-center">
            <span className="text-xs font-bold w-4 text-blue-600">#{index + 1}</span>
            <span className="text-xs font-medium text-gray-900 ml-2">{brand.brand || 'Unknown Brand'}</span>
          </div>
          <div className="flex items-center space-x-3 text-xs">
            <span className="text-blue-600 font-medium">{formatNumber(brand.totalViews || 0)}</span>
            <span className="text-gray-500">{safeNumber(brand.totalDevices) || 0} 📱</span>
            <span className="text-green-600 font-medium">{safeNumber(brand.performanceScore) || 0}%</span>
          </div>
        </div>
      ))}
      {(!brandInsights || brandInsights.length === 0) && (
        <div className="text-center py-4 text-xs text-gray-500">No brand data available</div>
      )}
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT - PerformanceAnalyticsDashboard
// ═══════════════════════════════════════════════════════════════════════════

const PerformanceAnalyticsDashboard = () => {
  // ─────────────────────────────────────────────────────────────────────────
  // STATE MANAGEMENT
  // ─────────────────────────────────────────────────────────────────────────
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeView, setActiveView] = useState('overview');
  const [timeRange, setTimeRange] = useState('daily');

  // ─────────────────────────────────────────────────────────────────────────
  // API DATA FETCHING
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetchAnalytics();
    // Auto-refresh every 3 minutes
    const interval = setInterval(fetchAnalytics, 180000);
    return () => clearInterval(interval);
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await fetch('/api/dashboard/performance-analytics', {
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Failed to fetch performance data');

      const result = await response.json();
      if (result.status === 'success') {
        setAnalytics(result.data);
      } else {
        throw new Error(result.error || 'Failed to load performance analytics');
      }
    } catch (error) {
      console.error('Performance analytics fetch error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // PREPARE CHART DATA
  // ─────────────────────────────────────────────────────────────────────────
  const getChartData = (timeframe) => {
    if (!analytics?.viewsTrends) return [];
    const data = analytics.viewsTrends[timeframe] || [];
    return data.slice(-12).map(item => ({
      ...item,
      mobiles: safeNumber(item.mobiles),
      news: safeNumber(item.news),
      gadgets: safeNumber(item.gadgets),
      articles: safeNumber(item.articles),
      total: safeNumber(item.total)
    }));
  };

  const chartData = getChartData(timeRange);

  // ─────────────────────────────────────────────────────────────────────────
  // ERROR & LOADING STATES
  // ─────────────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-sm text-gray-600">Loading performance data...</span>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="text-center py-6">
        <div className="text-red-600 mb-3 text-sm">❌ {error || 'Failed to load analytics'}</div>
        <button 
          onClick={fetchAnalytics}
          className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
        >
          🔄 Retry
        </button>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EXTRACT & PREPARE DATA FOR RENDERING
  // ─────────────────────────────────────────────────────────────────────────
  const summary = analytics?.summary || {};
  const viewsTrends = analytics?.viewsTrends || { hourly: [], daily: [], monthly: [] };
  const brandInsights = analytics?.brandInsights || [];
  const growthIndicators = analytics?.growthIndicators || { daily: { growth: {} } };
  const engagementMetrics = analytics?.engagementMetrics || {
    overallEngagement: { engagementRate: 0, viewsPerItem: 0 },
    engagementDistribution: { high: { count: 0, percentage: 0 }, medium: { count: 0, percentage: 0 }, low: { count: 0, percentage: 0 } }
  };
  const topContent = analytics?.topContent || { mobiles: [], news: [], gadgets: [], articles: [] };
  const recentEngagement = analytics?.recentEngagement || [];

  const categories = summary.categories || {};
  const categoriesArray = Object.values(categories).filter(cat => cat && cat.type);

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 text-sm">
      
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* HEADER SECTION - Title + Controls */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex justify-between items-center bg-white border rounded-lg p-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">📊 Performance Analytics</h1>
          <p className="text-xs text-gray-500">Real-time content performance insights</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border rounded text-xs bg-white hover:bg-gray-50"
          >
            <option value="hourly">📅 Last 24 Hours</option>
            <option value="daily">📆 Last 30 Days</option>
            <option value="monthly">📅 Last 12 Months</option>
          </select>
          <button
            onClick={fetchAnalytics}
            className="px-3 py-2 bg-blue-500 text-white rounded text-xs hover:bg-blue-600 flex items-center transition"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Refresh
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* NAVIGATION TABS - Switch between views */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-6">
          {[
            { id: 'overview', label: 'Overview', icon: Monitor, emoji: '📊' },
            { id: 'trends', label: 'Trends', icon: TrendingUp, emoji: '📈' },
            { id: 'performance', label: 'Performance', icon: Target, emoji: '🎯' },
            { id: 'brands', label: 'Brands', icon: Star, emoji: '⭐' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={`py-3 px-1 border-b-2 font-medium text-xs transition ${
                activeView === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <span>{tab.emoji} {tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* QUICK STATS - 4 content type cards */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {categoriesArray.map((category) => (
          <StatCard 
            key={category.type}
            category={category}
            growth={growthIndicators?.daily?.growth?.[category.type] || 0}
          />
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* KEY METRICS - 4 overview boxes */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <MetricBox
          icon={Eye}
          title="Total Views"
          value={summary.totalViews}
          subtitle={`Avg: ${safeNumber(summary.overallAvgViews) || 0}/item`}
          gradient="from-blue-50 to-blue-100 border-blue-200 text-blue-700"
        />
        <MetricBox
          icon={Heart}
          title="Favorites"
          value={summary.totalFavorites}
          subtitle={`Rate: ${safeNumber(engagementMetrics.overallEngagement?.engagementRate) || 0}%`}
          gradient="from-green-50 to-green-100 border-green-200 text-green-700"
        />
        <MetricBox
          icon={BarChart3}
          title="Content Items"
          value={summary.totalItems}
          subtitle={`Active: ${formatNumber(summary.totalActive || 0)}`}
          gradient="from-purple-50 to-purple-100 border-purple-200 text-purple-700"
        />
        <MetricBox
          icon={Flame}
          title="Top Performance"
          value={summary.bestPerforming}
          subtitle="Peak views"
          gradient="from-orange-50 to-orange-100 border-orange-200 text-orange-700"
        />
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* DYNAMIC CONTENT VIEWS */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      {activeView === 'overview' && (
        <OverviewView 
          categoriesArray={categoriesArray}
          chartData={chartData}
          summary={summary}
          engagementMetrics={engagementMetrics}
          recentEngagement={recentEngagement}
        />
      )}

      {activeView === 'trends' && (
        <TrendsView 
          chartData={chartData}
          growthIndicators={growthIndicators}
        />
      )}

      {activeView === 'performance' && (
        <PerformanceView 
          topContent={topContent}
          engagementMetrics={engagementMetrics}
        />
      )}

      {activeView === 'brands' && (
        <BrandsView brandInsights={brandInsights} />
      )}

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* FOOTER - Metadata */}
      {/* ══════════════════════════════════════════════════════════════════════ */}
      <div className="flex justify-between items-center pt-3 border-t border-gray-200 text-xs text-gray-500">
        <span>
          ⏰ Updated: {analytics?.metadata?.generatedAt ? new Date(analytics.metadata.generatedAt).toLocaleString() : 'Unknown'}
        </span>
        <span>
          ⚡ Processing: {analytics?.metadata?.processingTime || 'N/A'}
        </span>
      </div>
    </div>
  );
};

export default PerformanceAnalyticsDashboard;