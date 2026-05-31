'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { Wrench, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function MechanicLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in both fields.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const { data, error: dbError } = await db.getMechanicByEmail(email);

      if (dbError) {
        setError('Login failed. Please try again.');
        setLoading(false);
        return;
      }

      if (!data || data.password !== password) {
        setError('Invalid mechanic credentials. Please verify your email and password.');
        setLoading(false);
        return;
      }

      // Save mechanic session details in session storage for simple mock-auth check
      sessionStorage.setItem('mechanic_id', data.id);
      sessionStorage.setItem('mechanic_name', data.name);
      sessionStorage.setItem('mechanic_email', data.email);
      sessionStorage.setItem('mechanic_company_id', data.company_id);
      
      // Redirect to mechanic dashboard
      router.push('/mechanic/dashboard');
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
            <div className="bg-emerald-500/10 text-emerald-400 p-3 rounded-2xl w-fit mx-auto border border-emerald-500/20">
              <Wrench className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-black text-white mt-4">Mechanic Portal</h2>
            <p className="text-neutral-400 text-xs md:text-sm">
              Log in to register appliances, print QR codes, and log repairs.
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
                placeholder="e.g. subhan@mechanic.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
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
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-neutral-950 font-bold py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Sign In to Portal <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-500">
              Not registered? Contact your service company to create an account for you.
            </p>
          </div>
        </form>

      </div>
    </div>
  );
}
