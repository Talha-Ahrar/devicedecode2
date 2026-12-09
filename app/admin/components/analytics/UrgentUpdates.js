import { useState, useEffect } from 'react';
import { AlertTriangle, Calendar, Clock, Edit, CheckCircle, XCircle, AlertCircle, RefreshCw } from 'lucide-react';

const MobileDataValidation = ({ onEditMobile }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('validation');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/dashboard/mobile-analytics', {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch analytics');
      }

      const result = await response.json();
      if (result.status === 'success') {
        setAnalytics(result.data);
      } else {
        throw new Error(result.error || 'Failed to load analytics');
      }
    } catch (error) {
      console.error('Analytics fetch error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading data validation...</span>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-4">{error}</div>
        <button 
          onClick={fetchAnalytics}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  const dataValidation = analytics.dataValidationIssues || {};
  const urgentUpdates = analytics.urgentUpdates || [];
  const overdueReleases = analytics.overdueReleases || [];
  const expectedReleases = analytics.expectedReleases || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mobile Data Validation Center</h1>
          <p className="text-gray-600 mt-1">Comprehensive data quality and validation management</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Data
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'validation', label: 'Data Validation', count: dataValidation.totalIssues },
            { id: 'overdue', label: 'Overdue Releases', count: overdueReleases.length },
            { id: 'upcoming', label: 'Upcoming Releases', count: expectedReleases.length },
          //   { id: 'urgent', label: 'Urgent Updates', count: urgentUpdates.length }
          //
           ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className={`ml-2 py-0.5 px-2 rounded-full text-xs ${
                  activeTab === tab.id 
                    ? 'bg-blue-50 admin-surface-2 text-blue-600' 
                    : 'bg-gray-50 admin-surface-2 text-gray-600'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Summary Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <XCircle className="w-8 h-8 text-red-500 mr-3" />
            <div>
              <p className="text-lg font-semibold text-red-700">
                {dataValidation.futureReleaseDates?.length || 0}
              </p>
              <p className="text-sm text-red-600">Future Release Dates</p>
            </div>
          </div>
        </div>

        <div className="bg-orange-50 admin-surface-2 border border-orange-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertTriangle className="w-8 h-8 text-orange-500 mr-3" />
            <div>
              <p className="text-lg font-semibold text-orange-700">
                {overdueReleases.length}
              </p>
              <p className="text-sm text-orange-600">Overdue Releases</p>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 admin-surface-2 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-8 h-8 text-yellow-500 mr-3" />
            <div>
              <p className="text-lg font-semibold text-yellow-700">
                {dataValidation.missingExpectedDates?.length || 0}
              </p>
              <p className="text-sm text-yellow-600">Missing Expected Dates</p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 admin-surface-2 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="w-8 h-8 text-green-500 mr-3" />
            <div>
              <p className="text-lg font-semibold text-green-700">
                {expectedReleases.length}
              </p>
              <p className="text-sm text-green-600">Valid Upcoming</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'validation' && (
        <div className="space-y-6">
          {/* Future Release Dates Issue */}
          {dataValidation.futureReleaseDates && dataValidation.futureReleaseDates.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-red-200">
                <h2 className="text-xl font-semibold text-red-800 flex items-center">
                  <XCircle className="w-6 h-6 mr-2" />
                  CRITICAL: Future Release Dates ({dataValidation.futureReleaseDates.length})
                </h2>
                <p className="text-red-600 text-sm mt-1">
                  These mobiles have release dates in the future, which is invalid. Release dates must be historical.
                </p>
              </div>
              
              <div className="divide-y divide-red-200 max-h-96 overflow-y-auto">
                {dataValidation.futureReleaseDates.map((mobile) => (
                  <div key={mobile._id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {mobile.brand} {mobile.model}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div>
                            <span className="font-medium">Release Date:</span>
                            <span className="ml-1 text-red-600 font-semibold">
                              {formatDate(mobile.releaseDate)} ({mobile.daysInFuture} days in future)
                            </span>
                          </div>
                          {mobile.expectedReleaseDate && (
                            <div>
                              <span className="font-medium">Expected:</span>
                              <span className="ml-1 text-blue-600">{formatDate(mobile.expectedReleaseDate)}</span>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-red-600 mt-1 font-medium">
                          ACTION: Change release date to historical date OR set to &quot;Coming Soon&quot;
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {onEditMobile && (
                          <button
                            onClick={() => onEditMobile(mobile._id)}
                            className="px-3 py-2 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Fix Now
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Missing Expected Dates */}
          {dataValidation.missingExpectedDates && dataValidation.missingExpectedDates.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-yellow-200">
                <h2 className="text-xl font-semibold text-yellow-800 flex items-center">
                  <AlertCircle className="w-6 h-6 mr-2" />
                  Missing Expected Release Dates ({dataValidation.missingExpectedDates.length})
                </h2>
                <p className="text-yellow-600 text-sm mt-1">
                  These mobiles have &quot;Coming Soon&quot; as release date but no expected release date specified.
                </p>
              </div>
              
              <div className="divide-y divide-yellow-200 max-h-96 overflow-y-auto">
                {dataValidation.missingExpectedDates.map((mobile) => (
                  <div key={mobile._id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {mobile.brand} {mobile.model}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div>
                            <span className="font-medium">Release Date:</span>
                            <span className="ml-1 text-yellow-600">{mobile.releaseDate}</span>
                          </div>
                          <div>
                            <span className="font-medium">Created:</span>
                            <span className="ml-1">{formatDate(mobile.createdAt)}</span>
                          </div>
                        </div>
                        <div className="text-xs text-yellow-600 mt-1 font-medium">
                          ACTION: Add expected release date for proper tracking
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {onEditMobile && (
                          <button
                            onClick={() => onEditMobile(mobile._id)}
                            className="px-3 py-2 bg-yellow-500 text-white text-sm rounded-lg hover:bg-yellow-600 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Add Date
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Invalid Expected Dates */}
          {dataValidation.invalidExpectedDates && dataValidation.invalidExpectedDates.length > 0 && (
            <div className="bg-purple-50 admin-surface-2 border border-purple-200 rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-purple-200">
                <h2 className="text-xl font-semibold text-purple-800 flex items-center">
                  <AlertTriangle className="w-6 h-6 mr-2" />
                  Invalid Expected Date Formats ({dataValidation.invalidExpectedDates.length})
                </h2>
                <p className="text-purple-600 text-sm mt-1">
                  These mobiles have invalid expected release date formats that cannot be parsed.
                </p>
              </div>
              
              <div className="divide-y divide-purple-200 max-h-96 overflow-y-auto">
                {dataValidation.invalidExpectedDates.map((mobile) => (
                  <div key={mobile._id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {mobile.brand} {mobile.model}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div>
                            <span className="font-medium">Invalid Expected Date:</span>
                            <span className="ml-1 text-purple-600 font-mono bg-purple-100 admin-surface-2 px-1 rounded">
                              &quot;{mobile.expectedReleaseDate}&quot;
                            </span>
                          </div>
                          <div>
                            <span className="font-medium">Release Date:</span>
                            <span className="ml-1">{mobile.releaseDate}</span>
                          </div>
                        </div>
                        <div className="text-xs text-purple-600 mt-1 font-medium">
                          ACTION: Fix date format to valid date string (YYYY-MM-DD)
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {onEditMobile && (
                          <button
                            onClick={() => onEditMobile(mobile._id)}
                            className="px-3 py-2 bg-purple-500 text-white text-sm rounded-lg hover:bg-purple-600 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Fix Format
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {dataValidation.totalIssues === 0 && (
            <div className="text-center py-12">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">All Data is Valid!</h3>
              <p className="text-gray-600">No data validation issues found in your mobile database.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'overdue' && (
        <div className="space-y-6">
          {overdueReleases.length > 0 ? (
            <div className="bg-white admin-surface rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 admin-surface-2">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <AlertTriangle className="w-6 h-6 mr-2 text-orange-500" />
                  Overdue Releases ({overdueReleases.length})
                </h2>
                <p className="text-gray-600 text-sm mt-1">Expected release dates that have passed</p>
              </div>
              
              <div className="divide-y divide-gray-200">
                {overdueReleases.map((mobile) => (
                  <div key={mobile._id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {mobile.brand} {mobile.model}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div>
                            <span className="font-medium">Expected:</span>
                            <span className="ml-1">{formatDate(mobile.expectedReleaseDate)}</span>
                          </div>
                          <div>
                            <span className="font-medium">Days Overdue:</span>
                            <span className="ml-1 font-semibold text-red-600">
                              {mobile.daysPastDue}
                            </span>
                          </div>
                          {mobile.releaseDate && mobile.releaseDate !== "Coming Soon" && (
                            <div>
                              <span className="font-medium">Actual Release:</span>
                              <span className="ml-1 text-green-600">{mobile.releaseDate}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {onEditMobile && (
                          <button
                            onClick={() => onEditMobile(mobile._id)}
                            className="px-3 py-2 bg-red-500 text-white text-sm rounded-lg hover:bg-red-600 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Update
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Overdue Releases</h3>
              <p className="text-gray-600">All expected release dates are up to date.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'upcoming' && (
        <div className="space-y-6">
          {expectedReleases.length > 0 ? (
            <div className="bg-white admin-surface rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 admin-surface-2">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <Calendar className="w-6 h-6 mr-2 text-green-500" />
                  Upcoming Releases (Next 90 Days) ({expectedReleases.length})
                </h2>
                <p className="text-gray-600 text-sm mt-1">Valid upcoming release dates</p>
              </div>
              
              <div className="divide-y divide-gray-200">
                {expectedReleases.map((mobile) => (
                  <div key={mobile._id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {mobile.brand} {mobile.model}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div>
                            <span className="font-medium">Expected:</span>
                            <span className="ml-1">{formatDate(mobile.expectedReleaseDate)}</span>
                          </div>
                          <div>
                            <span className="font-medium">Days Until Release:</span>
                            <span className={`ml-1 font-semibold ${
                              mobile.daysUntilRelease <= 7 ? 'text-red-600' :
                              mobile.daysUntilRelease <= 30 ? 'text-orange-600' : 'text-green-600'
                            }`}>
                              {mobile.daysUntilRelease}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium">Views:</span>
                            <span className="ml-1">{mobile.views}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {onEditMobile && (
                          <button
                            onClick={() => onEditMobile(mobile._id)}
                            className="px-3 py-2 bg-green-500 text-white text-sm rounded-lg hover:bg-green-600 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Prepare
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Upcoming Releases</h3>
              <p className="text-gray-600">No valid releases scheduled for the next 90 days.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'urgent' && (
        <div className="space-y-6">
          {urgentUpdates.length > 0 ? (
            <div className="bg-white admin-surface rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 admin-surface-2">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                  <Clock className="w-6 h-6 mr-2 text-yellow-500" />
                  Urgent Updates Needed ({urgentUpdates.length})
                </h2>
                <p className="text-gray-600 text-sm mt-1">Mobiles that haven&apos;t been updated in 6+ months</p>
              </div>
              
              <div className="divide-y divide-gray-200">
                {urgentUpdates.slice(0, 20).map((mobile) => (
                  <div key={mobile._id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-medium text-gray-900">
                          {mobile.brand} {mobile.model}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div>
                            <span className="font-medium">Last Updated:</span>
                            <span className="ml-1">{formatDate(mobile.lastUpdated)}</span>
                          </div>
                          <div>
                            <span className="font-medium">Days Since Update:</span>
                            <span className={`ml-1 font-semibold ${
                              mobile.daysSinceUpdate > 365 ? 'text-red-600' :
                              mobile.daysSinceUpdate > 180 ? 'text-orange-600' : 'text-yellow-600'
                            }`}>
                              {mobile.daysSinceUpdate}
                            </span>
                          </div>
                          <div>
                            <span className="font-medium">Priority:</span>
                            <span className={`ml-1 px-2 py-1 rounded text-xs font-semibold ${
                              mobile.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                              mobile.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {mobile.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {onEditMobile && (
                          <button
                            onClick={() => onEditMobile(mobile._id)}
                            className="px-3 py-2 bg-yellow-500 text-white text-sm rounded-lg hover:bg-yellow-600 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Update
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {urgentUpdates.length > 20 && (
                <div className="px-6 py-4 bg-gray-50 admin-surface-2 text-center">
                  <p className="text-gray-600">
                    Showing 20 of {urgentUpdates.length} urgent updates. 
                    <span className="text-blue-600 ml-1">Load more...</span>
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">All Mobiles Up to Date</h3>
              <p className="text-gray-600">No mobiles require urgent updates at this time.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MobileDataValidation;