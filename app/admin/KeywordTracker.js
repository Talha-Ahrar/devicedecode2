'use client';

import { useState, useMemo, useEffect } from 'react';
import { AlertCircle, CheckCircle, Loader, RefreshCw } from 'lucide-react';

export default function KeywordTracker() {
  const [keywords, setKeywords] = useState([]);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('impressions');
  const [loading, setLoading] = useState(false);
  const [accessToken, setAccessToken] = useState('');
  const [tokenExpiry, setTokenExpiry] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [selectedKeywords, setSelectedKeywords] = useState(new Set());
  const [message, setMessage] = useState('');
  const [markedKeywords, setMarkedKeywords] = useState(new Set());
  const [dateRange, setDateRange] = useState(28); // 1, 7, 28, or 90 days
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20); // Show 20 keywords per page

  // Token expiry countdown
  useEffect(() => {
    if (!tokenExpiry) {
      setTimeRemaining('');
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = tokenExpiry - now;

      if (diff <= 0) {
        setTimeRemaining('Expired');
        setMessage('⚠️ Token expired. Click "Auto Refresh Token" to get a new one!');
        clearInterval(interval);
        return;
      }

      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);

      // Auto-warn when < 5 minutes remaining
      if (diff < 300000 && diff > 299000) {
        setMessage('⚠️ Token expires in 5 minutes. Auto-refresh recommended!');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [tokenExpiry]);

  // Fetch marked keywords on component mount
  useEffect(() => {
    fetchMarkedKeywords();
  }, []);

  const fetchMarkedKeywords = async () => {
    try {
      const res = await fetch('/api/admin/keywords/mark-updated');
      if (res.ok) {
        const data = await res.json();
        setMarkedKeywords(new Set(data.keywords.map(k => k.query)));
      }
    } catch (error) {
      console.error('Error fetching marked keywords:', error);
    }
  };

  // Fetch from Google Search Console
  const handleFetchFromGSC = async () => {
    if (!accessToken.trim()) {
      setMessage('❌ Please enter your Google Search Console access token');
      return;
    }

    setLoading(true);
    setMessage('🔄 Fetching data from Google Search Console...');

    try {
      const res = await fetch('/api/admin/keywords/fetch-gsc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken,
          siteUrl: 'https://www.devicedecode.com/',
          days: dateRange,
        }),
      });

      const data = await res.json();
      
      if (!res.ok) {
        setMessage('❌ Error: ' + (data.error || 'Failed to fetch from GSC'));
        setLoading(false);
        return;
      }

      setKeywords(data.keywords);
      setTokenExpiry(Date.now() + 3599000); // Set expiry to 59 minutes from now
      setMessage('✅ Successfully fetched ' + data.keywords.length + ' keywords from Google Search Console');
      setSelectedKeywords(new Set());
    } catch (error) {
      console.error('Fetch error:', error);
      setMessage('❌ Network error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh token using refresh token
  const handleAutoRefreshToken = async () => {
    setLoading(true);
    setMessage('🔄 Auto-refreshing access token...');

    try {
      const res = await fetch('/api/admin/keywords/refresh-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(`❌ Refresh failed: ${data.error || 'Unknown error'}`);
        setLoading(false);
        return;
      }

      // Set new access token
      setAccessToken(data.accessToken);
      setTokenExpiry(Date.now() + (data.expiresIn * 1000)); // Convert seconds to milliseconds
      setMessage(`✅ Token auto-refreshed! Valid for ${Math.floor(data.expiresIn / 60)} minutes.`);

    } catch (error) {
      console.error('Token refresh error:', error);
      setMessage('❌ Failed to refresh token. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Mark selected keywords as updated
  const handleMarkAsUpdated = async () => {
    if (selectedKeywords.size === 0) {
      setMessage('❌ Please select keywords to mark as updated');
      return;
    }

    setLoading(true);
    setMessage('🔄 Marking keywords as updated...');

    try {
      const res = await fetch('/api/admin/keywords/mark-updated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keywords: Array.from(selectedKeywords),
        }),
      });

      if (!res.ok) throw new Error('Failed to mark keywords');

      const data = await res.json();
      setMessage(`✅ Marked ${data.updated + data.created} keywords as updated`);
      setMarkedKeywords(new Set([...markedKeywords, ...selectedKeywords]));
      setSelectedKeywords(new Set());
      await fetchMarkedKeywords();
    } catch (error) {
      setMessage('❌ Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Calculate insights
  const insights = useMemo(() => {
    const highImpressionLowCtr = keywords.filter(
      k => k.impressions > 100 && k.ctr < 5
    );
    const noClicks = keywords.filter(k => k.clicks === 0 && k.impressions > 50);
    const poorPosition = keywords.filter(k => k.position > 20 && k.impressions > 0);
    const excellent = keywords.filter(
      k => k.ctr > 15 || (k.position < 3 && k.clicks > 2)
    );

    return { highImpressionLowCtr, noClicks, poorPosition, excellent };
  }, [keywords]);

  // Filter keywords
  const filteredKeywords = useMemo(() => {
    let filtered = keywords;

    if (filter === 'opportunities') {
      filtered = [...insights.highImpressionLowCtr, ...insights.noClicks];
    } else if (filter === 'excellent') {
      filtered = insights.excellent;
    } else if (filter === 'poor-ranking') {
      filtered = insights.poorPosition;
    }

    return filtered.sort((a, b) => {
      if (sortBy === 'impressions') return b.impressions - a.impressions;
      if (sortBy === 'ctr') return b.ctr - a.ctr;
      if (sortBy === 'clicks') return b.clicks - a.clicks;
      if (sortBy === 'position') return a.position - b.position;
      return 0;
    });
  }, [keywords, filter, sortBy, insights]);

  // Pagination
  const totalPages = Math.ceil(filteredKeywords.length / itemsPerPage);
  const paginatedKeywords = filteredKeywords.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, sortBy, dateRange]);

  const toggleKeywordSelection = (query) => {
    const newSelected = new Set(selectedKeywords);
    if (newSelected.has(query)) {
      newSelected.delete(query);
    } else {
      newSelected.add(query);
    }
    setSelectedKeywords(newSelected);
  };

  const getRecommendation = (keyword) => {
    if (keyword.impressions > 100 && keyword.ctr < 5) {
      return '📝 Improve meta title/description to boost CTR';
    }
    if (keyword.clicks === 0 && keyword.impressions > 50) {
      return '🎯 Create dedicated content for this keyword';
    }
    if (keyword.position > 20) {
      return '⬆️ Optimize content to improve ranking';
    }
    if (keyword.ctr > 15) {
      return '✨ Great! Maintain this content quality';
    }
    return '📊 Monitor performance';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'excellent':
        return 'bg-green-100 admin-surface-2 text-green-800';
      case 'good':
        return 'bg-blue-100 admin-surface-2 text-blue-800';
      case 'high-impression-low-ctr':
        return 'bg-yellow-100 admin-surface-2 text-yellow-800';
      case 'needs-improvement':
        return 'bg-orange-100 admin-surface-2 text-orange-800';
      case 'missing-content':
        return 'bg-red-100 admin-surface-2 text-red-800';
      default:
        return 'bg-gray-100 admin-surface-2 text-gray-800';
    }
  };

  return (
    <div className="p-6 bg-white admin-surface rounded-lg shadow-lg space-y-6">
      <h2 className="text-2xl font-bold">🎯 Keyword Performance Tracker</h2>

      {/* Google Search Console Integration */}
      <div className="bg-blue-50 admin-surface-2 p-4 rounded-lg border border-blue-200 space-y-4">
        <h3 className="font-bold text-blue-900 flex items-center gap-2">
          <AlertCircle size={18} /> Connect Google Search Console
        </h3>
        <p className="text-sm text-blue-800">
          To fetch real data from Google Search Console, you need to:
        </p>
        <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
          <li>
            Go to{' '}
            <a
              href="https://console.cloud.google.com/apis/library/webmasters.googleapis.com"
              target="_blank"
              rel="noopener"
              className="font-bold text-blue-600 hover:underline"
            >
              Google Cloud Console
            </a>
          </li>
          <li>Enable "Google Search Console API"</li>
          <li>
            Create OAuth 2.0 credentials and get your access token{' '}
            <a
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noopener"
              className="font-bold text-blue-600 hover:underline"
            >
              (Credentials Page)
            </a>
          </li>
          <li>Paste your access token below</li>
        </ol>

        <div className="flex gap-2 mt-4">
          <input
            type="password"
            placeholder="Paste your Google OAuth 2.0 access token here..."
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white admin-surface-2 text-gray-900"
          />
          <button
            onClick={handleFetchFromGSC}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <Loader size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Fetch Data
          </button>
          <button
            onClick={handleAutoRefreshToken}
            disabled={loading}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
            title="Automatically get a new access token using your refresh token"
          >
            {loading ? <Loader size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Auto Refresh Token
          </button>
        </div>

        {/* Token Expiry Countdown */}
        {tokenExpiry && timeRemaining && (
          <div className={`mt-2 text-sm font-semibold ${timeRemaining === 'Expired' ? 'text-red-600' : 'text-green-600'}`}>
            ⏱️ Token expires in: {timeRemaining}
          </div>
        )}
      </div>

      {/* Status Message */}
      {message && (
        <div
          className={`p-3 rounded-lg text-sm ${
            message.includes('✅')
              ? 'bg-green-50 text-green-800 border border-green-200'
              : message.includes('❌')
              ? 'bg-red-50 text-red-800 border border-red-200'
              : 'bg-blue-50 text-blue-800 border border-blue-200'
          }`}
        >
          {message}
        </div>
      )}

      {/* Date Range Selector */}
      <div className="flex gap-2 items-center bg-gray-50 admin-surface-2 p-3 rounded-lg border border-gray-200">
        <span className="text-sm font-semibold text-gray-700">📅 Date Range:</span>
        <button
          onClick={() => setDateRange(1)}
          className={`px-3 py-1 rounded-lg text-sm font-medium ${
            dateRange === 1
              ? 'bg-blue-600 text-white'
              : 'bg-white admin-surface-2 text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          1 Day
        </button>
        <button
          onClick={() => setDateRange(7)}
          className={`px-3 py-1 rounded-lg text-sm font-medium ${
            dateRange === 7
              ? 'bg-blue-600 text-white'
              : 'bg-white admin-surface-2 text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          7 Days
        </button>
        <button
          onClick={() => setDateRange(28)}
          className={`px-3 py-1 rounded-lg text-sm font-medium ${
            dateRange === 28
              ? 'bg-blue-600 text-white'
              : 'bg-white admin-surface-2 text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          28 Days
        </button>
        <button
          onClick={() => setDateRange(90)}
          className={`px-3 py-1 rounded-lg text-sm font-medium ${
            dateRange === 90
              ? 'bg-blue-600 text-white'
              : 'bg-white admin-surface-2 text-gray-700 border border-gray-300 hover:bg-gray-100'
          }`}
        >
          90 Days
        </button>
        <span className="text-xs text-gray-500 ml-2">
          (Change date range, then click "Fetch Data" again)
        </span>
      </div>

      {keywords.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>📊 No data yet. Fetch from Google Search Console above to get started.</p>
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-blue-50 admin-surface-2 p-4 rounded-lg border border-blue-200">
              <div className="text-gray-600 text-sm">Total Keywords</div>
              <div className="text-2xl font-bold text-blue-600">{keywords.length}</div>
            </div>
            <div className="bg-green-50 admin-surface-2 p-4 rounded-lg border border-green-200">
              <div className="text-gray-600 text-sm">Opportunities</div>
              <div className="text-2xl font-bold text-green-600">
                {insights.highImpressionLowCtr.length + insights.noClicks.length}
              </div>
            </div>
            <div className="bg-orange-50 admin-surface-2 p-4 rounded-lg border border-orange-200">
              <div className="text-gray-600 text-sm">Poor Ranking</div>
              <div className="text-2xl font-bold text-orange-600">{insights.poorPosition.length}</div>
            </div>
            <div className="bg-purple-50 admin-surface-2 p-4 rounded-lg border border-purple-200">
              <div className="text-gray-600 text-sm">Excellent</div>
              <div className="text-2xl font-bold text-purple-600">{insights.excellent.length}</div>
            </div>
          </div>

          {/* Filters & Actions */}
          <div className="flex gap-4 flex-wrap items-center">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white admin-surface-2"
            >
              <option value="all">All Keywords</option>
              <option value="opportunities">🎯 Quick Wins</option>
              <option value="excellent">✨ Excellent</option>
              <option value="poor-ranking">⬆️ Needs Boost</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white admin-surface-2"
            >
              <option value="impressions">Sort: Impressions ↓</option>
              <option value="clicks">Sort: Clicks ↓</option>
              <option value="ctr">Sort: CTR ↓</option>
              <option value="position">Sort: Position ↑</option>
            </select>

            {selectedKeywords.size > 0 && (
              <button
                onClick={handleMarkAsUpdated}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 ml-auto"
              >
                <CheckCircle size={16} />
                Mark {selectedKeywords.size} as Updated
              </button>
            )}
          </div>

          {/* Keywords Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 admin-surface-2 border-b-2 border-gray-300">
                <tr>
                  <th className="text-left p-3 font-semibold w-6">
                    <input
                      type="checkbox"
                      checked={selectedKeywords.size === paginatedKeywords.length && paginatedKeywords.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedKeywords(new Set(paginatedKeywords.map(k => k.query)));
                        } else {
                          setSelectedKeywords(new Set());
                        }
                      }}
                      className="cursor-pointer"
                    />
                  </th>
                  <th className="text-left p-3 font-semibold">✓</th>
                  <th className="text-left p-3 font-semibold">Keyword</th>
                  <th className="text-left p-3 font-semibold">Page URL</th>
                  <th className="text-center p-3 font-semibold">Clicks</th>
                  <th className="text-center p-3 font-semibold">Impressions</th>
                  <th className="text-center p-3 font-semibold">CTR %</th>
                  <th className="text-center p-3 font-semibold">Position</th>
                  <th className="text-center p-3 font-semibold">Status</th>
                  <th className="text-left p-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedKeywords.map((keyword, idx) => (
                  <tr
                    key={idx}
                    className={`border-b border-gray-200 hover:bg-gray-50 ${
                      markedKeywords.has(keyword.query) ? 'bg-green-50 admin-surface-2' : ''
                    }`}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedKeywords.has(keyword.query)}
                        onChange={() => toggleKeywordSelection(keyword.query)}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="p-3 text-center">
                      {markedKeywords.has(keyword.query) ? (
                        <span className="text-green-600 font-bold text-lg" title="Updated">✓</span>
                      ) : (
                        <span className="text-red-400 font-bold text-lg" title="Not updated yet">✗</span>
                      )}
                    </td>
                    <td className="p-3 font-medium">{keyword.query}</td>
                    <td className="p-3 text-xs text-gray-600 max-w-xs truncate">
                      <a
                        href={keyword.page}
                        target="_blank"
                        rel="noopener"
                        className="hover:text-blue-600 hover:underline"
                        title={keyword.page}
                      >
                        {keyword.page.replace('https://www.devicedecode.com', '').substring(0, 50)}...
                      </a>
                    </td>
                    <td className="text-center p-3 font-semibold text-blue-600">{keyword.clicks}</td>
                    <td className="text-center p-3">{keyword.impressions}</td>
                    <td
                      className={`text-center p-3 font-semibold ${
                        keyword.ctr > 10 ? 'text-green-600' : keyword.ctr > 5 ? 'text-yellow-600' : 'text-red-600'
                      }`}
                    >
                      {keyword.ctr}%
                    </td>
                    <td
                      className={`text-center p-3 font-semibold ${
                        keyword.position < 10 ? 'text-green-600' : keyword.position < 30 ? 'text-yellow-600' : 'text-red-600'
                      }`}
                    >
                      {keyword.position}
                    </td>
                    <td className="text-center p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(keyword.status)}`}>
                        {keyword.status.replace(/-/g, ' ')}
                      </span>
                    </td>
                    <td className="text-left p-3 text-xs text-gray-700">{getRecommendation(keyword)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 pt-4">
              <div className="text-sm text-gray-600">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredKeywords.length)} of {filteredKeywords.length} keywords
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-100 bg-white admin-surface-2"
                >
                  « First
                </button>
                <button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-100 bg-white admin-surface-2"
                >
                  ‹ Prev
                </button>
                <span className="px-3 py-1 text-sm">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-100 bg-white admin-surface-2"
                >
                  Next ›
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-100 bg-white admin-surface-2"
                >
                  Last »
                </button>
              </div>
            </div>
          )}

          {/* Action Items */}
          <div className="mt-8 border-t pt-6">
            <h3 className="text-lg font-bold mb-4">📋 Content Action Plan</h3>
            <div className="grid grid-cols-2 gap-4">
              {insights.highImpressionLowCtr.length > 0 && (
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <h4 className="font-bold text-yellow-800 mb-2">
                    🎯 Fix Meta Titles/Descriptions ({insights.highImpressionLowCtr.length})
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    {insights.highImpressionLowCtr.slice(0, 3).map((k, i) => (
                      <li key={i}>• {k.query} ({k.impressions} impressions, {k.ctr}% CTR)</li>
                    ))}
                  </ul>
                </div>
              )}

              {insights.noClicks.length > 0 && (
                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <h4 className="font-bold text-red-800 mb-2">
                    🚀 Create New Content ({insights.noClicks.length})
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    {insights.noClicks.slice(0, 3).map((k, i) => (
                      <li key={i}>• {k.query} ({k.impressions} impressions)</li>
                    ))}
                  </ul>
                </div>
              )}

              {insights.poorPosition.length > 0 && (
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <h4 className="font-bold text-orange-800 mb-2">
                    ⬆️ Improve Rankings ({insights.poorPosition.length})
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    {insights.poorPosition.slice(0, 3).map((k, i) => (
                      <li key={i}>• {k.query} (Position {k.position})</li>
                    ))}
                  </ul>
                </div>
              )}

              {insights.excellent.length > 0 && (
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <h4 className="font-bold text-green-800 mb-2">
                    ✨ Keep Optimizing ({insights.excellent.length})
                  </h4>
                  <ul className="text-sm text-gray-700 space-y-1">
                    {insights.excellent.slice(0, 3).map((k, i) => (
                      <li key={i}>• {k.query} ({k.ctr}% CTR)</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Tips */}
          <div className="mt-6 bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-bold text-blue-800 mb-2">💡 Content Optimization Tips</h4>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>✓ <strong>High impressions, low CTR:</strong> Rewrite meta title/description to be more compelling</li>
              <li>✓ <strong>0 clicks, many impressions:</strong> Create dedicated page or improve existing content</li>
              <li>✓ <strong>Low ranking position:</strong> Add more relevant content, internal links, and backlinks</li>
              <li>✓ <strong>High CTR & position:</strong> Keep the content fresh and monitor it regularly</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
