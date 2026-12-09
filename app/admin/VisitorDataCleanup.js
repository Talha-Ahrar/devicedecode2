'use client';

import { useState } from 'react';
import { Loader2, ShieldAlert, Trash2 } from 'lucide-react';

const COLLECTIONS = [
  'page_visits',
  'visitor_logs',
  'visitor_countries',
  'article_analytics',
  'newsViews',
  'gadgetviews'
];

export default function VisitorDataCleanup() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  const clearVisitorData = async () => {
    const confirmed = window.confirm(
      'Permanently delete stored visitor tracking records? Content view totals will not be changed.'
    );
    if (!confirmed) return;

    setLoading(true);
    setMessage('');
    setError(false);
    try {
      const response = await fetch('/api/dashboard/visitor-data', {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'DELETE VISITOR DATA' })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Could not clear visitor data');
      }

      const totalDeleted = Object.values(result.deleted).reduce((sum, count) => sum + count, 0);
      setMessage(`Deleted ${totalDeleted.toLocaleString()} visitor tracking records. Content view totals were kept.`);
    } catch (cleanupError) {
      setError(true);
      setMessage(cleanupError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-3xl rounded-xl border border-red-200 bg-white p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-1 h-6 w-6 shrink-0 text-red-600" aria-hidden="true" />
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Visitor Tracking Data</h1>
          <p className="mt-2 text-sm text-gray-600">
            Per-visitor tracking is disabled. Use this admin-only action to permanently clear its
            existing records. Aggregate counts in the articles, news, gadgets, and mobiles
            collections are not deleted.
          </p>
          <p className="mt-2 text-sm font-medium text-gray-700">
            Preserved: articles.views, news.views, gadgets.views, mobiles.views.default
          </p>
          <p className="mt-3 text-xs text-gray-500">{COLLECTIONS.join(', ')}</p>
          <button
            type="button"
            onClick={clearVisitorData}
            disabled={loading}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {loading ? 'Deleting records…' : 'Delete stored visitor records'}
          </button>
          {message && (
            <p className={`mt-3 text-sm ${error ? 'text-red-700' : 'text-green-700'}`} role={error ? 'alert' : 'status'}>
              {message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
