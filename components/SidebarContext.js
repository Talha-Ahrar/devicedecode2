'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { usePathname } from 'next/navigation';

const SidebarContext = createContext();

const SIDEBAR_TYPE_MAPPING = [
  { pattern: /^\/mobile/, type: 'mobile' },
  { pattern: /^\/gadget/, type: 'gadget' },
  { pattern: /^\/news/, type: 'news' },
  { pattern: /^\/article/, type: 'article' },
  { pattern: /^\/compare/, type: 'mobile' }
];

export function SidebarProvider({ children }) {
  const [state, setState] = useState({ isOpen: false, sidebarType: 'mobile' });
  const pathname = usePathname();

  // Load state from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('sidebarState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setState(prev => ({ ...prev, ...parsed, isOpen: false })); // Default to closed on refresh
      } catch (e) { console.error("Sidebar state error", e); }
    }
  }, []);

  const determineTypeFromPath = useCallback((path) => {
    if (path === '/') return 'mobile';
    const match = SIDEBAR_TYPE_MAPPING.find(({ pattern }) => pattern.test(path));
    return match ? match.type : 'mobile';
  }, []);

  // Synchronize type with current URL
  useEffect(() => {
    const newType = determineTypeFromPath(pathname);
    if (newType !== state.sidebarType) {
      setState(prev => ({ ...prev, sidebarType: newType }));
    }
  }, [pathname, determineTypeFromPath, state.sidebarType]);

  // Save preferences
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      localStorage.setItem('sidebarState', JSON.stringify({ sidebarType: state.sidebarType }));
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [state.sidebarType]);

  const toggleSidebar = useCallback(() => setState(prev => ({ ...prev, isOpen: !prev.isOpen })), []);
  const closeSidebar = useCallback(() => setState(prev => ({ ...prev, isOpen: false })), []);
  const openSidebar = useCallback(() => setState(prev => ({ ...prev, isOpen: true })), []);
  const setSidebarType = useCallback((type) => setState(prev => ({ ...prev, sidebarType: type })), []);

  const contextValue = useMemo(() => ({
    isOpen: state.isOpen,
    sidebarType: state.sidebarType,
    toggleSidebar,
    closeSidebar,
    openSidebar,
    setSidebarType
  }), [state.isOpen, state.sidebarType, toggleSidebar, closeSidebar, openSidebar, setSidebarType]);

  return <SidebarContext.Provider value={contextValue}>{children}</SidebarContext.Provider>;
}

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) throw new Error('useSidebar must be used within SidebarProvider');
  return context;
};