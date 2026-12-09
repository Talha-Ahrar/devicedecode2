'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, User } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'admin_auth_data';
const CONTACT_EMAIL = 'accounts@devicedecode.com';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const userData = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (userData) {
      router.replace('/userdashboard');
      return;
    }
    setIsCheckingSession(false);
  }, [router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/userapi/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      const userDataHeader = response.headers.get('X-User-Data');

      if (response.ok && userDataHeader) {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        localStorage.setItem(LOCAL_STORAGE_KEY, userDataHeader);
        router.refresh();
        router.push('/userdashboard');
        return;
      }

      setError(data.message || 'Check your username and password, then try again.');
    } catch (loginError) {
      console.error(loginError);
      setError('Unable to connect. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingSession) {
    return (
      <main className="grid min-h-screen place-items-center bg-white">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" aria-label="Loading" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2.5" aria-label="DeviceDecode home">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-950">
            <Image src="/3.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" priority />
          </span>
          <span className="text-base font-bold tracking-tight">DeviceDecode</span>
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-6xl items-center justify-center px-5 py-10 sm:px-8">
        <section className="w-full max-w-[400px]" aria-labelledby="login-heading">
          <div className="mb-8">
            <h1 id="login-heading" className="text-3xl font-bold tracking-[-0.03em]">Welcome back</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to continue to your account.</p>
          </div>

          {error && (
            <div role="alert" aria-live="polite" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm font-medium text-slate-700">Username</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="h-12 w-full rounded-lg border border-slate-200 bg-white pl-11 pr-4 text-[15px] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                  required
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter your username"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium text-slate-700">Password</label>
                <a href={`mailto:${CONTACT_EMAIL}?subject=DeviceDecode account access`} className="text-xs font-medium text-blue-600 hover:underline">
                  Need help?
                </a>
              </div>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 w-full rounded-lg border border-slate-200 bg-white pl-11 pr-12 text-[15px] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-600/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-7 text-center text-xs leading-5 text-slate-400">
            Protected account access ·{' '}
            <Link href="/privacy-policy" className="text-slate-500 hover:text-blue-600 hover:underline">Privacy</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
