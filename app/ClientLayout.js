'use client';

import React, { useEffect, Suspense, memo } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

import { AuthProvider } from '../components/client/AuthContext';
import { SidebarProvider, useSidebar } from '@/components/SidebarContext';
import { Toaster } from 'react-hot-toast';

// CRITICAL: Lazy load ALL heavy components
const Sidebar = dynamic(() => import('@/components/Sidebar'), { 
  ssr: false,
  loading: () => null 
});

const BLOCKED_PAGES = ['/login', '/admin', '/userlogin', '/userdashboard', '/404', '/500'];

const MainLayout = memo(function MainLayoutComponent({ children }) {
  const pathname = usePathname();
  const isBlocked = BLOCKED_PAGES.includes(pathname);
  const { isOpen } = useSidebar();
  // Register service worker for web push
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Suspense fallback={<div className="p-10 text-center text-gray-500">Loading...</div>}>
          {children}
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 overflow-x-hidden relative">
      <Navbar />
      
      <div className="flex flex-1 relative">
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
        
        <main 
          className={`flex-1 transition-all duration-300 ease-in-out pb-8 sm:pb-12
            ${isOpen ? 'sidebar-open-adjust' : 'w-full'}
          `}
          style={{ paddingTop: 'var(--nav-total-with-ticker)' }}
        >
          <div className="max-w-full px-2 sm:px-4 lg:px-6 box-border overflow-x-hidden">
            {/* CRITICAL: Don't use Suspense here - let content load immediately */}
            {children}
          </div>
        </main>
      </div>

      <footer className={`transition-all duration-300 ease-in-out ${
        isOpen ? 'footer-open-adjust' : ''
      }`}>
        <Footer />
      </footer>
    </div>
  );
});

export default function ClientLayout({ children }) {
  const pathname = usePathname();

  return (
    <AuthProvider>
      <SidebarProvider>
        <MainLayout>{children}</MainLayout>
        <Toaster 
          position={pathname === '/admin' || pathname === '/login' ? 'top-left' : pathname === '/userdashboard' ? 'top-center' : 'top-right'}
          containerStyle={{ zIndex: 99999 }}
          toastOptions={{
            duration: 3000,
            style: { background: '#1f2937', color: '#fff', borderRadius: '12px' },
          }}
        />
      </SidebarProvider>
    </AuthProvider>
  );
}
