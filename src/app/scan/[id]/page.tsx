'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { 
  Wrench, QrCode, Calendar, User, Mail, Phone, Loader2,
  FileText, ShieldCheck, CheckCircle2, History, AlertTriangle,
  ArrowLeft, FileSpreadsheet
} from 'lucide-react';
import Link from 'next/link';

export default function ScanResult() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  // Session state
  const [mechanicId, setMechanicId] = useState<string | null>(null);
  const [mechanicName, setMechanicName] = useState('');
  
  // Data state
  const [appliance, setAppliance] = useState<any | null>(null);
  const [categoryName, setCategoryName] = useState('Unknown Category');
  const [repairLogs, setRepairLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State (For Mechanics)
  const [description, setDescription] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);
  const [logSuccess, setLogSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  // Fetch session and appliance details
  const fetchDetails = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      // Check if mechanic session exists
      const storedMechId = sessionStorage.getItem('mechanic_id');
      const storedMechName = sessionStorage.getItem('mechanic_name');
      if (storedMechId) {
        setMechanicId(storedMechId);
        if (storedMechName) setMechanicName(storedMechName);
      }

      // Fetch appliance details
      const { data: appData, error: appError } = await db.getAppliance(id);
      if (appError || !appData) {
        setErrorMsg('Appliance profile not found. Please verify the QR code sticker.');
        setLoading(false);
        return;
      }

      setAppliance(appData);

      // Fetch category name
      if (appData.category_id) {
        // Fetch categories of the company
        const { data: cats } = await db.getCategoriesByCompany(appData.company_id);
        const cat = cats?.find(c => c.id === appData.category_id);
        if (cat) setCategoryName(cat.name);
      }

      // Fetch repair logs
      const { data: logsData, error: logsError } = await db.getRepairLogsForAppliance(id);
      if (logsError) {
        console.error("Failed to load repair logs on scan page:", logsError);
      }
      if (logsData) setRepairLogs(logsData);

    } catch (e) {
      console.error("Unexpected error fetching details:", e);
      setErrorMsg('Failed to query appliance information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDetails();
    }
  }, [id]);

  const handleSubmitRepairLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !mechanicId) {
      setFormError('Please enter a description of the work done.');
      return;
    }
    setFormError('');
    setSubmittingLog(true);

    try {
      const { data, error } = await db.createRepairLog({
        appliance_id: id,
        mechanic_id: mechanicId,
        description: description.trim(),
        parts_replaced: partsReplaced.trim()
      });

      if (error) {
        setFormError('Failed to save repair log.');
        setSubmittingLog(false);
        return;
      }

      if (data) {
        setLogSuccess(true);
        setDescription('');
        setPartsReplaced('');
        
        // Refresh details (specifically the history feed)
        const { data: logsData } = await db.getRepairLogsForAppliance(id);
        if (logsData) setRepairLogs(logsData);
        
        // Hide success notice after 3 seconds
        setTimeout(() => setLogSuccess(false), 3000);
      }
    } catch (err) {
      setFormError('An unexpected error occurred.');
    } finally {
      setSubmittingLog(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-neutral-950 p-6">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin mb-2" />
        <p className="text-xs text-neutral-500 font-medium">Scanning appliance tag data...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-neutral-950 p-6 text-center">
        <div className="bg-rose-500/10 text-rose-500 p-4 rounded-full border border-rose-500/20 mb-4">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Appliance Scan Error</h2>
        <p className="text-neutral-400 text-xs md:text-sm max-w-xs mt-2 leading-relaxed">
          {errorMsg}
        </p>
        <Link
          href="/"
          className="mt-6 bg-neutral-950 border border-neutral-800 text-neutral-300 px-4 py-2 rounded-xl text-xs font-semibold hover:bg-neutral-900 transition-all"
        >
          Return to Portal Hub
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-neutral-950 p-4 md:p-8 max-w-3xl mx-auto w-full space-y-6">
      
      {/* Back to portal buttons */}
      <div className="flex justify-between items-center print:hidden">
        {mechanicId ? (
          <Link
            href="/mechanic/dashboard"
            className="flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4.5 w-4.5" /> Back to Dashboard
          </Link>
        ) : (
          <Link
            href="/"
            className="flex items-center gap-1 text-xs text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4.5 w-4.5" /> Back to Portal Hub
          </Link>
        )}

        <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">
          ID: {id.slice(0, 18)}...
        </span>
      </div>

      {/* Appliance Header Card */}
      <div className="glass p-6 rounded-2xl border border-neutral-800 space-y-4">
        <div className="flex justify-between items-start gap-4">
          <div>
            <span className="bg-amber-500/15 text-amber-500 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
              {categoryName}
            </span>
            <h2 className="text-xl md:text-2xl font-black text-white mt-1.5">{appliance?.name}</h2>
          </div>
          <div className="bg-neutral-900 text-neutral-400 p-2.5 rounded-xl border border-neutral-800 shrink-0">
            <QrCode className="h-6 w-6" />
          </div>
        </div>

        {/* Customer Details Display (Only visible to authenticated mechanics for privacy reasons, otherwise masked) */}
        {mechanicId ? (
          <div className="border-t border-neutral-900 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-neutral-400">
            <div className="flex items-center gap-2 bg-neutral-950 px-3.5 py-2 rounded-xl border border-neutral-900">
              <Mail className="h-4 w-4 text-neutral-500 shrink-0" />
              <div className="truncate">
                <span className="text-[9px] text-neutral-500 font-bold block uppercase tracking-wider">Customer Email</span>
                <span className="text-neutral-200">{appliance?.customer_email}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-neutral-950 px-3.5 py-2 rounded-xl border border-neutral-900">
              <Phone className="h-4 w-4 text-neutral-500 shrink-0" />
              <div>
                <span className="text-[9px] text-neutral-500 font-bold block uppercase tracking-wider">Customer Phone</span>
                <span className="text-neutral-200">{appliance?.customer_phone}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="border-t border-neutral-900 pt-4 flex items-center justify-between text-[11px] text-neutral-500 bg-neutral-950 px-4 py-2.5 rounded-xl border border-neutral-900">
            <span>Customer Contact Hidden (Read-Only Guest Mode)</span>
            <Link href="/mechanic/login" className="text-emerald-400 font-bold hover:underline">
              Mechanic Login
            </Link>
          </div>
        )}
      </div>

      {/* Mechanic Section - Log Repair Form */}
      {mechanicId ? (
        <div className="glass p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-4">
          <h3 className="text-base font-bold text-neutral-200 flex items-center gap-1.5">
            <Wrench className="text-emerald-400 h-4.5 w-4.5" />
            Record Service Repair
          </h3>
          <p className="text-xs text-neutral-400">
            You are logged in as <strong className="text-white">{mechanicName}</strong>. Fill in the form to log a repair session for this appliance.
          </p>

          <form onSubmit={handleSubmitRepairLog} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Repair Description *
              </label>
              <textarea
                required
                rows={3}
                placeholder="Describe exactly what was repaired, cleaned, or diagnosed..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-850 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2.5 text-xs md:text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                Parts Changed or Replaced (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Compressor unit, fan motor, gasket seal"
                value={partsReplaced}
                onChange={(e) => setPartsReplaced(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-850 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2.5 text-xs md:text-sm text-neutral-200 placeholder-neutral-700 transition-colors"
              />
            </div>

            {formError && <p className="text-xs text-rose-400 font-semibold">{formError}</p>}
            {logSuccess && (
              <div className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 p-3 rounded-xl text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Log submitted successfully.
              </div>
            )}

            <button
              type="submit"
              disabled={submittingLog}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold py-2.5 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {submittingLog ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Log Service Repair
            </button>
          </form>
        </div>
      ) : null}

      {/* Repair Timeline History */}
      <div className="space-y-4">
        <h3 className="text-base font-extrabold text-white flex items-center gap-2 px-1">
          <History className="h-4.5 w-4.5 text-amber-500" />
          Maintenance Service History
        </h3>

        {repairLogs.length === 0 ? (
          <div className="glass p-10 rounded-2xl border border-neutral-800 text-center">
            <FileText className="h-8 w-8 text-neutral-600 mx-auto mb-2" />
            <p className="text-xs text-neutral-500">No repair logs recorded for this appliance.</p>
          </div>
        ) : (
          <div className="relative border-l border-neutral-800 ml-4 pl-6 space-y-6">
            {repairLogs.map((log: any, index) => (
              <div key={log.id} className="relative group">
                
                {/* Timeline Dot */}
                <div className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-neutral-950 border-2 border-amber-500 shadow-md group-hover:scale-110 transition-transform" />
                
                {/* Log Card */}
                <div className="glass p-5 rounded-2xl border border-neutral-800/80 hover:border-neutral-700/80 transition-colors space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-neutral-300 flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-neutral-500" /> {log.mechanics?.name || 'Onboard Mechanic'}
                    </span>
                    <span className="text-neutral-500 flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {new Date(log.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <p className="text-xs md:text-sm text-neutral-300 leading-relaxed pt-1 select-text">
                    {log.description}
                  </p>
                  
                  {log.parts_replaced && (
                    <div className="mt-2 text-xs flex items-center gap-1.5 bg-amber-500/5 border border-amber-500/10 text-amber-400 px-3 py-1.5 rounded-xl w-fit">
                      <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                      <span>Parts Replaced: <strong className="text-white">{log.parts_replaced}</strong></span>
                    </div>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
