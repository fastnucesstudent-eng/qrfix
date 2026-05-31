'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/db';
import { 
  Building2, Wrench, FolderKanban, History, Plus, Trash2, 
  Search, ShieldAlert, LogOut, Loader2, RefreshCw, BarChart2,
  Phone, Mail, Calendar, UserCheck, Menu, X
} from 'lucide-react';

export default function CompanyDashboard() {
  const router = useRouter();
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string>('Company');
  const [activeTab, setActiveTab] = useState<'overview' | 'categories' | 'mechanics' | 'logs'>('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Data State
  const [categories, setCategories] = useState<any[]>([]);
  const [mechanics, setMechanics] = useState<any[]>([]);
  const [repairLogs, setRepairLogs] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Forms
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  const [mechName, setMechName] = useState('');
  const [mechEmail, setMechEmail] = useState('');
  const [mechPassword, setMechPassword] = useState('');
  const [addingMechanic, setAddingMechanic] = useState(false);
  const [mechError, setMechError] = useState('');

  // Live Search Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterMechanic, setFilterMechanic] = useState('all');

  // Verify auth session
  useEffect(() => {
    const storedCompanyId = sessionStorage.getItem('company_id');
    const storedCompanyName = sessionStorage.getItem('company_name');
    if (!storedCompanyId) {
      router.push('/company/login');
    } else {
      setCompanyId(storedCompanyId);
      if (storedCompanyName) setCompanyName(storedCompanyName);
    }
  }, [router]);

  // Load dashboard data
  const loadDashboardData = async (cid: string) => {
    setLoadingData(true);
    try {
      const [catsRes, mechsRes, logsRes] = await Promise.all([
        db.getCategoriesByCompany(cid),
        db.getMechanicsByCompany(cid),
        db.getRepairLogsForCompany(cid)
      ]);

      if (catsRes.data) setCategories(catsRes.data);
      if (mechsRes.data) setMechanics(mechsRes.data);
      if (logsRes.data) setRepairLogs(logsRes.data);
    } catch (e) {
      console.error('Failed to load dashboard data', e);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      loadDashboardData(companyId);
    }
  }, [companyId]);

  // CRUD Actions
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim() || !companyId) return;
    setAddingCategory(true);
    try {
      const { data, error } = await db.createCategory({
        company_id: companyId,
        name: newCategoryName.trim()
      });
      if (data) {
        setCategories([...categories, data]);
        setNewCategoryName('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingCategory(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category? Devices under this category will display no category.')) return;
    try {
      const { error } = await db.deleteCategory(id);
      if (!error) {
        setCategories(categories.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterMechanic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mechName || !mechEmail || !mechPassword || !companyId) {
      setMechError('Please enter name, email, and password.');
      return;
    }
    setMechError('');
    setAddingMechanic(true);

    try {
      // Check if email already registered as mechanic
      const { data: existingMech } = await db.getMechanicByEmail(mechEmail);
      if (existingMech) {
        setMechError('A mechanic is already registered with this email.');
        setAddingMechanic(false);
        return;
      }

      const { data, error } = await db.createMechanic({
        company_id: companyId,
        name: mechName,
        email: mechEmail.toLowerCase(),
        password: mechPassword // Plain for simple mock auth login
      });

      if (data) {
        setMechanics([...mechanics, data]);
        setMechName('');
        setMechEmail('');
        setMechPassword('');
        alert('Mechanic onboarded successfully!');
      }
    } catch (err) {
      setMechError('Failed to register mechanic.');
    } finally {
      setAddingMechanic(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('company_id');
    sessionStorage.removeItem('company_name');
    router.push('/');
  };

  // Filter repair logs live
  const filteredLogs = repairLogs.filter((log: any) => {
    const app = log.appliances || {};
    const mech = log.mechanics || {};
    
    // Live Search (matches appliance name, customer phone, customer email, mechanic name, or repair description)
    const matchesSearch = 
      (app.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.customer_email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.customer_phone || '').includes(searchQuery) ||
      (mech.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.parts_replaced || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = filterCategory === 'all' || app.category_id === filterCategory;
    const matchesMechanic = filterMechanic === 'all' || log.mechanic_id === filterMechanic;

    return matchesSearch && matchesCategory && matchesMechanic;
  });

  // Calculate stats
  const totalRepairs = repairLogs.length;
  const totalMechanics = mechanics.length;
  const totalCategories = categories.length;
  // Get unique registered appliances
  const uniqueAppIds = new Set(repairLogs.map(l => l.appliance_id));
  const totalAppliances = uniqueAppIds.size;

  if (!companyId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-neutral-950">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-screen bg-neutral-950">
      
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col justify-between w-64 bg-neutral-900 border-r border-neutral-800 p-6">
        <div className="space-y-8">
          <div className="flex items-center gap-2.5">
            <div className="bg-amber-500 text-neutral-950 p-2 rounded-xl">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-white truncate max-w-[150px]">{companyName}</h2>
              <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">Company Admin</span>
            </div>
          </div>

          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'overview'
                  ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/10'
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              <BarChart2 className="h-4.5 w-4.5" /> Overview
            </button>
            <button
              onClick={() => setActiveTab('categories')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'categories'
                  ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/10'
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              <FolderKanban className="h-4.5 w-4.5" /> Appliance Categories
            </button>
            <button
              onClick={() => setActiveTab('mechanics')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'mechanics'
                  ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/10'
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              <Wrench className="h-4.5 w-4.5" /> Mechanics Onboarding
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'logs'
                  ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/10'
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
              }`}
            >
              <History className="h-4.5 w-4.5" /> Repair History Logs
            </button>
          </nav>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 text-neutral-400 hover:text-rose-400 font-semibold text-sm px-4 py-3 rounded-xl hover:bg-rose-500/5 transition-all w-full text-left"
        >
          <LogOut className="h-4.5 w-4.5" /> Sign Out
        </button>
      </aside>

      {/* Header - Mobile */}
      <header className="md:hidden flex items-center justify-between bg-neutral-900 border-b border-neutral-800 px-4 py-3 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="bg-amber-500 text-neutral-950 p-1.5 rounded-lg">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <h2 className="font-extrabold text-sm text-white truncate max-w-[130px]">{companyName}</h2>
        </div>
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-neutral-400 hover:text-white focus:outline-none p-1"
        >
          {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </header>

      {/* Slide-over Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setIsMobileMenuOpen(false)} />
          <nav className="relative flex flex-col justify-between w-64 max-w-xs bg-neutral-900 h-full p-6 shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
                <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Menu Options</span>
                <button onClick={() => setIsMobileMenuOpen(false)} className="text-neutral-400">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1">
                {[
                  { id: 'overview', label: 'Overview', icon: BarChart2 },
                  { id: 'categories', label: 'Appliance Categories', icon: FolderKanban },
                  { id: 'mechanics', label: 'Mechanics Onboarding', icon: Wrench },
                  { id: 'logs', label: 'Repair History Logs', icon: History }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                      activeTab === item.id
                        ? 'bg-amber-500 text-neutral-950 font-bold'
                        : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-4.5 w-4.5" /> {item.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 text-neutral-400 hover:text-rose-400 font-semibold text-sm px-4 py-3 rounded-xl hover:bg-rose-500/5 transition-all w-full text-left"
            >
              <LogOut className="h-4.5 w-4.5" /> Sign Out
            </button>
          </nav>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
        
        {/* Sync / Refresh Button */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl md:text-3xl font-extrabold text-white capitalize">
              {activeTab === 'overview' && 'Dashboard Overview'}
              {activeTab === 'categories' && 'Manage Appliance Categories'}
              {activeTab === 'mechanics' && 'Onboard Mechanics'}
              {activeTab === 'logs' && 'Repair Logs Dashboard'}
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Admin console to monitor repairs, categorizations, and team performance.
            </p>
          </div>
          <button
            onClick={() => loadDashboardData(companyId)}
            className="flex items-center gap-1.5 bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-neutral-800 transition-all cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Sync Data
          </button>
        </div>

        {loadingData && (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <Loader2 className="h-8 w-8 text-amber-500 animate-spin mb-2" />
            <p className="text-xs text-neutral-500">Loading company records...</p>
          </div>
        )}

        {!loadingData && (
          <>
            {/* Overview / Statistics Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-8 animate-in fade-in duration-200">
                {/* Stats Cards Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { title: 'Total Mechanics', value: totalMechanics, icon: Wrench, color: 'text-emerald-400 bg-emerald-500/10' },
                    { title: 'Categories Defined', value: totalCategories, icon: FolderKanban, color: 'text-amber-400 bg-amber-500/10' },
                    { title: 'Active Appliances', value: totalAppliances, icon: Building2, color: 'text-sky-400 bg-sky-500/10' },
                    { title: 'Total Repairs Logs', value: totalRepairs, icon: History, color: 'text-purple-400 bg-purple-500/10' }
                  ].map((stat, i) => (
                    <div key={i} className="glass p-5 rounded-2xl border border-neutral-800/80 flex flex-col justify-between h-[120px]">
                      <span className="text-[10px] md:text-xs font-bold text-neutral-400 uppercase tracking-wider">{stat.title}</span>
                      <div className="flex items-end justify-between">
                        <span className="text-2xl md:text-3xl font-black text-white">{stat.value}</span>
                        <div className={`p-2.5 rounded-xl ${stat.color}`}>
                          <stat.icon className="h-5 w-5" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Main Graph / Overview Details */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Category Breakdown */}
                  <div className="glass p-6 rounded-2xl border border-neutral-800 lg:col-span-1">
                    <h3 className="text-sm font-bold text-neutral-200 uppercase tracking-wider mb-4">Categories</h3>
                    {categories.length === 0 ? (
                      <p className="text-xs text-neutral-500 py-6 text-center">No categories registered.</p>
                    ) : (
                      <div className="space-y-3.5">
                        {categories.map((c) => {
                          const count = repairLogs.filter(l => l.appliances?.category_id === c.id).length;
                          return (
                            <div key={c.id} className="flex justify-between items-center bg-neutral-950 px-4 py-2.5 rounded-xl border border-neutral-900">
                              <span className="text-xs font-bold text-neutral-300">{c.name}</span>
                              <span className="text-xs font-semibold px-2 py-0.5 bg-neutral-800 text-neutral-400 rounded-full">
                                {count} repairs
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Recent Repairs Feed */}
                  <div className="glass p-6 rounded-2xl border border-neutral-800 lg:col-span-2 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-neutral-200 uppercase tracking-wider">Recent Activity (Last 30 Days)</h3>
                      <button onClick={() => setActiveTab('logs')} className="text-xs font-semibold text-amber-500 hover:underline">
                        View All
                      </button>
                    </div>
                    
                    {repairLogs.length === 0 ? (
                      <p className="text-xs text-neutral-500 py-12 text-center">No repair activities logged yet.</p>
                    ) : (
                      <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1">
                        {repairLogs.slice(0, 5).map((log: any) => (
                          <div key={log.id} className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 text-xs space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="font-extrabold text-neutral-200 text-sm">{(log.appliances || {}).name || 'Appliance'}</span>
                              <span className="text-neutral-500 flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> {new Date(log.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-neutral-400 border-t border-neutral-900 pt-2">
                              <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> {log.appliances?.customer_email}</span>
                              <span className="flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5" /> {log.mechanics?.name || 'Unknown Mechanic'}</span>
                            </div>
                            <p className="text-neutral-300 leading-relaxed pt-1">
                              <strong>Repair Description:</strong> {log.description}
                            </p>
                            {log.parts_replaced && (
                              <p className="text-amber-400 bg-amber-500/5 border border-amber-500/10 px-2 py-1.5 rounded-lg">
                                <strong>Parts Replaced:</strong> {log.parts_replaced}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              </div>
            )}

            {/* Categories Management Tab */}
            {activeTab === 'categories' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
                {/* Form */}
                <div className="glass p-6 rounded-2xl border border-neutral-800 h-fit">
                  <h3 className="text-lg font-bold text-neutral-200 mb-4">Add Category</h3>
                  <form onSubmit={handleAddCategory} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                        Category Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Washing Machine"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-850 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingCategory}
                      className="w-full bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold py-2.5 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5"
                    >
                      {addingCategory ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Create Category
                    </button>
                  </form>
                </div>

                {/* List */}
                <div className="glass p-6 rounded-2xl border border-neutral-800 lg:col-span-2 space-y-4">
                  <h3 className="text-lg font-bold text-neutral-200">Category Tags defined</h3>
                  {categories.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-12 text-center">No categories defined yet. Add some on the left.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {categories.map((c) => (
                        <div key={c.id} className="flex justify-between items-center bg-neutral-950 p-4 rounded-xl border border-neutral-900">
                          <span className="font-bold text-neutral-200 text-sm">{c.name}</span>
                          <button
                            onClick={() => handleDeleteCategory(c.id)}
                            className="text-neutral-500 hover:text-rose-400 p-1.5 hover:bg-rose-500/5 rounded-lg transition-all cursor-pointer"
                            title="Delete Category"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mechanics Onboarding Tab */}
            {activeTab === 'mechanics' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
                {/* Registration Form */}
                <div className="glass p-6 rounded-2xl border border-neutral-800 h-fit">
                  <h3 className="text-lg font-bold text-neutral-200 mb-4">Register Mechanic</h3>
                  <form onSubmit={handleRegisterMechanic} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                        Mechanic Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Malik Subhan"
                        value={mechName}
                        onChange={(e) => setMechName(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-850 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. malik@mechanic.com"
                        value={mechEmail}
                        onChange={(e) => setMechEmail(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-850 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
                        Password (For Portal Access)
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="••••••••"
                        value={mechPassword}
                        onChange={(e) => setMechPassword(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-850 focus:border-amber-500 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-neutral-200 placeholder-neutral-600 transition-colors"
                      />
                    </div>
                    
                    {mechError && <p className="text-xs text-rose-400 font-semibold">{mechError}</p>}

                    <button
                      type="submit"
                      disabled={addingMechanic}
                      className="w-full bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold py-2.5 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5"
                    >
                      {addingMechanic ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Onboard Mechanic
                    </button>
                  </form>
                </div>

                {/* Mechanics List */}
                <div className="glass p-6 rounded-2xl border border-neutral-800 lg:col-span-2 space-y-4">
                  <h3 className="text-lg font-bold text-neutral-200">Active Repair Team</h3>
                  {mechanics.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-12 text-center">No mechanics onboarded yet. Register them on the left.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {mechanics.map((m) => (
                        <div key={m.id} className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 flex items-center gap-3">
                          <div className="bg-emerald-500/10 text-emerald-400 p-2.5 rounded-xl">
                            <UserCheck className="h-5 w-5" />
                          </div>
                          <div className="truncate">
                            <h4 className="font-extrabold text-sm text-neutral-200">{m.name}</h4>
                            <p className="text-xs text-neutral-400 truncate">{m.email}</p>
                            <span className="text-[9px] text-neutral-500">ID: {m.id.slice(0, 8)}...</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* History Logs Tab */}
            {activeTab === 'logs' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Search Bar / Filters */}
                <div className="glass p-4 rounded-2xl border border-neutral-800 flex flex-col md:flex-row gap-4 items-center justify-between">
                  <div className="relative w-full md:max-w-md">
                    <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-neutral-500" />
                    <input
                      type="text"
                      placeholder="Live search by appliance, customer email/phone, description, mechanic..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-xs md:text-sm text-neutral-200 placeholder-neutral-500 transition-colors"
                    />
                  </div>

                  <div className="flex gap-3 w-full md:w-auto">
                    {/* Category Filter */}
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="bg-neutral-950 border border-neutral-800 focus:border-amber-500 text-xs rounded-xl px-3 py-2 text-neutral-300 focus:outline-none"
                    >
                      <option value="all">All Categories</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>

                    {/* Mechanic Filter */}
                    <select
                      value={filterMechanic}
                      onChange={(e) => setFilterMechanic(e.target.value)}
                      className="bg-neutral-950 border border-neutral-800 focus:border-amber-500 text-xs rounded-xl px-3 py-2 text-neutral-300 focus:outline-none"
                    >
                      <option value="all">All Mechanics</option>
                      {mechanics.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Results Feed */}
                {filteredLogs.length === 0 ? (
                  <div className="glass p-12 rounded-2xl border border-neutral-800 text-center">
                    <ShieldAlert className="h-8 w-8 text-neutral-500 mx-auto mb-2" />
                    <p className="text-xs text-neutral-400">No repair logs found matching your filters.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredLogs.map((log: any) => (
                      <div key={log.id} className="glass p-6 rounded-2xl border border-neutral-800 flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="bg-amber-500/15 text-amber-500 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                              {log.category_name}
                            </span>
                            <h4 className="text-base font-extrabold text-white">{(log.appliances || {}).name || 'Appliance'}</h4>
                          </div>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400">
                            <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {log.appliances?.customer_email}</span>
                            <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {log.appliances?.customer_phone}</span>
                            <span className="flex items-center gap-1"><Wrench className="h-3.5 w-3.5 text-emerald-400" /> {log.mechanics?.name || 'Unknown Mechanic'}</span>
                          </div>

                          <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-900 text-xs mt-3">
                            <p className="text-neutral-300 font-medium">
                              <strong>Repair Work Logged:</strong> {log.description}
                            </p>
                            {log.parts_replaced && (
                              <p className="text-amber-400 mt-2 font-semibold bg-amber-500/5 border border-amber-500/10 px-2 py-1.5 rounded-lg w-fit">
                                <strong>Parts Changed/Replaced:</strong> {log.parts_replaced}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-neutral-500 text-xs shrink-0 flex md:flex-col items-center md:items-end justify-between">
                          <span className="flex items-center gap-1 bg-neutral-900 px-3 py-1.5 rounded-lg border border-neutral-800 text-[11px]">
                            <Calendar className="h-3.5 w-3.5 text-amber-500" /> {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

      </main>

    </div>
  );
}
