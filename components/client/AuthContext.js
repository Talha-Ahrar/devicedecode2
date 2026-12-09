'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Initial sync check
        const storedUser = localStorage.getItem('clientuser');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }

        const res = await fetch('/api/auth/verify', {
          method: 'GET',
          credentials: 'include' 
        });
        
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          localStorage.setItem('clientuser', JSON.stringify(data.user));
        } else {
          // Only clear if the server explicitly fails (401)
          localStorage.removeItem('clientuser');
          setUser(null);
        }
      } catch (error) {
        console.error('Auth verification failed');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('clientuser', JSON.stringify(userData));
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      localStorage.removeItem('clientuser');
      setUser(null);
      router.push('/'); 
    } catch (error) {
      localStorage.removeItem('clientuser');
      setUser(null);
    }
  };

  const updateUser = (newData) => {
    setUser(prev => {
      const updated = { ...prev, ...newData };
      localStorage.setItem('clientuser', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);