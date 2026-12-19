'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { X, Minus, Maximize2, Plus, Layers } from 'lucide-react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import BackupPage from './backup/page';
import CreateUser from './CreateUser';
import Settings from './AccountSettings';
import SuperUserManagement from './SuperUserManagement';
import MobileBrandManagement from './MobileBrands';
import NewsCategoryManagement from './NewsCategoryManagement';
import ArticleCategories from './ArticleCategories';
import MobileSpecifications from './MobileSpecifications';
import NewsTickerManagement from './NewsTickerManagement';
import GadgetCategoryManagement from './GadgetCategoryManagement';
import MobilesList from './components/mobiles/MobilesList';
import MobileAnalyticsOverview from './components/analytics/MobileAnalyticsOverview';
import ContentAnalyticsOverview from './components/analytics/ContentAnalyticsOverview';
import PerformanceAnalyticsDashboard from './components/analytics/PerformanceAnalyticsDashboard';
import VisitorDataCleanup from './VisitorDataCleanup';
import BrandAnalytics from './components/analytics/BrandAnalytics';
import UrgentUpdates from './components/analytics/UrgentUpdates';
import MonthlyTrends from './components/analytics/MonthlyTrends';
import UserActivityManagement from './UserActivityManagement';
import HeaderPromotionManagement from './HeaderPromotionManagement';
import ReviewProofAdmin from './ReviewProofAdmin';
import ImageHostingManager from './image-hosting';
import ArticleManagement from './articles-managment/articles-managment';
import NewsManagement from './news-managment/news-managment';
import GadgetManagement from './gadgets-managment/gadgets-managment';
import KeywordTracker from './KeywordTracker';
import BenchmarkManagement from './BenchmarkManagement';
import EmailManagement from './EmailManagement';

const COMPONENT_LABELS = {
  'User-Activity': 'Users Activity',
  'create-user': 'Create User',
  'create-admin': 'Create Admin',
  'backup': 'Backup',
  'create-editor': 'Create Editor',
  'gadget-category': 'Gadget Categories',
  'image-host': 'Image Host',
  'Header-Promotion': 'Hero Section',
  'article-managemnet': 'Articles',
  'gadget-managemnet': 'Gadgets',
  'news-managemnet': 'News',
  'visitor-data': 'Visitor Data Cleanup',
  'ReviewProofAdmin': 'Review Proofs',
  'article-category': 'Article Categories',
  'news-category': 'News Categories',
  'brand-name': 'Mobile Brands',
  'Mobile-Feactures-Categories': 'Mobile Specs',
  'mobile-details': 'Mobiles',
  'settings': 'Settings',
  'News-Ticker': 'News Ticker',
  'overview': 'Mobile Analytics',
  'Content-analytics': 'Content Analytics',
  'PerformanceAnalytics': 'Performance',
  'brand-analytics': 'Brand Analytics',
  'urgent-updates': 'Urgent Updates',
  'monthly-trends': 'Monthly Trends',
  'keyword-tracker': 'Keywords',
  'dashboard-overview': 'Overview',
  'benchmark-management': 'Benchmarks',
  'email-management': 'Email Campaigns',
};

export default function Dashboard() {
  const router = useRouter();
  const [userRole, setUserRole] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [stats, setStats] = useState({ totalUsers: 0, activeUsers: 0 });
  const [openTabs, setOpenTabs] = useState([]);
  const [activeTab, setActiveTab] = useState(null);
  const [minimizedTabs, setMinimizedTabs] = useState({});
  const [theme, setTheme] = useState('dark');

  // Authentication
  useEffect(() => {
    const authenticateUser = async () => {
      console.log('[ADMIN PAGE] Auth check start');
      try {
        const res = await fetch('/api/auth/verify', { credentials: 'include' });
        console.log('[ADMIN PAGE] Verify status:', res.status, 'ok:', res.ok);
        if (!res.ok) throw new Error('Unauthorized');

        const data = await res.json();
        console.log('[ADMIN PAGE] Verify data:', data);
        if (data.user?.role) {
          setUserRole(data.user.role);
          localStorage.setItem('adminUserRole', data.user.role);
          console.log('[ADMIN PAGE] Role set, rendering admin');
          return;
        }

        throw new Error('No role found');
      } catch (error) {
        console.error('[ADMIN PAGE] Auth failed, redirecting to /login');
        router.replace('/login');
      }
    };

    authenticateUser();
  }, [router]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('adminTheme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
      return;
    }
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const defaultTheme = prefersDark ? 'dark' : 'light';
    setTheme(defaultTheme);
  }, []);

  useEffect(() => {
    localStorage.setItem('adminTheme', theme);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  // Load saved tabs
  useEffect(() => {
    if (!userRole) {
      return;
    }

    const savedTabs = localStorage.getItem('adminOpenTabs');
    const savedActiveTab = localStorage.getItem('adminActiveTab');
    const savedMinimized = localStorage.getItem('adminMinimizedTabs');

    if (savedTabs) {
      try {
        const tabs = JSON.parse(savedTabs);
        const validTabs = tabs.filter(tab => tab !== 'Live-Analytics');
        setOpenTabs(validTabs.length ? validTabs : ['overview']);
        if (savedActiveTab && validTabs.includes(savedActiveTab)) {
          setActiveTab(savedActiveTab);
        } else if (validTabs.length > 0) {
          setActiveTab(validTabs[0]);
        } else {
          setActiveTab('overview');
        }
      } catch (e) {
        setOpenTabs(['overview']);
        setActiveTab('overview');
      }
    } else {
      setOpenTabs(['overview']);
      setActiveTab('overview');
    }

    if (savedMinimized) {
      try {
        setMinimizedTabs(JSON.parse(savedMinimized));
      } catch (e) {
      }
    }

    const savedSidebar = localStorage.getItem('sidebarOpen');
    if (savedSidebar !== null) {
      setSidebarOpen(JSON.parse(savedSidebar));
    } else {
      setSidebarOpen(window.innerWidth >= 1024);
    }
  }, [userRole]);

  // Save tabs
  useEffect(() => {
    if (openTabs.length > 0) {
      localStorage.setItem('adminOpenTabs', JSON.stringify(openTabs));
    }
    if (activeTab) {
      localStorage.setItem('adminActiveTab', activeTab);
    }
    localStorage.setItem('adminMinimizedTabs', JSON.stringify(minimizedTabs));
  }, [openTabs, activeTab, minimizedTabs]);

  // Fetch stats
  useEffect(() => {
    if (activeTab === 'dashboard-overview') {
      const fetchStats = async () => {
        try {
          const res = await fetch('/api/dashboard/stats');
          if (res.ok) setStats(await res.json());
        } catch (e) { console.error(e); }
      };
      fetchStats();
    }
  }, [activeTab]);

  const openNewTab = useCallback((componentId) => {
    if (!openTabs.includes(componentId)) {
      setOpenTabs(prev => [...prev, componentId]);
    }
    setActiveTab(componentId);
    setMinimizedTabs(prev => ({ ...prev, [componentId]: false }));
  }, [openTabs]);

  const closeTab = useCallback((componentId, e) => {
    e?.stopPropagation();
    const newTabs = openTabs.filter(t => t !== componentId);
    setOpenTabs(newTabs);

    setMinimizedTabs(prev => {
      const updated = { ...prev };
      delete updated[componentId];
      return updated;
    });

    if (activeTab === componentId) {
      const idx = openTabs.indexOf(componentId);
      if (newTabs.length > 0) {
        setActiveTab(newTabs[Math.max(0, idx - 1)]);
      } else {
        setActiveTab(null);
      }
    }
  }, [openTabs, activeTab]);

  const toggleMinimize = useCallback((componentId, e) => {
    e?.stopPropagation();
    setMinimizedTabs(prev => ({
      ...prev,
      [componentId]: !prev[componentId]
    }));
  }, []);

  const closeAllTabs = useCallback(() => {
    setOpenTabs([]);
    setActiveTab(null);
    setMinimizedTabs({});
  }, []);

  const hasAccess = (component) => {
    if (userRole === 'admin') return true;
    if (component === 'visitor-data' || component === 'email-management') return false;
    if (userRole === 'superuser') return component !== 'create-admin';
    return true;
  };

  const renderComponent = (componentId) => {
    if (!hasAccess(componentId)) {
      return <div className="p-8 text-center text-red-500 text-sm font-medium">Access Denied</div>;
    }

    switch (componentId) {
      case 'User-Activity': return <UserActivityManagement />;
      case 'create-user': return <CreateUser />;
      case 'create-admin': return <SuperUserManagement role="admin" />;
      case 'backup': return <BackupPage role="admin" />;
      case 'create-editor': return <SuperUserManagement role="editor" />;
      case 'gadget-category': return <GadgetCategoryManagement role="editor" />;
      case 'image-host': return <ImageHostingManager role="editor" />;
      case 'Header-Promotion': return <HeaderPromotionManagement role="editor" />;
      case 'article-managemnet': return <ArticleManagement role="editor" />;
      case 'gadget-managemnet': return <GadgetManagement role="editor" />;
      case 'news-managemnet': return <NewsManagement role="editor" />;
      case 'visitor-data': return <VisitorDataCleanup />;
      case 'ReviewProofAdmin': return <ReviewProofAdmin role="editor" />;
      case 'article-category': return <ArticleCategories role="editor" />;
      case 'news-category': return <NewsCategoryManagement role="editor" />;
      case 'brand-name': return <MobileBrandManagement role="editor" />;
      case 'Mobile-Feactures-Categories': return <MobileSpecifications role="editor" />;
      case 'mobile-details': return <MobilesList role="editor" />;
      case 'settings': return <Settings />;
      case 'News-Ticker': return <NewsTickerManagement role="editor" />;
      case 'overview': return <MobileAnalyticsOverview />;
      case 'Content-analytics': return <ContentAnalyticsOverview />;
      case 'PerformanceAnalytics': return <PerformanceAnalyticsDashboard />;
      case 'brand-analytics': return <BrandAnalytics />;
      case 'urgent-updates':
        return <UrgentUpdates onEditMobile={() => openNewTab('mobile-details')} />;
      case 'monthly-trends': return <MonthlyTrends />;
      case 'keyword-tracker': return <KeywordTracker />;
      case 'benchmark-management': return <BenchmarkManagement />;
      case 'email-management': return <EmailManagement />;
      case 'dashboard-overview':
        return (
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-lg font-semibold mb-4 text-gray-800">System Overview</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200">
                <span className="block text-xs text-blue-600 font-medium mb-1">Total Users</span>
                <span className="text-2xl font-bold text-blue-700">{stats.totalUsers}</span>
              </div>
              <div className="p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl border border-emerald-200">
                <span className="block text-xs text-emerald-600 font-medium mb-1">Active Users</span>
                <span className="text-2xl font-bold text-emerald-700">{stats.activeUsers}</span>
              </div>
            </div>
          </div>
        );
      default:
        return <div className="p-8 text-center text-sm text-gray-500">Select an option from the sidebar</div>;
    }
  };

  if (userRole === null) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center animate-pulse">
            <span className="text-white font-bold text-sm">DD</span>
          </div>
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div>
          <p className="text-white text-sm mt-2">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-sm admin-theme admin-shell" data-theme={theme}>
      <Navbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} theme={theme} toggleTheme={toggleTheme} />
      <div className="flex">
        <Sidebar
          activeComponent={activeTab}
          setActiveComponent={openNewTab}
          userRole={userRole}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
        <main className={`min-w-0 flex-1 transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : ''}`}>
            <div className="h-14"></div>

            {/* Tab Bar */}
            <div className="sticky top-14 z-20 admin-tabbar">
              <div className="flex items-center">
                <div className="flex-1 flex items-center gap-1 overflow-x-auto px-2 py-2 scrollbar-thin">
                  {openTabs.map((tabId) => (
                    <div
                      key={tabId}
                      onClick={() => setActiveTab(tabId)}
                      className={`group flex items-center gap-2 px-3 py-1.5 rounded-lg cursor-pointer transition-all text-xs font-medium whitespace-nowrap ${
                        activeTab === tabId
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                          : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
                      } ${minimizedTabs[tabId] ? 'opacity-50' : ''}`}
                    >
                      <span className="max-w-[100px] truncate">
                        {COMPONENT_LABELS[tabId] || tabId}
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={(e) => toggleMinimize(tabId, e)}
                          className={`p-0.5 rounded transition-colors ${
                            activeTab === tabId
                              ? 'hover:bg-blue-500 text-blue-200'
                              : 'hover:bg-slate-600 text-slate-500'
                          }`}
                          title={minimizedTabs[tabId] ? 'Maximize' : 'Minimize'}
                        >
                          {minimizedTabs[tabId] ? (
                            <Maximize2 className="w-3 h-3" />
                          ) : (
                            <Minus className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={(e) => closeTab(tabId, e)}
                          className={`p-0.5 rounded transition-colors ${
                            activeTab === tabId
                              ? 'hover:bg-red-500 text-blue-200 hover:text-white'
                              : 'hover:bg-red-500/20 text-slate-500 hover:text-red-400'
                          }`}
                          title="Close"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {openTabs.length === 0 && (
                    <div className="flex items-center gap-2 px-3 py-1.5 text-slate-500 text-xs">
                      <Layers className="w-4 h-4" />
                      No tabs open
                    </div>
                  )}
                </div>

                {/* Tab Actions */}
                <div className="flex items-center gap-1 px-2 border-l border-slate-800">
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-colors"
                    title="New tab"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  {openTabs.length > 0 && (
                    <button
                      onClick={closeAllTabs}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      title="Close all tabs"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="min-h-[calc(100vh-7rem)] min-w-0 p-2 admin-content sm:p-4">
              {openTabs.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400">
                  <div className="w-20 h-20 rounded-2xl bg-slate-200 flex items-center justify-center mb-4">
                    <Layers className="w-10 h-10 text-slate-400" />
                  </div>
                  <p className="text-lg font-medium text-slate-600">No tabs open</p>
                  <p className="text-sm text-slate-400 mt-1">Select an option from the sidebar</p>
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Open Menu
                  </button>
                </div>
              ) : (
                <div className="max-w-7xl mx-auto">
                  {openTabs.map((tabId) => (
                    <div
                      key={tabId}
                      className={tabId === activeTab ? 'block' : 'hidden'}
                    >
                      {minimizedTabs[tabId] ? (
                        <div className="flex items-center justify-center h-24 bg-white rounded-xl border border-gray-200 text-gray-400">
                          <button
                            onClick={() => setMinimizedTabs(prev => ({ ...prev, [tabId]: false }))}
                            className="flex items-center gap-2 px-4 py-2 text-sm hover:text-blue-600 transition-colors"
                          >
                            <Maximize2 className="w-4 h-4" />
                            Expand {COMPONENT_LABELS[tabId] || tabId}
                          </button>
                        </div>
                      ) : (
                        renderComponent(tabId)
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
  );
}
