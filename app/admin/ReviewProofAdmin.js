import React, { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { Trophy, Search, Calendar, Filter, CheckCircle, XCircle, Eye, Trash2, Award, User, Mail, MapPin, Clock } from 'lucide-react';

const ITEMS_PER_PAGE = 10;

export default function ReviewProofAdmin() {
  const [proofs, setProofs] = useState([]);
  const [stats, setStats] = useState({ totalProofs: 0, pendingProofs: 0, winners: 0 });
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItems, setSelectedItems] = useState([]);
  const [filters, setFilters] = useState({
    status: 'all',
    startDate: '',
    endDate: ''
  });
  const [viewingProof, setViewingProof] = useState(null);
  const [notes, setNotes] = useState('');
  const [statusHistory, setStatusHistory] = useState([]);

  useEffect(() => {
    fetchProofs();
    fetchStats();
  }, [filters]);

  useEffect(() => {
    const today = new Date();
    const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    setFilters({
      status: 'pending',
      startDate: sevenDaysAgo.toISOString().split('T')[0],
      endDate: today.toISOString().split('T')[0]
    });
  }, []);

  const fetchProofs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        action: 'list',
        status: filters.status,
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate })
      });

      const response = await fetch(`/api/review-proofs?${params}`);
      const data = await response.json();
      
      if (response.ok) {
        setProofs(data.proofs);
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Failed to fetch proofs');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/review-proofs?action=stats');
      const data = await response.json();
      if (response.ok) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch stats');
    }
  };

  const fetchStatusHistory = async (proofId) => {
    try {
      const response = await fetch(`/api/review-proofs?action=history&proofId=${proofId}`);
      const data = await response.json();
      if (response.ok) {
        setStatusHistory(data.history || []);
      }
    } catch (error) {
      console.error('Failed to fetch history');
    }
  };

  const handleMarkWinner = async (proofId, isWinner, customNotes = '') => {
    try {
      const response = await fetch('/api/review-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'markWinner',
          proofId,
          isWinner,
          notes: customNotes
        })
      });

      if (response.ok) {
        toast.success(isWinner ? 'Marked as winner!' : 'Marked as not winner');
        fetchProofs();
        fetchStats();
      } else {
        const data = await response.json();
        toast.error(data.error);
      }
    } catch (error) {
      toast.error('Operation failed');
    }
  };

  const handleBulkMarkWinners = async (isWinner) => {
    if (selectedItems.length === 0) {
      toast.error('Select items first');
      return;
    }

    if (!confirm(`Mark ${selectedItems.length} items as ${isWinner ? 'winners' : 'not winners'}?`)) {
      return;
    }

    try {
      const response = await fetch('/api/review-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulkMarkWinners',
          proofIds: selectedItems,
          isWinner
        })
      });

      if (response.ok) {
        toast.success('Bulk update successful');
        setSelectedItems([]);
        fetchProofs();
        fetchStats();
      }
    } catch (error) {
      toast.error('Bulk update failed');
    }
  };

  const handleDelete = async (proofId) => {
    if (!confirm('Delete this proof?')) return;

    try {
      const response = await fetch('/api/review-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', proofId })
      });

      if (response.ok) {
        toast.success('Proof deleted');
        fetchProofs();
        fetchStats();
      }
    } catch (error) {
      toast.error('Delete failed');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) {
      toast.error('Select items first');
      return;
    }

    if (!confirm(`Delete ${selectedItems.length} proofs?`)) return;

    try {
      const response = await fetch('/api/review-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulkDelete', proofIds: selectedItems })
      });

      if (response.ok) {
        toast.success('Proofs deleted');
        setSelectedItems([]);
        fetchProofs();
        fetchStats();
      }
    } catch (error) {
      toast.error('Bulk delete failed');
    }
  };

  const handleUpdateNotes = async (proofId) => {
    try {
      const response = await fetch('/api/review-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateNotes', proofId, notes })
      });

      if (response.ok) {
        toast.success('Notes updated');
        fetchProofs();
      }
    } catch (error) {
      toast.error('Failed to update notes');
    }
  };

  const filteredProofs = proofs.filter(p => 
    p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredProofs.length / ITEMS_PER_PAGE);
  const paginatedProofs = filteredProofs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getStatusBadge = (proof) => {
    if (proof.isWinner === true) {
      return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 font-medium">Winner</span>;
    } else if (proof.isWinner === false) {
      return <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700 font-medium">Not Winner</span>;
    } else {
      return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700 font-medium">Pending</span>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 admin-theme">
      <Toaster position="top-left" />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Review Proof Management
            </h1>
            <p className="text-gray-600 mt-1">Manage review submissions and select winners</p>
          </div>
          <Trophy className="w-12 h-12 text-yellow-500" />
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Submissions</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{stats.totalProofs}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Search className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Pending Review</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{stats.pendingProofs}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <Calendar className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Winners Selected</p>
                <p className="text-3xl font-bold text-gray-800 mt-1">{stats.winners}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Award className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6 admin-surface">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="winner">Winners</option>
                <option value="notWinner">Not Winners</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedItems.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 flex items-center justify-between">
            <span className="text-sm font-medium text-blue-800">
              {selectedItems.length} item(s) selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => handleBulkMarkWinners(true)}
                className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Mark as Winners
              </button>
              <button
                onClick={() => handleBulkMarkWinners(false)}
                className="px-3 py-1.5 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center"
              >
                <XCircle className="w-4 h-4 mr-1" />
                Mark as Not Winners
              </button>
              <button
                onClick={handleBulkDelete}
                className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden admin-surface">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 border-b admin-surface-2">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedItems.length === paginatedProofs.length && paginatedProofs.length > 0}
                      onChange={(e) => setSelectedItems(e.target.checked ? paginatedProofs.map(p => p._id) : [])}
                      className="rounded"
                    />
                  </th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">#</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Name</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Email</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Submitted</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {paginatedProofs.map((proof, idx) => (
                  <tr key={proof._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedItems.includes(proof._id)}
                        onChange={(e) => setSelectedItems(e.target.checked 
                          ? [...selectedItems, proof._id]
                          : selectedItems.filter(id => id !== proof._id)
                        )}
                        className="rounded"
                      />
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">{proof.name}</td>
                    <td className="px-4 py-3 text-gray-600">{proof.email}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {new Date(proof.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(proof)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setViewingProof(proof);
                            setNotes(proof.notes || '');
                            fetchStatusHistory(proof._id);
                          }}
                          className="text-blue-600 hover:underline flex items-center text-xs"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </button>
                        {proof.isWinner === undefined && (
                          <>
                            <button
                              onClick={() => handleMarkWinner(proof._id, true)}
                              className="text-green-600 hover:underline text-xs"
                            >
                              Winner
                            </button>
                            <button
                              onClick={() => handleMarkWinner(proof._id, false)}
                              className="text-red-600 hover:underline text-xs"
                            >
                              Not
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(proof._id)}
                          className="text-red-600 hover:underline text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 0 && (
            <div className="flex justify-between items-center px-4 py-3 border-t">
              <p className="text-sm text-gray-600">
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredProofs.length)} of {filteredProofs.length}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border rounded disabled:opacity-50 text-sm"
                >
                  Previous
                </button>
                {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-1 rounded text-sm ${currentPage === pageNum ? 'bg-blue-600 text-white' : 'border'}`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border rounded disabled:opacity-50 text-sm"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* View Modal */}
      {viewingProof && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto admin-surface">
            <h3 className="text-xl font-bold mb-4 flex items-center text-gray-900">
              <Eye className="w-6 h-6 mr-2 text-blue-600" />
              Proof Details
            </h3>
            
            <div className="grid md:grid-cols-2 gap-6">
              {/* Left Column - Details */}
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4 admin-surface-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <User className="w-4 h-4 mr-2" />
                    Full Name
                  </label>
                  <p className="text-gray-800 font-semibold">{viewingProof.name}</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 admin-surface-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <Mail className="w-4 h-4 mr-2" />
                    Email Address
                  </label>
                  <p className="text-gray-800">{viewingProof.email}</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 admin-surface-2">
                  <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 mr-2" />
                    Complete Address
                  </label>
                  <p className="text-gray-800 whitespace-pre-wrap">{viewingProof.address}</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 admin-surface-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Submitted At</label>
                  <p className="text-gray-800">{new Date(viewingProof.submittedAt).toLocaleString()}</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 admin-surface-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Current Status</label>
                  {getStatusBadge(viewingProof)}
                  {viewingProof.winnerAnnouncedAt && (
                    <p className="text-xs text-gray-500 mt-2">
                      Announced: {new Date(viewingProof.winnerAnnouncedAt).toLocaleString()}
                    </p>
                  )}
                </div>

                {/* Status History */}
                {statusHistory.length > 0 && (
                  <div className="bg-gray-50 rounded-lg p-4 admin-surface-2">
                    <label className="flex items-center text-sm font-medium text-gray-700 mb-3">
                      <Clock className="w-4 h-4 mr-2" />
                      Status History
                    </label>
                    <div className="space-y-2">
                      {statusHistory.map((history, idx) => (
                        <div key={idx} className="bg-white rounded p-3 border-l-4 border-blue-500 admin-surface">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-sm font-medium">
                              {history.status === 'submitted' && '📝 Submitted'}
                              {history.status === 'winner' && '🏆 Marked as Winner'}
                              {history.status === 'notWinner' && '❌ Marked as Not Winner'}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(history.changedAt).toLocaleString()}
                            </span>
                          </div>
                          {history.changedBy && (
                            <p className="text-xs text-gray-600">By: {history.changedBy}</p>
                          )}
                          {history.notes && (
                            <p className="text-xs text-gray-600 mt-1 italic">Note: {history.notes}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Admin Notes</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    rows="4"
                    placeholder="Add notes about this submission..."
                  />
                  <button
                    onClick={() => handleUpdateNotes(viewingProof._id)}
                    className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                  >
                    Save Notes
                  </button>
                </div>
              </div>

              {/* Right Column - Screenshot */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Screenshot</label>
                <img 
                  src={viewingProof.screenshotBase64} 
                  alt="Proof Screenshot" 
                  className="w-full rounded-lg border-2 border-gray-200 shadow-lg" 
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-6 mt-6 border-t">
              {viewingProof.isWinner === undefined && (
                <>
                  <button
                    onClick={() => {
                      handleMarkWinner(viewingProof._id, true, notes);
                      setViewingProof(null);
                    }}
                    className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center"
                  >
                    <Trophy className="w-4 h-4 mr-2" />
                    Mark as Winner
                  </button>
                  <button
                    onClick={() => {
                      handleMarkWinner(viewingProof._id, false, notes);
                      setViewingProof(null);
                    }}
                    className="flex-1 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center justify-center"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Mark as Not Winner
                  </button>
                </>
              )}
              <button
                onClick={() => {
                  setViewingProof(null);
                  setStatusHistory([]);
                }}
                className="flex-1 py-2 border rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}