'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { 
  User, LogOut, Loader2, QrCode, Calendar, 
  History, Info, Wrench, ShieldAlert, FileText, CheckCircle2
} from 'lucide-react';
import Link from 'next/link';

export default function CustomerDashboard() {
  const router = useRouter();
  const [customerEmail, setCustomerEmail] = useState<string | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  
  // Data State
  const [appliances, setAppliances] = useState<any[]>([]);
  const [selectedAppliance, setSelectedAppliance] = useState<any | null>(null);
  const [repairLogs, setRepairLogs] = useState<any[]>([]);
  const [loadingApp, setLoadingApp] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Authenticate Customer Session
  useEffect(() => {
    const email = sessionStorage.getItem('customer_email');
    const phone = sessionStorage.getItem('customer_phone');
    if (!email || !phone) {
      router.push('/');
    } else {
      setCustomerEmail(email);
      setCustomerPhone(phone);
      // Fetch appliances
      db.getAppliancesByCustomer(email, phone).then(({ data }) => {
        if (data) {
          setAppliances(data);
          if (data.length > 0) {
            // Auto select first appliance
            setSelectedAppliance(data[0]);
          }
        }
        setLoadingApp(false);
      }).catch((e) => {
        console.error(e);
        setLoadingApp(false);
      });
    }
  }, [router]);

  // Load logs when selected appliance changes
  useEffect(() => {
    if (selectedAppliance) {
      setLoadingLogs(true);
      db.getRepairLogsForAppliance(selectedAppliance.id).then(({ data, error }) => {
        if (error) {
          console.error("Failed to load repair logs for appliance:", error);
        }
        if (data) setRepairLogs(data);
        setLoadingLogs(false);
      }).catch((err) => {
        console.error("Unexpected error loading repair logs:", err);
        setLoadingLogs(false);
      });
    } else {
      setRepairLogs([]);
    }
  }, [selectedAppliance]);

  const handleLogout = () => {
    sessionStorage.clear();
    router.push('/');
  };

  if (!customerEmail || !customerPhone) {
    return (
      <div className="flex-1 flex items-center justify-center bg-neutral-950">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-neutral-950">
      
      {/* Header */}
      <header className="bg-neutral-900 border-b border-neutral-850 px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="bg-sky-500 text-neutral-950 p-2 rounded-xl">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-sm text-white">Customer Hub</h2>
            <span className="text-[10px] text-sky-400 font-semibold uppercase tracking-wider">Account: {customerEmail}</span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-neutral-400 hover:text-rose-400 font-semibold text-xs bg-neutral-950 border border-neutral-850 px-3 py-2 rounded-xl transition-all cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Log Out
        </button>
      </header>

      {/* Main Body */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
        
        {loadingApp ? (
          <div className="py-16 flex flex-col items-center justify-center">
            <Loader2 className="h-8 w-8 text-amber-500 animate-spin mb-2" />
            <p className="text-xs text-neutral-500">Retrieving registered appliances...</p>
          </div>
        ) : appliances.length === 0 ? (
          <div className="glass p-12 rounded-2xl border border-neutral-800 text-center max-w-md mx-auto space-y-4">
            <ShieldAlert className="h-10 w-10 text-neutral-500 mx-auto" />
            <h3 className="text-lg font-bold text-neutral-200">No Appliances Found</h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              No appliance tags are currently associated with your email and phone number. Ask your technician to update the contact details during registration.
            </p>
            <button
              onClick={handleLogout}
              className="bg-neutral-900 border border-neutral-800 text-neutral-300 font-semibold px-4 py-2 rounded-xl text-xs hover:bg-neutral-850"
            >
              Go Back
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Side: Appliances List */}
            <div className="lg:col-span-5 space-y-4">
              <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider px-1">Your Registered Appliances</h3>
              
              <div className="space-y-3">
                {appliances.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => setSelectedAppliance(app)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer ${
                      selectedAppliance?.id === app.id
                        ? 'border-sky-500 bg-sky-500/5 shadow-md shadow-sky-500/5'
                        : 'border-neutral-800 bg-neutral-900/40 hover:border-neutral-700'
                    }`}
                  >
                    <div className="space-y-1.5 truncate">
                      <h4 className="font-extrabold text-sm text-neutral-200 truncate">{app.name}</h4>
                      <div className="flex items-center gap-1.5 text-[10px] text-neutral-400">
                        <span className="bg-neutral-800 px-2 py-0.5 rounded-full font-bold">Category Match</span>
                        <span className="text-neutral-500 flex items-center gap-0.5">
                          <Calendar className="h-3 w-3" /> {new Date(app.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <QrCode className={`h-5 w-5 shrink-0 ${selectedAppliance?.id === app.id ? 'text-sky-400' : 'text-neutral-600'}`} />
                  </button>
                ))}
              </div>
            </div>

            {/* Right Side: Maintenance History Details */}
            <div className="lg:col-span-7 space-y-6">
              
              {selectedAppliance && (
                <>
                  {/* Selected Appliance Detail Card */}
                  <div className="glass p-6 rounded-2xl border border-neutral-800 space-y-3">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-400 uppercase bg-sky-500/10 px-2.5 py-1 rounded-full">
                      <Info className="h-3.5 w-3.5" /> Read-Only Maintenance History
                    </span>
                    <h2 className="text-xl md:text-2xl font-black text-white">{selectedAppliance.name}</h2>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      All maintenance logs are registered by certified mechanics after scanning the physical QR tag attached to the machine. You have view-only access.
                    </p>
                    <div className="text-[10px] font-mono text-neutral-500 select-all border-t border-neutral-900 pt-3">
                      Appliance UID: {selectedAppliance.id}
                    </div>
                  </div>

                  {/* History Timeline */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider px-1 flex items-center gap-2">
                      <History className="h-4 w-4 text-sky-400" />
                      Service Timeline logs
                    </h3>

                    {loadingLogs ? (
                      <div className="py-12 flex justify-center">
                        <Loader2 className="h-6 w-6 text-sky-400 animate-spin" />
                      </div>
                    ) : repairLogs.length === 0 ? (
                      <div className="glass p-8 rounded-2xl border border-neutral-800 text-center">
                        <FileText className="h-8 w-8 text-neutral-600 mx-auto mb-2" />
                        <p className="text-xs text-neutral-500">No maintenance events have been logged for this appliance.</p>
                      </div>
                    ) : (
                      <div className="relative border-l border-neutral-800 ml-4 pl-6 space-y-6">
                        {repairLogs.map((log: any) => (
                          <div key={log.id} className="relative group">
                            
                            {/* Dot */}
                            <div className="absolute -left-[31px] top-1.5 h-3.5 w-3.5 rounded-full bg-neutral-950 border-2 border-sky-400 shadow-md" />
                            
                            {/* Card */}
                            <div className="glass p-5 rounded-2xl border border-neutral-800/80 hover:border-neutral-700/85 transition-all space-y-2">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-bold text-neutral-300 flex items-center gap-1">
                                  <Wrench className="h-3.5 w-3.5 text-neutral-500" /> {log.mechanics?.name || 'Onboard Mechanic'}
                                </span>
                                <span className="text-neutral-500 flex items-center gap-1">
                                  <Calendar className="h-3 w-3" /> {new Date(log.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-xs md:text-sm text-neutral-300 leading-relaxed pt-1">
                                {log.description}
                              </p>
                              {log.parts_replaced && (
                                <div className="mt-2 text-xs flex items-center gap-1.5 bg-sky-500/5 border border-sky-500/10 text-sky-300 px-3 py-1.5 rounded-xl w-fit">
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                                  <span>Parts replaced: <strong className="text-white">{log.parts_replaced}</strong></span>
                                </div>
                              )}
                            </div>

                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

            </div>

          </div>
        )}

      </main>

    </div>
  );
}
