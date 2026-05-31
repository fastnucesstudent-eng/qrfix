'use client';

import { useState, useEffect } from 'react';
import { isUsingLocalFallback, SQL_SCHEMA } from '@/lib/db';
import { AlertTriangle, Copy, Check, Terminal, ExternalLink } from 'lucide-react';

export default function DbFallbackBanner() {
  const [usingFallback, setUsingFallback] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Check fallback state
    setUsingFallback(isUsingLocalFallback());
    // Also listen for any local storage updates that might affect DB check
    const handleStorage = () => {
      setUsingFallback(isUsingLocalFallback());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!usingFallback) return null;

  return (
    <>
      <div className="bg-amber-950/40 border-b border-amber-500/30 text-amber-200 px-4 py-2 text-xs md:text-sm flex flex-wrap items-center justify-between gap-2 backdrop-blur-md sticky top-0 z-50 animate-pulse">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            <strong>Running in Local Storage Fallback Mode</strong>. Supabase tables not found. All data is saved in your browser.
          </span>
        </div>
        <button
          onClick={() => setIsOpen(true)}
          className="bg-amber-500 text-amber-950 hover:bg-amber-400 font-semibold px-3 py-1 rounded transition-colors text-xs flex items-center gap-1.5"
        >
          <Terminal className="h-3 w-3" /> Setup Supabase SQL
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-2xl p-6 relative shadow-2xl animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-neutral-100 flex items-center gap-2 mb-3">
              <Terminal className="text-amber-500" />
              Setup Supabase Tables
            </h3>
            <p className="text-neutral-400 text-sm mb-4 leading-relaxed">
              We connected to your Supabase instance, but couldn't find the necessary tables. Copy the SQL script below and paste it into your{' '}
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-400 underline inline-flex items-center gap-1 hover:text-amber-300"
              >
                Supabase Dashboard SQL Editor <ExternalLink className="h-3 w-3" />
              </a>{' '}
              to set up your database in 1 click!
            </p>

            <div className="relative bg-black rounded-lg border border-neutral-800 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 bg-neutral-950 border-b border-neutral-800 text-xs text-neutral-400 font-mono">
                <span>schema.sql</span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-amber-400 hover:text-amber-300 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy Code
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 text-xs md:text-sm font-mono text-neutral-300 overflow-x-auto max-h-60 overflow-y-auto whitespace-pre">
                <code>{SQL_SCHEMA}</code>
              </pre>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setIsOpen(false)}
                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-4 py-2 rounded-lg font-medium transition-colors text-sm"
              >
                Close & Continue in Demo Mode
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
