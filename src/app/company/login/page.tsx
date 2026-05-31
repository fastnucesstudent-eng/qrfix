'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { Building2, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function CompanyLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const { data, error: dbError } = await db.getCompanyByEmail(email);

      if (dbError) {
        setError('Login failed. Please try again.');
        setLoading(false);
        return;
      }

      if (!data || data.password !== password) {
        setError('Invalid credentials. Please verify your email and password.');
        setLoading(false);
        return;
      }

      // Save credentials in session storage for simple mock-auth check
      sessionStorage.setItem('company_id', data.id);
      sessionStorage.setItem('company_name', data.name);
      
      // Redirect to dashboard
      router.push('/company/dashboard');
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16 bg-gradient-to-b from-neutral-900 to-neutral-950">
      <div className="w-full max-w-md glass border border-neutral-800 rounded-3xl p-6 md:p-8 relative shadow-2xl">
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2 text-center">
            <div className="bg-amber-500/10 text-amber-500 p-3 rounded-2xl w-fit mx-auto border border-amber-500/20">
              <Building2 className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-black text-white mt-4">Company Login</h2>
            <p className="text-neutral-400 text-xs md:text-sm">
              Log in to manage appliance repairs and category tags.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="e.g. contact@apexrepairs.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Access My Dashboard <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-500">
              New here?{' '}
              <Link href="/company/signup" className="text-amber-500 font-semibold hover:underline">
                Create a company profile
              </Link>
            </p>
          </div>
        </form>

      </div>
    </div>
  );
}
