'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { LogIn, Search, X, Menu } from 'lucide-react'; 
import { useAuth } from './client/AuthContext';
import { useSidebar } from './SidebarContext';

const NewsTicker = dynamic(() => import('./NewsTicker'), {
  ssr: false,
  loading: () => <div className="h-[34px] w-full bg-indigo-700" aria-hidden="true" />,
});

const SearchDropdown = dynamic(() => import('./SearchDropdown'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[34px] rounded-lg bg-white/70 border border-white/30" aria-hidden="true" />
  ),
});

const NotificationsPopover = dynamic(() => import('./client/NotificationsPopover'), {
  ssr: false,
  loading: () => null,
});

const LoginDialog = dynamic(() => import('./client/AuthComponents').then((mod) => mod.LoginDialog), {
  ssr: false,
  loading: () => null,
});

const ProfileDialog = dynamic(() => import('./client/AuthComponents').then((mod) => mod.ProfileDialog), {
  ssr: false,
  loading: () => null,
});

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [loginDialogOpen, setLoginDialogOpen] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false); 
  
  const { user } = useAuth(); 
  const { toggleSidebar } = useSidebar();
  const mobileSearchRef = useRef(null); 

  // Define nav items once to use in both desktop and mobile
  const navItems = [
    { name: 'Home', href: '/' },
    { name: 'Mobiles', href: '/mobiles' },
    { name: 'Compare', href: '/compare/mobiles' },
    { name: 'Benchmark', href: '/benchmark' },
    { name: 'News', href: '/news' },
    { name: 'Articles', href: '/articles' },
    { name: 'Gadgets', href: '/gadgets' },
    { name: 'Contact', href: '/contact-us' },
  ];

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const nextScrolled = window.scrollY > 10;
        setIsScrolled((current) => current === nextScrolled ? current : nextScrolled);
        frame = 0;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const closeOverlay = (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (mobileMenuOpen && !target.closest('.mobile-menu') && !target.closest('.menu-toggle')) {
        setMobileMenuOpen(false);
      }
      if (mobileSearchOpen && mobileSearchRef.current && !mobileSearchRef.current.contains(target) && !target.closest('.search-toggle')) {
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('click', closeOverlay);
    return () => document.removeEventListener('click', closeOverlay);
  }, [mobileMenuOpen, mobileSearchOpen]);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  };

  return (
    <>
      <nav 
        className={`fixed top-0 left-0 w-full z-[100] bg-gradient-to-r from-indigo-700 to-indigo-900 ${isScrolled ? 'shadow-md' : ''}`}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="max-w-full px-2 sm:px-4">
          <div className="flex items-center justify-between h-11">
            <div className="flex items-center gap-2 sm:gap-3">
              <button 
                onClick={toggleSidebar} 
                className="p-1.5 rounded-lg text-white hover:bg-white/20 transition" 
                aria-label="Toggle sidebar menu"
                aria-expanded={false}
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="flex items-center" onClick={handleLinkClick} aria-label="DeviceDecode home">
                <Image src="/3.png" alt="DeviceDecode" width={32} height={32} className="h-8 w-auto" priority />
              </Link>
            </div>

            <div className="hidden sm:flex flex-1 justify-center max-w-[240px] w-full px-2" role="search">
              <SearchDropdown />
            </div>

            <div className="hidden md:flex items-center gap-2 lg:gap-3 pr-2" role="menubar">
              {navItems.map((item) => (
                <Link 
                  key={item.name} 
                  href={item.href} 
                  className="text-white/90 hover:text-white font-bold uppercase tracking-wide transition text-[11px]"
                  role="menuitem"
                >
                  {item.name}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              <button 
                onClick={() => setMobileSearchOpen(!mobileSearchOpen)} 
                className="search-toggle sm:hidden p-1.5 text-white hover:bg-white/20 rounded-lg transition"
                aria-label={mobileSearchOpen ? "Close search" : "Open search"}
                aria-expanded={mobileSearchOpen}
              >
                {mobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
              </button>
              
              {user ? (
                <>
                  <NotificationsPopover user={user} isAdmin={user?.isAdmin} />
                  <button
                    onClick={() => setProfileDialogOpen(true)}
                    className="p-0.5 rounded-full border-2 border-transparent hover:border-indigo-200 transition"
                    aria-label="Open profile menu"
                  >
                    <Image
                      src={user.avatar || '/default-avatar.png'}
                      alt={`${user.name} profile`}
                      width={28}
                      height={28}
                      className="rounded-full object-cover w-7 h-7"
                      unoptimized
                    />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setLoginDialogOpen(true)}
                  className="flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
                  aria-label="Sign in to your account"
                >
                  <LogIn size={16} />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}

              <button 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
                className="menu-toggle sm:hidden p-1.5 text-white hover:bg-white/20 rounded-lg transition"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileSearchOpen && (
            <div ref={mobileSearchRef} className="sm:hidden py-2 px-2 border-t border-white/10 bg-indigo-700" role="search">
              <SearchDropdown />
            </div>
          )}

          {/* MOBILE MENU */}
          {mobileMenuOpen && (
            <div className="md:hidden py-3 bg-indigo-800 border-t border-white/10 flex flex-col items-center gap-2 mobile-menu" role="navigation">
                {navItems.map((item) => (
                  <Link 
                    key={item.name} 
                    href={item.href} 
                    className="text-white font-bold text-sm" 
                    onClick={handleLinkClick}
                    role="menuitem"
                  >
                    {item.name}
                  </Link>
                ))}
            </div>
          )}

        </div>
      </nav>

      <div
        className="fixed left-0 right-0 z-[90] w-full h-[34px]"
        style={{ top: 'var(--nav-total-height)' }}
      >
        <NewsTicker />
      </div>

      <div className="relative z-[200]">
        {loginDialogOpen && <LoginDialog isOpen={loginDialogOpen} onClose={() => setLoginDialogOpen(false)} />}
        {profileDialogOpen && <ProfileDialog isOpen={profileDialogOpen} onClose={() => setProfileDialogOpen(false)} />}
      </div>
    </>
  );
}
