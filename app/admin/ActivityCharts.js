'use client';

import { ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';

const ACTIVITY_COLORS = {
  comment: '#3B82F6',
  review: '#F59E0B',
  favorite: '#EF4444',
  commentLike: '#10B981',
  notification: '#8B5CF6'
};

const PIE_COLORS = ['#3B82F6', '#F59E0B', '#EF4444', '#10B981', '#8B5CF6'];

// Helper function to safely convert to number
function safeNumber(value) {
  const num = Number(value);
  return isNaN(num) ? 0 : num;
}

export default function ActivityCharts({ activityStats, chartData, topUsers, showStats, loading }) {
  if (!showStats) return null;

  // Ensure we have safe data with proper number validation
  const safeStats = {
    comments: safeNumber(activityStats?.comments),
    reviews: safeNumber(activityStats?.reviews),
    favorites: safeNumber(activityStats?.favorites),
    commentLikes: safeNumber(activityStats?.commentLikes),
    notifications: safeNumber(activityStats?.notifications)
  };

  const pieData = [
    { name: 'Comments', value: safeStats.comments, color: PIE_COLORS[0] },
    { name: 'Reviews', value: safeStats.reviews, color: PIE_COLORS[1] },
    { name: 'Favorites', value: safeStats.favorites, color: PIE_COLORS[2] },
    { name: 'Comment Likes', value: safeStats.commentLikes, color: PIE_COLORS[3] },
    { name: 'Notifications', value: safeStats.notifications, color: PIE_COLORS[4] }
  ].filter(item => item.value > 0);

  // Ensure chart data has proper numeric values
  const safeChartData = (chartData || []).map(item => ({
    date: item?.date || '',
    comments: safeNumber(item?.comments),
    reviews: safeNumber(item?.reviews),
    favorites: safeNumber(item?.favorites),
    commentLikes: safeNumber(item?.commentLikes)
  })).filter(item => item.date);

  // Ensure top users data has proper numeric values - THIS IS THE KEY FIX
  const safeTopUsers = (topUsers || []).map(user => ({
    ...user,
    name: user?.name || 'Unknown',
    totalActivity: safeNumber(user?.totalActivity),
    commentsCount: safeNumber(user?.commentsCount),
    reviewsCount: safeNumber(user?.reviewsCount),
    favoritesCount: safeNumber(user?.favoritesCount),
    commentLikesCount: safeNumber(user?.commentLikesCount)
  })).filter(user => user.name && user.name !== 'Unknown');

  if (loading) {
    return (
      <div className="space-y-6 mb-8">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {[1, 2].map(i => (
            <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/3 mb-4"></div>
                <div className="h-[300px] bg-slate-100 rounded"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 mb-8">
      {/* Main Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Activity Distribution Pie Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 lg:p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Activity Distribution</h3>
          {pieData.length > 0 ? (
            <div className="w-full">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [safeNumber(value), '']}
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '0.5rem',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              
              {/* Legend */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2 mt-4">
                {pieData.map((entry, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: entry.color }}
                    ></div>
                    <span className="text-sm text-slate-600 truncate">
                      {entry.name}: {entry.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <p className="text-sm font-medium">No activity data available</p>
              </div>
            </div>
          )}
        </div>

        {/* Activity Trend Line Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 lg:p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Activity Trend (Last 30 Days)</h3>
          {safeChartData && safeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={safeChartData} margin={{ top: 5, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(value) => {
                    if (!value) return '';
                    const date = new Date(value);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                  }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={11}
                  tickFormatter={(value) => safeNumber(value)}
                />
                <Tooltip 
                  labelFormatter={(value) => {
                    if (!value) return 'Unknown Date';
                    const date = new Date(value);
                    return date.toLocaleDateString();
                  }}
                  formatter={(value, name) => [safeNumber(value), name]}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="comments" 
                  stroke="#3B82F6" 
                  strokeWidth={2}
                  name="Comments"
                  dot={{ fill: '#3B82F6', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 5, stroke: '#3B82F6', strokeWidth: 2 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="reviews" 
                  stroke="#F59E0B" 
                  strokeWidth={2}
                  name="Reviews"
                  dot={{ fill: '#F59E0B', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 5, stroke: '#F59E0B', strokeWidth: 2 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="favorites" 
                  stroke="#EF4444" 
                  strokeWidth={2}
                  name="Favorites"
                  dot={{ fill: '#EF4444', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 5, stroke: '#EF4444', strokeWidth: 2 }}
                />
                <Line 
                  type="monotone" 
                  dataKey="commentLikes" 
                  stroke="#10B981" 
                  strokeWidth={2}
                  name="Likes"
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 5, stroke: '#10B981', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-slate-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <p className="text-sm font-medium">No trend data available</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top Users Bar Chart */}
      {safeTopUsers && safeTopUsers.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 px-4 lg:px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-800">Top Active Users (This Month)</h2>
            <p className="text-sm text-slate-600 mt-1">Showing {Math.min(safeTopUsers.length, 10)} users</p>
          </div>
          <div className="p-4 lg:p-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={safeTopUsers.slice(0, 10)} 
                margin={{ top: 20, right: 20, left: 20, bottom: 80 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  stroke="#64748b"
                  fontSize={11}
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  interval={0}
                  tick={{ fontSize: 10 }}
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={11}
                  tickFormatter={(value) => safeNumber(value)}
                />
                <Tooltip 
                  formatter={(value) => [safeNumber(value), 'Total Activity']}
                  labelFormatter={(label) => `User: ${label || 'Unknown'}`}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }}
                />
                <Bar 
                  dataKey="totalActivity" 
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Activity Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 lg:gap-4">
        {Object.entries(safeStats).map(([key, value]) => (
          <div key={key} className="bg-white rounded-lg shadow-sm border border-slate-200 p-3 lg:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs lg:text-sm font-medium text-slate-600 capitalize truncate">
                  {key === 'commentLikes' ? 'Likes' : key}
                </p>
                <p className="text-lg lg:text-2xl font-bold text-slate-900">{value}</p>
              </div>
              <div className={`w-6 h-6 lg:w-8 lg:h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${getActivityColorClass(key)}`}>
                <span className="text-sm lg:text-lg">{getActivityIcon(key)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Helper functions
function getActivityIcon(type) {
  const icons = {
    comment: '💬',
    comments: '💬',
    review: '⭐',
    reviews: '⭐',
    favorite: '❤️',
    favorites: '❤️',
    commentLike: '👍',
    commentLikes: '👍',
    notification: '🔔',
    notifications: '🔔'
  };
  return icons[type] || '📱';
}

function getActivityColorClass(type) {
  const colors = {
    comment: 'bg-blue-50 text-blue-700 border-blue-200',
    comments: 'bg-blue-50 text-blue-700 border-blue-200',
    review: 'bg-amber-50 text-amber-700 border-amber-200',
    reviews: 'bg-amber-50 text-amber-700 border-amber-200',
    favorite: 'bg-rose-50 text-rose-700 border-rose-200',
    favorites: 'bg-rose-50 text-rose-700 border-rose-200',
    commentLike: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    commentLikes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    notification: 'bg-purple-50 text-purple-700 border-purple-200',
    notifications: 'bg-purple-50 text-purple-700 border-purple-200'
  };
  return colors[type] || 'bg-slate-50 text-slate-700 border-slate-200';
}