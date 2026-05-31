'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { 
  Wrench, QrCode, Scan, PlusCircle, LogOut, Loader2,
  Printer, CheckCircle2, ChevronRight, AlertCircle, Camera
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function MechanicDashboard() {
  const router = useRouter();
  const [mechanicId, setMechanicId] = useState<string | null>(null);
  const [mechanicName, setMechanicName] = useState('Mechanic');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'register' | 'scan'>('register');

  // Form Fields for Registering Appliance
  const [applianceName, setApplianceName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  // Data lists
  const [categories, setCategories] = useState<any[]>([]);
  const [loadingCats, setLoadingCats] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registerError, setRegisterError] = useState('');

  // QR Code result
  const [createdAppliance, setCreatedAppliance] = useState<any | null>(null);
  const [qrValue, setQrValue] = useState('');

  // Scanning State
  const [manualId, setManualId] = useState('');
  const [manualError, setManualError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const scannerRef = useRef<any>(null);

  // Authenticate mechanic
  useEffect(() => {
    const storedMechId = sessionStorage.getItem('mechanic_id');
    const storedMechName = sessionStorage.getItem('mechanic_name');
    const storedCompanyId = sessionStorage.getItem('mechanic_company_id');

    if (!storedMechId) {
      router.push('/mechanic/login');
    } else {
      setMechanicId(storedMechId);
      if (storedMechName) setMechanicName(storedMechName);
      if (storedCompanyId) {
        setCompanyId(storedCompanyId);
        // Load categories for this company
        setLoadingCats(true);
        db.getCategoriesByCompany(storedCompanyId).then(({ data }) => {
          if (data) setCategories(data);
          setLoadingCats(false);
        });
      }
    }
  }, [router]);

  // Clean up scanner on unmount or tab change
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [activeTab]);

  const handleRegisterAppliance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applianceName || !customerEmail || !customerPhone || !companyId) {
      setRegisterError('Please fill in all required fields.');
      return;
    }
    setRegisterError('');
    setRegistering(true);

    try {
      const { data, error } = await db.createAppliance({
        company_id: companyId,
        category_id: selectedCategory || null as any,
        name: applianceName,
        customer_email: customerEmail.toLowerCase(),
        customer_phone: customerPhone.trim()
      });

      if (error) {
        setRegisterError('Failed to register appliance. Please try again.');
        setRegistering(false);
        return;
      }

      if (data) {
        setCreatedAppliance(data);
        // Point QR code to scan URL
        const scanUrl = `${window.location.origin}/scan/${data.id}`;
        setQrValue(scanUrl);
        // Reset form
        setApplianceName('');
        setCustomerEmail('');
        setCustomerPhone('');
        setSelectedCategory('');
      }
    } catch (err) {
      setRegisterError('An unexpected error occurred.');
    } finally {
      setRegistering(false);
    }
  };

  const startScanner = async () => {
    setScannerError('');
    setIsScanning(true);
    
    try {
      // Dynamic import to prevent SSR issues with DOM APIs
      const { Html5Qrcode } = await import('html5-qrcode');
      
      // Delay slightly to ensure DOM element is ready
      setTimeout(async () => {
        try {
          const html5Qrcode = new Html5Qrcode('qr-reader-element');
          scannerRef.current = html5Qrcode;

          await html5Qrcode.start(
            { facingMode: 'environment' }, // Rear camera
            {
              fps: 10,
              qrbox: { width: 250, height: 250 }
            },
            (decodedText) => {
              // Successfully scanned QR code
              stopScanner();
              // Parse URL or redirect
              if (decodedText.includes('/scan/')) {
                const parts = decodedText.split('/scan/');
                const uuid = parts[parts.length - 1];
                router.push(`/scan/${uuid}`);
              } else {
                setScannerError('Invalid QR code format. Must be a service sticker.');
              }
            },
            (errorMessage) => {
              // Verbose error, ignore to avoid clogging log
            }
          );
        } catch (err: any) {
          console.error(err);
          setScannerError('Failed to access camera. Check device permissions or enter ID manually.');
          setIsScanning(false);
        }
      }, 300);
    } catch (e) {
      setScannerError('Failed to load scanner module.');
      setIsScanning(false);
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.stop().then(() => {
          scannerRef.current = null;
        }).catch((e: any) => console.error('Error stopping scanner:', e));
      } catch (e) {
        // Already stopped or destroyed
      }
    }
    setIsScanning(false);
  };

  const handleManualRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    
    setManualError('');
    // Simple UUID validation
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(manualId.trim())) {
      setManualError('Please enter a valid UUID format (e.g. xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).');
      return;
    }

    // Verify if appliance exists
    db.getAppliance(manualId.trim()).then(({ data }) => {
      if (data) {
        router.push(`/scan/${manualId.trim()}`);
      } else {
        setManualError('No appliance found with this ID.');
      }
    }).catch(() => {
      setManualError('Verification failed.');
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleLogout = () => {
    stopScanner();
    sessionStorage.clear();
    router.push('/');
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-neutral-950">
      
      {/* Header */}
      <header className="bg-neutral-900 border-b border-neutral-850 px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-500 text-neutral-950 p-2 rounded-xl">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-sm text-white">Mechanic Panel</h2>
            <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Logged in: {mechanicName}</span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-neutral-400 hover:text-rose-400 font-semibold text-xs bg-neutral-950 border border-neutral-850 px-3 py-2 rounded-xl transition-all cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </header>

      {/* Tabs Menu */}
      <div className="bg-neutral-900/40 border-b border-neutral-850 p-2 flex justify-center gap-2">
        <button
          onClick={() => setActiveTab('register')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'register'
              ? 'bg-emerald-500 text-neutral-950 shadow-md shadow-emerald-500/10'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
          }`}
        >
          <PlusCircle className="h-4.5 w-4.5" /> Register Appliance
        </button>
        <button
          onClick={() => setActiveTab('scan')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all cursor-pointer ${
            activeTab === 'scan'
              ? 'bg-emerald-500 text-neutral-950 shadow-md shadow-emerald-500/10'
              : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900'
          }`}
        >
          <Scan className="h-4.5 w-4.5" /> Scan QR Code
        </button>
      </div>

      {/* Main Body */}
      <main className="flex-1 p-4 md:p-8 max-w-4xl mx-auto w-full">
        
        {/* Register Tab */}
        {activeTab === 'register' && (
          <div className="space-y-6 print:space-y-0 animate-in fade-in duration-200">
            
            {/* Split layout: Form left, printable code right */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              
              {/* Registration Form */}
              <div className="glass p-6 rounded-2xl border border-neutral-800 space-y-4 print:hidden">
                <h3 className="text-lg font-bold text-neutral-200">New Appliance Tagging</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Enter details to register an appliance and create its unique scan profile. Stick the generated QR label onto the machine.
                </p>

                <form onSubmit={handleRegisterAppliance} className="space-y-4 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                      Appliance Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Samsung Inverter Fridge 450L"
                      value={applianceName}
                      onChange={(e) => setApplianceName(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                      Appliance Category
                    </label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-300 transition-colors"
                      disabled={loadingCats}
                    >
                      <option value="">-- Select Category --</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="border-t border-neutral-900 pt-3 space-y-3">
                    <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">Customer Contact (for history access)</span>
                    
                    <div>
                      <input
                        type="email"
                        required
                        placeholder="Customer Email Address"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-650 transition-colors"
                      />
                    </div>
                    <div>
                      <input
                        type="tel"
                        required
                        placeholder="Customer Phone Number"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-650 transition-colors"
                      />
                    </div>
                  </div>

                  {registerError && <p className="text-xs text-rose-400 font-semibold">{registerError}</p>}

                  <button
                    type="submit"
                    disabled={registering}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold py-3 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {registering ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Registering...
                      </>
                    ) : (
                      <>
                        <QrCode className="h-4 w-4" /> Generate QR Code Profile
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* QR Label Display Card */}
              <div className="flex flex-col items-center">
                {createdAppliance ? (
                  <div className="w-full space-y-6 print:w-auto">
                    
                    {/* The Printable QR Sticker Box */}
                    <div id="printable-qr-sticker" className="w-full max-w-[280px] bg-white text-black p-6 rounded-2xl shadow-xl flex flex-col items-center justify-center text-center border-4 border-emerald-500 mx-auto print:shadow-none print:border-black print:rounded-none">
                      <div className="flex items-center gap-1.5 mb-3">
                        <span className="font-black text-sm tracking-tight text-neutral-900">SUBHAN<span className="text-emerald-600 font-semibold">FIX</span></span>
                        <span className="text-[8px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full font-bold">QR STICKER</span>
                      </div>
                      
                      <div className="p-2.5 bg-neutral-50 rounded-xl border border-neutral-200">
                        <QRCodeSVG value={qrValue} size={150} level="H" />
                      </div>

                      <h4 className="font-extrabold text-sm text-neutral-900 mt-4 line-clamp-1">{createdAppliance.name}</h4>
                      <p className="text-[8px] text-neutral-500 font-bold mt-1 tracking-wider uppercase">Scan for repair logs history</p>
                      <span className="text-[7px] text-neutral-400 font-mono mt-1 select-all">{createdAppliance.id}</span>
                    </div>

                    <div className="space-y-3 print:hidden">
                      <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 p-4 rounded-xl text-xs flex gap-2.5 items-start">
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="block font-bold">Appliance Registered Successfully!</strong>
                          <span>Sticker code generated. Click print below to feed only the label to your printer.</span>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={handlePrint}
                          className="flex-1 bg-neutral-900 hover:bg-neutral-850 text-white font-bold py-2.5 rounded-xl border border-neutral-800 transition-all text-xs flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Printer className="h-4 w-4" /> Print Label
                        </button>
                        <button
                          onClick={() => setCreatedAppliance(null)}
                          className="bg-neutral-800 hover:bg-neutral-750 text-neutral-300 font-semibold py-2.5 px-4 rounded-xl transition-all text-xs cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>

                      {/* Print Styles helper block */}
                      <style jsx global>{`
                        @media print {
                          body * {
                            visibility: hidden;
                          }
                          #printable-qr-sticker, #printable-qr-sticker * {
                            visibility: visible;
                          }
                          #printable-qr-sticker {
                            position: fixed;
                            left: 50%;
                            top: 50%;
                            transform: translate(-50%, -50%);
                            width: 280px;
                            border: 2px solid black;
                            background: white;
                          }
                        }
                      `}</style>
                    </div>
                  </div>
                ) : (
                  <div className="glass p-10 rounded-2xl border border-neutral-800 text-center flex flex-col items-center justify-center w-full aspect-square max-w-[320px] print:hidden">
                    <QrCode className="h-12 w-12 text-neutral-600 mb-3 animate-pulse" />
                    <h4 className="text-sm font-bold text-neutral-300">Sticker Preview</h4>
                    <p className="text-xs text-neutral-500 mt-2 max-w-[200px] leading-relaxed">
                      Register an appliance to preview and print its physical tracking code.
                    </p>
                  </div>
                )}
              </div>

            </div>

          </div>
        )}

        {/* Scan Tab */}
        {activeTab === 'scan' && (
          <div className="glass p-6 rounded-2xl border border-neutral-800 space-y-6 animate-in fade-in duration-200">
            
            <div className="text-center max-w-sm mx-auto space-y-2">
              <h3 className="text-lg font-bold text-neutral-200">Scan Appliance Sticker</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Scan the QR code sticker affixed to the appliance using your device camera to retrieve its service page.
              </p>
            </div>

            {/* Video Scanner Box */}
            <div className="flex flex-col items-center justify-center gap-4">
              
              {isScanning ? (
                <div className="relative w-full max-w-[320px] aspect-square bg-black border-2 border-emerald-500 rounded-2xl overflow-hidden shadow-2xl">
                  {/* Canvas container for html5-qrcode */}
                  <div id="qr-reader-element" className="w-full h-full overflow-hidden" />
                  
                  {/* Scanning HUD outline */}
                  <div className="absolute inset-8 border border-dashed border-emerald-400 pointer-events-none rounded-xl animate-pulse flex items-center justify-center">
                    <span className="text-[10px] text-emerald-400 font-mono tracking-widest uppercase bg-neutral-950/70 px-2 py-1 rounded">ALIGN QR CODE</span>
                  </div>

                  <button
                    onClick={stopScanner}
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-lg transition-colors cursor-pointer"
                  >
                    Stop Camera
                  </button>
                </div>
              ) : (
                <button
                  onClick={startScanner}
                  className="w-full max-w-[320px] aspect-square bg-neutral-950 border border-dashed border-neutral-800 hover:border-emerald-500/50 hover:bg-emerald-500/5 rounded-2xl flex flex-col items-center justify-center text-center p-6 gap-3 group transition-all cursor-pointer"
                >
                  <div className="bg-emerald-500/10 text-emerald-400 p-4 rounded-full border border-emerald-500/20 group-hover:scale-110 transition-transform">
                    <Camera className="h-8 w-8" />
                  </div>
                  <h4 className="text-sm font-bold text-neutral-300">Launch Scanner</h4>
                  <p className="text-xs text-neutral-500 max-w-[200px] leading-relaxed">
                    Tap to trigger rear camera permission on your phone.
                  </p>
                </button>
              )}

              {scannerError && (
                <p className="text-xs text-rose-400 font-semibold max-w-sm text-center flex items-center gap-1">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {scannerError}
                </p>
              )}
            </div>

            {/* Manual input fallback */}
            <div className="border-t border-neutral-900 pt-6">
              <form onSubmit={handleManualRedirect} className="max-w-sm mx-auto space-y-3">
                <div className="text-center">
                  <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">Or Manually Enter Appliance ID</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Enter 36-char Appliance UUID"
                    value={manualId}
                    onChange={(e) => setManualId(e.target.value)}
                    className="flex-1 bg-neutral-950 border border-neutral-800 focus:border-emerald-500 focus:outline-none rounded-xl px-4 py-2 text-xs text-neutral-200 placeholder-neutral-600 transition-colors"
                  />
                  <button
                    type="submit"
                    className="bg-neutral-800 hover:bg-neutral-750 border border-neutral-800 text-neutral-200 px-3.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Verify <ChevronRight className="h-4 w-4 inline" />
                  </button>
                </div>
                {manualError && (
                  <p className="text-xs text-rose-400 font-semibold text-center">{manualError}</p>
                )}
              </form>
            </div>

          </div>
        )}

      </main>

    </div>
  );
}
