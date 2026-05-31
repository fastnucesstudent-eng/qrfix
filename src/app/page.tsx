'use client';

import { Building2, Wrench, User, ArrowRight, ShieldCheck, QrCode } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex-1 flex flex-col justify-between bg-radial from-neutral-900 to-neutral-950 px-4 md:px-8 py-10">
      
      {/* Header */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between mb-16">
        <div className="flex items-center gap-2">
          <div className="bg-amber-500 text-neutral-950 p-2 rounded-xl shadow-lg shadow-amber-500/10">
            <QrCode className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-extrabold text-xl tracking-tight text-white flex items-center gap-1.5">
              SUBHAN<span className="text-amber-500 font-semibold">FIX</span>
            </h1>
            <p className="text-[10px] text-neutral-500 tracking-widest uppercase">Appliance Repair SaaS</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/company/login"
            className="text-sm font-medium text-neutral-400 hover:text-white transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/company/signup"
            className="bg-neutral-800 hover:bg-neutral-700 text-white text-xs md:text-sm font-semibold px-4 py-2 rounded-xl transition-all border border-neutral-700/50 shadow-inner"
          >
            Register Company
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center my-auto">
        <div className="lg:col-span-6 space-y-6 text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <ShieldCheck className="h-3.5 w-3.5" /> Next-Gen Appliance History Tracking
          </span>
          <h2 className="text-4xl md:text-6xl font-black text-white leading-tight tracking-tight">
            Never Lose Your <span className="text-amber-500">Service History</span> Again.
          </h2>
          <p className="text-neutral-400 text-base md:text-lg leading-relaxed max-w-lg">
            A state-of-the-art appliance repair management system. Mechanics tag appliances with QR codes. Companies track repair logs in real-time. Customers view timelines instantly without passwords.
          </p>
          
          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              href="/company/signup"
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold px-6 py-3 rounded-xl shadow-lg shadow-amber-500/20 hover:shadow-amber-500/35 transition-all text-sm md:text-base flex items-center gap-2"
            >
              Get Started for Free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Portals Select Grid */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Company Card */}
          <div className="glass hover:bg-neutral-900/60 p-6 rounded-2xl border border-neutral-800 transition-all hover:scale-[1.02] flex flex-col justify-between h-[230px]">
            <div>
              <div className="bg-amber-500/10 text-amber-500 p-3 rounded-xl w-fit mb-4">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-neutral-100">Company Portal</h3>
              <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                Add categories, manage and onboard mechanics, and search active repair records.
              </p>
            </div>
            <div className="flex gap-3 mt-4">
              <Link
                href="/company/login"
                className="text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-white px-3 py-2 rounded-lg transition-colors flex-1 text-center"
              >
                Login
              </Link>
              <Link
                href="/company/signup"
                className="text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-neutral-950 px-3 py-2 rounded-lg transition-colors flex-1 text-center"
              >
                Sign Up
              </Link>
            </div>
          </div>

          {/* Mechanic Card */}
          <div className="glass hover:bg-neutral-900/60 p-6 rounded-2xl border border-neutral-800 transition-all hover:scale-[1.02] flex flex-col justify-between h-[230px]">
            <div>
              <div className="bg-emerald-500/10 text-emerald-400 p-3 rounded-xl w-fit mb-4">
                <Wrench className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-neutral-100">Mechanic Portal</h3>
              <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                Register customer appliances, print QR codes, scan them with device camera, and log repairs.
              </p>
            </div>
            <Link
              href="/mechanic/login"
              className="text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-white px-4 py-2.5 rounded-lg transition-colors mt-4 text-center w-full block"
            >
              Sign In to Mechanic Portal
            </Link>
          </div>

          {/* Customer Portal (Spans 2 cols on tablet/desktop) */}
          <div className="sm:col-span-2 glass hover:bg-neutral-900/60 p-6 rounded-2xl border border-neutral-800 transition-all hover:scale-[1.01] flex flex-col md:flex-row gap-6 justify-between items-center">
            <div className="flex-1 space-y-2">
              <div className="bg-sky-500/10 text-sky-400 p-3 rounded-xl w-fit mb-2">
                <User className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-neutral-100">Customer Access</h3>
              <p className="text-xs text-neutral-400 leading-relaxed max-w-sm">
                No password required. Enter your registered email and phone number to see all details of your appliance repairs.
              </p>
            </div>

            <div className="w-full md:w-auto md:min-w-[200px]">
              <Link
                href="/customer/login"
                className="w-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-neutral-950 font-bold py-3 px-6 rounded-xl transition-all text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                Access My Repair Logs <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto mt-16 text-center border-t border-neutral-900 pt-6">
        <p className="text-xs text-neutral-500">
          &copy; {new Date().getFullYear()} Subhan Fix. All rights reserved. Professional Appliance Repair Tracking Systems.
        </p>
      </footer>

    </div>
  );
}
