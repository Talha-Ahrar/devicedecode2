import React, { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import {
  Users,
  MessageCircle,
  Star,
  Heart,
  Bell,
  TrendingUp,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Reply,
  ThumbsUp,
  Trash2,
  Eye,
  Activity,
  Clock,
  Mail,
  Globe,
  BarChart3,
} from 'lucide-react';

// Stats Card Component
const StatsCard = ({ icon: Icon, label, value, color, trend }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600 shadow-blue-500/25',
    green: 'from-emerald-500 to-emerald-600 shadow-emerald-500/25',
    purple: 'from-purple-500 to-purple-600 shadow-purple-500/25',
    orange: 'from-orange-500 to-orange-600 shadow-orange-500/25',
    pink: 'from-pink-500 to-pink-600 shadow-pink-500/25',
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} rounded-xl p-4 text-white shadow-lg`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/80 text-xs font-medium uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold mt-1">{value?.toLocaleString() || 0}</p>
          {trend && (
            <p className="text-xs text-white/70 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              {trend}
            </p>
          )}
        </div>
        <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};

// Activity Charts Component
const ActivityCharts = ({ activityStats, topUsers, showStats, loading }) => {
  if (!showStats) return null;

  const safeStats = {
    comments: Number(activityStats?.comments) || 0,
    reviews: Number(activityStats?.reviews) || 0,
    favorites: Number(activityStats?.favorites) || 0,
    commentLikes: Number(activityStats?.commentLikes) || 0,
    notifications: Number(activityStats?.notifications) || 0,
    // Content creation stats
    articlesCreated: Number(activityStats?.articlesCreated) || 0,
    newsCreated: Number(activityStats?.newsCreated) || 0,
    gadgetsCreated: Number(activityStats?.gadgetsCreated) || 0,
    // View stats
    articleViews: Number(activityStats?.articleViews) || 0,
    newsViews: Number(activityStats?.newsViews) || 0,
    gadgetViews: Number(activityStats?.gadgetViews) || 0
  };

  const safeTopUsers = (topUsers || [])
    .map(user => ({
      ...user,
      name: user?.name || 'Unknown',
      totalActivity: Number(user?.totalActivity) || 0,
    }))
    .filter(user => user.name !== 'Unknown')
    .slice(0, 10);

  const maxActivity = Math.max(...safeTopUsers.map(u => u.totalActivity), 1);

  if (loading) {
    return (
      <div className="mb-6">
        <div className="grid grid-cols-5 gap-4 mb-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-6 space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatsCard icon={MessageCircle} label="Comments" value={safeStats.comments} color="blue" />
        <StatsCard icon={Star} label="Reviews" value={safeStats.reviews} color="green" />
        <StatsCard icon={Heart} label="Favorites" value={safeStats.favorites} color="pink" />
        <StatsCard icon={ThumbsUp} label="Likes" value={safeStats.commentLikes} color="purple" />
        <StatsCard icon={Bell} label="Notifications" value={safeStats.notifications} color="orange" />
      </div>

      {/* Content Creation Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-xs font-medium uppercase">Articles Created</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{safeStats.articlesCreated}</p>
              <p className="text-blue-600 text-sm font-semibold mt-1">{safeStats.articleViews.toLocaleString()} views</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-xs font-medium uppercase">News Created</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{safeStats.newsCreated}</p>
              <p className="text-emerald-600 text-sm font-semibold mt-1">{safeStats.newsViews.toLocaleString()} views</p>
            </div>
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-xs font-medium uppercase">Gadgets Created</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{safeStats.gadgetsCreated}</p>
              <p className="text-purple-600 text-sm font-semibold mt-1">{safeStats.gadgetViews.toLocaleString()} views</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Top Users Chart */}
      {safeTopUsers.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-gray-800">Top Active Users</h3>
            </div>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              This Month
            </span>
          </div>
          <div className="p-5">
            <div className="space-y-3">
              {safeTopUsers.map((user, index) => (
                <div key={user._id || index} className="flex items-center gap-3">
                  <div className="w-6 text-center">
                    <span className={`text-sm font-bold ${index < 3 ? 'text-blue-600' : 'text-gray-400'}`}>
                      #{index + 1}
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{user.name}</p>
                    <div className="mt-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full transition-all"
                        style={{ width: `${(user.totalActivity / maxActivity) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-gray-600 tabular-nums">
                    {user.totalActivity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// User List Component
const UserList = ({ users, selectedUser, onUserSelect, searchQuery, onSearchChange, loading }) => {
  const [filteredUsers, setFilteredUsers] = useState([]);

  useEffect(() => {
    if (!users || users.length === 0) {
      setFilteredUsers([]);
      return;
    }

    const filtered = users.filter(user => {
      const name = user.name || '';
      const email = user.email || '';
      const query = searchQuery.toLowerCase();
      return name.toLowerCase().includes(query) || email.toLowerCase().includes(query);
    });

    setFilteredUsers(filtered);
  }, [users, searchQuery]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden h-fit">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-gray-800">Users</h2>
          </div>
          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            {filteredUsers.length}
          </span>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
        </div>
      </div>

      {/* User List */}
      <div className="max-h-[500px] overflow-y-auto">
        {loading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-gray-500 mt-2">Loading users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No users found</p>
          </div>
        ) : (
          filteredUsers.map((user) => {
            const isSelected = selectedUser?._id === user._id;

            return (
              <div
                key={user._id}
                onClick={() => onUserSelect(user)}
                className={`p-4 border-b border-gray-50 cursor-pointer transition-all hover:bg-gray-50 ${
                  isSelected ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                    isSelected
                      ? 'bg-gradient-to-br from-blue-500 to-blue-600'
                      : 'bg-gradient-to-br from-gray-400 to-gray-500'
                  }`}>
                    {(user.name || 'U').split(' ').map(n => n.charAt(0)).join('').toUpperCase().slice(0, 2)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}>
                      {user.name || 'Unknown User'}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{user.email || 'no-email'}</p>
                  </div>

                  <div className="text-right">
                    <div className={`text-lg font-bold ${isSelected ? 'text-blue-600' : 'text-gray-700'}`}>
                      {user.totalActivity || 0}
                    </div>
                    <p className="text-[10px] text-gray-400 uppercase">Activity</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// Activity Timeline Component
const ActivityTimeline = ({
  selectedUser,
  activities,
  loading,
  activityFilter,
  dateFilter,
  onActivityFilterChange,
  onDateFilterChange,
  onReplyToComment,
  onLikeComment,
  onDeleteActivity
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);

  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil(activities.length / ITEMS_PER_PAGE);
  const paginatedActivities = activities.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleReply = async (commentId) => {
    if (!replyText.trim()) return;
    await onReplyToComment(commentId, replyText);
    setReplyText('');
    setReplyingTo(null);
  };

  const getActivityIcon = (type) => {
    const icons = {
      comment: MessageCircle,
      review: Star,
      favorite: Heart,
      commentLike: ThumbsUp,
      notification: Bell,
    };
    return icons[type] || Activity;
  };

  const getActivityColor = (type) => {
    const colors = {
      comment: 'bg-blue-100 text-blue-600',
      review: 'bg-emerald-100 text-emerald-600',
      favorite: 'bg-pink-100 text-pink-600',
      commentLike: 'bg-purple-100 text-purple-600',
      notification: 'bg-orange-100 text-orange-600',
    };
    return colors[type] || 'bg-gray-100 text-gray-600';
  };

  if (!selectedUser) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Eye className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-700 mb-1">No User Selected</h3>
        <p className="text-sm text-gray-500">Select a user from the list to view their activities</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* User Profile Card */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center text-white text-xl font-bold backdrop-blur-sm">
              {(selectedUser.name || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="text-white">
              <h2 className="text-xl font-bold">{selectedUser.name || 'Unknown User'}</h2>
              <div className="flex items-center gap-4 mt-1 text-white/80 text-sm">
                <span className="flex items-center gap-1">
                  <Mail className="w-4 h-4" />
                  {selectedUser.email || 'no-email'}
                </span>
                {selectedUser.country && (
                  <span className="flex items-center gap-1">
                    <Globe className="w-4 h-4" />
                    {selectedUser.country}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* User Stats */}
        {selectedUser.activityStats && (
          <>
            <div className="grid grid-cols-5 divide-x divide-gray-100 border-b border-gray-100">
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-gray-800">{selectedUser.activityStats.comments || 0}</div>
                <div className="text-xs text-gray-500 capitalize mt-0.5">Comments</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-gray-800">{selectedUser.activityStats.reviews || 0}</div>
                <div className="text-xs text-gray-500 capitalize mt-0.5">Reviews</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-gray-800">{selectedUser.activityStats.favorites || 0}</div>
                <div className="text-xs text-gray-500 capitalize mt-0.5">Favorites</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-gray-800">{selectedUser.activityStats.commentLikes || 0}</div>
                <div className="text-xs text-gray-500 capitalize mt-0.5">Likes</div>
              </div>
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-gray-800">{selectedUser.activityStats.notifications || 0}</div>
                <div className="text-xs text-gray-500 capitalize mt-0.5">Notifications</div>
              </div>
            </div>
            
            {/* Content Creation Stats */}
            <div className="grid grid-cols-3 divide-x divide-gray-100">
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-blue-600">{selectedUser.activityStats.articlesCreated || 0}</div>
                <div className="text-xs text-gray-500 mt-0.5">Articles</div>
                <div className="text-xs text-blue-600 font-semibold mt-1">
                  {(selectedUser.activityStats.articleViews || 0).toLocaleString()} views
                </div>
              </div>
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-emerald-600">{selectedUser.activityStats.newsCreated || 0}</div>
                <div className="text-xs text-gray-500 mt-0.5">News</div>
                <div className="text-xs text-emerald-600 font-semibold mt-1">
                  {(selectedUser.activityStats.newsViews || 0).toLocaleString()} views
                </div>
              </div>
              <div className="p-4 text-center">
                <div className="text-xl font-bold text-purple-600">{selectedUser.activityStats.gadgetsCreated || 0}</div>
                <div className="text-xs text-gray-500 mt-0.5">Gadgets</div>
                <div className="text-xs text-purple-600 font-semibold mt-1">
                  {(selectedUser.activityStats.gadgetViews || 0).toLocaleString()} views
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Activity Type</label>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={activityFilter}
                onChange={(e) => onActivityFilterChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
              >
                <option value="all">All Activities</option>
                <option value="comment">Comments</option>
                <option value="review">Reviews</option>
                <option value="favorite">Favorites</option>
                <option value="commentLike">Comment Likes</option>
                <option value="notification">Notifications</option>
              </select>
            </div>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Date Range</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={dateFilter}
                onChange={(e) => onDateFilterChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none cursor-pointer"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Activities List */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-800">Activity Timeline</h3>
          </div>
          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            {activities.length} activities
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-gray-500 mt-2">Loading activities...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="p-8 text-center">
            <Activity className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No activities found</p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-gray-50">
              {paginatedActivities.map((activity, index) => {
                const Icon = getActivityIcon(activity.type);
                const colorClass = getActivityColor(activity.type);

                return (
                  <div key={`${activity._id}-${index}`} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                        <Icon className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 bg-gray-100 rounded text-xs font-medium text-gray-600 capitalize">
                            {activity.type}
                          </span>
                          <span className="text-xs text-gray-400">
                            {new Date(activity.createdAt).toLocaleString()}
                          </span>
                        </div>

                        <p className="text-sm text-gray-700 mb-2">{activity.description}</p>

                        {activity.content && (
                          <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-sm text-gray-600 mb-3">
                            {activity.content}
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {activity.type === 'comment' && (
                            <>
                              <button
                                onClick={() => setReplyingTo(replyingTo === activity._id ? null : activity._id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                              >
                                <Reply className="w-3.5 h-3.5" />
                                Reply
                              </button>
                              <button
                                onClick={() => onLikeComment(activity._id)}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors"
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                                Like
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => onDeleteActivity(activity._id, activity.type, selectedUser._id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>

                        {/* Reply Form */}
                        {replyingTo === activity._id && (
                          <div className="mt-3 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                            <div className="flex items-center gap-2 mb-3">
                              <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                A
                              </div>
                              <span className="text-sm font-medium text-blue-800">Admin Reply</span>
                            </div>
                            <textarea
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write your reply..."
                              className="w-full px-3 py-2.5 border border-blue-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                              rows={3}
                            />
                            <div className="flex items-center gap-2 mt-3">
                              <button
                                onClick={() => handleReply(activity._id)}
                                disabled={!replyText.trim()}
                                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              >
                                Post Reply
                              </button>
                              <button
                                onClick={() => { setReplyingTo(null); setReplyText(''); }}
                                className="px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-5 py-4 border-t border-gray-100 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, activities.length)} of {activities.length}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {[...Array(Math.min(totalPages, 5))].map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === i + 1
                          ? 'bg-blue-600 text-white'
                          : 'hover:bg-gray-100 text-gray-600'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// Main Component
export default function UserActivityManagement() {
  const [users, setUsers] = useState([]);
  const [topUsers, setTopUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [activities, setActivities] = useState([]);
  const [activityStats, setActivityStats] = useState(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [showStats, setShowStats] = useState(true);

  useEffect(() => {
    initializeAllData();
  }, []);

  useEffect(() => {
    if (selectedUser?._id) {
      fetchUserActivities(selectedUser._id);
    }
  }, [selectedUser, activityFilter, dateFilter]);

  const initializeAllData = async () => {
    try {
      setUsersLoading(true);
      setStatsLoading(true);
      await Promise.allSettled([fetchUsers(), fetchTopUsers(), fetchActivityStats()]);
    } catch (error) {
      console.error('Failed to initialize data:', error);
      toast.error('Failed to load dashboard data');
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/dashboard/user-activities?action=listUsers');
      const data = await response.json();

      if (response.ok && data.success) {
        const processedUsers = (data.users || []).map(user => ({
          _id: user._id,
          name: user.name || 'Unknown User',
          email: user.email || 'no-email@example.com',
          country: user.country || 'Unknown',
          createdAt: user.createdAt || new Date(),
          lastActive: user.lastActive || null,
          totalActivity: user.totalActivity || 0,
          activityStats: {
            comments: user.activityStats?.comments || 0,
            reviews: user.activityStats?.reviews || 0,
            favorites: user.activityStats?.favorites || 0,
            commentLikes: user.activityStats?.commentLikes || 0,
            notifications: user.activityStats?.notifications || 0
          }
        }));
        setUsers(processedUsers);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error('Users network error:', error);
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const fetchTopUsers = async () => {
    try {
      const response = await fetch('/api/dashboard/user-activities?action=getTopUsers&limit=15&dateFilter=month');
      const data = await response.json();
      if (response.ok && data.success) {
        setTopUsers(data.topUsers || []);
      } else {
        setTopUsers([]);
      }
    } catch {
      setTopUsers([]);
    }
  };

  const fetchActivityStats = async () => {
    try {
      const response = await fetch('/api/dashboard/user-activities?action=getActivityStats&dateFilter=month');
      const data = await response.json();
      if (response.ok && data.success) {
        setActivityStats(data.stats || { comments: 0, reviews: 0, favorites: 0, commentLikes: 0, notifications: 0 });
      } else {
        setActivityStats({ comments: 0, reviews: 0, favorites: 0, commentLikes: 0, notifications: 0 });
      }
    } catch {
      setActivityStats({ comments: 0, reviews: 0, favorites: 0, commentLikes: 0, notifications: 0 });
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchUserActivities = async (userId) => {
    if (!userId) {
      setActivities([]);
      return;
    }

    setActivitiesLoading(true);
    try {
      const params = new URLSearchParams({
        action: 'getUserActivities',
        userId: userId,
        filter: activityFilter,
        dateFilter: dateFilter
      });

      const response = await fetch(`/api/dashboard/user-activities?${params}`);
      const data = await response.json();

      if (response.ok && data.success) {
        setActivities(data.activities || []);
      } else {
        setActivities([]);
      }
    } catch {
      setActivities([]);
    } finally {
      setActivitiesLoading(false);
    }
  };

  const handleRefreshData = async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([fetchUsers(), fetchTopUsers(), fetchActivityStats()]);
      if (selectedUser?._id) {
        await fetchUserActivities(selectedUser._id);
      }
      toast.success('Data refreshed successfully');
    } catch {
      toast.error('Failed to refresh data');
    } finally {
      setRefreshing(false);
    }
  };

  const handleUserSelect = (user) => {
    if (!user?._id) return;
    setSelectedUser(user);
    setActivities([]);
  };

  const handleReplyToComment = async (commentId, replyText) => {
    if (!commentId || !replyText?.trim()) return false;

    try {
      const response = await fetch('/api/dashboard/user-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'replyToComment', commentId, reply: replyText.trim() })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Reply posted successfully');
        if (selectedUser?._id) await fetchUserActivities(selectedUser._id);
        return true;
      } else {
        toast.error(data.error || 'Failed to post reply');
        return false;
      }
    } catch {
      toast.error('Network error');
      return false;
    }
  };

  const handleLikeComment = async (commentId) => {
    if (!commentId) return false;

    try {
      const response = await fetch('/api/dashboard/user-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'likeComment', commentId })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Comment liked');
        if (selectedUser?._id) await fetchUserActivities(selectedUser._id);
        return true;
      } else {
        toast.error(data.error || 'Failed to like');
        return false;
      }
    } catch {
      toast.error('Network error');
      return false;
    }
  };

  const handleDeleteActivity = async (activityId, activityType, userId) => {
    if (!activityId || !activityType || !userId) return false;
    if (!window.confirm('Delete this activity? This cannot be undone.')) return false;

    try {
      const response = await fetch('/api/dashboard/user-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'deleteUserActivity', userId, activityType, activityId })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Activity deleted');
        await Promise.allSettled([fetchUsers(), fetchTopUsers()]);
        if (selectedUser?._id) await fetchUserActivities(selectedUser._id);
        return true;
      } else {
        toast.error(data.error || 'Failed to delete');
        return false;
      }
    } catch {
      toast.error('Network error');
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <Toaster position="top-left" toastOptions={{ duration: 3000 }} />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Activity</h1>
          <p className="text-sm text-gray-500 mt-0.5">Monitor and manage user engagement</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowStats(!showStats)}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              showStats
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {showStats ? 'Hide Stats' : 'Show Stats'}
          </button>
          <button
            onClick={handleRefreshData}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Section */}
      <ActivityCharts
        activityStats={activityStats}
        topUsers={topUsers}
        showStats={showStats}
        loading={statsLoading}
      />

      {/* Main Content */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <UserList
            users={users}
            selectedUser={selectedUser}
            onUserSelect={handleUserSelect}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            loading={usersLoading}
          />
        </div>

        <div className="lg:col-span-8">
          <ActivityTimeline
            selectedUser={selectedUser}
            activities={activities}
            loading={activitiesLoading}
            activityFilter={activityFilter}
            dateFilter={dateFilter}
            onActivityFilterChange={setActivityFilter}
            onDateFilterChange={setDateFilter}
            onReplyToComment={handleReplyToComment}
            onLikeComment={handleLikeComment}
            onDeleteActivity={handleDeleteActivity}
          />
        </div>
      </div>
    </div>
  );
}
