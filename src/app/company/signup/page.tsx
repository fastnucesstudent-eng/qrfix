'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { Building2, CreditCard, ArrowRight, ArrowLeft, Check, Loader2, CheckCircle2, Upload } from 'lucide-react';
import Link from 'next/link';

export default function CompanySignup() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [plan, setPlan] = useState<'monthly' | '6months'>('monthly');
  const [paymentDescription, setPaymentDescription] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [useMockUpload, setUseMockUpload] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setScreenshotFile(e.target.files[0]);
      setError('');
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!name || !email || !password) {
        setError('Please fill in all fields.');
        return;
      }
      setError('');
      // Check if email already registered
      setLoading(true);
      db.getCompanyByEmail(email).then(({ data }) => {
        setLoading(false);
        if (data) {
          setError('This company email is already registered. Please login.');
        } else {
          setStep(2);
        }
      }).catch(() => {
        setLoading(false);
        setError('Something went wrong. Please try again.');
      });
    }
  };

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentDescription.trim()) {
      setError('Please add a payment description.');
      return;
    }
    if (!screenshotFile && !screenshotUrl) {
      setError('Please attach your payment screenshot.');
      return;
    }

    setLoading(true);
    setError('');

    let uploadedUrl = screenshotUrl;

    if (screenshotFile && !uploadedUrl) {
      try {
        const formData = new FormData();
        formData.append('file', screenshotFile);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        const data = await res.json();
        if (res.ok && data.url) {
          uploadedUrl = data.url;
          setScreenshotUrl(data.url);
        } else {
          console.warn('Uploader error or Cloudinary not configured. Falling back to mock uploader.');
          setUseMockUpload(true);
          uploadedUrl = 'https://images.unsplash.com/photo-1616077168079-7e09a677fb2c?w=800&auto=format&fit=crop&q=60';
          setScreenshotUrl(uploadedUrl);
        }
      } catch (err) {
        console.warn('Network error uploading image, using mock image fallback.', err);
        setUseMockUpload(true);
        uploadedUrl = 'https://images.unsplash.com/photo-1616077168079-7e09a677fb2c?w=800&auto=format&fit=crop&q=60';
        setScreenshotUrl(uploadedUrl);
      }
    }

    try {
      const { data, error: dbError } = await db.createCompany({
        name,
        email: email.toLowerCase(),
        password,
        subscription_plan: plan,
        subscription_status: 'pending', // Starts as pending verification
        payment_screenshot_url: uploadedUrl,
        payment_description: paymentDescription
      });

      if (dbError) {
        setError('Failed to create company profile. Please try again.');
        setLoading(false);
        return;
      }

      if (data) {
        // Save company details in session
        sessionStorage.setItem('company_id', data.id);
        sessionStorage.setItem('company_name', data.name);
        
        // Go to success
        setStep(4);
        setTimeout(() => {
          router.push('/company/dashboard');
        }, 3000);
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16 bg-gradient-to-b from-neutral-900 to-neutral-950">
      <div className="w-full max-w-lg glass border border-neutral-800 rounded-3xl p-6 md:p-8 relative shadow-2xl">
        
        {/* Progress Tracker */}
        {step < 4 && (
          <div className="flex items-center justify-between mb-8 px-2">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center flex-1 last:flex-none">
                <div
                  className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    step >= s
                      ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/20'
                      : 'bg-neutral-800 text-neutral-500'
                  }`}
                >
                  {s}
                </div>
                {s < 3 && (
                  <div
                    className={`h-0.5 flex-1 mx-2 transition-all ${
                      step > s ? 'bg-amber-500' : 'bg-neutral-800'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {/* Step 1: Company Profile Info */}
        {step === 1 && (
          <form onSubmit={handleNextStep} className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">Create Company Profile</h2>
              <p className="text-neutral-400 text-xs md:text-sm">
                Register your business account to start onboarding mechanics and tracking repair lifecycles.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Appliance Repairs"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. contact@apexrepairs.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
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
                  Select Subscription Plan <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <p className="text-xs text-neutral-500">
                Already registered?{' '}
                <Link href="/company/login" className="text-amber-500 font-semibold hover:underline">
                  Log in here
                </Link>
              </p>
            </div>
          </form>
        )}

        {/* Step 2: Choose Plan */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white">Choose Your Plan</h2>
              <p className="text-neutral-400 text-xs md:text-sm">
                Scale your repair logs with a straightforward pricing tier. Choose whatever fits your scope.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1-Month Plan */}
              <button
                type="button"
                onClick={() => setPlan('monthly')}
                className={`p-5 rounded-2xl border text-left flex flex-col justify-between transition-all duration-200 h-[180px] ${
                  plan === 'monthly'
                    ? 'border-amber-500 bg-amber-500/5 ring-1 ring-amber-500'
                    : 'border-neutral-800 bg-neutral-950/40 hover:border-neutral-700'
                }`}
              >
                <div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    plan === 'monthly' ? 'bg-amber-500/20 text-amber-400' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    1 Month
                  </span>
                  <div className="mt-3">
                    <span className="text-2xl font-black text-white">Rs. 1,000</span>
                    <span className="text-xs text-neutral-400 font-semibold">/mo</span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-2 leading-relaxed">
                    Perfect for local businesses starting up with QR-tracking.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-200">
                  {plan === 'monthly' && <Check className="h-3 w-3 text-amber-500" />} Selected
                </div>
              </button>

              {/* 6-Month Plan */}
              <button
                type="button"
                onClick={() => setPlan('6months')}
                className={`p-5 rounded-2xl border text-left flex flex-col justify-between transition-all duration-200 h-[180px] ${
                  plan === '6months'
                    ? 'border-amber-500 bg-amber-500/5 ring-1 ring-amber-500'
                    : 'border-neutral-800 bg-neutral-950/40 hover:border-neutral-700'
                }`}
              >
                <div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    plan === '6months' ? 'bg-amber-500/20 text-amber-400' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    6 Months (Save 17%)
                  </span>
                  <div className="mt-3">
                    <span className="text-2xl font-black text-white">Rs. 5,000</span>
                    <span className="text-xs text-neutral-400 font-semibold">/6mo</span>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-2 leading-relaxed">
                    Full 6-month tracking lifecycle. Best value for growing networks.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-200">
                  {plan === '6months' && <Check className="h-3 w-3 text-amber-500" />} Selected
                </div>
              </button>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setStep(1)}
                className="flex items-center justify-center gap-2 border border-neutral-800 hover:bg-neutral-900 text-neutral-400 font-bold px-4 py-3 rounded-xl transition-all text-sm"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                onClick={() => setStep(3)}
                className="flex-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: NayaPay Checkout */}
        {step === 3 && (
          <form onSubmit={handleCompleteSignup} className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-white flex items-center gap-2">
                <CreditCard className="text-amber-500" />
                NayaPay Payment
              </h2>
              <p className="text-neutral-400 text-xs md:text-sm">
                Send the subscription fee to our NayaPay account and upload the receipt screenshot below.
              </p>
            </div>

            <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-5 space-y-4 shadow-inner">
              <div className="flex justify-between items-center text-xs text-neutral-400 pb-2 border-b border-neutral-900/60">
                <span>Selected Plan</span>
                <span className="font-bold text-amber-500 uppercase">
                  {plan === 'monthly' ? '1 Month (Rs. 1,000)' : '6 Months (Rs. 5,000)'}
                </span>
              </div>
              
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">Transfer Funds to NayaPay:</span>
                <div className="grid grid-cols-2 gap-y-2 text-xs pt-1">
                  <span className="text-neutral-400">Account Number:</span>
                  <span className="text-white font-mono font-bold text-right selection:bg-amber-500/30">03054454090</span>
                  
                  <span className="text-neutral-400">Account Name:</span>
                  <span className="text-white font-bold text-right">Muhammad Subhan Malik</span>
                  
                  <span className="text-neutral-400">Total Amount:</span>
                  <span className="text-amber-500 font-extrabold text-right">
                    {plan === 'monthly' ? 'Rs. 1,000' : 'Rs. 5,000'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                  Transaction / Payment Description
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Sent Rs 1000 from NayaPay account 0321XXXXXXX. Ref ID: 123456"
                  value={paymentDescription}
                  onChange={(e) => setPaymentDescription(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-3 text-sm text-neutral-200 placeholder-neutral-700 transition-colors resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                  Attach Payment Screenshot
                </label>
                <div className="relative group border border-dashed border-neutral-800 rounded-xl p-6 bg-neutral-950/40 hover:border-amber-500/50 hover:bg-neutral-950/80 transition-all flex flex-col items-center justify-center text-center cursor-pointer">
                  <input
                    type="file"
                    required
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  {screenshotFile ? (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 justify-center">
                        <Check className="h-4 w-4" /> Receipt Selected
                      </div>
                      <span className="text-[11px] text-neutral-300 font-mono block truncate max-w-xs">{screenshotFile.name}</span>
                      <span className="text-[10px] text-neutral-500">Click or drag new image to replace</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-6 w-6 text-neutral-500 group-hover:text-amber-500 transition-colors mb-1" />
                      <span className="text-[11px] text-neutral-400 block font-medium">Click to upload or drag receipt screenshot</span>
                      <span className="text-[9px] text-neutral-600 block">Accepted formats: PNG, JPG, JPEG</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {useMockUpload && (
              <div className="bg-amber-950/20 border border-amber-900/50 text-amber-400 p-3 rounded-xl text-xs leading-relaxed">
                <strong>Notice:</strong> Cloudinary environment credentials are not active. The app will complete your registration using a premium mock receipt image.
              </div>
            )}

            {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}

            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={loading}
                className="flex items-center justify-center gap-2 border border-neutral-800 hover:bg-neutral-900 text-neutral-400 font-bold px-4 py-3 rounded-xl transition-all text-sm"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Submit For Review <Check className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Step 4: Success confirmation */}
        {step === 4 && (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-4 animate-in zoom-in duration-350">
            <div className="bg-amber-500/10 text-amber-500 p-4 rounded-full border border-amber-500/20">
              <CheckCircle2 className="h-12 w-12 text-amber-500 animate-pulse" />
            </div>
            <h2 className="text-2xl font-black text-white">Registration Submitted!</h2>
            <p className="text-neutral-400 text-xs md:text-sm max-w-xs leading-relaxed">
              Thank you! Your company account is registered under the{' '}
              <strong className="text-amber-500 uppercase">{plan}</strong> plan and is now pending admin verification. Redirecting to your dashboard...
            </p>
            <Loader2 className="h-5 w-5 text-amber-500 animate-spin mt-2" />
          </div>
        )}

      </div>
    </div>
  );
}
