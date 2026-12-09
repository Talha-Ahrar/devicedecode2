'use client';

import { Toaster, toast } from 'react-hot-toast';
import { useState, useEffect } from 'react';

// UserList Component (No changes needed here for the issues you mentioned)
function UserList({ onEdit, onRefresh }) {
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [usersPerPage] = useState(10);
 
    const fetchUsers = async () => {
        try {
          const response = await fetch('/api/dashboard/users/list', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          const data = await response.json();
          if (response.ok) {
            setUsers(data.users);
            setFilteredUsers(data.users);
          } else {
            setError(data.error);
            toast.error(data.error || 'Failed to fetch users');
          }
        } catch (error) {
          setError('Failed to fetch users');
          toast.error('Failed to fetch users');
        } finally {
          setLoading(false);
        }
      };
 
    useEffect(() => {
      fetchUsers();
    }, [onRefresh]);
 
    useEffect(() => {
      const results = users.filter(user => 
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.FullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(results);
      setCurrentPage(1);
    }, [searchTerm, users]);
 
    const indexOfLastUser = currentPage * usersPerPage;
    const indexOfFirstUser = indexOfLastUser - usersPerPage;
    const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
    const paginate = (pageNumber) => setCurrentPage(pageNumber);
 
    // Helper function to render article limit status
    const renderLimit = (type, quota) => {
        const allowed = quota?.[type]?.allowed ?? 0;
        const used = quota?.[type]?.used ?? 0;
        const remaining = allowed - used;
        const typeName = type.charAt(0).toUpperCase() + type.slice(1);

        if (allowed > 0) {
            return (
                <div className="text-xs">
                    {typeName}: {remaining} / {allowed}
                </div>
            );
        }
        return null;
    };


    if (loading) return <div className="text-center py-3 text-sm">Loading...</div>;
    if (error) return <div className="text-red-600 py-3 text-sm">{error}</div>;
 
    return (
      <div>
        <div className="mb-3">
          <input
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 text-sm border rounded focus:ring-1 focus:ring-blue-500"
          />
        </div>
 
        <div className="overflow-x-auto bg-white rounded-lg shadow-sm">
          <table className="min-w-full text-xs">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Username</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Full Name</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Email</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Type</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Status</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Limits (Rem/Total)</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Routes</th>
                <th className="px-3 py-2 text-left font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {currentUsers.map((user) => (
                <tr key={user._id} className="hover:bg-gray-50">
                  <td className="px-3 py-2">{user.username}</td>
                  <td className="px-3 py-2">{user.FullName}</td>
                  <td className="px-3 py-2">{user.email}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      user.isGuestPost ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {user.isGuestPost ? 'Guest' : 'Admin'}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {/* START: Quota Display Update */}
                  <td className="px-3 py-2">
                    {user.isGuestPost && user.articleQuota && (
                      <div className="space-y-0.5">
                        {renderLimit('news', user.articleQuota)}
                        {renderLimit('articles', user.articleQuota)}
                        {renderLimit('gadget', user.articleQuota)}
                      </div>
                    )}
                  </td>
                  {/* END: Quota Display Update */}
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {user.routes?.map(route => (
                        <span key={route} className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">
                          {route}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => onEdit(user)}
                      className="text-blue-600 hover:text-blue-800 text-xs font-medium"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
 
        <div className="flex justify-between items-center mt-3">
          <div className="text-xs text-gray-600">
            Showing {indexOfFirstUser + 1} to {Math.min(indexOfLastUser, filteredUsers.length)} of {filteredUsers.length}
          </div>
          <div className="flex space-x-1">
            <button
              onClick={() => paginate(currentPage - 1)}
              disabled={currentPage === 1}
              className={`px-3 py-1 text-xs border rounded ${
                currentPage === 1 ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:bg-gray-50'
              }`}
            >
              Prev
            </button>
            {[...Array(Math.ceil(filteredUsers.length / usersPerPage)).keys()].map(number => (
              <button
                key={number + 1}
                onClick={() => paginate(number + 1)}
                className={`px-3 py-1 text-xs border rounded ${
                  currentPage === number + 1 ? 'bg-blue-500 text-white' : 'bg-white hover:bg-gray-50'
                }`}
              >
                {number + 1}
              </button>
            ))}
            <button
              onClick={() => paginate(currentPage + 1)}
              disabled={currentPage === Math.ceil(filteredUsers.length / usersPerPage)}
              className={`px-3 py-1 text-xs border rounded ${
                currentPage === Math.ceil(filteredUsers.length / usersPerPage)
                  ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:bg-gray-50'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    );
  }

// UserForm Component (Major updates here)
function UserForm({ user = null, onSubmit, onCancel }) {
    
    // Helper function to safely extract the 'allowed' number for the form inputs
    const getInitialLimit = (key) => user?.articleQuota?.[key]?.allowed ?? user?.articleLimits?.[key] ?? 0;
    
    const [formData, setFormData] = useState({
        username: user?.username || '',
        FullName: user?.FullName || '',
        email: user?.email || '',
        password: '',
        isActive: user?.isActive ?? true,
        routes: user?.routes || [],
        isGuestPost: user?.isGuestPost || false,
        // Initialize articleLimits using the 'allowed' count from articleQuota
        articleLimits: { 
            news: getInitialLimit('news'), 
            articles: getInitialLimit('articles'), 
            gadget: getInitialLimit('gadget') 
        }
    });
    const [loading, setLoading] = useState(false);
    const [customEmailSubject, setCustomEmailSubject] = useState('');
    const [customEmailMessage, setCustomEmailMessage] = useState('');
    
    // NEW STATE: Control whether to send the email notification on update
    const [sendNotification, setSendNotification] = useState(user?.isGuestPost && user !== null); 

    // Helpers to display current usage/remaining
    const getCurrentUsage = (type) => user?.articleQuota?.[type]?.used ?? 0;
    const getRemaining = (type) => formData.articleLimits[type] - getCurrentUsage(type);

    const availableRoutes = [
        { id: 'news', label: 'News' },
        { id: 'articles', label: 'Articles' },
        { id: 'gadget', label: 'Gadget' },
        { id: 'mobiles', label: 'Mobiles Info' }
    ];

    const handleRouteChange = (routeId) => {
        setFormData(prev => ({
            ...prev,
            routes: prev.routes.includes(routeId)
                ? prev.routes.filter(id => id !== routeId)
                : [...prev.routes, routeId]
        }));
    };

    const handleGuestPostChange = (checked) => {
        if (checked) {
            setFormData(prev => ({
                ...prev,
                isGuestPost: true,
                // Ensure 'mobiles' is removed if user becomes a guest
                routes: prev.routes.filter(r => r !== 'mobiles') 
            }));
            // Show email fields when user becomes a guest
            if (user) setSendNotification(true); 
        } else {
            setFormData(prev => ({
                ...prev,
                isGuestPost: false,
                // Clear limits when converting back to Admin
                articleLimits: { news: 0, articles: 0, gadget: 0 } 
            }));
            // Hide email fields when user becomes an admin
            if (user) setSendNotification(false); 
        }
    };

    const validateForm = () => {
        if (!formData.username.trim()) return 'Username is required';
        if (!formData.FullName.trim()) return 'Full Name is required';
        if (!formData.email.trim()) return 'Email is required';
        if (!user && !formData.password) return 'Password is required for new users';
        if (formData.routes.length === 0) return 'At least one route must be selected';
        return null;
    };
    
    // NEW: Function to check for email duplication
    const checkEmailDuplication = async () => {
        if (!user || formData.email === user.email) {
            return false; // Not a change or is a new user, no check needed.
        }

        try {
            const response = await fetch(`/api/dashboard/users/check-email`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ email: formData.email, excludeUserId: user._id })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.exists) {
                    return true;
                }
            }
            return false;
        } catch (error) {
            // Log error but proceed as a server error shouldn't halt client-side operation
            console.error('Email duplication check failed:', error);
            return false; 
        }
    }

    const handleSubmit = async () => {
        const validationError = validateForm();
        if (validationError) {
            toast.error(validationError);
            return;
        }
        
        setLoading(true);

        if (user && formData.email !== user.email) {
            const emailDuplicate = await checkEmailDuplication();
            if (emailDuplicate) {
                toast.error('This email is already used by another user.');
                setLoading(false);
                return;
            }
        }
        
        try {
            const endpoint = user 
                ? `/api/dashboard/users/update/${user._id}`
                : '/api/dashboard/users/create';
            
            // Only include password if it is set (on create or if intentionally changing on update)
            const passwordField = formData.password ? { password: formData.password } : {};
            
            const payload = {
                username: formData.username,
                FullName: formData.FullName,
                email: formData.email,
                isActive: formData.isActive,
                routes: formData.routes,
                isGuestPost: formData.isGuestPost,
                ...passwordField,
                // Only send articleLimits if it is a Guest Post user
                articleLimits: formData.isGuestPost ? formData.articleLimits : undefined,
                
                // CRITICAL CHANGE: Only send customEmail object if the admin opted to send the notification.
                // If subject/message are empty, the backend will use its defaults.
                customEmail: user && formData.isGuestPost && sendNotification ? {
                    subject: customEmailSubject,
                    message: customEmailMessage
                } : null
            };
            
            const response = await fetch(endpoint, {
                method: user ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                // Filter out empty password for update, let backend handle password logic
                body: JSON.stringify(payload)
            });

            const data = await response.json();
            
            if (response.ok) {
                toast.success(`User ${user ? 'updated' : 'created'} successfully!`);
                setTimeout(() => {
                    onSubmit();
                }, 1500);
            } else {
                // If backend returns an error (e.g., email already exists)
                toast.error(data.error || `Failed to ${user ? 'update' : 'create'} user`);
            }
        } catch (error) {
            toast.error(`Failed to ${user ? 'update' : 'create'} user`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="text-xl font-bold mb-4">{user ? 'Update' : 'Create'} User</h1>
            <div className="bg-white rounded-lg shadow p-5 space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Username</label>
                        <input
                            type="text"
                            value={formData.username}
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                            disabled={loading}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Full Name</label>
                        <input
                            type="text"
                            value={formData.FullName}
                            onChange={(e) => setFormData({ ...formData, FullName: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                            disabled={loading}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                            disabled={loading}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                            Password {user && '(Leave blank to keep current)'}
                        </label>
                        <input
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                            disabled={loading}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
                        <select
                            value={formData.isActive}
                            onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'true' })}
                            className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                            disabled={loading}
                        >
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                    </div>
                    <div className="flex items-center pt-5">
                        <input
                            type="checkbox"
                            id="guestPost"
                            checked={formData.isGuestPost}
                            onChange={(e) => handleGuestPostChange(e.target.checked)}
                            className="mr-2"
                            disabled={loading}
                        />
                        <label htmlFor="guestPost" className="text-xs font-medium text-gray-700">Guest Post User</label>
                    </div>
                </div>

                {/* START: Article Limits Input Update */}
                {formData.isGuestPost && (
                    <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                        <label className="block text-xs font-medium text-gray-700 mb-2">Article Limits (Enter Total Allowed)</label>
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="text-xs text-gray-600">
                                    News 
                                    {user && ` (Used: ${getCurrentUsage('news')}, Remaining: ${getRemaining('news')})`}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.articleLimits.news}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        articleLimits: { ...formData.articleLimits, news: parseInt(e.target.value) || 0 }
                                    })}
                                    className="w-full px-2 py-1 text-sm border rounded focus:ring-1 focus:ring-purple-500"
                                    disabled={loading}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600">
                                    Articles
                                    {user && ` (Used: ${getCurrentUsage('articles')}, Remaining: ${getRemaining('articles')})`}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.articleLimits.articles}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        articleLimits: { ...formData.articleLimits, articles: parseInt(e.target.value) || 0 }
                                    })}
                                    className="w-full px-2 py-1 text-sm border rounded focus:ring-1 focus:ring-purple-500"
                                    disabled={loading}
                                />
                            </div>
                            <div>
                                <label className="text-xs text-gray-600">
                                    Gadget
                                    {user && ` (Used: ${getCurrentUsage('gadget')}, Remaining: ${getRemaining('gadget')})`}
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={formData.articleLimits.gadget}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        articleLimits: { ...formData.articleLimits, gadget: parseInt(e.target.value) || 0 }
                                    })}
                                    className="w-full px-2 py-1 text-sm border rounded focus:ring-1 focus:ring-purple-500"
                                    disabled={loading}
                                />
                            </div>
                        </div>
                    </div>
                )}
                {/* END: Article Limits Input Update */}

                {/* NEW: Custom Email / Notification Control */}
                {user && formData.isGuestPost && (
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 space-y-3">
                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id="sendEmail"
                                checked={sendNotification}
                                onChange={(e) => setSendNotification(e.target.checked)}
                                className="mr-2"
                                disabled={loading}
                            />
                            <label htmlFor="sendEmail" className="text-sm font-medium text-gray-700">
                                Send Account Update Notification Email
                            </label>
                        </div>

                        {sendNotification && (
                            <>
                                <div className="pt-2">
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Custom Email Subject (Optional - will default if empty)</label>
                                    <input
                                        type="text"
                                        value={customEmailSubject}
                                        onChange={(e) => setCustomEmailSubject(e.target.value)}
                                        className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                                        disabled={loading}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700 mb-1">Custom Email Message (Optional - will default if empty)</label>
                                    <textarea
                                        value={customEmailMessage}
                                        onChange={(e) => setCustomEmailMessage(e.target.value)}
                                        rows="3"
                                        className="w-full px-2 py-1.5 text-sm border rounded focus:ring-1 focus:ring-blue-500"
                                        disabled={loading}
                                    ></textarea>
                                </div>
                            </>
                        )}
                    </div>
                )}
                {/* END: Custom Email / Notification Control */}
                
                <h3 className="text-sm font-bold text-gray-700 mt-4 border-t pt-3">Routes Access</h3>
                <div className="flex flex-wrap gap-4">
                    {availableRoutes
                        .filter(route => formData.isGuestPost ? route.id !== 'mobiles' : true) // Filter 'mobiles' route for guest users
                        .map(route => (
                            <div key={route.id} className="flex items-center">
                                <input
                                    type="checkbox"
                                    id={`route-${route.id}`}
                                    checked={formData.routes.includes(route.id)}
                                    onChange={() => handleRouteChange(route.id)}
                                    className="mr-2"
                                    disabled={loading}
                                />
                                <label htmlFor={`route-${route.id}`} className="text-sm text-gray-700">
                                    {route.label}
                                </label>
                            </div>
                        ))}
                </div>

                <div className="flex justify-end space-x-3 pt-5 border-t">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        onClick={handleSubmit}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-blue-300"
                        disabled={loading}
                    >
                        {loading ? (user ? 'Updating...' : 'Creating...') : (user ? 'Update User' : 'Create User')}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Main User Management Component
export default function UserManagement() {
    const [editingUser, setEditingUser] = useState(null);
    const [refreshList, setRefreshList] = useState(false);

    const handleFormSubmit = () => {
        setEditingUser(null); // Close the form
        setRefreshList(prev => !prev); // Refresh the list
    };

    const handleCancel = () => {
        setEditingUser(null);
    };

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <Toaster position="top-left" />
            <h1 className="text-2xl font-semibold text-gray-900 mb-6">User Management</h1>
            <div className="flex justify-end mb-4">
                <button
                    onClick={() => setEditingUser({})} // Pass an empty object to signal creation mode
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700"
                >
                    Create New User
                </button>
            </div>

            {editingUser ? (
                <UserForm 
                    user={editingUser._id ? editingUser : null} 
                    onSubmit={handleFormSubmit} 
                    onCancel={handleCancel} 
                />
            ) : (
                <UserList onEdit={setEditingUser} onRefresh={refreshList} />
            )}
        </div>
    );
}