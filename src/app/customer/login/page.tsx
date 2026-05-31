'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { User, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function CustomerLogin() {
  const router = useRouter();
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCustomerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEmail || !customerPhone) {
      setError('Please enter both email and phone number.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      // Query if customer has any appliances registered
      const { data, error: dbError } = await db.getAppliancesByCustomer(customerEmail, customerPhone);
      
      if (dbError) {
        setError('Authentication failed. Please try again.');
        setLoading(false);
        return;
      }

      if (!data || data.length === 0) {
        setError('No registered appliances found matching these details. Ask your technician to verify your phone/email.');
        setLoading(false);
        return;
      }

      // Save customer session details in session storage for simple mock-auth check
      sessionStorage.setItem('customer_email', customerEmail.toLowerCase());
      sessionStorage.setItem('customer_phone', customerPhone.trim());
      
      // Redirect to customer dashboard
      router.push(`/customer/dashboard`);
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16 bg-gradient-to-b from-neutral-900 to-neutral-950">
      <div className="w-full max-w-md glass border border-neutral-800 rounded-3xl p-6 md:p-8 relative shadow-2xl">
        
        <form onSubmit={handleCustomerLogin} className="space-y-6">
          <div className="space-y-2 text-center">
            <div className="bg-sky-500/10 text-sky-400 p-3 rounded-2xl w-fit mx-auto border border-sky-500/20">
              <User className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-black text-white mt-4">Customer Portal</h2>
            <p className="text-neutral-400 text-xs md:text-sm">
              Enter your registered email and phone to track your appliance repair timeline.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Registered Email
              </label>
              <input
                type="email"
                required
                placeholder="e.g. customer@example.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Registered Phone Number
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. +92 300 1234567"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 focus:border-sky-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-neutral-950 font-bold py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Track My Appliances <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="text-center pt-2">
            <p className="text-xs text-neutral-500">
              No password is required. Access is tied securely to your technician registration contacts.
            </p>
          </div>
        </form>

      </div>
    </div>
  );
}
