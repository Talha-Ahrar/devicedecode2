// app/components/analytics/MonthlyTrends.js
import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';

const MonthlyTrends = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewType, setViewType] = useState('line');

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
        console.log('Monthly trends loaded:', result.data.monthlyTrends);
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
        <span className="ml-2 text-gray-600">Loading trends...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <div className="text-red-600 mb-2">Error loading trends:</div>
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

  if (!analytics || !analytics.monthlyTrends) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-600 mb-4">No trends data available</div>
        <button 
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Load Data
        </button>
      </div>
    );
  }

  const trends = analytics.monthlyTrends || [];
  
  if (trends.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-600 mb-4">No monthly trends data available</div>
        <button 
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Refresh Data
        </button>
      </div>
    );
  }

  const totalCreated = trends.reduce((sum, month) => sum + (month.created || 0), 0);
  const totalUpdated = trends.reduce((sum, month) => sum + (month.updated || 0), 0);
  const avgCreatedPerMonth = trends.length > 0 ? (totalCreated / trends.length).toFixed(1) : '0';
  const avgUpdatedPerMonth = trends.length > 0 ? (totalUpdated / trends.length).toFixed(1) : '0';

  // Calculate trend direction for last 3 months vs previous 3 months
  const lastThreeMonths = trends.slice(-3);
  const previousThreeMonths = trends.slice(-6, -3);
  const lastThreeTotal = lastThreeMonths.reduce((sum, month) => sum + (month.created || 0) + (month.updated || 0), 0);
  const previousThreeTotal = previousThreeMonths.reduce((sum, month) => sum + (month.created || 0) + (month.updated || 0), 0);
  const trendDirection = lastThreeTotal > previousThreeTotal ? 'up' : 'down';
  const trendPercentage = previousThreeTotal > 0 ? 
    Math.abs(((lastThreeTotal - previousThreeTotal) / previousThreeTotal) * 100).toFixed(1) : 0;

  // Find most active month
  const mostActiveMonth = trends.reduce((max, month) => {
    const monthActivity = (month.created || 0) + (month.updated || 0);
    const maxActivity = (max.created || 0) + (max.updated || 0);
    return monthActivity > maxActivity ? month : max;
  }, trends[0] || { month: 'N/A', created: 0, updated: 0 });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Monthly Activity Trends</h1>
          <p className="text-gray-600">Mobile creation and update patterns over time</p>
        </div>
        <div className="flex items-center gap-4">
          <select
            value={viewType}
            onChange={(e) => setViewType(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2"
          >
            <option value="line">Line Chart</option>
            <option value="area">Area Chart</option>
          </select>
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Created (12m)</p>
              <p className="text-2xl font-bold text-blue-600">{totalCreated}</p>
            </div>
            <Activity className="w-8 h-8 text-blue-500" />
          </div>
          <p className="text-sm text-gray-500 mt-1">Avg: {avgCreatedPerMonth}/month</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Updated (12m)</p>
              <p className="text-2xl font-bold text-green-600">{totalUpdated}</p>
            </div>
            <Activity className="w-8 h-8 text-green-500" />
          </div>
          <p className="text-sm text-gray-500 mt-1">Avg: {avgUpdatedPerMonth}/month</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Recent Trend</p>
              <p className={`text-2xl font-bold ${trendDirection === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {trendDirection === 'up' ? '+' : '-'}{trendPercentage}%
              </p>
            </div>
            {trendDirection === 'up' ? (
              <TrendingUp className="w-8 h-8 text-green-500" />
            ) : (
              <TrendingDown className="w-8 h-8 text-red-500" />
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">Last 3 months vs previous</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Most Active Month</p>
              <p className="text-lg font-bold text-purple-600">
                {mostActiveMonth.month}
              </p>
            </div>
            <Activity className="w-8 h-8 text-purple-500" />
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {(mostActiveMonth.created || 0) + (mostActiveMonth.updated || 0)} activities
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Activity Over Time</h2>
        <ResponsiveContainer width="100%" height={400}>
          {viewType === 'line' ? (
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="month" 
                angle={-45}
                textAnchor="end"
                height={80}
                interval={0}
              />
              <YAxis />
              <Tooltip 
                labelStyle={{ color: '#374151' }}
                contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="created" 
                stroke="#3B82F6" 
                strokeWidth={3}
                name="Created"
                dot={{ fill: '#3B82F6', r: 5 }}
              />
              <Line 
                type="monotone" 
                dataKey="updated" 
                stroke="#10B981" 
                strokeWidth={3}
                name="Updated"
                dot={{ fill: '#10B981', r: 5 }}
              />
            </LineChart>
          ) : (
            <AreaChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="month" 
                angle={-45}
                textAnchor="end"
                height={80}
                interval={0}
              />
              <YAxis />
              <Tooltip 
                labelStyle={{ color: '#374151' }}
                contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' }}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="created"
                stackId="1"
                stroke="#3B82F6"
                fill="#3B82F6"
                fillOpacity={0.6}
                name="Created"
              />
              <Area
                type="monotone"
                dataKey="updated"
                stackId="1"
                stroke="#10B981"
                fill="#10B981"
                fillOpacity={0.6}
                name="Updated"
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Detailed Monthly Breakdown */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Monthly Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Updated
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Activity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Activity Level
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {trends.map((month, index) => {
                const totalActivity = (month.created || 0) + (month.updated || 0);
                const avgActivity = (totalCreated + totalUpdated) / trends.length;
                let activityLevel = 'Low';
                let levelColor = 'text-red-600 bg-red-100';
                
                if (totalActivity > avgActivity * 1.2) {
                  activityLevel = 'High';
                  levelColor = 'text-green-600 bg-green-100';
                } else if (totalActivity > avgActivity * 0.8) {
                  activityLevel = 'Medium';
                  levelColor = 'text-yellow-600 bg-yellow-100';
                }
                
                return (
                  <tr key={month.month || index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                      {month.month || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-semibold">
                      {month.created || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">
                      {month.updated || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                      {totalActivity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${levelColor}`}>
                        {activityLevel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Processing Time */}
      <div className="text-center text-sm text-gray-500">
        Data processed in {analytics.processingTime || 'N/A'} | Last updated: {
          analytics.timestamp ? new Date(analytics.timestamp).toLocaleString() : 'Unknown'
        }
      </div>
    </div>
  );
};

export default MonthlyTrends;