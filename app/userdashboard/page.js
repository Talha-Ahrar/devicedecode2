'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import styles from './dashboard.module.css';
import News from './components/News';
import Articles from './components/Articles';
import Gadget from './components/Gadget';
import MobilesList from './mobiles/MobilesList';
import SettingsPage from './SettingsPage';
import MobileImagesPage from './MobileImagesPage'
import ImageHostingApp from './ImageHosting';
import GuestPricing from './GuestPricing'; 

// Constants
const LOCAL_STORAGE_KEY = 'admin_auth_data';
const SELECTED_PAGE_KEY = 'admin_selected_page';
const OPEN_TABS_KEY = 'admin_open_tabs';
const ACTIVE_TAB_KEY = 'admin_active_tab';

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [openTabs, setOpenTabs] = useState([]);
  const [activeTab, setActiveTab] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // --- NEW FUNCTION: Fetch Fresh Data from API ---
  const fetchUserData = useCallback(async () => {
    try {
      const res = await fetch('/api/userapi/auth/me');
      if (res.ok) {
        const updatedData = await res.json();
        // Update State
        setUser(updatedData);
        // Update Local Storage so it persists on reload
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedData));
      }
    } catch (error) {
      console.error("Failed to refresh user data", error);
    }
  }, []);
  // ------------------------------------------------

  useEffect(() => {
    // 1. Load User Data from LocalStorage initially
    const userDataString = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!userDataString) {
      router.push('/userlogin');
      return;
    }

    try {
      const userData = JSON.parse(userDataString);
      setUser(userData);
      
      // OPTIONAL: Fetch fresh data immediately on mount to ensure sync
      fetchUserData(); 
    } catch (e) {
      console.error("Error parsing user data", e);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      router.push('/userlogin');
      return;
    }

    // 2. Load UI State
    const savedTabs = localStorage.getItem(OPEN_TABS_KEY);
    if (savedTabs) setOpenTabs(JSON.parse(savedTabs));

    const savedActiveTab = localStorage.getItem(ACTIVE_TAB_KEY);
    if (savedActiveTab) setActiveTab(savedActiveTab);

    // 3. Handle Responsiveness
    const handleResize = () => {
      const newIsMobile = window.innerWidth < 768;
      if (newIsMobile !== isMobile) {
        setIsMobile(newIsMobile);
        setIsSidebarOpen(!newIsMobile);
      }
    };

    const initialIsMobile = window.innerWidth < 768;
    setIsMobile(initialIsMobile);
    setIsSidebarOpen(!initialIsMobile);

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [router, isMobile, fetchUserData]); // added fetchUserData dependency

  const openTab = (page) => {
    const newTabs = [...openTabs];
    const existingTab = newTabs.find(tab => tab.page === page);
    
    if (!existingTab) {
      const tabId = `${page}_${Date.now()}`;
      newTabs.push({
        id: tabId,
        title: page.charAt(0).toUpperCase() + page.slice(1).replace(/([A-Z])/g, ' $1').trim(),
        page: page
      });
      setOpenTabs(newTabs);
      localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(newTabs));
      setActiveTab(tabId);
      localStorage.setItem(ACTIVE_TAB_KEY, tabId);
    } else {
      setActiveTab(existingTab.id);
      localStorage.setItem(ACTIVE_TAB_KEY, existingTab.id);
    }
  };

  const closeTab = (tabId) => {
    const newTabs = openTabs.filter(tab => tab.id !== tabId);
    setOpenTabs(newTabs);
    localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(newTabs));
    
    if (activeTab === tabId) {
      const closedIndex = openTabs.findIndex(tab => tab.id === tabId);
      let newActiveTab = '';
      
      if (newTabs.length > 0) {
        if (closedIndex < openTabs.length - 1) {
          newActiveTab = newTabs[closedIndex] ? newTabs[closedIndex].id : newTabs[newTabs.length - 1].id;
        } else if (newTabs.length > 0) {
          newActiveTab = newTabs[newTabs.length - 1].id;
        }
      }

      setActiveTab(newActiveTab);
      localStorage.setItem(ACTIVE_TAB_KEY, newActiveTab);
    }
  };

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    localStorage.setItem(ACTIVE_TAB_KEY, tabId);
  };

  const handleLogout = () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    localStorage.removeItem(SELECTED_PAGE_KEY);
    localStorage.removeItem(OPEN_TABS_KEY);
    localStorage.removeItem(ACTIVE_TAB_KEY);
    router.push('/userlogin');
  };

  if (!user) return null;

  const systemRoutes = ['settings', 'imageshost'];
  let routes = [...new Set([...user.routes, ...systemRoutes])];
  
  if (!user.isGuestPost) {
    routes.push('mobilesimages');
  }
  routes = [...new Set(routes)];

  if (user.isGuestPost) {
    routes = ['guestpricing', ...routes.filter(r => r !== 'guestpricing')];
  }

  const renderPage = () => {
    const activeTabData = openTabs.find(tab => tab.id === activeTab);
    const currentPage = activeTabData ? activeTabData.page : '';

    if (!activeTab || !currentPage) {
      return (
        <div className={styles.emptyState}>
          <div className={styles.emptyCard}>
            <div className={styles.emptyIcon}>
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h1 className={styles.emptyTitle}>Welcome, {user.FullName || user.fullName}!</h1>
            {user.isGuestPost && (
              <p className={styles.emptyText}>
                You are a <strong>Guest Post User</strong>. Check your remaining limits in the top bar.
              </p>
            )}
            <p className={styles.emptyNote}>Click any menu item to open a new tab</p>
          </div>
        </div>
      );
    }

    // --- UPDATED: Pass refresh function to components ---
    const commonProps = {
      isGuestPost: user.isGuestPost || false,
      articleQuota: user.articleQuota || {},
      onRefreshUserData: fetchUserData // <--- Components call this to update navbar
    };
    
    const accessDenied = (route) => (
      <div className={styles.accessDenied}>
        <p className={styles.emptyTitle}>Access Denied: The <strong>{route}</strong> page is restricted.</p>
      </div>
    );

    switch (currentPage) {
      case 'guestpricing':
        return user.isGuestPost ? <GuestPricing articleQuota={user.articleQuota} /> : accessDenied('Guest Pricing');
      case 'mobilesimages':
        return !user.isGuestPost ? <MobileImagesPage /> : accessDenied('Mobile Images');
      case 'news':
        return <News {...commonProps} />;
      case 'articles':
        return <Articles {...commonProps} />;
      case 'gadget':
        return <Gadget {...commonProps} />;
      case 'mobiles':
        return <MobilesList />;
      case 'imageshost':
        return <ImageHostingApp />;
      case 'settings':
        return <SettingsPage user={user} />;
      default:
        return null;
    }
  };

  return (
    <div className={styles.container}>
      {isMobile && isSidebarOpen && (
        <div 
          className={styles.overlay}
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar 
        isOpen={isSidebarOpen}
        isMobile={isMobile}
        routes={routes}
        openTab={openTab}
        activeTab={activeTab}
        openTabs={openTabs}
        onClose={() => isMobile && setIsSidebarOpen(false)}
      />

      <div className={`${styles.content} ${isSidebarOpen && !isMobile ? styles.contentShift : ''}`}>
        <Navbar 
          onLogout={handleLogout} 
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          user={user} 
        />
        
        {openTabs.length > 0 && (
          <TabBar 
            tabs={openTabs}
            activeTab={activeTab}
            onTabClick={switchTab}
            onTabClose={closeTab}
          />
        )}

        <main className={styles.main}>
          {renderPage()}
        </main>
        <Footer />
      </div>
    </div>
  );
}

// ... (Rest of your sub-components Sidebar, Navbar, etc. remain the same) ...
// Ensure GuestLimitIndicator is included as you provided before.
function GuestLimitIndicator({ user }) {
  if (!user.isGuestPost || !user.articleQuota) return null;

  const { articleQuota } = user;
  const keysToDisplay = [
    { key: 'news', label: 'News' },
    { key: 'articles', label: 'Articles' },
    { key: 'gadget', label: 'Gadgets' }
  ];

  return (
    <div className={styles.guestIndicator}>
      <span className={styles.guestLabel}>Your Usage:</span>
      <div className={styles.guestRow}>
        {keysToDisplay.map(({ key, label }) => {
            const data = articleQuota[key] || { used: 0, allowed: 0 };
            const isFull = data.used >= data.allowed;
            
            return (
                <div key={key} className={styles.guestItem}>
                    <span>{label}:</span>
                    <span className={`${styles.guestValue} ${isFull ? styles.guestFull : styles.guestOk}`}>
                        {data.used} / {data.allowed}
                    </span>
                </div>
            );
        })}
      </div>
    </div>
  );
}

// ... Navbar, Sidebar, TabBar, Footer ...
// (I am not repeating them to save space, assuming they are unchanged from your last stable version)
function Navbar({ onLogout, toggleSidebar, user }) {
  return (
    <nav className={styles.navbar}>
      <div className={styles.navLeft}>
        <button onClick={toggleSidebar} className={styles.menuButton} aria-label="Toggle navigation">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <span className={styles.navTitle}>Dashboard</span>
      </div>
      <GuestLimitIndicator user={user} />
      <button onClick={onLogout} className={styles.logoutButton}>
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
        Logout
      </button>
    </nav>
  );
}
// Include Sidebar, TabBar, Footer...
function Sidebar({ isOpen, isMobile, routes, openTab, activeTab, openTabs }) {
  const isPageActive = (page) => openTabs.find(tab => tab.id === activeTab)?.page === page;
  const getLabel = (page) => {
    const map = {
      guestpricing: 'Guest Pricing',
      mobilesimages: 'Mobile Images',
      imageshost: 'Image Hosting',
      news: 'News',
      articles: 'Articles',
      gadget: 'Gadgets',
      mobiles: 'Mobiles',
      settings: 'Settings'
    };
    return map[page] || page.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  };

  const getIcon = (page) => {
    switch (page) {
      case 'news':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 6h16v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm4 3h8m-8 4h6" />
          </svg>
        );
      case 'articles':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 7h10M7 11h10M7 15h6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z" />
          </svg>
        );
      case 'gadget':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 3h6m-4 4h2m-6 4h10a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2v-6a2 2 0 012-2z" />
          </svg>
        );
      case 'mobiles':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 3h8a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2zm4 14h.01" />
          </svg>
        );
      case 'imageshost':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7zm4 6l2-2 3 3 2-2 3 3" />
          </svg>
        );
      case 'mobilesimages':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 3h8a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2zm4 10l3-3 3 3m-6 0l-2-2" />
          </svg>
        );
      case 'guestpricing':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zm0 0v12m-6-8h12" />
          </svg>
        );
      case 'settings':
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8a4 4 0 100 8 4 4 0 000-8zm8 4a8.003 8.003 0 01-.4 2.5l2.1 1.6-2 3.4-2.5-1a8.12 8.12 0 01-2.1 1.2l-.4 2.7h-4l-.4-2.7a8.12 8.12 0 01-2.1-1.2l-2.5 1-2-3.4 2.1-1.6A8.003 8.003 0 014 12c0-.86.13-1.69.4-2.5l-2.1-1.6 2-3.4 2.5 1a8.12 8.12 0 012.1-1.2L9.3 2h4l.4 2.7a8.12 8.12 0 012.1 1.2l2.5-1 2 3.4-2.1 1.6c.27.81.4 1.64.4 2.5z" />
          </svg>
        );
      default:
        return (
          <svg className={styles.sidebarIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        );
    }
  };
  return (
    <aside className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : styles.sidebarClosed} ${isMobile ? styles.sidebarMobile : ''}`}>
      <div className={styles.sidebarInner}>
         <div className={styles.sidebarHeader}>
           <span className={styles.logoTile}>
             <Image src="/3.png" alt="" width={26} height={26} priority />
           </span>
           <span>DeviceDecode</span>
         </div>
         <nav className={styles.sidebarNav}>
          {routes.map(route => (
            <button key={route} onClick={() => openTab(route)} className={`${styles.sidebarItem} ${isPageActive(route) ? styles.sidebarItemActive : ''}`}>
              {getIcon(route)} <span className={styles.sidebarLabel}>{getLabel(route)}</span>
            </button>
          ))}
         </nav>
      </div>
    </aside>
  );
}
function TabBar({ tabs, activeTab, onTabClick, onTabClose }) {
  return (
    <div className={styles.tabbar}>
      <div className={styles.tabList}>
        {tabs.map((tab) => (
          <div key={tab.id} onClick={() => onTabClick(tab.id)} className={`${styles.tabItem} ${activeTab === tab.id ? styles.tabActive : ''}`}>
            <div className={styles.tabButton}>
              <span className={styles.tabTitle}>{tab.title}</span>
            </div>
            <button onClick={(e) => { e.stopPropagation(); onTabClose(tab.id); }} className={styles.tabClose} aria-label={`Close ${tab.title}`}>×</button>
          </div>
        ))}
      </div>
    </div>
  );
}
function Footer() { return <footer className={styles.footer}><div>© 2026 DeviceDecode</div></footer>; }
