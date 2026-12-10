'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Smartphone, X, Search, Newspaper, Book, Laptop } from 'lucide-react';
import { useSidebar } from './SidebarContext';

const getItemUrl = (item) => {
  if (!item) return '/';
  const slug = item.slug || item.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-');
  switch (item.type) {
    case 'mobile': return `/mobiles?brand=${encodeURIComponent(item.name)}`;
    case 'news': return `/news?category=${encodeURIComponent(slug)}`;
    case 'article': return `/articles?category=${encodeURIComponent(slug)}`;
    case 'gadget': return `/gadgets?category=${encodeURIComponent(slug)}`;
    default: return `/${item.type}/${slug}`;
  }
};

const VirtualizedList = React.memo(function VirtualizedListComponent({ items, onItemClick, currentCategory }) {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 40 });
  const listRef = useRef(null);

  const handleScroll = useCallback((e) => {
    const { scrollTop, clientHeight } = e.target;
    const itemHeight = 38;
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - 5);
    const end = Math.min(start + Math.ceil(clientHeight / itemHeight) + 10, items.length);
    setVisibleRange({ start, end });
  }, [items.length]);

  const renderedItems = useMemo(() => {
    return items.slice(visibleRange.start, visibleRange.end).map((item, index) => ({
      ...item,
      virtualIndex: index + visibleRange.start,
    }));
  }, [items, visibleRange.start, visibleRange.end]);

  return (
    <div className="relative flex-1 bg-black/10 overflow-hidden">
      <div 
        ref={listRef} 
        className="absolute inset-0 overflow-y-auto custom-sidebar-scrollbar" 
        onScroll={handleScroll}
        style={{ overscrollBehavior: 'contain' }}
      >
        <div className="relative" style={{ height: `${items.length * 38 + 120}px` }}>
          {renderedItems.map(item => {
            const isActive = currentCategory === item.slug || currentCategory === item.name;
            return (
              <Link
                key={`${item.id}-${item.virtualIndex}`}
                href={getItemUrl(item)}
                onClick={() => onItemClick?.(item)}
                className={`absolute flex items-center px-4 py-2 text-sm transition-all w-full
                  ${isActive ? 'bg-indigo-500/40 text-white font-bold border-l-4 border-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}
                `}
                style={{ top: `${item.virtualIndex * 38}px`, height: '38px' }}
              >
                <span className="truncate">{item.name}</span>
                {item.gadgetCount > 0 && <span className="ml-auto text-[10px] bg-white/20 px-1.5 rounded-full">{item.gadgetCount}</span>}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
});

export default function Sidebar() {
  const [state, setState] = useState({ items: [], loading: true, searchQuery: '' });
  const { isOpen, sidebarType, closeSidebar } = useSidebar();
  const searchParams = useSearchParams();
  const currentCategory = searchParams.get('category') || searchParams.get('brand');

  useEffect(() => {
    const fetchItems = async () => {
      try {
        setState(prev => ({ ...prev, loading: true }));
        const cacheKey = `sidebar_data_${sidebarType}`;
        const cached = sessionStorage.getItem(cacheKey);
        
        if (cached) {
          setState(prev => ({ ...prev, items: JSON.parse(cached), loading: false }));
          return;
        }

        const res = await fetch(`/ClientApi/openapi/getcat_menu?type=${sidebarType}`);
        const json = await res.json();
        if (json.success) {
          const processed = json.data.map(i => ({ ...i, type: sidebarType }));
          setState(prev => ({ ...prev, items: processed, loading: false }));
          sessionStorage.setItem(cacheKey, JSON.stringify(processed));
        }
      } catch (e) {
        setState(prev => ({ ...prev, loading: false }));
      }
    };
    if (isOpen) fetchItems();
  }, [sidebarType, isOpen]);

  const filteredItems = useMemo(() => {
    return state.items.filter(i => i.name.toLowerCase().includes(state.searchQuery.toLowerCase()));
  }, [state.items, state.searchQuery]);

  const handleItemClick = () => {
    if (window.innerWidth < 768) closeSidebar();
  };

  const uiConfig = {
    mobile: { text: 'Mobile Brands', icon: Smartphone },
    gadget: { text: 'Gadgets', icon: Laptop },
    news: { text: 'News Updates', icon: Newspaper },
    article: { text: 'Tech Articles', icon: Book }
  }[sidebarType] || { text: 'Navigation', icon: Smartphone };

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-[140] backdrop-blur-sm md:hidden"
          onClick={closeSidebar}
          role="presentation"
          aria-hidden="true"
        />
      )}
      
      <nav 
        className={`fixed left-0 w-64 shadow-2xl transition-transform duration-300 ease-in-out z-[150] bg-gradient-to-b from-indigo-700 to-indigo-950 text-white
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        style={{
          top: 'var(--nav-total-with-ticker)',
          height: 'calc(100vh - var(--nav-total-with-ticker))'
        }}
        aria-label={uiConfig.text}
        role="navigation"
      >
        {/* THEMED SCROLLBAR CSS */}
        <style jsx global>{`
          .custom-sidebar-scrollbar::-webkit-scrollbar { 
            width: 5px; 
          }
          .custom-sidebar-scrollbar::-webkit-scrollbar-track { 
            background: rgba(0, 0, 0, 0.1); 
          }
          .custom-sidebar-scrollbar::-webkit-scrollbar-thumb { 
            background: linear-gradient(to bottom, #a78bfa, #6366f1); /* Light Purple to Indigo */
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.1);
          }
          .custom-sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #ffffff; /* Turns bright white on hover */
          }
        `}</style>

        <div className="flex flex-col h-full">
          <div className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
            <h2 className="font-bold flex items-center gap-2 text-[11px] uppercase tracking-widest text-indigo-100">
              <uiConfig.icon size={16} aria-hidden="true" /> {uiConfig.text}
            </h2>
            <button
              onClick={closeSidebar}
              className="md:hidden p-1 hover:bg-white/10 rounded transition-colors"
              aria-label="Close sidebar"
            >
              <X size={20}/>
            </button>
          </div>

          <div className="p-3">
            <div className="relative">
              <input 
                value={state.searchQuery}
                onChange={e => setState(prev => ({...prev, searchQuery: e.target.value}))}
                placeholder="Find category..." 
                className="w-full bg-white/10 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 ring-indigo-400 placeholder:text-white/30 transition-all"
                aria-label="Search categories"
              />
              <Search className="absolute left-3 top-2.5 text-white/40" size={16} aria-hidden="true" />
            </div>
          </div>

          {state.loading ? (
             <div className="p-4 space-y-4" role="status" aria-label="Loading categories">
               {[1,2,3,4].map(i => <div key={i} className="h-8 bg-white/5 animate-pulse rounded-lg"/>)}
             </div>
          ) : (
            <VirtualizedList items={filteredItems} onItemClick={handleItemClick} currentCategory={currentCategory} />
          )}
        </div>
      </nav>
    </>
  );
}
