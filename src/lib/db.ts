import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Initialize Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
// SQL Schema for user to copy-paste
export const SQL_SCHEMA = `-- 1. COMPANIES TABLE
CREATE TABLE IF NOT EXISTS companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    subscription_plan VARCHAR(50) CHECK (subscription_plan IN ('monthly', 'yearly', '6months')),
    subscription_status VARCHAR(50) DEFAULT 'pending',
    payment_screenshot_url TEXT,
    payment_description TEXT
);

-- 2. MECHANICS TABLE
CREATE TABLE IF NOT EXISTS mechanics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. APPLIANCES TABLE
CREATE TABLE IF NOT EXISTS appliances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. REPAIR_LOGS TABLE
CREATE TABLE IF NOT EXISTS repair_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appliance_id UUID REFERENCES appliances(id) ON DELETE CASCADE,
    mechanic_id UUID REFERENCES mechanics(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    parts_replaced TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);`;

// Helper to determine if we should use local storage fallback
const isBrowser = typeof window !== 'undefined';

// In-Memory fallback for SSR/server-side execution
let serverMemoryDb: any = {
  companies: [],
  mechanics: [],
  categories: [],
  appliances: [],
  repair_logs: []
};

// Safe wrapper to fetch local storage data
const getLocalData = (key: string): any[] => {
  if (!isBrowser) return serverMemoryDb[key] || [];
  try {
    const data = localStorage.getItem(`appliance_repair_${key}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

// Safe wrapper to save local storage data
const setLocalData = (key: string, data: any[]) => {
  if (!isBrowser) {
    serverMemoryDb[key] = data;
    return;
  }
  try {
    localStorage.setItem(`appliance_repair_${key}`, JSON.stringify(data));
    // Trigger storage event so tabs/components stay in sync
    window.dispatchEvent(new Event('storage'));
  } catch (e) {
    console.error('Failed to write to localStorage', e);
  }
};

// State flag to track if Supabase is active or failed
let useLocalFallback = false;
let checkAttempted = false;

// Check database accessibility
export const checkDbConnection = async (): Promise<boolean> => {
  if (!supabaseUrl || !supabaseAnonKey) {
    useLocalFallback = true;
    return false;
  }
  if (checkAttempted) return !useLocalFallback;
  try {
    // Try querying the companies table to see if it exists
    const { error } = await supabase.from('companies').select('id').limit(1);
    checkAttempted = true;
    if (error) {
      console.error('Supabase connection/query error detail:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      });
      if (error.code === '42P01' || error.message.includes('relation "companies" does not exist')) {
        console.warn('Supabase tables not found. Falling back to local storage.');
      }
      useLocalFallback = true;
      return false;
    }
    useLocalFallback = false;
    return true;
  } catch (e) {
    console.error('Unexpected error checking Supabase connection:', e);
    checkAttempted = true;
    useLocalFallback = true;
    return false;
  }
};

// Force fallback trigger (e.g. for testing or banner notice)
export const isUsingLocalFallback = () => {
  if (!checkAttempted && isBrowser) {
    // Check synchronously or set default
    return useLocalFallback;
  }
  return useLocalFallback;
};

// DB CRUD Interface
export const db = {
  // --- COMPANIES ---
  async getCompany(id: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      return { data: list.find(c => c.id === id) || null, error: null };
    }
    return supabase.from('companies').select('*').eq('id', id).single();
  },

  async getCompanyByEmail(email: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      return { data: list.find(c => c.email.toLowerCase() === email.toLowerCase()) || null, error: null };
    }
    return supabase.from('companies').select('*').eq('email', email).maybeSingle();
  },

  async createCompany(company: { 
    name: string; 
    email: string; 
    password: string; 
    subscription_plan: string; 
    subscription_status: string;
    payment_screenshot_url?: string;
    payment_description?: string;
  }) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      const newCompany = {
        id: crypto.randomUUID(),
        ...company,
        created_at: new Date().toISOString()
      };
      list.push(newCompany);
      setLocalData('companies', list);
      return { data: newCompany, error: null };
    }
    return supabase.from('companies').insert([company]).select().single();
  },

  async getAllCompanies() {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      // Sort descending by created_at
      const sorted = [...list].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: sorted, error: null };
    }
    return supabase.from('companies').select('*').order('created_at', { ascending: false });
  },

  async updateCompanyStatus(id: string, status: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      const updatedList = list.map(c => {
        if (c.id === id) {
          return { ...c, subscription_status: status };
        }
        return c;
      });
      setLocalData('companies', updatedList);
      const updatedCompany = updatedList.find(c => c.id === id);
      return { data: updatedCompany || null, error: null };
    }
    return supabase.from('companies').update({ subscription_status: status }).eq('id', id).select().single();
  },

  async deleteCompany(id: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      const updatedList = list.filter(c => c.id !== id);
      setLocalData('companies', updatedList);
      return { error: null };
    }
    return supabase.from('companies').delete().eq('id', id);
  },

  async resetCompanyPassword(id: string, newPassword = '12345678') {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('companies');
      const updatedList = list.map(c => {
        if (c.id === id) {
          return { ...c, password: newPassword };
        }
        return c;
      });
      setLocalData('companies', updatedList);
      return { error: null };
    }
    return supabase.from('companies').update({ password: newPassword }).eq('id', id);
  },

  // --- MECHANICS ---
  async getMechanicByEmail(email: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('mechanics');
      return { data: list.find(m => m.email.toLowerCase() === email.toLowerCase()) || null, error: null };
    }
    return supabase.from('mechanics').select('*').eq('email', email).maybeSingle();
  },

  async getMechanicsByCompany(companyId: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('mechanics');
      return { data: list.filter(m => m.company_id === companyId), error: null };
    }
    return supabase.from('mechanics').select('*').eq('company_id', companyId);
  },

  async createMechanic(mechanic: { company_id: string; name: string; email: string; password: string }) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('mechanics');
      const newMechanic = {
        id: crypto.randomUUID(),
        ...mechanic,
        created_at: new Date().toISOString()
      };
      list.push(newMechanic);
      setLocalData('mechanics', list);
      return { data: newMechanic, error: null };
    }
    return supabase.from('mechanics').insert([mechanic]).select().single();
  },

  // --- CATEGORIES ---
  async getCategoriesByCompany(companyId: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('categories');
      return { data: list.filter(c => c.company_id === companyId), error: null };
    }
    return supabase.from('categories').select('*').eq('company_id', companyId);
  },

  async createCategory(category: { company_id: string; name: string }) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('categories');
      const newCategory = {
        id: crypto.randomUUID(),
        ...category,
        created_at: new Date().toISOString()
      };
      list.push(newCategory);
      setLocalData('categories', list);
      return { data: newCategory, error: null };
    }
    return supabase.from('categories').insert([category]).select().single();
  },

  async deleteCategory(id: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('categories');
      const filtered = list.filter(c => c.id !== id);
      setLocalData('categories', filtered);
      return { error: null };
    }
    return supabase.from('categories').delete().eq('id', id);
  },

  // --- APPLIANCES ---
  async getAppliance(id: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('appliances');
      return { data: list.find(a => a.id === id) || null, error: null };
    }
    return supabase.from('appliances').select('*').eq('id', id).single();
  },

  async getAppliancesByCompany(companyId: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('appliances');
      return { data: list.filter(a => a.company_id === companyId), error: null };
    }
    return supabase.from('appliances').select('*').eq('company_id', companyId);
  },

  async getAppliancesByCustomer(email: string, phone: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('appliances');
      return {
        data: list.filter(a => 
          a.customer_email.toLowerCase() === email.toLowerCase() && 
          a.customer_phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')
        ),
        error: null
      };
    }
    return supabase.from('appliances')
      .select('*')
      .eq('customer_email', email)
      .eq('customer_phone', phone);
  },

  async createAppliance(appliance: { company_id: string; category_id: string; name: string; customer_email: string; customer_phone: string }) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('appliances');
      const newAppliance = {
        id: crypto.randomUUID(),
        ...appliance,
        created_at: new Date().toISOString()
      };
      list.push(newAppliance);
      setLocalData('appliances', list);
      return { data: newAppliance, error: null };
    }
    return supabase.from('appliances').insert([appliance]).select().single();
  },

  // --- REPAIR LOGS ---
  async getRepairLogsForAppliance(applianceId: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const logs = getLocalData('repair_logs');
      const mechanics = getLocalData('mechanics');
      const filteredLogs = logs
        .filter(l => l.appliance_id === applianceId)
        .map(l => {
          const mech = mechanics.find(m => m.id === l.mechanic_id);
          return {
            ...l,
            mechanics: mech ? { name: mech.name, email: mech.email } : null
          };
        });
      // Sort descending by created_at
      filteredLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: filteredLogs, error: null };
    }
    return supabase.from('repair_logs')
      .select(`
        *,
        mechanics (
          name,
          email
        )
      `)
      .eq('appliance_id', applianceId)
      .order('created_at', { ascending: false });
  },

  async getRepairLogsForCompany(companyId: string) {
    await checkDbConnection();
    if (useLocalFallback) {
      const appliances = getLocalData('appliances').filter(a => a.company_id === companyId);
      const appIds = appliances.map(a => a.id);
      const logs = getLocalData('repair_logs').filter(l => appIds.includes(l.appliance_id));
      const mechanics = getLocalData('mechanics');
      const categories = getLocalData('categories');
      
      const enrichedLogs = logs.map(l => {
        const app = appliances.find(a => a.id === l.appliance_id);
        const mech = mechanics.find(m => m.id === l.mechanic_id);
        const cat = app ? categories.find(c => c.id === app.category_id) : null;
        return {
          ...l,
          appliances: app ? { name: app.name, customer_email: app.customer_email, customer_phone: app.customer_phone } : null,
          mechanics: mech ? { name: mech.name, email: mech.email } : null,
          category_name: cat ? cat.name : 'Unknown'
        };
      });
      // Sort descending by created_at
      enrichedLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { data: enrichedLogs, error: null };
    }
    return supabase.from('repair_logs')
      .select(`
        *,
        appliances!inner (
          name,
          customer_email,
          customer_phone,
          company_id,
          category_id
        ),
        mechanics (
          name,
          email
        )
      `)
      .eq('appliances.company_id', companyId)
      .order('created_at', { ascending: false });
  },

  async createRepairLog(log: { appliance_id: string; mechanic_id: string; description: string; parts_replaced: string }) {
    await checkDbConnection();
    if (useLocalFallback) {
      const list = getLocalData('repair_logs');
      const newLog = {
        id: crypto.randomUUID(),
        ...log,
        created_at: new Date().toISOString()
      };
      list.push(newLog);
      setLocalData('repair_logs', list);
      return { data: newLog, error: null };
    }
    return supabase.from('repair_logs').insert([log]).select().single();
  }
};
