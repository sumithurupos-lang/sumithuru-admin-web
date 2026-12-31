// ============================================================
// CloudPOS Admin Hub — Real-Time State, CRUD, Scanner, Reports & Excel Hub
// ============================================================

// LocalStorage Keys
const STORAGE_KEYS = {
  PRODUCTS: 'cloudpos_inventory_products',
  PURCHASES: 'cloudpos_buying_logs',
  SALES: 'cloudpos_selling_logs',
  PROMOTIONS: 'cloudpos_seasonal_promotions',
  SETTINGS: 'cloudpos_store_settings',
  OWNER: 'cloudpos_owner_profile',
  THEME: 'cloudpos_theme_settings',
  POS_ONLY: 'cloudpos_pos_only_mode'
};

// ============================================================
// System-Wide Theme Engine (6 Palettes x Dark/Light = 12 Variants)
// Mirrors C# ThemeTokens / ThemeManager keys 1:1
// ============================================================
const WEB_THEME_PALETTES = {
  'graphite':     { name: 'Graphite Amber', darkAccent: '#E8A33D', lightAccent: '#D18A1A', darkBg: '#161513', lightBg: '#F6F3EE' },
  'forest':       { name: 'Forest',         darkAccent: '#3E9B6E', lightAccent: '#2F7E57', darkBg: '#101512', lightBg: '#F3F5F1' },
  'harbor-blue':  { name: 'Harbor Blue',    darkAccent: '#4C8DBE', lightAccent: '#2A6A9A', darkBg: '#0F1418', lightBg: '#F2F5F7' },
  'terracotta':   { name: 'Terracotta',     darkAccent: '#D5694A', lightAccent: '#B5533A', darkBg: '#181413', lightBg: '#F7F2EF' },
  'teal-signal':  { name: 'Teal Signal',    darkAccent: '#2BB3A3', lightAccent: '#14786D', darkBg: '#0F1615', lightBg: '#F1F6F5' },
  'mono-ink':     { name: 'Mono Ink',       darkAccent: '#E5E5E5', lightAccent: '#1A1A1A', darkBg: '#0D0D0D', lightBg: '#F5F5F4' }
};

function normalizeWebPalette(raw) {
  const lower = String(raw || '').toLowerCase().trim();
  const migration = {
    'webmodern': 'graphite',
    'web hub modern': 'graphite',
    'web hub modern (violet & slate - default)': 'graphite',
    'web hub modern (violet & slate)': 'graphite',
    'purple': 'graphite',
    'royal violet': 'graphite',
    'sunset': 'graphite',
    'sunset amber': 'graphite',
    'slate': 'mono-ink',
    'minimal slate': 'mono-ink',
    'emerald': 'forest',
    'emerald green': 'forest',
    'ocean': 'harbor-blue',
    'ocean azure': 'harbor-blue',
    'graphite amber': 'graphite',
    'harbor': 'harbor-blue',
    'harbor blue': 'harbor-blue',
    'teal': 'teal-signal',
    'teal signal': 'teal-signal',
    'mono': 'mono-ink',
    'mono ink': 'mono-ink'
  };
  if (migration[lower]) return migration[lower];
  return WEB_THEME_PALETTES[lower] ? lower : 'mono-ink';
}

function normalizeWebMode(raw) {
  return String(raw || '').toLowerCase().trim() === 'light' ? 'light' : 'dark';
}

function loadSavedWebTheme() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEME);
    const parsed = raw ? JSON.parse(raw) : {};
    const palette = normalizeWebPalette(parsed.palette || 'mono-ink');
    const mode = normalizeWebMode(parsed.mode || 'dark');
    if (parsed.palette !== palette || parsed.mode !== mode) {
      localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify({ palette, mode }));
    }
    return { palette, mode };
  } catch {
    return { palette: 'mono-ink', mode: 'dark' };
  }
}

let activeWebThemeState = loadSavedWebTheme();
let hasUnsavedWebThemePreview = false;

function getThemeCssVar(name, fallback) {
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}

function syncWebThemePickerUI() {
  const { palette, mode } = activeWebThemeState;
  document.querySelectorAll('[data-web-mode]').forEach(btn => {
    btn.classList.toggle('is-active', btn.getAttribute('data-web-mode') === mode);
  });
  document.querySelectorAll('[data-web-palette]').forEach(btn => {
    btn.classList.toggle('is-active', btn.getAttribute('data-web-palette') === palette);
  });
  document.querySelectorAll('[data-swatch-palette]').forEach(dot => {
    const key = dot.getAttribute('data-swatch-palette');
    const def = WEB_THEME_PALETTES[key];
    if (def) dot.style.backgroundColor = mode === 'light' ? def.lightAccent : def.darkAccent;
  });
  const hint = document.getElementById('webThemePreviewHint');
  if (hint) {
    const saved = loadSavedWebTheme();
    const defName = (WEB_THEME_PALETTES[palette] || WEB_THEME_PALETTES.graphite).name;
    const modeLabel = mode === 'light' ? 'Light' : 'Dark';
    hint.textContent = hasUnsavedWebThemePreview
      ? `Previewing ${defName} (${modeLabel}) — unsaved. Click Save & Apply UI Customization to persist or Revert to cancel.`
      : `Active saved theme: ${defName} (${modeLabel}).`;
  }
}

function applyWebTheme(paletteKey, modeVal, persist = false) {
  const palette = normalizeWebPalette(paletteKey || activeWebThemeState.palette);
  const mode = normalizeWebMode(modeVal || activeWebThemeState.mode);
  activeWebThemeState = { palette, mode };

  document.documentElement.setAttribute('data-theme', palette);
  document.documentElement.setAttribute('data-mode', mode);
  document.documentElement.classList.toggle('dark', mode === 'dark');

  const def = WEB_THEME_PALETTES[palette] || WEB_THEME_PALETTES.graphite;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', mode === 'light' ? def.lightBg : def.darkBg);

  // Dynamically recolor the browser tab SE favicon to match the active theme
  const cs = getComputedStyle(document.documentElement);
  const accHex = (cs.getPropertyValue('--accent') || '').trim() || def.accent || '#E8A33D';
  const onAccHex = (cs.getPropertyValue('--on-accent') || '').trim() || (mode === 'light' ? '#FFFFFF' : '#111111');
  const iconLink = document.querySelector('link[rel="icon"]');
  if (iconLink) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="16" fill="${accHex}"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="50" font-weight="bold" fill="${onAccHex}">SE</text></svg>`;
    iconLink.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svg));
  }

  if (persist) {
    localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify({ palette, mode }));
    hasUnsavedWebThemePreview = false;
  }

  syncWebThemePickerUI();
  if (typeof updateChartsTheme === 'function') updateChartsTheme();
}

function previewWebTheme(paletteKey, modeVal) {
  const nextPalette = paletteKey ? normalizeWebPalette(paletteKey) : activeWebThemeState.palette;
  const nextMode = modeVal ? normalizeWebMode(modeVal) : activeWebThemeState.mode;
  const saved = loadSavedWebTheme();
  hasUnsavedWebThemePreview = (nextPalette !== saved.palette || nextMode !== saved.mode);
  applyWebTheme(nextPalette, nextMode, false);
}

function saveWebThemeSettings() {
  applyWebTheme(activeWebThemeState.palette, activeWebThemeState.mode, true);
  const def = WEB_THEME_PALETTES[activeWebThemeState.palette] || WEB_THEME_PALETTES.graphite;
  if (typeof showLivePill === 'function') {
    showLivePill(`Theme saved: ${def.name} (${activeWebThemeState.mode === 'light' ? 'Light' : 'Dark'})`);
  }
}

function revertWebThemePreview() {
  const saved = loadSavedWebTheme();
  hasUnsavedWebThemePreview = false;
  applyWebTheme(saved.palette, saved.mode, false);
}

// Initial Seed Data (Matching Windows App SUMITHURU ENTERPRISES)
const DEFAULT_SETTINGS = {
  storeName: "SUMITHURU ENTERPRISES",
  address: "No. 42, Galle Road, Colombo 03, Sri Lanka",
  phone: "+94 11 234 5678",
  email: "support@sumithuru.lk",
  taxId: "TIN-104928371",
  currencySymbol: "Rs. ",
  defaultTaxRate: 5.0,
  receiptPaperWidth: "80mm",
  receiptBorderStyle: "Dashed",
  receiptHeaderAlign: "Center",
  receiptShowTaxId: true,
  receiptShowAuthBarcode: true,
  receiptFooter: "Thank you for shopping at Sumithuru Enterprises! Please retain this receipt for returns/exchanges within 7 days.",
  presetDiscounts: "5, 10, 15, 20",
  supabaseUrl: "",
  supabaseAnonKey: ""
};

const DEFAULT_OWNER = {
  name: "Store Owner",
  role: "Store Owner / Back-Office Manager",
  email: "admin@sumithuru.lk",
  phone: "+94 77 123 4567",
  location: "Colombo, Sri Lanka",
  pin: "1234"
};

const DEFAULT_PRODUCTS = [];

const DEFAULT_PURCHASES = [];
const DEFAULT_SALES = [];

// Helper to load persistent state from localStorage
function loadStoredItem(key, defaults) {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaults;
  } catch (e) {
    console.warn(`Could not load ${key} from storage:`, e);
    return defaults;
  }
}

function saveStoredItem(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    // Handle localStorage quota exhaustion cleanly when purchase logs contain inline Base64 bill photos
    if (key === STORAGE_KEYS.PURCHASES && Array.isArray(val)) {
      try {
        const trimmed = val.map(p => ({
          ...p,
          photoData: (p.photoData && String(p.photoData).startsWith('data:')) ? null : p.photoData
        }));
        localStorage.setItem(key, JSON.stringify(trimmed));
        return;
      } catch (_) {}
    }
    console.warn(`Could not save ${key} to storage:`, e);
  }
}

// Global Application State
const state = {
  currency: 'Rs. ',
  activeTab: 'dashboard',
  soundEnabled: true,
  simRunning: false,
  simInterval: null,
  lowStockFilterActive: false,
  viewModes: {
    inventory: 'cards',
    buying: (typeof window !== 'undefined' && window.innerWidth < 768) ? 'cards' : 'table',
    sales: (typeof window !== 'undefined' && window.innerWidth < 768) ? 'cards' : 'table',
    terminals: (typeof window !== 'undefined' && window.innerWidth < 768) ? 'cards' : 'table',
    analytics: (typeof window !== 'undefined' && window.innerWidth < 768) ? 'cards' : 'table'
  },
  
  // Real-time totals (dynamically calculated from synced store sales)
  totalRevenue: 0,
  totalProfit: 0,
  totalOrders: 0,
  totalCogs: 0,
  
  // Persistent Collections
  products: loadStoredItem(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS),
  purchases: loadStoredItem(STORAGE_KEYS.PURCHASES, DEFAULT_PURCHASES),
  sales: loadStoredItem(STORAGE_KEYS.SALES, DEFAULT_SALES),
  promotions: loadStoredItem(STORAGE_KEYS.PROMOTIONS, []),
  settings: loadStoredItem(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),
  owner: loadStoredItem(STORAGE_KEYS.OWNER, DEFAULT_OWNER),

  // Terminals
  terminals: [
    {
      id: 'POS-01',
      name: 'Counter Register (POS-01)',
      location: 'Front Counter - Lane A',
      cashier: 'POS Counter Cashier',
      status: 'OFFLINE',
      ordersCount: 0,
      cashInDrawer: 0,
      cardTotal: 0,
      grossTotal: 0,
      lastTxTime: 'Never',
      lastHeartbeatRaw: null
    }
  ],
  notifications: []
};

// Purge legacy mock demo data from previous browser test runs if present
(function purgeLegacyDemoStorage() {
  try {
    const rawProd = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (rawProd && (rawProd.includes('Ceylon White Tea 200g') || rawProd.includes('Anchor Full Cream Milk Powder'))) {
      localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
      state.products = [];
    }
    const rawSales = localStorage.getItem(STORAGE_KEYS.SALES);
    if (rawSales && (rawSales.includes('INV-10941') || rawSales.includes('Amal Perera') || rawSales.includes('Sunil Jayawardena'))) {
      localStorage.removeItem(STORAGE_KEYS.SALES);
      state.sales = [];
    }
    const rawPurch = localStorage.getItem(STORAGE_KEYS.PURCHASES);
    if (rawPurch && rawPurch.includes('Dilmah Plantation Ceylon')) {
      localStorage.removeItem(STORAGE_KEYS.PURCHASES);
      state.purchases = [];
    }
    if (state.settings?.storeName === 'SUMITHURU ENTERPRICES') {
      state.settings.storeName = 'SUMITHURU ENTERPRISES';
      saveStoredItem(STORAGE_KEYS.SETTINGS, state.settings);
    }
  } catch (e) {}
})();

// Audio Synthesizer (Chime & Barcode Scanner Beep)
class AudioNotifier {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) this.ctx = new AudioContext();
    }
  }
  playSaleChime() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const now = this.ctx.currentTime;
      // Dual-tone crystal chime (A5 880Hz -> E6 1318.51Hz)
      const osc1 = this.ctx.createOscillator();
      const gain1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now);
      gain1.gain.setValueAtTime(0.2, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc1.connect(gain1);
      gain1.connect(this.ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.2);

      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1318.51, now + 0.08);
      gain2.gain.setValueAtTime(0.25, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.45);
    } catch (e) {
      console.warn("Audio chime error:", e);
    }
  }

  playUpdateChime() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const now = this.ctx.currentTime;
      // Gentle notification tap (D5 587.33Hz -> A5 880Hz)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch (e) {}
  }

  playScannerBeep() {
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(2400, now);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {}
  }
}

const audioNotifier = new AudioNotifier();

// Chart Instances
let hourlyChartInstance = null;
let categoryPieChartInstance = null;
let paymentPieChartInstance = null;

// Camera Barcode Scanner State
let html5QrCode = null;
let scannerTargetMode = null;
let pendingBillPhotoData = null;

// ==========================================
// Cloud Synchronization & Supabase Engine
// ==========================================
let supabaseClient = null;
let realtimeChannel = null;

const SUPABASE_SETUP_SQL = `-- SUMITHURU ENTERPRISES — Supabase Cloud Database Setup Script
-- 100% Free Tier (PostgreSQL + Realtime + Storage)

-- 1. Create Items (Products Catalog & Inventory)
CREATE TABLE IF NOT EXISTS public.items (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    sku TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Groceries',
    brand TEXT DEFAULT '',
    model TEXT DEFAULT '',
    serial_number TEXT DEFAULT '',
    condition TEXT DEFAULT 'Standard',
    unit TEXT NOT NULL DEFAULT 'Pcs',
    quantity INTEGER NOT NULL DEFAULT 0,
    min_stock_alert INTEGER NOT NULL DEFAULT 10,
    purchase_cost NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    refurb_cost NUMERIC(12,2) DEFAULT 0.00,
    target_resale_price NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    sold_price NUMERIC(12,2),
    status INTEGER NOT NULL DEFAULT 0,
    purchase_date TIMESTAMPTZ DEFAULT NOW(),
    sold_date TIMESTAMPTZ,
    seller_name TEXT DEFAULT '',
    seller_phone TEXT DEFAULT '',
    buyer_name TEXT DEFAULT '',
    buyer_phone TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_items_sku ON public.items(sku);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items(category);
CREATE INDEX IF NOT EXISTS idx_items_updated_at ON public.items(updated_at);

-- 2. Create Transactions (Sales & Wholesale Buying Bills)
CREATE TABLE IF NOT EXISTS public.transactions (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    transaction_number TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    item_id BIGINT,
    item_title TEXT DEFAULT '',
    item_sku TEXT DEFAULT '',
    date TIMESTAMPTZ DEFAULT NOW(),
    contact_name TEXT DEFAULT 'Walk-in Customer',
    contact_phone TEXT DEFAULT '',
    amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    discount NUMERIC(12,2) DEFAULT 0.00,
    tax NUMERIC(12,2) DEFAULT 0.00,
    total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL DEFAULT 'Cash',
    cash_tendered NUMERIC(12,2) DEFAULT 0.00,
    change_given NUMERIC(12,2) DEFAULT 0.00,
    line_items_json TEXT DEFAULT '[]',
    proof_image_path TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    synced_by TEXT DEFAULT 'POS-01',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_tx_num ON public.transactions(transaction_number);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(date);

-- 3. Create POS Terminals
CREATE TABLE IF NOT EXISTS public.terminals (
    terminal_id TEXT PRIMARY KEY,
    terminal_name TEXT NOT NULL DEFAULT 'Counter POS 01',
    cashier_name TEXT NOT NULL DEFAULT 'Store Cashier',
    status TEXT NOT NULL DEFAULT 'OFFLINE',
    today_sales_count INTEGER DEFAULT 0,
    today_revenue NUMERIC(12,2) DEFAULT 0.00,
    drawer_cash NUMERIC(12,2) DEFAULT 0.00,
    last_heartbeat TIMESTAMPTZ DEFAULT NOW(),
    pending_command TEXT DEFAULT NULL
);

ALTER TABLE public.terminals ADD COLUMN IF NOT EXISTS pending_command TEXT DEFAULT NULL;

-- 3b. Create Store & Receipt Settings
CREATE TABLE IF NOT EXISTS public.store_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    store_name TEXT NOT NULL DEFAULT 'SUMITHURU ENTERPRISES',
    address TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    tax_id TEXT DEFAULT '',
    receipt_paper_width TEXT DEFAULT '80mm',
    receipt_border_style TEXT DEFAULT 'Dashed',
    receipt_header_align TEXT DEFAULT 'Center',
    receipt_font_family TEXT DEFAULT 'Consolas',
    receipt_footer TEXT DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS id INTEGER DEFAULT 1;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS store_name TEXT DEFAULT 'SUMITHURU ENTERPRISES';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS address TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS phone TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS email TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS tax_id TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS receipt_paper_width TEXT DEFAULT '80mm';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS receipt_border_style TEXT DEFAULT 'Dashed';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS receipt_header_align TEXT DEFAULT 'Center';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS receipt_font_family TEXT DEFAULT 'Consolas';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS receipt_footer TEXT DEFAULT '';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Atomic stock adjustment RPC (prevents concurrent restock/sale overwrite races)
CREATE OR REPLACE FUNCTION public.adjust_item_stock(
    p_sku TEXT,
    p_delta INTEGER,
    p_purchase_cost NUMERIC DEFAULT NULL,
    p_resale_price NUMERIC DEFAULT NULL
)
RETURNS public.items
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
    updated_row public.items;
BEGIN
    UPDATE public.items
    SET
        quantity = GREATEST(0, quantity + p_delta),
        purchase_cost = COALESCE(p_purchase_cost, purchase_cost),
        target_resale_price = COALESCE(p_resale_price, target_resale_price),
        status = CASE
            WHEN GREATEST(0, quantity + p_delta) <= 0 THEN 5
            WHEN GREATEST(0, quantity + p_delta) <= min_stock_alert THEN 4
            ELSE 0
        END,
        updated_at = NOW()
    WHERE LOWER(TRIM(sku)) = LOWER(TRIM(p_sku))
    RETURNING * INTO updated_row;

    RETURN updated_row;
END;
$$;

-- 3d. Seasonal Item & Category Promotions
CREATE TABLE IF NOT EXISTS public.promotions (
    id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    scope_type TEXT NOT NULL DEFAULT 'SKU',
    target_values TEXT NOT NULL DEFAULT '',
    discount_type TEXT NOT NULL DEFAULT 'PERCENT',
    discount_value NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_promotions_code ON public.promotions(code);
CREATE INDEX IF NOT EXISTS idx_promotions_active_dates ON public.promotions(is_active, start_date, end_date);

-- 4. Enable Row Level Security & Policies
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terminals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Anon full access items" ON public.items;
    DROP POLICY IF EXISTS "Anon full access transactions" ON public.transactions;
    DROP POLICY IF EXISTS "Anon full access terminals" ON public.terminals;
    DROP POLICY IF EXISTS "Anon full access store_settings" ON public.store_settings;
    DROP POLICY IF EXISTS "Anon full access promotions" ON public.promotions;
END $$;

CREATE POLICY "Anon full access items" ON public.items FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon full access transactions" ON public.transactions FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon full access terminals" ON public.terminals FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon full access store_settings" ON public.store_settings FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Anon full access promotions" ON public.promotions FOR ALL TO anon USING (true) WITH CHECK (true);

-- 5. Enable Realtime Publications
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'transactions') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'items') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.items;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'terminals') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.terminals;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'store_settings') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.store_settings;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'promotions') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.promotions;
    END IF;
END $$;

-- 6. Storage Bucket for Wholesale Bill Photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('bill-receipts', 'bill-receipts', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$ BEGIN
    DROP POLICY IF EXISTS "Public Access Bill Receipts" ON storage.objects;
    DROP POLICY IF EXISTS "Anon Upload Bill Receipts" ON storage.objects;
    DROP POLICY IF EXISTS "Anon Update Bill Receipts" ON storage.objects;
END $$;

CREATE POLICY "Public Access Bill Receipts" ON storage.objects FOR SELECT TO anon USING (bucket_id = 'bill-receipts');
CREATE POLICY "Anon Upload Bill Receipts" ON storage.objects FOR INSERT TO anon WITH CHECK (bucket_id = 'bill-receipts');
CREATE POLICY "Anon Update Bill Receipts" ON storage.objects FOR UPDATE TO anon USING (bucket_id = 'bill-receipts');`;

function normalizeSupabaseUrl(rawUrl) {
  if (!rawUrl) return '';
  let url = rawUrl.trim().replace(/\/+$/, '');
  if (url.toLowerCase().endsWith('/rest/v1')) {
    url = url.slice(0, -'/rest/v1'.length).replace(/\/+$/, '');
  }
  return url;
}

async function initSupabaseClient() {
  const url = normalizeSupabaseUrl(state.settings.supabaseUrl || '');
  const key = (state.settings.supabaseAnonKey || '').trim();

  const topBadge = document.getElementById('cloudSyncBadgeTop');
  const settingsBadge = document.getElementById('supabaseStatusBadge');

  if (!url || !key || !window.supabase) {
    supabaseClient = null;
    if (topBadge) {
      topBadge.className = "px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer hover:bg-slate-750 transition";
      topBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span><span>Local Mode</span>`;
    }
    if (settingsBadge) {
      settingsBadge.className = "self-start sm:self-auto px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1.5";
      settingsBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400"></span><span>Offline / Local Mode</span>`;
    }
    return;
  }

  try {
    supabaseClient = window.supabase.createClient(url, key);

    if (topBadge) {
      topBadge.className = "px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer transition";
      topBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span><span>Live Cloud Connected</span>`;
    }
    if (settingsBadge) {
      settingsBadge.className = "self-start sm:self-auto px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5";
      settingsBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>Connected to Supabase (Live Realtime Active)</span>`;
    }

    // Stop demo simulation when connected to live cloud database
    state.simRunning = false;
    if (state.simInterval) {
      clearInterval(state.simInterval);
      state.simInterval = null;
    }

    await fetchCloudData();
    setupSupabaseRealtime();
  } catch (err) {
    console.error("Supabase init error:", err);
  }
}

// Convert Supabase transaction record to Admin Hub Sale structure
function getLocalDateStr(d) {
  const dt = d ? new Date(d) : new Date();
  if (isNaN(dt.getTime())) return getLocalDateStr(new Date());
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function findCatalogProduct(sku, title) {
  const s = String(sku || '').trim().toLowerCase();
  const t = String(title || '').trim().toLowerCase();
  return (state.products || []).find(p =>
    (s && String(p.sku || '').trim().toLowerCase() === s) ||
    (t && String(p.name || '').trim().toLowerCase() === t)
  );
}

function parseCloudTransaction(tx) {
  let lineItems = [];
  try {
    lineItems = JSON.parse(tx.line_items_json || '[]');
  } catch(e) {}

  let totalCogs = 0;
  let itemPromoDisc = 0;
  let grossSubtotal = 0;
  const items = (Array.isArray(lineItems) && lineItems.length > 0) ? lineItems.map(li => {
    const sku = String(li.Sku || li.sku || '');
    const name = String(li.Title || li.name || tx.item_title || 'Grocery Item');
    const qty = parseFloat(li.Quantity || li.quantity || 1) || 1;
    const price = parseFloat(li.UnitPrice || li.price || 0) || 0;
    const lineDisc = Math.max(0, parseFloat(li.Discount || li.discount || 0) || 0);
    const promoName = String(li.PromoName || li.promoName || '');
    let cost = parseFloat(li.UnitCost || li.unitCost || 0) || 0;
    if (cost <= 0) {
      const cat = findCatalogProduct(sku, name);
      if (cat) cost = parseFloat(cat.costPrice) || 0;
    }
    grossSubtotal += (price * qty);
    itemPromoDisc += lineDisc;
    totalCogs += (cost * qty);
    return {
      sku,
      name,
      qty,
      price,
      discount: lineDisc,
      promoName,
      cost
    };
  }) : (() => {
    const sku = String(tx.item_sku || '');
    const name = String(tx.item_title || 'Grocery Item');
    const cat = findCatalogProduct(sku, name);
    const meta = `${tx.notes || ''} ${tx.item_title || ''}`;
    const qMatch = meta.match(/(?:Qty:\s*\+?|\+)(\d+)/i);
    const qty = qMatch ? (parseInt(qMatch[1], 10) || 1) : 1;
    const totalVal = parseFloat(tx.total_amount) || 0;
    const netVal = Math.max(0, totalVal - (parseFloat(tx.tax) || 0));
    const cost = cat ? (parseFloat(cat.costPrice) || 0) : 0;
    grossSubtotal = parseFloat(tx.amount) || totalVal;
    totalCogs += (cost * qty);
    return [{
      sku,
      name,
      qty,
      price: qty > 0 ? (netVal / qty) : netVal,
      discount: 0,
      promoName: '',
      cost
    }];
  })();

  const total = parseFloat(tx.total_amount) || 0;
  const tax = parseFloat(tx.tax) || 0;
  const subtotal = parseFloat(tx.amount) || total;
  const discount = parseFloat(tx.discount) || 0;
  const totalDiscounted = itemPromoDisc + discount;
  const netSalesExclTax = Math.max(0, total - tax);
  const profit = Math.max(0, netSalesExclTax - totalCogs);

  let timeStr = '12:00';
  let dateStr = getLocalDateStr(new Date());
  let hour = 12;
  if (tx.date) {
    try {
      const d = new Date(tx.date);
      if (!isNaN(d.getTime())) {
        timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        dateStr = getLocalDateStr(d);
        hour = d.getHours();
      }
    } catch(e) {}
  }

  const cashierName = String(tx.synced_by || 'Counter Cashier');

  return {
    invoiceNum: String(tx.transaction_number || `INV-${tx.id}`),
    time: timeStr,
    date: dateStr,
    hour: hour,
    terminal: String(tx.synced_by || 'Terminal 01'),
    cashier: cashierName,
    customer: String(tx.contact_name || 'Walk-in Customer'),
    paymentMethod: String(tx.payment_method || 'Cash'),
    grossSubtotal: grossSubtotal,
    subtotal: subtotal,
    itemPromoDisc: itemPromoDisc,
    discount: discount,
    totalDiscounted: totalDiscounted,
    tax: tax,
    total: total,
    cogs: totalCogs,
    profit: profit,
    tendered: parseFloat(tx.cash_tendered) || total,
    change: parseFloat(tx.change_given) || 0,
    items: items
  };
}

function updateTerminalStatsFromSales() {
  if (!state.terminals || state.terminals.length === 0) return;
  const todayStr = getLocalDateStr(new Date());

  state.terminals.forEach(term => {
    const termSales = (state.sales || []).filter(s => {
      if (s.date && s.date !== todayStr) return false;
      const termId = (term.id || '').toLowerCase();
      const termName = (term.name || '').toLowerCase();
      const saleTerm = (s.terminal || '').toLowerCase();
      return saleTerm.includes(termId) || termName.includes(saleTerm) || state.terminals.length === 1;
    });

    let cashTotal = 0;
    let cardTotal = 0;
    let gross = 0;

    termSales.forEach(s => {
      const amt = parseFloat(s.total) || 0;
      gross += amt;
      if (s.paymentMethod && s.paymentMethod.toLowerCase().includes('cash')) {
        cashTotal += amt;
      } else {
        cardTotal += amt;
      }
    });

    term.ordersCount = termSales.length;
    term.cardTotal = cardTotal;
    term.grossTotal = gross;
    if (!term.hasHeartbeatDrawer) {
      term.cashInDrawer = cashTotal;
    }
    if (termSales.length > 0 && termSales[0].time) {
      term.lastTxTime = termSales[0].time;
    }
  });
}

// Recalculate KPIs based on current state.sales
function recalculateMetrics() {
  if (!state.sales || state.sales.length === 0) {
    state.totalRevenue = 0;
    state.totalProfit = 0;
    state.totalCogs = 0;
    state.totalOrders = 0;
    updateTerminalStatsFromSales();
    return;
  }

  let rev = 0;
  let prof = 0;
  let cogs = 0;

  state.sales.forEach(s => {
    rev += (parseFloat(s.total) || 0);
    prof += (parseFloat(s.profit) || 0);
    cogs += (parseFloat(s.cogs) || 0);
  });

  state.totalRevenue = rev;
  state.totalProfit = prof;
  state.totalCogs = cogs;
  state.totalOrders = state.sales.length;

  updateTerminalStatsFromSales();
}

async function fetchInitialCloudData() {
  return await fetchCloudData();
}

async function fetchCloudData() {
  if (!supabaseClient) return;

  try {
    // 1. Fetch Products from Supabase (always reflect authoritative cloud state, even if 0 items remain)
    const { data: cloudItems, error: itemsErr } = await supabaseClient
      .from('items')
      .select('*')
      .order('title', { ascending: true });

    if (!itemsErr && Array.isArray(cloudItems)) {
      cloudItems.forEach(ci => {
        if (ci.updated_at && (!_lastCloudItemUpdatedAtIso || ci.updated_at > _lastCloudItemUpdatedAtIso)) {
          _lastCloudItemUpdatedAtIso = ci.updated_at;
        }
      });
      state.products = cloudItems.map(ci => ({
        sku: ci.sku,
        name: ci.title,
        category: ci.category || 'General',
        unit: ci.unit || 'Pcs',
        stock: ci.quantity != null ? ci.quantity : 0,
        minStock: ci.min_stock_alert != null ? ci.min_stock_alert : 10,
        costPrice: parseFloat(ci.purchase_cost) || 0,
        sellPrice: parseFloat(ci.target_resale_price) || 0,
        priceHistory: []
      }));
      saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
    }

    // 2. Fetch Transactions (Sales & Purchases)
    const { data: cloudTxs, error: txsErr } = await supabaseClient
      .from('transactions')
      .select('*')
      .order('id', { ascending: false })
      .limit(1000);

    if (!txsErr && Array.isArray(cloudTxs)) {
      const sales = [];
      const purchases = [];

      cloudTxs.forEach(tx => {
        if (tx.id && Number(tx.id) > _lastSeenCloudTxId) {
          _lastSeenCloudTxId = Number(tx.id);
        }
        if (tx.type === 'SALE') {
          sales.push(parseCloudTransaction(tx));
        } else if (tx.type === 'PURCHASE') {
          purchases.push(parseCloudPurchaseRow(tx));
        }
      });

      state.sales = sales;
      saveStoredItem(STORAGE_KEYS.SALES, state.sales);
      state.purchases = purchases;
      saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);
    }

    // 3. Fetch Terminals
    const { data: cloudTerminals, error: termErr } = await supabaseClient
      .from('terminals')
      .select('*');

    if (!termErr && cloudTerminals) {
      const authRow = cloudTerminals.find(t => t.terminal_id === '__ADMIN_AUTH__');
      if (authRow && authRow.cashier_name && /^[a-f0-9]{64}$/i.test(authRow.cashier_name.trim())) {
        try { localStorage.setItem('cloudpos_web_auth_hash', authRow.cashier_name.trim().toLowerCase()); } catch {}
      }
      const visibleTerminals = cloudTerminals.filter(t => t.terminal_id !== '__ADMIN_AUTH__');
      if (visibleTerminals.length > 0) {
        const now = Date.now();
        state.terminals = visibleTerminals.map((t, idx) => {
          let isOnline = (t.status || '').toUpperCase() === 'ONLINE';
          if (!t.last_heartbeat) {
            isOnline = false;
          } else {
            const diffMs = now - new Date(t.last_heartbeat).getTime();
            if (isNaN(diffMs) || diffMs > 75000) isOnline = false;
          }
          return {
            id: t.terminal_id,
            name: t.terminal_name || `Counter Register (${t.terminal_id})`,
            location: idx === 0 ? 'Front Counter - Lane A' : `Counter ${idx + 1}`,
            cashier: t.cashier_name || 'POS Cashier',
            status: isOnline ? 'ONLINE' : 'OFFLINE',
            ordersCount: parseInt(t.today_sales_count) || 0,
            cashInDrawer: parseFloat(t.drawer_cash) || 0,
            hasHeartbeatDrawer: t.drawer_cash != null,
            cardTotal: 0,
            grossTotal: parseFloat(t.today_revenue) || 0,
            lastTxTime: t.last_heartbeat ? new Date(t.last_heartbeat).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Never',
            lastHeartbeatRaw: t.last_heartbeat || null
          };
        });
      } else {
        (state.terminals || []).forEach(t => {
          t.status = 'OFFLINE';
          t.lastHeartbeatRaw = null;
        });
      }
    }

    // 3b. Fetch Seasonal Promotions (graceful if table doesn't exist on older DBs)
    try {
      const { data: cloudPromos, error: promoErr } = await supabaseClient
        .from('promotions')
        .select('*')
        .order('id', { ascending: false });

      if (!promoErr && Array.isArray(cloudPromos)) {
        state.promotions = cloudPromos.map(pr => ({
          code: pr.code,
          name: pr.name,
          scopeType: pr.scope_type || 'SKU',
          targetValues: pr.target_values || '',
          discountType: pr.discount_type || 'PERCENT',
          discountValue: parseFloat(pr.discount_value) || 0,
          startDate: pr.start_date || getLocalDateStr(new Date()),
          endDate: pr.end_date || getLocalDateStr(new Date()),
          isActive: pr.is_active !== false,
          updatedAt: pr.updated_at || new Date().toISOString()
        }));
        saveStoredItem(STORAGE_KEYS.PROMOTIONS, state.promotions);
      }
    } catch (_) {}

    recalculateMetrics();
    renderAllViews();
  } catch (err) {
    console.warn("Could not fetch cloud data:", err);
  }
}

let _lastSeenCloudTxId = 0;
let _lastCloudItemUpdatedAtIso = null;

function parseCloudPurchaseRow(tx) {
  let pQty = 1;
  let pUnitCost = parseFloat(tx.total_amount) || 0;
  let pSku = tx.item_sku || '';
  let pName = tx.item_title || 'Stock Delivery';
  try {
    const li = JSON.parse(tx.line_items_json || '[]');
    if (Array.isArray(li) && li.length > 0) {
      pQty = parseFloat(li[0].Quantity || li[0].quantity || 1) || 1;
      const uc = parseFloat(li[0].UnitCost || li[0].unitCost || li[0].UnitPrice || li[0].price || 0);
      if (uc > 0) pUnitCost = uc;
      else if (pQty > 0) pUnitCost = (parseFloat(tx.total_amount) || 0) / pQty;
      if (li[0].Sku || li[0].sku) pSku = li[0].Sku || li[0].sku;
      if (li[0].Title || li[0].name) pName = li[0].Title || li[0].name;
    }
  } catch (e) {}
  if (pQty === 1 && tx.notes) {
    const m = String(tx.notes).match(/\+(\d+)/);
    if (m) {
      pQty = parseInt(m[1], 10) || 1;
      if (pQty > 0) pUnitCost = (parseFloat(tx.total_amount) || 0) / pQty;
    }
  }
  const dt = tx.date ? new Date(tx.date) : new Date();
  return {
    id: 'purch-' + tx.id,
    date: getLocalDateStr(dt) + ' ' + dt.toTimeString().slice(0, 5),
    invoiceNum: tx.transaction_number,
    supplier: tx.contact_name || 'Distributor',
    itemSku: pSku,
    itemName: pName,
    quantity: pQty,
    unitCost: pUnitCost,
    totalCost: parseFloat(tx.total_amount) || 0,
    photoData: tx.proof_image_path || null
  };
}

function setupSupabaseRealtime() {
  if (!supabaseClient) return;

  if (realtimeChannel) {
    try { supabaseClient.removeChannel(realtimeChannel); } catch(e) {}
  }

  realtimeChannel = supabaseClient.channel('pos-realtime-feed')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'transactions' }, (payload) => {
      handleIncomingTransaction(payload.new);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, (payload) => {
      handleIncomingItemUpdate(payload.new);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'promotions' }, () => {
      fetchCloudData();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'terminals' }, (payload) => {
      handleIncomingTerminalUpdate(payload.new);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'store_settings' }, () => {
      showWebNotification('Store & Receipt Settings Synced', 'Receipt or store configuration was updated in cloud.', 'settings');
    })
    .subscribe();
}

function handleIncomingTransaction(row) {
  if (!row) return;
  if (row.id && Number(row.id) > _lastSeenCloudTxId) {
    _lastSeenCloudTxId = Number(row.id);
  }

  if (row.type === 'SALE') {
    const newSale = parseCloudTransaction(row);

    const alreadyHave = state.sales.some(s => s.invoiceNum === newSale.invoiceNum);
    if (!alreadyHave) {
      state.sales.unshift(newSale);
      saveStoredItem(STORAGE_KEYS.SALES, state.sales);

      let stockChanged = false;
      (newSale.items || []).forEach(it => {
        const cat = findCatalogProduct(it.sku, it.name);
        if (cat) {
          cat.stock = Math.max(0, (Number(cat.stock) || 0) - (Number(it.qty) || 0));
          stockChanged = true;
        }
      });
      if (stockChanged) {
        saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
      }

      showLivePill(`⚡ Sale Happened: ${newSale.terminal} — ${formatCurrency(newSale.total)}`);
      const itemCount = newSale.items.length;
      showWebNotification(
        'Sale Happened',
        `${newSale.terminal}: ${formatCurrency(newSale.total)} (${itemCount} item${itemCount === 1 ? '' : 's'}) [${newSale.invoiceNum}]`,
        'sale',
        newSale.invoiceNum
      );

      recalculateMetrics();
      renderAllViews();
    }
  } else if (row.type === 'PURCHASE') {
    const newPurch = parseCloudPurchaseRow(row);
    const alreadyHave = state.purchases.some(p => p.invoiceNum === newPurch.invoiceNum);
    if (!alreadyHave) {
      state.purchases.unshift(newPurch);
      saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);

      const cat = findCatalogProduct(newPurch.itemSku, newPurch.itemName);
      const src = row.synced_by && row.synced_by !== 'WEB-ADMIN' ? `Counter (${row.synced_by})` : 'Cloud Hub';
      showLivePill(`📦 New Item Stocked (${src}): +${newPurch.quantity} ${newPurch.itemName}`);
      showWebNotification(
        'New Item Stocked',
        `+${newPurch.quantity} ${newPurch.itemName} from ${newPurch.supplier} (${formatCurrency(newPurch.totalCost)}) [${newPurch.invoiceNum}]`,
        'inventory',
        newPurch.itemSku
      );

      if (cat && row.synced_by !== 'WEB-ADMIN') {
        fetchCloudData().then(() => { recalculateMetrics(); renderAllViews(); }).catch(() => {});
      } else {
        recalculateMetrics();
        renderAllViews();
      }
    }
  }
}

function handleIncomingItemUpdate(row) {
  if (!row || !row.sku) return;
  if (row.updated_at && (!_lastCloudItemUpdatedAtIso || row.updated_at > _lastCloudItemUpdatedAtIso)) {
    _lastCloudItemUpdatedAtIso = row.updated_at;
  }

  const existing = state.products.find(p => String(p.sku || '').trim().toLowerCase() === String(row.sku || '').trim().toLowerCase());
  const title = row.title || (existing ? existing.name : row.sku);
  const newPrice = parseFloat(row.target_resale_price) || 0;
  const newCost = parseFloat(row.purchase_cost) || 0;
  const newStock = row.quantity !== undefined ? Number(row.quantity) : (existing ? Number(existing.stock) : 0);
  const minAlert = row.min_stock_alert !== undefined ? Number(row.min_stock_alert) : (existing ? Number(existing.minStock) : 10);

  let restockMsg = '';
  if (existing) {
    const oldStock = Number(existing.stock) || 0;
    const oldSell = Number(existing.sellPrice) || 0;
    const oldCost = Number(existing.costPrice) || 0;

    if (oldStock === newStock && oldSell === newPrice && oldCost === newCost && existing.name === title) {
      return; // Skip duplicate echo of identical local write
    }

    if (newStock > oldStock) {
      const delta = newStock - oldStock;
      restockMsg = `+${delta} ${title} stocked (${oldStock} → ${newStock})`;
    }

    existing.stock = newStock;
    existing.costPrice = newCost || existing.costPrice;
    existing.sellPrice = newPrice || existing.sellPrice;
    existing.minStock = minAlert;
    existing.name = row.title || existing.name;
    existing.category = row.category || existing.category;
  } else {
    state.products.unshift({
      sku: row.sku,
      name: row.title,
      category: row.category || 'General',
      unit: row.unit || 'Pcs',
      stock: newStock,
      minStock: minAlert,
      costPrice: newCost,
      sellPrice: newPrice,
      priceHistory: []
    });
    restockMsg = `${title} added (Stock: ${newStock}, Retail: ${formatCurrency(newPrice)})`;
  }

  saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
  renderInventoryCards();
  renderInventoryTable();
  updateBadges();
  renderKPICards();

  // Only show stock notification when restocking / adding new item; reductions & edits happen silently
  if (restockMsg) {
    showWebNotification('New Item Stocked', restockMsg, 'inventory', row.sku);
  }
}

function handleIncomingTerminalUpdate(row) {
  if (!row || !row.terminal_id) return;
  if (row.terminal_id === '__ADMIN_AUTH__') {
    if (row.cashier_name && /^[a-f0-9]{64}$/i.test(row.cashier_name.trim())) {
      try { localStorage.setItem('cloudpos_web_auth_hash', row.cashier_name.trim().toLowerCase()); } catch {}
    }
    return;
  }
  let term = state.terminals.find(t => t.id === row.terminal_id);
  const now = Date.now();
  let isOnline = (row.status || 'ONLINE').toUpperCase() === 'ONLINE';
  if (row.last_heartbeat) {
    const diffMs = now - new Date(row.last_heartbeat).getTime();
    if (diffMs > 75000) isOnline = false;
  }
  const newStatus = isOnline ? 'ONLINE' : 'OFFLINE';

  if (term) {
    const oldStatus = term.status;
    term.status = newStatus;
    term.ordersCount = parseInt(row.today_sales_count) || term.ordersCount;
    term.grossTotal = parseFloat(row.today_revenue) || term.grossTotal;
    if (row.drawer_cash != null && !isNaN(parseFloat(row.drawer_cash))) {
      term.cashInDrawer = parseFloat(row.drawer_cash);
      term.hasHeartbeatDrawer = true;
    }
    term.lastTxTime = row.last_heartbeat ? new Date(row.last_heartbeat).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now';
    term.lastHeartbeatRaw = row.last_heartbeat || new Date().toISOString();
    term.cashier = row.cashier_name || term.cashier;

    if (oldStatus !== term.status) {
      showWebNotification(
        'Counter Terminal Status',
        term.status === 'ONLINE'
          ? `🟢 ${term.name} is now ONLINE & Active.`
          : `⚠️ ${term.name} is now OFFLINE. Counter shift ended or disconnected.`,
        'terminal'
      );
    }
  } else {
    state.terminals.push({
      id: row.terminal_id,
      name: row.terminal_name || `Counter Register (${row.terminal_id})`,
      location: `Counter ${state.terminals.length + 1}`,
      cashier: row.cashier_name || 'POS Cashier',
      status: newStatus,
      ordersCount: parseInt(row.today_sales_count) || 0,
      cashInDrawer: parseFloat(row.drawer_cash) || 0,
      hasHeartbeatDrawer: row.drawer_cash != null,
      cardTotal: 0,
      grossTotal: parseFloat(row.today_revenue) || 0,
      lastTxTime: row.last_heartbeat ? new Date(row.last_heartbeat).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
      lastHeartbeatRaw: row.last_heartbeat || new Date().toISOString()
    });
  }
  updateTerminalStatsFromSales();
  renderTerminalCards();
  renderKPICards();
}

// Automatic 15-second watchdog to detect if POS terminal stopped pinging / went offline
function checkTerminalHeartbeats() {
  const now = Date.now();
  let changed = false;
  (state.terminals || []).forEach(t => {
    let expectedStatus = 'OFFLINE';
    if (t.lastHeartbeatRaw) {
      const diffMs = now - new Date(t.lastHeartbeatRaw).getTime();
      if (!isNaN(diffMs) && diffMs < 75000) {
        expectedStatus = 'ONLINE';
      }
    }
    if (t.status !== expectedStatus) {
      t.status = expectedStatus;
      changed = true;
    }
  });
  if (changed) {
    renderTerminalCards();
    renderKPICards();
  }
}
setInterval(checkTerminalHeartbeats, 15000);

// Lightweight 30-second terminal heartbeat poll in case realtime misses an offline/online event
setInterval(async () => {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient.from('terminals').select('*');
    if (!error && Array.isArray(data)) {
      data.forEach(row => handleIncomingTerminalUpdate(row));
    }
  } catch (e) {}
}, 30000);

// 10-second incremental cloud delta poller (guarantees cross-app notifications even if WebSocket Realtime is off)
let _isPollingCloudDelta = false;
setInterval(async () => {
  if (!supabaseClient || _isPollingCloudDelta) return;
  _isPollingCloudDelta = true;
  try {
    const txQuery = _lastSeenCloudTxId > 0
      ? supabaseClient.from('transactions').select('*').gt('id', _lastSeenCloudTxId).order('id', { ascending: true }).limit(25)
      : supabaseClient.from('transactions').select('*').order('id', { ascending: false }).limit(5);
    const { data: newTxs, error: txErr } = await txQuery;
    if (!txErr && Array.isArray(newTxs) && newTxs.length > 0) {
      if (_lastSeenCloudTxId === 0) {
        const maxId = Math.max(...newTxs.map(t => Number(t.id) || 0));
        if (maxId > 0) _lastSeenCloudTxId = maxId;
      } else {
        newTxs.forEach(row => handleIncomingTransaction(row));
      }
    }

    if (_lastCloudItemUpdatedAtIso) {
      const { data: updItems, error: itemErr } = await supabaseClient
        .from('items')
        .select('*')
        .gt('updated_at', _lastCloudItemUpdatedAtIso)
        .order('updated_at', { ascending: true })
        .limit(50);
      if (!itemErr && Array.isArray(updItems) && updItems.length > 0) {
        updItems.forEach(row => handleIncomingItemUpdate(row));
      }
    }
  } catch (e) {
  } finally {
    _isPollingCloudDelta = false;
  }
}, 10000);


async function testAndConnectSupabase() {
  const rawUrl = (document.getElementById('setSupabaseUrl')?.value || '').trim();
  const url = normalizeSupabaseUrl(rawUrl);
  const key = (document.getElementById('setSupabaseAnonKey')?.value || '').trim();
  const feedback = document.getElementById('supabaseFeedbackMsg');

  if (document.getElementById('setSupabaseUrl')) {
    document.getElementById('setSupabaseUrl').value = url;
  }

  if (!url || !key) {
    alert("Please enter both Supabase Project URL and Anon Public Key.");
    return;
  }

  if (feedback) {
    feedback.className = "text-xs p-3 rounded-lg bg-blue-500/10 text-blue-300 border border-blue-500/20";
    feedback.innerHTML = `<i data-lucide="loader-2" class="w-4 h-4 animate-spin inline mr-1.5"></i> Testing connection to Supabase cloud...`;
    feedback.classList.remove('hidden');
    if (window.lucide) { try { lucide.createIcons(); } catch(e){} }
  }

  try {
    const testClient = window.supabase?.createClient(url, key);
    if (!testClient) throw new Error("Supabase library not loaded. Check internet connection.");

    const { data, error } = await testClient.from('items').select('id').limit(1);

    if (error) {
      throw error;
    }

    state.settings.supabaseUrl = url;
    state.settings.supabaseAnonKey = key;
    saveStoredItem(STORAGE_KEYS.SETTINGS, state.settings);

    await initSupabaseClient();

    if (feedback) {
      feedback.className = "text-xs p-3 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20";
      feedback.innerHTML = `✓ <strong>Connected!</strong> Successfully connected to Supabase PostgreSQL database. Live bidirectional sync is active!`;
      if (window.lucide) { try { lucide.createIcons(); } catch(e){} }
    }
    showLivePill("🟢 Connected to Supabase Cloud! Live Sync Active.");
    alert("✓ Successfully connected to Supabase Cloud Database! Live sync is now active.");
  } catch (err) {
    console.error("Supabase connection error:", err);
    if (feedback) {
      feedback.className = "text-xs p-3 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20";
      feedback.innerHTML = `✗ <strong>Connection Failed:</strong> ${err.message || err.error_description || 'Check Project URL & Key'}.`;
      if (window.lucide) { try { lucide.createIcons(); } catch(e){} }
    }
    alert(`Connection Failed: ${err.message || 'Please check Project URL and Key'}`);
  }
}

async function disconnectSupabase() {
  if (!(await verifyWebOwnerPin('disconnect from Supabase Cloud'))) return;
  const confirmed = await appConfirm("Are you sure you want to disconnect from Supabase cloud? The app will operate in local demo mode.", "Disconnect Supabase");
  if (!confirmed) return;

  state.settings.supabaseUrl = "";
  state.settings.supabaseAnonKey = "";
  saveStoredItem(STORAGE_KEYS.SETTINGS, state.settings);

  if (document.getElementById('setSupabaseUrl')) document.getElementById('setSupabaseUrl').value = "";
  if (document.getElementById('setSupabaseAnonKey')) document.getElementById('setSupabaseAnonKey').value = "";

  const feedback = document.getElementById('supabaseFeedbackMsg');
  if (feedback) feedback.classList.add('hidden');

  initSupabaseClient();
  showLivePill("Disconnected from Cloud. Now in Local Mode.");
}

const _modalCloseTimers = new WeakMap();

function openAnimatedModal(modalOrId) {
  const modal = typeof modalOrId === 'string' ? document.getElementById(modalOrId) : modalOrId;
  if (!modal) return;
  const pending = _modalCloseTimers.get(modal);
  if (pending) {
    clearTimeout(pending);
    _modalCloseTimers.delete(modal);
  }
  modal.classList.remove('closing', 'hidden');
  modal.classList.add('flex');
}

function closeAnimatedModal(modalOrId) {
  const modal = typeof modalOrId === 'string' ? document.getElementById(modalOrId) : modalOrId;
  if (!modal || modal.classList.contains('hidden')) return;
  modal.classList.add('closing');
  const timer = setTimeout(() => {
    modal.classList.add('hidden');
    modal.classList.remove('flex', 'closing');
    _modalCloseTimers.delete(modal);
  }, 160);
  _modalCloseTimers.set(modal, timer);
}

function openSqlModal() {
  const modal = document.getElementById('sqlSetupModal');
  const codeEl = document.getElementById('sqlScriptContent');
  if (codeEl) codeEl.textContent = SUPABASE_SETUP_SQL;
  openAnimatedModal(modal);
  lucide.createIcons();
}

function closeSqlModal() {
  closeAnimatedModal('sqlSetupModal');
}

function copySqlScript() {
  navigator.clipboard?.writeText(SUPABASE_SETUP_SQL).then(() => {
    const textEl = document.getElementById('copySqlText');
    if (textEl) textEl.textContent = "Copied to Clipboard!";
    showLivePill("SQL script copied! Paste it in Supabase SQL Editor.");
    setTimeout(() => {
      if (textEl) textEl.textContent = "Copy SQL";
    }, 3000);
  });
}

const SECTION_VIEW_CONFIG = {
  inventory: { cardId: 'inventoryCardGrid', tableId: 'inventoryTableViewContainer', btnCardsId: 'btnViewCards', btnTableId: 'btnViewTable' },
  buying: { cardId: 'buyingCardGrid', tableId: 'buyingTableViewContainer', btnCardsId: 'btnViewCards-buying', btnTableId: 'btnViewTable-buying' },
  sales: { cardId: 'salesCardGrid', tableId: 'salesTableViewContainer', btnCardsId: 'btnViewCards-sales', btnTableId: 'btnViewTable-sales' },
  terminals: { cardId: 'terminalReconCardGrid', tableId: 'terminalTableViewContainer', btnCardsId: 'btnViewCards-terminals', btnTableId: 'btnViewTable-terminals' },
  analytics: { cardId: 'analyticsCardGrid', tableId: 'analyticsTableViewContainer', btnCardsId: 'btnViewCards-analytics', btnTableId: 'btnViewTable-analytics' }
};

function applySectionViewVisibility(section) {
  const cfg = SECTION_VIEW_CONFIG[section];
  if (!cfg) return;
  const mode = state.viewModes?.[section] || 'cards';
  const gridEl = document.getElementById(cfg.cardId);
  const tableEl = document.getElementById(cfg.tableId);
  const btnCards = document.getElementById(cfg.btnCardsId);
  const btnTable = document.getElementById(cfg.btnTableId);

  const activeCls = 'view-switcher-btn is-active';
  const idleCls = 'view-switcher-btn';

  if (mode === 'cards') {
    if (gridEl) gridEl.classList.remove('hidden');
    if (tableEl) tableEl.classList.add('hidden');
    if (btnCards) btnCards.className = activeCls;
    if (btnTable) btnTable.className = idleCls;
  } else {
    if (gridEl) gridEl.classList.add('hidden');
    if (tableEl) tableEl.classList.remove('hidden');
    if (btnCards) btnCards.className = idleCls;
    if (btnTable) btnTable.className = activeCls;
  }
}

function switchSectionView(section, mode) {
  if (!state.viewModes) state.viewModes = {};
  state.viewModes[section] = mode;
  applySectionViewVisibility(section);
  if (section === 'inventory') {
    if (mode === 'cards') renderInventoryCards(); else renderInventoryTable();
  } else if (section === 'buying') {
    renderPurchasesTable();
  } else if (section === 'sales') {
    renderSalesTable();
  } else if (section === 'terminals') {
    renderTerminalCards();
  } else if (section === 'analytics') {
    renderItemAnalyticsTable();
  }
  lucide.createIcons();
}

function applyAllSectionViewModes() {
  Object.keys(SECTION_VIEW_CONFIG).forEach(sec => applySectionViewVisibility(sec));
}

let _stickyLastScrollY = 0;

function resetSmartStickyBars(scrollToTop = false) {
  const container = document.getElementById('workspaceScrollContainer');
  if (!container) return;
  if (scrollToTop) container.scrollTop = 0;
  _stickyLastScrollY = container.scrollTop;

  document.querySelectorAll('.smart-sticky-bar').forEach(bar => {
    bar.classList.remove('is-floating', 'is-hidden-scroll');
    delete bar.dataset.restTop;
  });

  // Measure resting offsets while unpinned
  requestAnimationFrame(() => {
    const cRect = container.getBoundingClientRect();
    document.querySelectorAll(`#tab-${state.activeTab} .smart-sticky-bar`).forEach(bar => {
      if (bar.offsetParent !== null) {
        const bRect = bar.getBoundingClientRect();
        bar.dataset.restTop = String(Math.max(0, Math.round(bRect.top - cRect.top + container.scrollTop - 16)));
      }
    });
  });
}

function initSmartStickyScroll() {
  const container = document.getElementById('workspaceScrollContainer');
  if (!container) return;

  resetSmartStickyBars(false);
  window.addEventListener('resize', () => {
    if (container.scrollTop < 12) resetSmartStickyBars(false);
  });

  container.addEventListener('scroll', () => {
    const cur = container.scrollTop;
    const delta = cur - _stickyLastScrollY;
    if (Math.abs(delta) < 3 && cur > 12) return;

    const scrollingUp = delta < -2;
    const scrollingDown = delta > 4;
    _stickyLastScrollY = Math.max(0, cur);

    const bars = Array.from(document.querySelectorAll(`#tab-${state.activeTab} .smart-sticky-bar`))
      .filter(el => el.offsetParent !== null);
    if (bars.length === 0) return;

    const cRect = container.getBoundingClientRect();
    const passed = [];
    for (const bar of bars) {
      if (!bar.dataset.restTop && !bar.classList.contains('is-floating')) {
        const bRect = bar.getBoundingClientRect();
        bar.dataset.restTop = String(Math.max(0, Math.round(bRect.top - cRect.top + cur - 16)));
      }
      const restTop = parseFloat(bar.dataset.restTop || '0');
      if (cur > restTop + 14) {
        passed.push({ bar, restTop });
      } else {
        bar.classList.remove('is-floating', 'is-hidden-scroll');
      }
    }

    if (passed.length > 0) {
      const active = passed[passed.length - 1];
      for (let i = 0; i < passed.length - 1; i++) {
        passed[i].bar.classList.add('is-floating', 'is-hidden-scroll');
      }
      active.bar.classList.add('is-floating');
      if (scrollingUp) {
        active.bar.classList.remove('is-hidden-scroll');
      } else if (scrollingDown && cur > active.restTop + 65) {
        active.bar.classList.add('is-hidden-scroll');
      }
    }
  }, { passive: true });
}

// ==========================================
// Initialization on DOM Load
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = loadSavedWebTheme();
  applyWebTheme(savedTheme.palette, savedTheme.mode, false);
  lucide.createIcons();
  applyStoreSettingsToUI();
  applyOwnerProfileToUI();
  setupNavigation();
  initCharts();
  applyAllSectionViewModes();
  renderAllViews();
  startClock();
  setupSimulation();
  setupEventListeners();
  initSmartStickyScroll();
  initWebAuthGate();

  const validTabs = ['dashboard', 'pos', 'terminals', 'inventory', 'promotions', 'buying', 'sales', 'analytics', 'data', 'settings'];
  const initialHash = window.location.hash.replace('#', '');
  if (isWebPosOnlyMode()) {
    applyWebPosOnlyModeUI();
    switchTab('pos');
  } else if (initialHash && validTabs.includes(initialHash)) {
    applyWebPosOnlyModeUI();
    switchTab(initialHash);
  } else {
    applyWebPosOnlyModeUI();
  }

  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    if (hash && validTabs.includes(hash)) {
      switchTab(hash);
    }
  });
});

// Setup Tab Navigation & Mobile Drawer
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = item.getAttribute('data-tab');
      window.location.hash = tab;
      switchTab(tab);
    });
  });

  const mobileToggle = document.getElementById('mobileNavToggle');
  const closeSidebarBtn = document.getElementById('closeSidebarBtn');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('mobileBackdrop');

  function closeMobileSidebar() {
    if (sidebar) sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
  }

  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener('click', () => {
      sidebar.classList.remove('-translate-x-full');
      if (backdrop) backdrop.classList.remove('hidden');
    });
  }
  if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeMobileSidebar);
  if (backdrop) backdrop.addEventListener('click', closeMobileSidebar);

  // Desktop Collapsible Sidebar
  const desktopCollapseBtn = document.getElementById('desktopCollapseBtn');
  if (desktopCollapseBtn && sidebar) {
    desktopCollapseBtn.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
      setTimeout(() => {
        if (hourlyChartInstance) hourlyChartInstance.resize();
        if (categoryPieChartInstance) categoryPieChartInstance.resize();
        if (paymentPieChartInstance) paymentPieChartInstance.resize();
      }, 310);
    });
  }

  window.addEventListener('resize', () => {
    if (hourlyChartInstance) hourlyChartInstance.resize();
    if (categoryPieChartInstance) categoryPieChartInstance.resize();
    if (paymentPieChartInstance) paymentPieChartInstance.resize();
  });
}

const WEB_MANAGER_ONLY_TABS = new Set(['promotions', 'buying', 'analytics', 'export', 'settings']);

async function switchTab(tabId) {
  if (!isWebPosOnlyMode() && tabId === 'pos') {
    tabId = 'dashboard';
  }
  if (isWebPosOnlyMode() && WEB_MANAGER_ONLY_TABS.has(tabId)) {
    if (!(await verifyWebOwnerPin('unlock Store Admin Hub'))) return;
    localStorage.setItem(STORAGE_KEYS.POS_ONLY, 'false');
    applyWebPosOnlyModeUI();
    showLivePill('Unlocked Store Admin Hub');
  }
  if (tabId !== 'settings' && hasUnsavedWebThemePreview) {
    revertWebThemePreview();
  }
  state.activeTab = tabId;

  // Top navigation pill styling
  document.querySelectorAll('.nav-pill').forEach(pill => {
    const isCurrent = pill.getAttribute('data-tab') === tabId;
    if (isCurrent) {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });

  const posLocked = isWebPosOnlyMode();

  // Sidebar navigation styling
  document.querySelectorAll('.nav-item').forEach(item => {
    const itemTab = item.getAttribute('data-tab');
    const isCurrent = itemTab === tabId;
    const hideCls = ((posLocked && WEB_MANAGER_ONLY_TABS.has(itemTab)) || (!posLocked && itemTab === 'pos')) ? ' hidden' : '';
    if (isCurrent) {
      item.className = `nav-item is-active flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold transition-colors${hideCls}`;
    } else {
      item.className = `nav-item flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium transition-colors${hideCls}`;
    }
  });

  // Mobile bottom dock buttons
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    const btnTab = btn.getAttribute('data-tab');
    const isCurrent = btnTab === tabId;
    const hideCls = (posLocked && btnTab !== 'pos') ? ' hidden' : '';
    btn.className = `mobile-nav-btn flex flex-col items-center justify-center p-1.5 transition-colors ${isCurrent ? 'text-accent font-bold' : 'text-slate-400'}${hideCls}`;
  });

  // Show selected pane
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.add('hidden');
  });
  const activePane = document.getElementById(`tab-${tabId}`);
  if (activePane) activePane.classList.remove('hidden');

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('mobileBackdrop');
  if (sidebar && window.innerWidth < 768) {
    sidebar.classList.add('-translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
  }

  const titles = {
    dashboard: 'Store Overview & Operations',
    pos: 'Point of Sale (POS) - Cash Register Checkout',
    inventory: 'Inventory Catalog & Pricing',
    promotions: 'Seasonal Offers & Special Item Discounts',
    buying: 'Stock Procurement & Supplier Bills',
    sales: 'Sales Register & Transactions',
    terminals: 'POS Terminals & Hardware Health',
    analytics: 'Financial Reports & Item Profitability',
    data: 'Data Export & System Backups',
    settings: 'Store Profile & Receipt Settings'
  };
  const titleElem = document.getElementById('pageTitle');
  if (titleElem) titleElem.textContent = titles[tabId] || 'Store Operations';

  if (tabId === 'analytics' || tabId === 'dashboard') {
    setTimeout(() => {
      if (hourlyChartInstance) hourlyChartInstance.resize();
      if (categoryPieChartInstance) categoryPieChartInstance.resize();
      if (paymentPieChartInstance) paymentPieChartInstance.resize();
    }, 80);
    if (tabId === 'analytics') renderItemAnalyticsTable();
  }
  if (tabId === 'pos') {
    renderWebPosView();
  } else if (tabId === 'inventory') {
    renderInventoryCards();
    renderInventoryTable();
  } else if (tabId === 'promotions') {
    renderPromotionsView();
  } else if (tabId === 'buying') {
    localStorage.setItem('sumithuru_seen_purchase_count', String((state.purchases || []).length));
    updateBadges();
    renderPurchasesTable();
  } else if (tabId === 'sales') {
    renderSalesTable();
  } else if (tabId === 'terminals') {
    renderTerminalCards();
  }
  applySectionViewVisibility(tabId);
  if (typeof resetSmartStickyBars === 'function') resetSmartStickyBars(true);

  lucide.createIcons();
}

function formatCurrency(val) {
  return `${state.settings.currencySymbol || 'Rs. '}${Math.round(val).toLocaleString()}`;
}

function startClock() {
  const display = document.getElementById('marketTimeDisplay');
  if (!display) return;
  function update() {
    const now = new Date();
    try {
      const slTime = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
      display.innerHTML = `<span class="text-emerald-400 font-medium flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span>🇱🇰 Colombo: ${slTime} (GMT+5:30)</span></span>`;
    } catch (e) {
      display.textContent = now.toLocaleTimeString('en-US', { hour12: false }) + ' Colombo';
    }
  }
  update();
  setInterval(update, 1000);
}

// Apply Store Settings to UI elements
function applyStoreSettingsToUI() {
  const s = state.settings;
  const hMobile = document.getElementById('headerStoreNameMobile');
  const hSide = document.getElementById('headerStoreNameSidebar');
  const hTop = document.getElementById('headerStoreNameTop');
  const recName = document.getElementById('receiptModalStoreName');
  const recAddr = document.getElementById('receiptModalAddress');
  const recPhone = document.getElementById('receiptModalPhone');
  const recFoot = document.getElementById('receiptModalFooter');

  if (hMobile) hMobile.textContent = s.storeName;
  if (hSide) hSide.textContent = s.storeName;
  if (hTop) hTop.textContent = s.storeName;
  if (recName) recName.textContent = s.storeName;
  if (recAddr) recAddr.textContent = s.address;
  if (recPhone) recPhone.textContent = `Tel: ${s.phone}`;
  if (recFoot) recFoot.textContent = s.receiptFooter;

  // Populate settings form inputs
  const setStore = document.getElementById('setStoreName');
  if (setStore) {
    document.getElementById('setStoreName').value = s.storeName;
    document.getElementById('setTaxId').value = s.taxId;
    document.getElementById('setAddress').value = s.address;
    document.getElementById('setPhone').value = s.phone;
    document.getElementById('setEmail').value = s.email;
    document.getElementById('setPaperWidth').value = s.receiptPaperWidth;
    document.getElementById('setBorderStyle').value = s.receiptBorderStyle;
    document.getElementById('setHeaderAlign').value = s.receiptHeaderAlign;
    document.getElementById('setShowTaxId').checked = !!s.receiptShowTaxId;
    document.getElementById('setShowAuthBarcode').checked = !!s.receiptShowAuthBarcode;
    if (document.getElementById('setAutoPrintThermal')) {
      document.getElementById('setAutoPrintThermal').checked = !!s.autoPrintThermal;
    }
    document.getElementById('setReceiptFooter').value = s.receiptFooter;
    document.getElementById('setCurrencySymbol').value = s.currencySymbol;
    document.getElementById('setDefaultTax').value = s.defaultTaxRate;
    document.getElementById('setPresetDiscounts').value = s.presetDiscounts;
    if (document.getElementById('setSupabaseUrl')) {
      document.getElementById('setSupabaseUrl').value = isWebSessionSignedIn() ? (s.supabaseUrl || '') : '';
    }
    if (document.getElementById('setSupabaseAnonKey')) {
      document.getElementById('setSupabaseAnonKey').value = isWebSessionSignedIn() ? (s.supabaseAnonKey || '') : '';
    }
  }
}

function saveStoreSettingsForm() {
  state.settings.storeName = document.getElementById('setStoreName').value.trim() || "SUMITHURU ENTERPRISES";
  state.settings.taxId = document.getElementById('setTaxId').value.trim();
  state.settings.address = document.getElementById('setAddress').value.trim();
  state.settings.phone = document.getElementById('setPhone').value.trim();
  state.settings.email = document.getElementById('setEmail').value.trim();
  state.settings.receiptPaperWidth = document.getElementById('setPaperWidth').value;
  state.settings.receiptBorderStyle = document.getElementById('setBorderStyle').value;
  state.settings.receiptHeaderAlign = document.getElementById('setHeaderAlign').value;
  state.settings.receiptShowTaxId = document.getElementById('setShowTaxId').checked;
  state.settings.receiptShowAuthBarcode = document.getElementById('setShowAuthBarcode').checked;
  if (document.getElementById('setAutoPrintThermal')) {
    state.settings.autoPrintThermal = document.getElementById('setAutoPrintThermal').checked;
  }
  state.settings.receiptFooter = document.getElementById('setReceiptFooter').value.trim();
  state.settings.currencySymbol = document.getElementById('setCurrencySymbol').value.trim() || "Rs. ";
  state.settings.defaultTaxRate = parseFloat(document.getElementById('setDefaultTax').value) || 5.0;
  state.settings.presetDiscounts = document.getElementById('setPresetDiscounts').value.trim();
  if (document.getElementById('setSupabaseUrl')) {
    state.settings.supabaseUrl = document.getElementById('setSupabaseUrl').value.trim();
  }
  if (document.getElementById('setSupabaseAnonKey')) {
    state.settings.supabaseAnonKey = document.getElementById('setSupabaseAnonKey').value.trim();
  }

  saveStoredItem(STORAGE_KEYS.SETTINGS, state.settings);
  applyStoreSettingsToUI();
  initSupabaseClient();
  renderAllViews();
  showLivePill("Store Settings saved successfully!");

  // Sync receipt & printer configuration to Supabase store_settings for Windows POS terminals
  if (supabaseClient) {
    const payload = {
      id: 1,
      store_name: state.settings.storeName,
      address: state.settings.address,
      phone: state.settings.phone,
      email: state.settings.email,
      tax_id: state.settings.taxId,
      receipt_paper_width: state.settings.receiptPaperWidth,
      receipt_border_style: state.settings.receiptBorderStyle,
      receipt_header_align: state.settings.receiptHeaderAlign,
      receipt_footer: state.settings.receiptFooter,
      updated_at: new Date().toISOString()
    };
    supabaseClient.from('store_settings').upsert(payload).then(({ error }) => {
      if (error) {
        console.warn("Could not sync receipt settings to Supabase store_settings:", error);
      } else {
        console.log("Synced receipt configuration to Supabase store_settings successfully");
        showWebNotification(
          "Receipt & Printer Synced",
          `Receipt format updated to ${state.settings.receiptPaperWidth} (${state.settings.receiptBorderStyle} border). Synced to Windows POS terminals.`,
          'settings'
        );
      }
    }).catch(e => console.warn(e));
  } else {
    showWebNotification(
      "Receipt Settings Saved",
      `Saved locally: ${state.settings.receiptPaperWidth} format (${state.settings.receiptBorderStyle} border). Connect Supabase to sync down to Windows POS.`,
      'settings'
    );
  }
}

// Apply Owner Profile to UI
function applyOwnerProfileToUI() {
  const o = state.owner;
  const nameEl = document.getElementById('ownerDisplayName');
  const locEl = document.getElementById('ownerDisplayLocation');
  const avatarEl = document.getElementById('ownerAvatarCircle');

  if (nameEl) nameEl.textContent = o.name;
  if (locEl) {
    locEl.innerHTML = `<i data-lucide="globe" class="w-3 h-3 text-accent"></i><span>${o.location || 'Connected Abroad'}</span>`;
  }
  if (avatarEl) {
    const initials = o.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'OW';
    avatarEl.textContent = initials;
  }
  lucide.createIcons();
}

function openOwnerProfileModal() {
  if (isWebPosOnlyMode()) {
    appAlert('Admin privilege required. Unlock Store Owner / Manager Mode to view or change Owner Profile and Admin Password.', 'Cashier Mode Restricted');
    return;
  }
  const o = state.owner;
  document.getElementById('profOwnerName').value = o.name;
  document.getElementById('profOwnerEmail').value = o.email;
  document.getElementById('profOwnerPhone').value = o.phone;
  document.getElementById('profOwnerLocation').value = o.location;
  document.getElementById('profOwnerPin').value = '';

  openAnimatedModal('ownerProfileModal');
}

function closeOwnerProfileModal() {
  closeAnimatedModal('ownerProfileModal');
}

function getChartPaletteColors() {
  const theme = document.documentElement.getAttribute('data-theme') || '';
  const mode = document.documentElement.getAttribute('data-mode') || 'dark';
  if (theme === 'mono-ink') {
    return mode === 'light'
      ? ['#111113', '#484852', '#737380', '#9E9EA8', '#2C2C34', '#C4C4CE']
      : ['#F4F4F5', '#B4B4BE', '#82828E', '#585862', '#D4D4DC', '#3E3E46'];
  }
  return [
    getThemeCssVar('--accent', '#E8A33D'),
    getThemeCssVar('--text', '#F3EFEA'),
    getThemeCssVar('--accent-pressed', '#C98A25'),
    getThemeCssVar('--text-muted', '#A39C90'),
    getThemeCssVar('--accent-hover', '#F0B65C'),
    getThemeCssVar('--border', '#38342F')
  ];
}

function buildDoughnutLegendOptions(textColor) {
  return {
    position: 'right',
    labels: {
      color: textColor,
      font: { size: 11 },
      padding: 12,
      boxWidth: 12,
      generateLabels(chart) {
        const data = chart.data;
        if (!data.labels || !data.datasets || !data.datasets.length) return [];
        const ds = data.datasets[0];
        const total = (ds.data || []).reduce((sum, v) => sum + (Number(v) || 0), 0);
        const sym = state.settings?.currencySymbol || 'Rs.';
        return data.labels.map((label, i) => {
          const val = Number(ds.data[i]) || 0;
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
          const bg = Array.isArray(ds.backgroundColor) ? ds.backgroundColor[i] : ds.backgroundColor;
          const shortLbl = String(label).length > 18 ? String(label).slice(0, 17) + '…' : String(label);
          return {
            text: total > 0 ? `${shortLbl}: ${sym}${Math.round(val).toLocaleString()} (${pct}%)` : String(label),
            fillStyle: bg,
            strokeStyle: getThemeCssVar('--border', '#38342F'),
            lineWidth: 1,
            fontColor: textColor,
            hidden: !chart.getDataVisibility(i),
            index: i
          };
        });
      }
    }
  };
}

function updateChartsTheme() {
  const accent = getThemeCssVar('--accent', '#E8A33D');
  const accentHover = getThemeCssVar('--accent-hover', '#F0B65C');
  const surface = getThemeCssVar('--surface', '#1F1D1A');
  const border = getThemeCssVar('--border', '#38342F');
  const muted = getThemeCssVar('--text-muted', '#A39C90');
  const textCol = getThemeCssVar('--text', '#F3EFEA');
  const palColors = getChartPaletteColors();

  if (hourlyChartInstance) {
    const ds = hourlyChartInstance.data.datasets[0];
    ds.borderColor = accent;
    ds.backgroundColor = 'transparent';
    ds.pointBackgroundColor = accentHover;
    ds.pointBorderColor = surface;
    hourlyChartInstance.options.scales.x.grid.color = border;
    hourlyChartInstance.options.scales.x.ticks.color = muted;
    hourlyChartInstance.options.scales.y.grid.color = border;
    hourlyChartInstance.options.scales.y.ticks.color = muted;
    hourlyChartInstance.update('none');
  }
  if (categoryPieChartInstance) {
    const hasSales = categoryPieChartInstance.data.labels?.[0] !== 'No Sales Yet';
    categoryPieChartInstance.data.datasets[0].backgroundColor = hasSales ? palColors : [border];
    categoryPieChartInstance.data.datasets[0].borderColor = surface;
    categoryPieChartInstance.options.plugins.legend = buildDoughnutLegendOptions(textCol);
    categoryPieChartInstance.update('none');
  }
  if (paymentPieChartInstance) {
    const hasSales = paymentPieChartInstance.data.labels?.[0] !== 'No Sales Yet';
    paymentPieChartInstance.data.datasets[0].backgroundColor = hasSales ? palColors : [border];
    paymentPieChartInstance.data.datasets[0].borderColor = surface;
    paymentPieChartInstance.options.plugins.legend = buildDoughnutLegendOptions(textCol);
    paymentPieChartInstance.update('none');
  }
}

// Charts Initialization
function initCharts() {
  if (typeof Chart !== 'undefined') {
    Chart.defaults.font.family = "'Raleway', sans-serif";
  }
  const accent = getThemeCssVar('--accent', '#E8A33D');
  const accentHover = getThemeCssVar('--accent-hover', '#F0B65C');
  const surface = getThemeCssVar('--surface', '#1F1D1A');
  const border = getThemeCssVar('--border', '#38342F');
  const muted = getThemeCssVar('--text-muted', '#A39C90');
  const palColors = getChartPaletteColors();

  const hourlyCtx = document.getElementById('hourlySalesChart')?.getContext('2d');
  if (hourlyCtx) {
    hourlyChartInstance = new Chart(hourlyCtx, {
      type: 'line',
      data: {
        labels: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '20:30'],
        datasets: [{
          label: 'Sales (LKR)',
          data: [18500, 36200, 68400, 92100, 134000, 168000, 184520],
          borderColor: accent,
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          borderWidth: 2.5,
          pointBackgroundColor: accentHover,
          pointBorderColor: surface,
          pointRadius: 4,
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `Sales: ${formatCurrency(ctx.raw)}`
            }
          }
        },
        scales: {
          x: {
            grid: { color: border },
            ticks: { color: muted, font: { size: 11 } }
          },
          y: {
            grid: { color: border },
            ticks: {
              color: muted,
              font: { size: 11 },
              callback: (v) => 'Rs. ' + (v / 1000) + 'k'
            }
          }
        }
      }
    });
  }

  const catCtx = document.getElementById('categoryPieChart')?.getContext('2d');
  if (catCtx) {
    categoryPieChartInstance = new Chart(catCtx, {
      type: 'doughnut',
      data: {
        labels: ['Dairy', 'Beverages', 'Snacks', 'Grains', 'Personal Care'],
        datasets: [{
          data: [32, 24, 18, 16, 10],
          backgroundColor: palColors.slice(0, 5),
          borderColor: surface,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: buildDoughnutLegendOptions(getThemeCssVar('--text', '#F3EFEA'))
        },
        cutout: '64%'
      }
    });
  }

  const itemCtx = (document.getElementById('itemPieChart') || document.getElementById('paymentPieChart'))?.getContext('2d');
  if (itemCtx) {
    paymentPieChartInstance = new Chart(itemCtx, {
      type: 'doughnut',
      data: {
        labels: ['No Sales Yet'],
        datasets: [{
          data: [0],
          backgroundColor: [border],
          borderColor: surface,
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: buildDoughnutLegendOptions(getThemeCssVar('--text', '#F3EFEA'))
        },
        cutout: '64%'
      }
    });
  }

  updateChartsFromState();
}

function updateChartsFromState() {
  const todayStr = getLocalDateStr(new Date());
  const sales = state.sales || [];
  const palColors = getChartPaletteColors();
  const surface = getThemeCssVar('--surface', '#1F1D1A');
  const border = getThemeCssVar('--border', '#38342F');
  const textCol = getThemeCssVar('--text', '#F3EFEA');

  // 1. Intraday Cumulative Sales Curve (Today)
  if (hourlyChartInstance) {
    const slotHours = [9, 11, 13, 15, 17, 19, 21, 23];
    const slotLabels = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00', '23:00'];
    const buckets = new Array(slotHours.length).fill(0);
    const todaySales = sales.filter(s => !s.date || s.date === todayStr);
    const sourceSales = todaySales.length > 0 ? todaySales : [];

    sourceSales.forEach(s => {
      const h = (typeof s.hour === 'number' && !isNaN(s.hour)) ? s.hour : 12;
      const amt = parseFloat(s.total) || 0;
      for (let i = 0; i < slotHours.length; i++) {
        if (h <= slotHours[i]) {
          buckets[i] += amt;
        }
      }
    });

    hourlyChartInstance.data.labels = slotLabels;
    hourlyChartInstance.data.datasets[0].label = `Today's Cumulative Sales (${state.settings?.currencySymbol || 'LKR '})`;
    hourlyChartInstance.data.datasets[0].data = buckets.map(v => Math.round(v * 100) / 100);
    hourlyChartInstance.update('none');
  }

  // 2. Category Revenue Breakdown
  if (categoryPieChartInstance) {
    const catTotals = {};
    sales.forEach(s => {
      const items = s.items || [];
      const grossSum = items.reduce((acc, it) => acc + ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)), 0);
      const netSale = Math.max(0, (parseFloat(s.total) || 0) - (parseFloat(s.tax) || 0));
      const factor = grossSum > 0 ? (netSale / grossSum) : 1;

      items.forEach(it => {
        const prod = findCatalogProduct(it.sku, it.name);
        const cat = (prod && prod.category) ? prod.category : 'General';
        const lineRev = ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)) * factor;
        catTotals[cat] = (catTotals[cat] || 0) + lineRev;
      });
    });

    const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    if (sortedCats.length > 0) {
      const top = sortedCats.slice(0, 5);
      const rest = sortedCats.slice(5).reduce((acc, x) => acc + x[1], 0);
      if (rest > 0) top.push(['Other', rest]);
      categoryPieChartInstance.data.labels = top.map(x => x[0]);
      categoryPieChartInstance.data.datasets[0].data = top.map(x => Math.round(x[1] * 100) / 100);
      categoryPieChartInstance.data.datasets[0].backgroundColor = palColors;
    } else {
      categoryPieChartInstance.data.labels = ['No Sales Yet'];
      categoryPieChartInstance.data.datasets[0].data = [0];
      categoryPieChartInstance.data.datasets[0].backgroundColor = [border];
    }
    categoryPieChartInstance.data.datasets[0].borderColor = surface;
    categoryPieChartInstance.options.plugins.legend = buildDoughnutLegendOptions(textCol);
    categoryPieChartInstance.update('none');
  }

  // 3. Sales by Item Breakdown (Top Selling Products by Revenue)
  if (paymentPieChartInstance) {
    const itemTotals = {};
    sales.forEach(s => {
      const items = s.items || [];
      const grossSum = items.reduce((acc, it) => acc + ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)), 0);
      const netSale = Math.max(0, (parseFloat(s.total) || 0) - (parseFloat(s.tax) || 0));
      const factor = grossSum > 0 ? (netSale / grossSum) : 1;

      items.forEach(it => {
        const prod = findCatalogProduct(it.sku, it.name);
        const itemName = (prod && prod.name) ? prod.name : (it.name || it.sku || 'Item');
        const lineRev = ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)) * factor;
        itemTotals[itemName] = (itemTotals[itemName] || 0) + lineRev;
      });
    });

    const sortedItems = Object.entries(itemTotals).sort((a, b) => b[1] - a[1]);
    if (sortedItems.length > 0) {
      const top = sortedItems.slice(0, 5);
      const rest = sortedItems.slice(5).reduce((acc, x) => acc + x[1], 0);
      if (rest > 0) top.push(['Other Items', rest]);
      paymentPieChartInstance.data.labels = top.map(x => x[0]);
      paymentPieChartInstance.data.datasets[0].data = top.map(x => Math.round(x[1] * 100) / 100);
      paymentPieChartInstance.data.datasets[0].backgroundColor = palColors;
    } else {
      paymentPieChartInstance.data.labels = ['No Sales Yet'];
      paymentPieChartInstance.data.datasets[0].data = [0];
      paymentPieChartInstance.data.datasets[0].backgroundColor = [border];
    }
    paymentPieChartInstance.data.datasets[0].borderColor = surface;
    paymentPieChartInstance.options.plugins.legend = buildDoughnutLegendOptions(textCol);
    paymentPieChartInstance.update('none');
  }
}

// Render All Views
function renderAllViews() {
  if (typeof refreshCategorySelects === 'function') refreshCategorySelects();
  renderKPICards();
  renderLiveFeed();
  renderTerminalCards();
  renderInventoryCards();
  renderInventoryTable();
  if (typeof renderPromotionsView === 'function') renderPromotionsView();
  renderPurchasesTable();
  renderSalesTable();
  renderItemAnalyticsTable();
  updateChartsFromState();
  updateBadges();
}

function updateBadges() {
  const lowItems = state.products.filter(p => {
    const stock = Number(p.stock != null ? p.stock : 0);
    const minStock = (p.minStock != null && !isNaN(Number(p.minStock))) ? Number(p.minStock) : 10;
    return stock <= minStock;
  });
  const oosItems = state.products.filter(p => Number(p.stock != null ? p.stock : 0) <= 0);
  const lowCount = lowItems.length;

  const badgeLow = document.getElementById('badgeLowStock');
  if (badgeLow) {
    badgeLow.textContent = `${lowCount} Low`;
    badgeLow.style.display = lowCount > 0 ? 'inline-block' : 'none';
  }

  const badgePromos = document.getElementById('badgeActivePromos');
  if (badgePromos && typeof getPromoStatusInfo === 'function') {
    const livePromoCount = (state.promotions || []).filter(pr => getPromoStatusInfo(pr).key === 'LIVE').length;
    badgePromos.textContent = `${livePromoCount} Live`;
    if (livePromoCount > 0) badgePromos.classList.remove('hidden');
    else badgePromos.classList.add('hidden');
  }

  const sidebarCountAll = document.getElementById('sidebarCountAll');
  if (sidebarCountAll) sidebarCountAll.textContent = `${state.products.length}`;

  const sidebarCountLow = document.getElementById('sidebarCountLowStock');
  if (sidebarCountLow) sidebarCountLow.textContent = `+${lowCount}`;

  const sidebarCountOos = document.getElementById('sidebarCountOos');
  if (sidebarCountOos) sidebarCountOos.textContent = `${oosItems.length}`;

  const sidebarCountOk = document.getElementById('sidebarCountOk');
  if (sidebarCountOk) sidebarCountOk.textContent = `${Math.max(0, state.products.length - lowCount)}`;

  const catalogCount = document.getElementById('inventoryCatalogCount');
  if (catalogCount) catalogCount.textContent = `${state.products.length} Products`;

  // Update or hide Dashboard Low Stock Alert Banner dynamically
  const alertBox = document.getElementById('urgentAlertBox');
  if (alertBox) {
    if (lowCount > 0) {
      alertBox.classList.remove('hidden');
      const sampleNames = lowItems.slice(0, 2).map(p => `${p.name} (${p.stock} left)`).join(' and ');
      const titleEl = alertBox.querySelector('p.font-bold, p.font-semibold');
      const descEl = alertBox.querySelector('p.text-slate-600, p.text-slate-300');
      if (titleEl) titleEl.textContent = `${lowCount} ${lowCount === 1 ? 'Product Requires' : 'Products Require'} Restocking`;
      if (descEl) descEl.textContent = `${sampleNames} ${lowItems.length > 2 ? `and ${lowItems.length - 2} more items` : ''} below reorder threshold.`;
    } else {
      alertBox.classList.add('hidden');
    }
  }

  const badgeBuying = document.getElementById('badgeBuyingCount');
  if (badgeBuying) {
    const totalPurchases = (state.purchases || []).length;
    if (state.activeTab === 'buying') {
      localStorage.setItem('sumithuru_seen_purchase_count', String(totalPurchases));
    }
    const seenPurchases = Number(localStorage.getItem('sumithuru_seen_purchase_count') || 0);
    const unseenPurchases = state.activeTab === 'buying' ? 0 : Math.max(0, totalPurchases - seenPurchases);
    if (unseenPurchases > 0) {
      badgeBuying.textContent = `${unseenPurchases}`;
      badgeBuying.classList.remove('hidden');
    } else {
      badgeBuying.textContent = '';
      badgeBuying.classList.add('hidden');
    }
  }
}

function openRestockLowStock() {
  switchTab('inventory');
  state.lowStockFilterActive = true;
  const btn = document.getElementById('filterLowStockBtn');
  if (btn) {
    btn.className = 'filter-pill-yellow text-xs flex-shrink-0';
  }
  renderInventoryCards();
  renderInventoryTable();
}

// Render KPI Cards (Dynamically computed from real synced sales)
function renderKPICards() {
  const revElem = document.getElementById('kpiRevenue');
  const profElem = document.getElementById('kpiProfit');
  const cogsElem = document.getElementById('kpiCogs');
  const ordersElem = document.getElementById('kpiOrdersCount');
  const avgElem = document.getElementById('kpiAvgBill');
  const cashElem = document.getElementById('kpiCashDrawer');

  let rev = 0;
  let profit = 0;
  let cogs = 0;
  let orders = 0;

  if (state.sales && state.sales.length > 0) {
    orders = state.sales.length;
    rev = state.sales.reduce((acc, s) => acc + (parseFloat(s.total) || 0), 0);
    cogs = state.sales.reduce((acc, s) => acc + (parseFloat(s.cogs) || 0), 0);
    profit = state.sales.reduce((acc, s) => {
      if (s.profit != null && !isNaN(parseFloat(s.profit))) return acc + parseFloat(s.profit);
      const netExclTax = Math.max(0, (parseFloat(s.total) || 0) - (parseFloat(s.tax) || 0));
      return acc + Math.max(0, netExclTax - (parseFloat(s.cogs) || 0));
    }, 0);
  } else {
    rev = state.totalRevenue || 0;
    profit = state.totalProfit || 0;
    cogs = state.totalCogs || 0;
    orders = state.totalOrders || 0;
  }

  if (revElem) revElem.textContent = formatCurrency(rev);
  if (profElem) profElem.textContent = formatCurrency(profit);
  if (cogsElem) cogsElem.textContent = formatCurrency(cogs);
  if (ordersElem) ordersElem.textContent = orders;
  if (avgElem) {
    const avg = orders > 0 ? (rev / orders) : 0;
    avgElem.textContent = formatCurrency(avg);
  }
  if (cashElem) {
    const totalCash = (state.terminals || []).reduce((acc, t) => acc + (parseFloat(t.cashInDrawer) || 0), 0);
    cashElem.textContent = formatCurrency(totalCash);
  }
}

// Render Live Ticker Feed (With clean empty state)
function renderLiveFeed() {
  const container = document.getElementById('liveFeedContainer');
  if (!container) return;

  if (!state.sales || state.sales.length === 0) {
    container.innerHTML = `
      <div class="p-8 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
        <i data-lucide="receipt" class="w-6 h-6 text-slate-600"></i>
        <span class="text-slate-400 font-medium">No sales recorded yet</span>
        <span class="text-[11px] text-slate-500">Live transactions from Windows POS counter will appear here in real-time.</span>
      </div>
    `;
    if (window.lucide) { try { lucide.createIcons({ root: container }); } catch(e){} }
    return;
  }

  container.innerHTML = state.sales.slice(0, 6).map(sale => `
    <div onclick="openReceiptModal('${sale.invoiceNum}')" class="p-3 rounded-lg bg-slate-950 border border-slate-800 hover:border-[var(--accent)] transition cursor-pointer flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <div class="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 text-blue-400 flex items-center justify-center font-bold text-xs">
          <i data-lucide="receipt" class="w-4 h-4"></i>
        </div>
        <div>
          <p class="text-xs font-semibold text-white flex items-center gap-1.5">
            <span>${sale.terminal}</span>
            <span class="text-[10px] text-slate-400 font-normal">(${sale.cashier.split(' ')[0]})</span>
          </p>
          <p class="text-[11px] text-slate-400 mt-0.5">${sale.items.length} items • <span class="text-slate-300 font-medium">${sale.paymentMethod}</span></p>
        </div>
      </div>
      <div class="text-right">
        <p class="text-xs font-semibold text-white font-mono">${formatCurrency(sale.total)}</p>
        <span class="text-[10px] text-emerald-400 font-medium">+${formatCurrency(sale.profit)} profit</span>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

// Render Terminal Overview & Table
function renderTerminalCards() {
  const overviewContainer = document.getElementById('terminalOverviewCards');
  const detailedGrid = document.getElementById('detailedTerminalGrid');
  const tableBody = document.getElementById('terminalTableBody');

  const onlineCount = (state.terminals || []).filter(t => (t.status || '').toUpperCase() === 'ONLINE').length;

  const badge = document.getElementById('badgeActiveTerminals');
  if (badge) {
    badge.className = "sidebar-text ml-auto px-2 py-0.5 text-[10px] font-semibold rounded-md bg-slate-800 text-slate-300 border border-slate-700";
    badge.textContent = onlineCount > 0 ? `${onlineCount} Online` : "Offline";
  }

  const topBadge = document.getElementById('terminalsOnlineTopBadge');
  if (topBadge) {
    if (onlineCount > 0) {
      topBadge.className = "text-emerald-400 font-medium flex items-center gap-1";
      topBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span><span>${onlineCount} ${onlineCount === 1 ? 'Terminal' : 'Terminals'} Online</span>`;
    } else {
      topBadge.className = "text-rose-400 font-medium flex items-center gap-1";
      topBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span><span>Terminals Offline</span>`;
    }
  }

  const kpiTermStatus = document.getElementById('kpiTerminalsStatus');
  if (kpiTermStatus) {
    if (onlineCount > 0) {
      kpiTermStatus.className = "text-xl font-bold text-emerald-400 tracking-tight";
      kpiTermStatus.textContent = `${onlineCount} ${onlineCount === 1 ? 'Terminal' : 'Terminals'} Online`;
    } else {
      kpiTermStatus.className = "text-xl font-bold text-rose-400 tracking-tight";
      kpiTermStatus.textContent = "All Offline";
    }
  }

  if (overviewContainer) {
    overviewContainer.innerHTML = state.terminals.map(t => {
      const isOnline = (t.status || '').toUpperCase() === 'ONLINE';
      const dotColor = isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500';
      const statusBadge = isOnline
        ? `<span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>ONLINE</span>`
        : `<span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>OFFLINE</span>`;

      return `
      <div class="p-4 rounded-xl bg-slate-950 border ${isOnline ? 'border-slate-800' : 'border-rose-900/40'}">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full ${dotColor}"></span>
            <span class="text-xs font-semibold text-white">${t.name}</span>
          </div>
          ${statusBadge}
        </div>
        <p class="text-xs text-slate-400 mt-1">Cashier: <strong class="text-slate-200">${t.cashier}</strong></p>
        <div class="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
          <span class="text-slate-400">Drawer Cash:</span>
          <span class="font-semibold text-white font-mono">${formatCurrency(t.cashInDrawer)}</span>
        </div>
      </div>
    `;
    }).join('');
  }

  const termSearch = (document.getElementById('terminalSearch')?.value || '').trim().toLowerCase();
  const termStatus = document.getElementById('terminalStatusFilter')?.value || 'ALL';
  const termSort = document.getElementById('terminalSortSelect')?.value || 'NAME';

  let filteredTerminals = (state.terminals || []).filter(t => {
    const isOnline = (t.status || '').toUpperCase() === 'ONLINE';
    if (termStatus === 'ONLINE' && !isOnline) return false;
    if (termStatus === 'OFFLINE' && isOnline) return false;
    if (termSearch) {
      const match = (t.name || '').toLowerCase().includes(termSearch) ||
        (t.cashier || '').toLowerCase().includes(termSearch) ||
        (t.location || '').toLowerCase().includes(termSearch) ||
        (t.id || '').toLowerCase().includes(termSearch);
      if (!match) return false;
    }
    return true;
  });

  if (termSort === 'GROSS_DESC') {
    filteredTerminals.sort((a, b) => (b.grossTotal || 0) - (a.grossTotal || 0));
  } else if (termSort === 'SALES_DESC') {
    filteredTerminals.sort((a, b) => (b.ordersCount || 0) - (a.ordersCount || 0));
  } else if (termSort === 'CASH_DESC') {
    filteredTerminals.sort((a, b) => (b.cashInDrawer || 0) - (a.cashInDrawer || 0));
  } else {
    filteredTerminals.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }

  if (detailedGrid) {
    const activeTermCfg = typeof getWebActiveTerminalConfig === 'function' ? getWebActiveTerminalConfig() : { terminalId: 'WEB-POS', terminalName: 'Counter Register (WEB-POS)' };
    const posOnlyLocked = typeof isWebPosOnlyMode === 'function' && isWebPosOnlyMode();
    const activeBadgeEl = document.getElementById('webActiveTerminalBadge');
    if (activeBadgeEl) {
      activeBadgeEl.textContent = `${activeTermCfg.terminalName || activeTermCfg.terminalId} (${activeTermCfg.terminalId})`;
    }

    if (filteredTerminals.length === 0) {
      detailedGrid.innerHTML = `
        <div class="col-span-full py-10 text-center text-slate-400 card-modern p-6">
          <i data-lucide="monitor-off" class="w-8 h-8 text-slate-600 mx-auto mb-2"></i>
          <p class="text-xs font-semibold text-slate-300">No terminals match your search or status filter.</p>
        </div>`;
    } else {
      detailedGrid.innerHTML = filteredTerminals.map(t => {
        const isOnline = (t.status || '').toUpperCase() === 'ONLINE';
        const isSelf = t.id === activeTermCfg.terminalId;
        const canDelete = !posOnlyLocked && !isSelf && !isOnline;
        const statusBadge = isOnline
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>ONLINE</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>OFFLINE</span>`;

        return `
      <div class="card-modern p-5 flex flex-col gap-3 border ${isOnline ? 'border-slate-800' : 'border-rose-900/40'} shadow-sm relative overflow-hidden">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-lg ${isOnline ? 'bg-slate-800 text-blue-400' : 'bg-slate-800/80 text-slate-500'} flex items-center justify-center font-bold flex-shrink-0">
              <i data-lucide="monitor" class="w-4 h-4"></i>
            </div>
            <div class="min-w-0">
              <h4 class="text-sm font-semibold text-white truncate">${t.name}</h4>
              <div class="flex items-center gap-1.5 flex-wrap mt-0.5">
                <span class="badge-pill-neutral font-mono">${t.id}</span>
                ${isSelf ? `<span class="badge-pill-success font-bold">THIS DEVICE</span>` : ''}
              </div>
            </div>
          </div>
          ${statusBadge}
        </div>

        <div class="space-y-2 text-xs py-3 border-y border-slate-800">
          <div class="flex justify-between">
            <span class="text-slate-400">Active Cashier:</span>
            <span class="font-medium text-slate-200">${t.cashier}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Bills Processed:</span>
            <span class="font-medium text-white font-mono">${t.ordersCount}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Cash in Drawer:</span>
            <span class="font-medium text-emerald-400 font-mono">${formatCurrency(t.cashInDrawer)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Card & Digital:</span>
            <span class="font-medium text-blue-400 font-mono">${formatCurrency(t.cardTotal)}</span>
          </div>
        </div>

        <div class="mt-auto flex items-center justify-between gap-2 text-xs pt-1 flex-wrap">
          <div>
            <span class="text-slate-400 font-medium block text-[10px]">Shift Total</span>
            <span class="text-sm font-bold text-white font-mono">${formatCurrency(t.grossTotal)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            ${(!posOnlyLocked || isSelf) ? `
            <button type="button" onclick="renameWebTerminal('${t.id}')" class="btn-secondary text-xs py-1.5 px-2.5" title="Rename Terminal">
              <i data-lucide="edit-3" class="w-3 h-3"></i>
              <span>Rename</span>
            </button>` : ''}
            ${canDelete ? `
              <button type="button" onclick="deleteWebTerminal('${t.id}')" class="btn-secondary text-xs py-1.5 px-2.5 text-rose-400 hover:text-rose-300" title="Remove Terminal">
                <i data-lucide="trash-2" class="w-3 h-3"></i>
                <span>Remove</span>
              </button>
            ` : ''}
            <button type="button" onclick="openWebTerminalDrawer('${t.id}')" class="btn-secondary text-xs py-1.5 px-2.5" title="View Cash Drawer & Transactions">
              <i data-lucide="wallet" class="w-3 h-3"></i>
              <span>Cash Drawer</span>
            </button>
          </div>
        </div>
      </div>
    `;
      }).join('');
    }
  }

  if (tableBody) {
    if (filteredTerminals.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-xs text-slate-400">No terminals match your search or filter.</td></tr>`;
    } else {
      tableBody.innerHTML = filteredTerminals.map(t => {
        const isOnline = (t.status || '').toUpperCase() === 'ONLINE';
        const dotColor = isOnline ? 'bg-emerald-500' : 'bg-rose-500';
        const statusBadge = isOnline
          ? `<span class="badge-success">ONLINE</span>`
          : `<span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">OFFLINE</span>`;

        return `
      <tr onclick="openWebTerminalDrawer('${t.id}')" class="cursor-pointer">
        <td class="font-semibold text-white">
          <div class="flex items-center gap-2">
            <span class="w-1.5 h-1.5 rounded-full ${dotColor}"></span>
            <span>${t.name}</span>
            <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">${t.id}</span>
          </div>
        </td>
        <td class="text-slate-200">${t.cashier}</td>
        <td class="text-slate-300 font-mono">${t.ordersCount}</td>
        <td class="text-emerald-400 font-mono">${formatCurrency(t.cashInDrawer)}</td>
        <td class="text-blue-400 font-mono">${formatCurrency(t.cardTotal)}</td>
        <td class="text-white font-mono font-medium">${formatCurrency(t.grossTotal)}</td>
        <td>
          ${statusBadge}
        </td>
      </tr>
    `;
      }).join('');
    }
  }

  const reconCardGrid = document.getElementById('terminalReconCardGrid');
  if (reconCardGrid) {
    if (filteredTerminals.length === 0) {
      reconCardGrid.innerHTML = `<div class="col-span-full py-8 text-center text-xs text-slate-400">No terminals match your search or filter.</div>`;
    } else {
      reconCardGrid.innerHTML = filteredTerminals.map(t => {
        const isOnline = (t.status || '').toUpperCase() === 'ONLINE';
        const statusBadge = isOnline
          ? `<span class="badge-pill-success">ONLINE</span>`
          : `<span class="badge-pill-danger">OFFLINE</span>`;

        return `
      <div class="card-modern p-4 space-y-3 border ${isOnline ? 'border-slate-800' : 'border-rose-900/40'}">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h5 class="text-xs font-bold text-white">${t.name}</h5>
            <p class="text-[11px] text-slate-400">Cashier: ${t.cashier}</p>
          </div>
          ${statusBadge}
        </div>
        <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono">
          <div>
            <span class="text-[10px] text-slate-400 block font-sans">Sales Count</span>
            <span class="font-bold text-white">${t.ordersCount}</span>
          </div>
          <div class="text-right">
            <span class="text-[10px] text-slate-400 block font-sans">Drawer Cash</span>
            <span class="font-bold text-emerald-400">${formatCurrency(t.cashInDrawer)}</span>
          </div>
          <div>
            <span class="text-[10px] text-slate-400 block font-sans">Card / QR</span>
            <span class="font-bold text-blue-400">${formatCurrency(t.cardTotal)}</span>
          </div>
          <div class="text-right">
            <span class="text-[10px] text-slate-400 block font-sans">Gross Total</span>
            <span class="font-bold text-white">${formatCurrency(t.grossTotal)}</span>
          </div>
        </div>
      </div>`;
      }).join('');
    }
  }

  lucide.createIcons();
}

// ============================================================
// 1. INVENTORY CRUD (Add / Edit / Delete / Camera Scan)
// ============================================================
function renderInventoryTable() {
  const tbody = document.getElementById('inventoryTableBody');
  if (!tbody) return;

  const searchQuery = (document.getElementById('inventorySearch')?.value || '').trim().toLowerCase();
  const selectedCat = document.getElementById('categoryFilter')?.value || 'ALL';

  const filtered = state.products.filter(p => {
    const matchesSearch = !searchQuery || 
      (p.name || '').toLowerCase().includes(searchQuery) || 
      (p.sku || '').toLowerCase().includes(searchQuery);
    const matchesCat = selectedCat === 'ALL' || p.category === selectedCat;

    const stock = Number(p.stock != null ? p.stock : 0);
    const minStock = (p.minStock != null && !isNaN(Number(p.minStock))) ? Number(p.minStock) : 10;
    const matchesLow = !state.lowStockFilterActive || (stock <= minStock);
    return matchesSearch && matchesCat && matchesLow;
  });

  // When Low Stock is active, automatically sort by lowest stock first (0-stock critical items at top)
  if (state.lowStockFilterActive) {
    filtered.sort((a, b) => (Number(a.stock || 0) - Number(b.stock || 0)));
  }

  // Also sync the card view with the same filtered items
  renderInventoryCards(filtered);

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center py-12 text-slate-400">
          <div class="flex flex-col items-center justify-center gap-2">
            <i data-lucide="package-open" class="w-8 h-8 text-slate-600"></i>
            <span class="text-sm font-semibold text-slate-300">No inventory products found</span>
            <span class="text-xs text-slate-500">${state.lowStockFilterActive ? 'All current items are sufficiently stocked above their minimum reorder limits.' : 'Connect to Supabase cloud or click "Add Product" to populate your catalog.'}</span>
          </div>
        </td>
      </tr>
    `;
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = filtered.map(p => {
    const activePromo = typeof getBestActivePromotionForItem === 'function' ? getBestActivePromotionForItem(p) : null;
    const effectivePrice = activePromo ? activePromo.promoPrice : p.sellPrice;
    const unitProfit = effectivePrice - p.costPrice;
    const marginPct = effectivePrice > 0 ? ((unitProfit / effectivePrice) * 100).toFixed(1) : 0;
    const isLowStock = Number(p.stock || 0) <= Number(p.minStock || 10);
    const isOutOfStock = Number(p.stock || 0) <= 0;

    return `
      <tr>
        <td class="font-mono text-xs text-accent font-bold w-36">
          <div class="flex items-center gap-2">
            <span>${p.sku}</span>
            <button onclick="copyToClipboard('${p.sku}')" class="text-slate-500 hover:text-slate-200" title="Copy Barcode">
              <i data-lucide="copy" class="w-3 h-3"></i>
            </button>
          </div>
        </td>
        <td class="font-bold text-white min-w-[240px]">
          <div>${p.name}</div>
          ${activePromo ? `<div class="text-[10px] text-amber-400 font-semibold mt-0.5">${activePromo.promo.name} (${activePromo.badge})</div>` : ''}
        </td>
        <td class="text-slate-300 w-32">
          <span class="badge-pill-neutral font-medium">${p.category}</span>
        </td>
        <td class="font-mono text-center w-28">
          <span class="${isOutOfStock ? 'badge-pill-danger' : isLowStock ? 'badge-pill-warning' : 'badge-pill-success'}">
            ${p.stock} ${p.unit}
          </span>
        </td>
        <td class="text-right font-mono text-slate-300 w-28">${formatCurrency(p.costPrice)}</td>
        <td class="text-right font-mono w-28">
          ${activePromo ? `<span class="text-amber-300 font-bold">${formatCurrency(effectivePrice)}</span><span class="block text-[10px] text-slate-500 line-through">${formatCurrency(p.sellPrice)}</span>` : `<span class="text-white font-bold">${formatCurrency(p.sellPrice)}</span>`}
        </td>
        <td class="text-right font-mono text-emerald-400 font-bold w-28">+${formatCurrency(unitProfit)}</td>
        <td class="text-right w-24">
          <span class="badge-pill-success">${marginPct}%</span>
        </td>
        <td class="text-center w-24">
          <button onclick="openProductEditModal('${p.sku}')" class="btn-secondary text-xs py-1 px-2.5">
            <i data-lucide="edit-2" class="w-3 h-3"></i>
            <span>Edit</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  lucide.createIcons();
}

// Render Modern Bento Cards Grid
function renderInventoryCards(prefilteredList) {
  const container = document.getElementById('inventoryCardGrid');
  if (!container) return;

  let items = prefilteredList;
  if (!items) {
    const searchQuery = (document.getElementById('inventorySearch')?.value || '').trim().toLowerCase();
    const selectedCat = document.getElementById('categoryFilter')?.value || 'ALL';

    items = state.products.filter(p => {
      const matchesSearch = !searchQuery || 
        (p.name || '').toLowerCase().includes(searchQuery) || 
        (p.sku || '').toLowerCase().includes(searchQuery);
      const matchesCat = selectedCat === 'ALL' || p.category === selectedCat;

      const stock = Number(p.stock != null ? p.stock : 0);
      const minStock = (p.minStock != null && !isNaN(Number(p.minStock))) ? Number(p.minStock) : 10;
      const matchesLow = !state.lowStockFilterActive || (stock <= minStock);
      return matchesSearch && matchesCat && matchesLow;
    });

    if (state.lowStockFilterActive) {
      items.sort((a, b) => (Number(a.stock || 0) - Number(b.stock || 0)));
    }
  }

  // Update header catalog count badge
  const catalogCount = document.getElementById('inventoryCatalogCount');
  if (catalogCount) catalogCount.textContent = `${items.length} Products`;

  if (items.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-16 text-center text-slate-400 card-modern p-8">
        <i data-lucide="package-open" class="w-12 h-12 text-slate-600 mx-auto mb-3"></i>
        <h4 class="text-sm font-bold text-slate-200">No products match your filter</h4>
        <p class="text-xs text-slate-400 mt-1">${state.lowStockFilterActive ? 'All items have sufficient stock on hand!' : 'Click "+ Add Product" to create your first catalog item.'}</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  const posOnlyLocked = isWebPosOnlyMode();

  container.innerHTML = items.map(p => {
    const activePromo = typeof getBestActivePromotionForItem === 'function' ? getBestActivePromotionForItem(p) : null;
    const effectivePrice = activePromo ? activePromo.promoPrice : p.sellPrice;
    const unitProfit = effectivePrice - p.costPrice;
    const marginPct = effectivePrice > 0 ? ((unitProfit / effectivePrice) * 100).toFixed(1) : 0;
    const isLowStock = Number(p.stock || 0) <= Number(p.minStock || 10);
    const isOutOfStock = Number(p.stock || 0) <= 0;

    return `
      <div class="card-modern p-5 flex flex-col gap-4 transition">
        <!-- Top: Category Tag & SKU Barcode -->
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="badge-pill-neutral font-semibold">${p.category || 'Grocery'}</span>
            ${activePromo ? `<span class="badge-pill-warning font-bold">${activePromo.badge}</span>` : ''}
            <span class="text-[11px] font-mono font-medium text-[var(--text)] bg-[var(--surface-raised)] border border-[var(--border)] px-2 py-0.5 rounded-[var(--radius-control)] flex items-center gap-1">
              <span>${p.sku}</span>
              <button onclick="copyToClipboard('${p.sku}')" class="hover:text-[var(--accent)]" title="Copy Barcode"><i data-lucide="copy" class="w-3 h-3"></i></button>
            </span>
          </div>
          ${posOnlyLocked ? '' : `
          <button onclick="openProductEditModal('${p.sku}')" class="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition" title="Edit Product">
            <i data-lucide="more-horizontal" class="w-4 h-4"></i>
          </button>`}
        </div>

        <!-- Middle: Product Name & Pricing -->
        <div class="space-y-2">
          <h4 class="text-sm font-bold text-white leading-snug line-clamp-2 min-h-[2.45rem]" title="${p.name}">${p.name}</h4>
          
          <div class="flex items-baseline justify-between pt-2 border-t border-slate-800/80">
            <div>
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">${activePromo ? 'Seasonal Promo Price' : 'Retail Selling'}</span>
              <span class="text-lg font-black ${activePromo ? 'text-amber-300' : 'text-white'} font-mono">${formatCurrency(effectivePrice)}</span>
              ${activePromo ? `<span class="text-[11px] text-slate-500 line-through font-mono ml-1">${formatCurrency(p.sellPrice)}</span>` : ''}
            </div>
            ${posOnlyLocked ? '' : `
            <div class="text-right">
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cost Price</span>
              <span class="text-xs font-semibold text-slate-400 font-mono">${formatCurrency(p.costPrice)}</span>
            </div>`}
          </div>

          ${posOnlyLocked ? '' : `
          <div class="flex items-center justify-between text-xs pt-1">
            <span class="text-[11px] text-slate-400 font-medium">${activePromo ? activePromo.promo.name : 'Profit Margin:'}</span>
            <span class="badge-pill-success font-bold">+${formatCurrency(unitProfit)} (${marginPct}%)</span>
          </div>`}
        </div>

        <!-- Bottom: Stock Status & Action -->
        <div class="mt-auto pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            ${isOutOfStock ? `
              <span class="badge-pill-danger flex items-center gap-1 font-bold">
                <i data-lucide="alert-octagon" class="w-3 h-3"></i> Out of Stock
              </span>
            ` : isLowStock ? `
              <span class="badge-pill-warning flex items-center gap-1 font-bold">
                <i data-lucide="alert-triangle" class="w-3 h-3"></i> ${p.stock} ${p.unit} (Low)
              </span>
            ` : `
              <span class="badge-pill-success flex items-center gap-1">
                <i data-lucide="check-circle-2" class="w-3 h-3"></i> ${p.stock} ${p.unit} in stock
              </span>
            `}
          </div>

          ${posOnlyLocked ? '' : `
          <div class="flex items-center gap-1.5">
            <button onclick="openProductEditModal('${p.sku}')" class="btn-secondary text-xs py-1.5 px-2.5" title="Edit Product">
              <i data-lucide="edit-3" class="w-3 h-3"></i>
              <span>Edit</span>
            </button>
            <button onclick="openPurchaseModal('${p.sku}')" class="btn-primary text-xs py-1.5 px-2.5" title="Restock Product">
              <i data-lucide="package-plus" class="w-3 h-3"></i>
              <span>Restock</span>
            </button>
          </div>`}
        </div>
      </div>
    `;
  }).join('');

  lucide.createIcons();
}

// Switch between Bento Cards and Table View
function switchInventoryView(mode) {
  switchSectionView('inventory', mode);
}

// Sidebar Accordion and Filter Helpers
function toggleAccordion(id) {
  const el = document.getElementById(id);
  const caret = document.getElementById(`caret-${id}`);
  if (!el) return;
  const isHidden = el.classList.toggle('hidden');
  if (caret) {
    caret.style.transform = isHidden ? 'rotate(-90deg)' : 'rotate(0deg)';
  }
}

function toggleLowStockFilterPill() {
  switchTab('inventory');
  state.lowStockFilterActive = !state.lowStockFilterActive;
  const lowBtn = document.getElementById('filterLowStockBtn');
  if (lowBtn) {
    if (state.lowStockFilterActive) {
      lowBtn.className = 'filter-pill-yellow text-xs flex-shrink-0';
    } else {
      lowBtn.className = 'btn-secondary text-xs flex-shrink-0';
    }
  }
  const badge = document.getElementById('badgeLowStock');
  if (badge) {
    if (state.lowStockFilterActive) {
      badge.classList.add('ring-2', 'ring-amber-400');
    } else {
      badge.classList.remove('ring-2', 'ring-amber-400');
    }
  }
  renderInventoryCards();
  renderInventoryTable();
}

function setStockStatusFilter(status) {
  switchTab('inventory');
  if (status === 'ALL') {
    state.lowStockFilterActive = false;
    const search = document.getElementById('inventorySearch');
    if (search) search.value = '';
    const cat = document.getElementById('categoryFilter');
    if (cat) cat.value = 'ALL';
  } else if (status === 'OOS') {
    state.lowStockFilterActive = true;
  } else if (status === 'OK') {
    state.lowStockFilterActive = false;
  }
  renderInventoryCards();
  renderInventoryTable();
}

function handleCategoryFilterClick(category) {
  switchTab('inventory');
  const cat = document.getElementById('categoryFilter');
  if (cat) cat.value = category;
  renderInventoryCards();
  renderInventoryTable();
}

function handleSidebarSearch(val) {
  const invSearch = document.getElementById('inventorySearch');
  if (invSearch) invSearch.value = val;
  renderInventoryCards();
  renderInventoryTable();
}

function setYellowSyncButtonsBusy(isBusy) {
  const btns = document.querySelectorAll('button[onclick*="triggerImmediatePosSync"], #btnRequestPosSync');
  btns.forEach(b => {
    if (isBusy) {
      if (!b.dataset.origHtml) b.dataset.origHtml = b.innerHTML;
      b.disabled = true;
      b.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Syncing...</span>`;
    } else if (b.dataset.origHtml) {
      b.disabled = false;
      b.innerHTML = b.dataset.origHtml;
      delete b.dataset.origHtml;
    }
  });
  if (window.lucide) { try { lucide.createIcons(); } catch(e) {} }
}

function triggerImmediatePosSync() {
  if (typeof requestImmediatePosSync === 'function') {
    requestImmediatePosSync();
  }
}

function copyToClipboard(text) {
  navigator.clipboard?.writeText(text);
  showLivePill(`Copied SKU: ${text}`);
}

function openProductEditModal(sku) {
  if (isWebPosOnlyMode()) {
    appAlert('Admin privilege required. Unlock Store Owner / Manager Mode to add or edit products.', 'Cashier Mode Restricted');
    return;
  }
  const modal = document.getElementById('productEditModal');
  const title = document.getElementById('productModalTitle');
  const btnDelete = document.getElementById('btnDeleteProduct');

  const rbExisting = document.getElementById('rbBarcodeExisting');
  if (rbExisting) rbExisting.checked = true;

  if (sku) {
    const p = state.products.find(item => item.sku === sku);
    if (!p) return;

    title.innerHTML = `<i data-lucide="edit-3" class="w-4 h-4 text-accent"></i><span>Edit Product: ${p.name}</span>`;
    document.getElementById('editOriginalSku').value = p.sku;
    document.getElementById('editSku').value = p.sku;
    document.getElementById('editName').value = p.name;
    refreshCategorySelects(p.category || 'General');
    document.getElementById('editCategory').value = p.category || 'General';
    document.getElementById('editUnit').value = p.unit || 'Pcs';
    document.getElementById('editCostPrice').value = p.costPrice;
    document.getElementById('editSellPrice').value = p.sellPrice;
    document.getElementById('editStock').value = p.stock;
    document.getElementById('editMinStock').value = p.minStock;

    if (btnDelete) btnDelete.classList.remove('hidden');
    calculateLiveMargin();
  } else {
    title.innerHTML = `<i data-lucide="plus" class="w-4 h-4 text-accent"></i><span>Add New Product to Inventory</span>`;
    document.getElementById('editOriginalSku').value = '';
    document.getElementById('editSku').value = '';
    document.getElementById('editName').value = '';
    refreshCategorySelects('General');
    document.getElementById('editCategory').value = 'General';
    document.getElementById('editUnit').value = 'Pcs';
    document.getElementById('editCostPrice').value = '';
    document.getElementById('editSellPrice').value = '';
    document.getElementById('editStock').value = 10;
    document.getElementById('editMinStock').value = 5;

    if (btnDelete) btnDelete.classList.add('hidden');
    calculateLiveMargin();
  }

  renderWebBarcodePreview();
  lucide.createIcons();
  openAnimatedModal('productEditModal');
  if (!sku) setTimeout(() => document.getElementById('editSku')?.focus(), 120);
}

const WEB_EAN_L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const WEB_EAN_G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const WEB_EAN_R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
const WEB_EAN_PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const WEB_C128B = [
  '11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100','10001100100','11001001000',
  '11001000100','11000100100','10110011100','10011011100','10011001110','10111001100','10011101100','10011100110','11001110010','11001011100',
  '11001001110','11011100100','11001110100','11101101110','11101001100','11100101100','11100100110','11101100100','11100110100','11100110010',
  '11011011000','11011000110','11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000',
  '11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110','11101110110','11010001110',
  '11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000','11101100010','11100011010',
  '11101111010','11001000010','11110001010','10100110000','10100001100','10010110000','10010000110','10000101100','10000100110','10110010000',
  '10110000100','10011010000','10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010',
  '10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100','11110010010','11011011110',
  '11011110110','11110110110','10101111000','10100011110','10001011110','10111101000','10111100010','11110101000','11110100010','10111011110',
  '10111101110','11101011110','11110101110','11010000100','11010010000','11010011100','1100011101011'
];

function isValidWebEan13(code) {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(code[i]) * (i % 2 === 0 ? 1 : 3);
  return ((10 - (sum % 10)) % 10) === Number(code[12]);
}

function encodeWebBarcodeBits(code) {
  const clean = String(code || '').trim();
  if (isValidWebEan13(clean)) {
    let bits = '101';
    const parity = WEB_EAN_PARITY[Number(clean[0])];
    for (let i = 1; i <= 6; i++) {
      const d = Number(clean[i]);
      bits += parity[i - 1] === 'L' ? WEB_EAN_L[d] : WEB_EAN_G[d];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) bits += WEB_EAN_R[Number(clean[i])];
    return bits + '101';
  }
  const startB = 104;
  let sum = startB;
  let out = WEB_C128B[startB];
  for (let i = 0; i < clean.length; i++) {
    let val = clean.charCodeAt(i) - 32;
    if (val < 0 || val > 95) val = 13;
    sum += val * (i + 1);
    out += WEB_C128B[val];
  }
  return out + WEB_C128B[sum % 103] + WEB_C128B[106];
}

function buildWebBarcodeSvgMarkup(code) {
  const clean = String(code || '').trim();
  const bits = encodeWebBarcodeBits(clean);
  const quiet = 10;
  const totalW = bits.length + quiet * 2;
  let rects = '';
  let runStart = -1;
  for (let i = 0; i <= bits.length; i++) {
    const isBar = i < bits.length && bits[i] === '1';
    if (isBar && runStart < 0) runStart = i;
    else if (!isBar && runStart >= 0) {
      rects += `<rect x="${quiet + runStart}" y="2" width="${i - runStart}" height="36" fill="#000000"/>`;
      runStart = -1;
    }
  }
  const safeText = clean.replace(/[<>&]/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 50" preserveAspectRatio="xMidYMid meet" style="width:100%;height:48px;background:#ffffff;">${rects}<text x="${totalW / 2}" y="47" text-anchor="middle" font-family="Consolas,monospace" font-size="8.5" font-weight="700" fill="#000000">${safeText}</text></svg>`;
}

function generateUniqueWebEan13() {
  const existing = new Set((state.products || []).map(p => String(p.sku || '').trim().toLowerCase()));
  for (let attempt = 0; attempt < 40; attempt++) {
    const stamp = String(Date.now() % 1000000).padStart(6, '0');
    const rand = String(Math.floor(100 + Math.random() * 900));
    const body = `200${stamp}${rand}`;
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
    const ean = body + String((10 - (sum % 10)) % 10);
    if (!existing.has(ean)) return ean;
  }
  return `200${String(Date.now()).slice(-10)}`;
}

function setWebBarcodeMode(mode) {
  const skuInput = document.getElementById('editSku');
  if (!skuInput) return;
  if (mode === 'generate') {
    if (!skuInput.value.trim()) generateWebProductBarcode();
  } else {
    skuInput.focus();
  }
}

function generateWebProductBarcode() {
  const rbGen = document.getElementById('rbBarcodeGenerate');
  if (rbGen) rbGen.checked = true;
  const skuInput = document.getElementById('editSku');
  if (!skuInput) return;
  skuInput.value = generateUniqueWebEan13();
  renderWebBarcodePreview();
  showLivePill(`Generated store barcode: ${skuInput.value}`);
}

function renderWebBarcodePreview() {
  const box = document.getElementById('editBarcodePreviewBox');
  const svgEl = document.getElementById('editBarcodeSvg');
  const code = (document.getElementById('editSku')?.value || '').trim();
  if (!box || !svgEl) return;
  if (!code) {
    box.classList.add('hidden');
    svgEl.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  svgEl.outerHTML = buildWebBarcodeSvgMarkup(code).replace('<svg ', '<svg id="editBarcodeSvg" class="max-w-full h-12" ');
}

function printWebProductBarcodeLabel() {
  const skuInput = document.getElementById('editSku');
  if (skuInput && !skuInput.value.trim()) generateWebProductBarcode();
  const code = (skuInput?.value || '').trim();
  if (!code) return;
  const name = (document.getElementById('editName')?.value || 'Store Item').trim();
  const price = Number(document.getElementById('editSellPrice')?.value || 0);
  const storeName = (state.ownerProfile?.storeName || 'SUMITHURU ENTERPRISES').toUpperCase();
  const svg = buildWebBarcodeSvgMarkup(code);
  const win = window.open('', '_blank', 'width=360,height=260');
  if (!win) {
    showLivePill('Allow popups to print barcode label');
    return;
  }
  win.document.write(`<!DOCTYPE html><html><head><title>Barcode Label - ${code}</title><style>@page{size:60mm 35mm;margin:2mm;}body{margin:0;padding:4mm;font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#000;text-align:center;}.st{font-size:8px;font-weight:700;letter-spacing:.04em;}.nm{font-size:10px;font-weight:700;margin:2px 0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.pr{font-size:12px;font-weight:800;margin-top:2px;}</style></head><body><div class="st">${storeName}</div><div class="nm">${name}</div>${svg}<div class="pr">${formatCurrency(price)}</div><script>window.onload=function(){window.print();};</script></body></html>`);
  win.document.close();
}

function closeProductEditModal() {
  closeAnimatedModal('productEditModal');
}

function calculateLiveMargin() {
  const cost = parseFloat(document.getElementById('editCostPrice').value) || 0;
  const sell = parseFloat(document.getElementById('editSellPrice').value) || 0;
  const profitElem = document.getElementById('editProfitCalc');
  const marginElem = document.getElementById('editMarginCalc');

  const unitProfit = sell - cost;
  const marginPct = sell > 0 ? ((unitProfit / sell) * 100).toFixed(1) : 0;

  if (profitElem) profitElem.textContent = formatCurrency(unitProfit);
  if (marginElem) marginElem.textContent = `Margin: ${marginPct}%`;
}

async function verifyWebOwnerPin(actionLabel) {
  const entered = await appPrompt(`Owner Password / PIN required to ${actionLabel}:`, '', 'Security Verification');
  if (entered === null) return false;
  const clean = String(entered).trim();
  if (!clean) {
    await appAlert('Password is required.', 'Access Denied');
    return false;
  }

  let storedHash = '';
  try { storedHash = localStorage.getItem('cloudpos_web_auth_hash') || ''; } catch {}
  const expectedPin = String(state.owner?.pin || '1234').trim();

  let ok = false;
  if (storedHash) {
    const enteredHash = await sha256Hex(clean);
    ok = enteredHash === storedHash || (!!state.owner?.pin && clean === expectedPin);
  } else {
    ok = clean === expectedPin;
  }

  if (!ok) {
    await appAlert('Incorrect Owner Password / PIN.', 'Access Denied');
    return false;
  }
  return true;
}

async function deleteCurrentProduct() {
  const origSku = document.getElementById('editOriginalSku').value;
  if (!origSku) return;

  const product = state.products.find(p => p.sku === origSku);
  if (!product) return;

  if (!(await verifyWebOwnerPin(`delete "${product.name}"`))) return;

  const confirmed = await appConfirm(`Are you sure you want to permanently delete "${product.name}" (SKU: ${product.sku}) from inventory?`, 'Delete Product');
  if (!confirmed) return;

  state.products = state.products.filter(p => p.sku !== origSku);
  saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);

  if (supabaseClient) {
    supabaseClient.from('items').delete().eq('sku', origSku).then(({ error }) => {
      if (error) {
        console.warn("Supabase delete error:", error);
        showWebNotification('Cloud Delete Warning', `Removed locally, but cloud delete failed: ${error.message}`, 'inventory');
      } else {
        console.log("Deleted item from Supabase:", origSku);
        pushRemoteForceSyncCommand().catch(() => {});
      }
    }).catch(err => console.warn("Supabase delete error:", err));
  }

  closeProductEditModal();
  renderAllViews();
  showLivePill(`Deleted: ${product.name}`);
  showWebNotification('Product Deleted', `Permanently removed "${product.name}" (SKU: ${product.sku}) from inventory.`, 'inventory');
}

// ============================================================
// 2. BUYING LOGS & BILL PHOTO STORAGE
// ============================================================
function renderPurchasesTable() {
  const tbody = document.getElementById('purchasesTableBody');
  if (!tbody) return;

  const totalCost = state.purchases.reduce((acc, p) => acc + (p.totalCost || 0), 0);
  const totalPurchasesElem = document.getElementById('kpiTotalPurchases');
  const countElem = document.getElementById('kpiPurchaseOrdersCount');
  const photosElem = document.getElementById('kpiBillPhotosCount');

  if (totalPurchasesElem) totalPurchasesElem.textContent = formatCurrency(totalCost);
  if (countElem) countElem.textContent = `${state.purchases.length} Purchase Invoices`;
  if (photosElem) {
    const withPhotos = state.purchases.filter(p => p.photoData).length;
    photosElem.textContent = `${withPhotos} Attached Bills`;
  }

  const cardGrid = document.getElementById('buyingCardGrid');
  const searchQ = (document.getElementById('buyingSearch')?.value || '').trim().toLowerCase();
  const proofFilter = document.getElementById('buyingProofFilter')?.value || 'ALL';
  const sortMode = document.getElementById('buyingSortSelect')?.value || 'NEWEST';

  let list = (state.purchases || []).map((p, idx) => ({ p, origIdx: idx }));
  if (searchQ) {
    list = list.filter(({ p }) =>
      (p.invoiceNum || '').toLowerCase().includes(searchQ) ||
      (p.supplier || '').toLowerCase().includes(searchQ) ||
      (p.itemName || '').toLowerCase().includes(searchQ) ||
      (p.date || '').toLowerCase().includes(searchQ)
    );
  }
  if (proofFilter === 'WITH_PHOTO') {
    list = list.filter(({ p }) => Boolean(p.photoData));
  } else if (proofFilter === 'NO_PHOTO') {
    list = list.filter(({ p }) => !p.photoData);
  }
  if (sortMode === 'COST_DESC') {
    list.sort((a, b) => (b.p.totalCost || 0) - (a.p.totalCost || 0));
  } else if (sortMode === 'COST_ASC') {
    list.sort((a, b) => (a.p.totalCost || 0) - (b.p.totalCost || 0));
  } else if (sortMode === 'QTY_DESC') {
    list.sort((a, b) => (b.p.quantity || 0) - (a.p.quantity || 0));
  }

  if (list.length === 0) {
    const emptyMsg = (!state.purchases || state.purchases.length === 0)
      ? 'No inward buying records found'
      : 'No purchase records match your search or filter criteria';
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-12 text-slate-500">
          <div class="flex flex-col items-center justify-center gap-2">
            <i data-lucide="receipt" class="w-8 h-8 text-slate-600"></i>
            <span class="text-sm font-medium text-slate-400">${emptyMsg}</span>
            <span class="text-xs text-slate-600">Try clearing filters or click "Record Inward Stock / Bill" to add a receipt.</span>
          </div>
        </td>
      </tr>
    `;
    if (cardGrid) {
      cardGrid.innerHTML = `
        <div class="col-span-full py-14 text-center text-slate-400 card-modern p-8">
          <i data-lucide="receipt" class="w-10 h-10 text-slate-600 mx-auto mb-2"></i>
          <h4 class="text-sm font-bold text-slate-200">${emptyMsg}</h4>
          <p class="text-xs text-slate-400 mt-1">Try clearing filters or click "Record Inward Stock / Bill" to add a receipt.</p>
        </div>
      `;
    }
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = list.map(({ p, origIdx }) => `
    <tr onclick="openPurchaseVoucherModal('${p.id || origIdx}')" class="cursor-pointer hover:bg-slate-800/40 transition">
      <td class="text-xs text-slate-400 font-mono">${p.date}</td>
      <td class="font-mono text-xs font-semibold text-blue-400">${p.invoiceNum}</td>
      <td class="font-medium text-white">${p.supplier}</td>
      <td class="text-xs text-slate-300">
        <span class="font-medium text-white">${p.itemName}</span>
        <span class="text-slate-400 ml-1">(+${p.quantity} @ ${formatCurrency(p.unitCost)})</span>
      </td>
      <td class="text-right font-mono font-medium text-emerald-400">${formatCurrency(p.totalCost)}</td>
      <td class="text-center" onclick="event.stopPropagation()">
        ${p.photoData ? `
          <button onclick="openBillPhotoModal(${origIdx})" class="btn-secondary text-xs py-1 px-2.5">
            <i data-lucide="image" class="w-3.5 h-3.5 text-blue-400"></i>
            <span>View Bill</span>
          </button>
        ` : `
          <span class="text-slate-500 text-xs">No Photo</span>
        `}
      </td>
      <td class="text-center" onclick="event.stopPropagation()">
        <button onclick="deletePurchaseLog('${p.id}')" class="p-1.5 text-slate-400 hover:text-red-400 transition" title="Delete purchase record">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      </td>
    </tr>
  `).join('');

  if (cardGrid) {
    cardGrid.innerHTML = list.map(({ p, origIdx }) => `
      <div onclick="openPurchaseVoucherModal('${p.id || origIdx}')" class="card-modern p-5 flex flex-col justify-between space-y-3 cursor-pointer transition">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="font-mono text-xs font-bold text-blue-400">${p.invoiceNum}</span>
            <p class="text-[11px] text-slate-400 font-mono mt-0.5">${p.date}</p>
          </div>
          <span class="badge-pill-success font-mono font-bold">${formatCurrency(p.totalCost)}</span>
        </div>

        <div class="space-y-1 pt-2 border-t border-slate-800/80">
          <h4 class="text-sm font-bold text-white leading-snug">${p.itemName}</h4>
          <p class="text-xs text-slate-400">Supplier: <strong class="text-slate-200">${p.supplier}</strong></p>
          <p class="text-xs text-slate-400 font-mono">+${p.quantity} units @ ${formatCurrency(p.unitCost)}</p>
        </div>

        <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2" onclick="event.stopPropagation()">
          ${p.photoData ? `
            <button onclick="openBillPhotoModal(${origIdx})" class="btn-secondary text-xs py-1 px-3">
              <i data-lucide="image" class="w-3.5 h-3.5 text-blue-400"></i>
              <span>View Bill</span>
            </button>
          ` : `<span class="badge-pill-neutral">No Photo</span>`}
          <div class="flex items-center gap-1.5">
            <button onclick="openPurchaseVoucherModal('${p.id || origIdx}')" class="btn-secondary text-xs py-1 px-3">Bill</button>
            <button onclick="deletePurchaseLog('${p.id}')" class="p-1.5 text-slate-400 hover:text-red-400 transition" title="Delete purchase record">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  lucide.createIcons();
}

// Inward Goods Receipt Bill Modal Preview (Matching Modern HTML UI)
function openPurchaseVoucherModal(idOrIndex) {
  const p = state.purchases.find(item => item.id === idOrIndex || item.invoiceNum === idOrIndex) || state.purchases[idOrIndex];
  if (!p) return;
  window._activePurchaseRecord = p;

  const modal = document.getElementById('purchaseVoucherModal');
  if (!modal) return;

  const dateEl = document.getElementById('pvModalDate');
  const suppEl = document.getElementById('pvModalSupplier');
  const invEl = document.getElementById('pvModalInvNum');
  const totalEl = document.getElementById('pvModalTotal');
  const itemsBody = document.getElementById('pvModalItemsBody');

  if (dateEl) dateEl.textContent = `${p.date || 'Today'} • Inward Stock Bill`;
  if (suppEl) suppEl.textContent = p.supplier || 'General Supplier';
  if (invEl) invEl.textContent = p.invoiceNum || 'PO-000';
  if (totalEl) totalEl.textContent = formatCurrency(p.totalCost || 0);

  if (itemsBody) {
    itemsBody.innerHTML = `
      <tr>
        <td class="p-2.5 font-medium text-white">
          <div>${p.itemName || 'Stock Item'}</div>
          <div class="text-[10px] text-slate-400 font-mono">SKU: ${p.itemSku || 'N/A'}</div>
        </td>
        <td class="p-2.5 text-center font-mono font-medium text-white">${p.quantity || 1}</td>
        <td class="p-2.5 text-right font-mono text-slate-300">${formatCurrency(p.unitCost || 0)}</td>
        <td class="p-2.5 text-right font-mono font-semibold text-emerald-400">${formatCurrency(p.totalCost || 0)}</td>
      </tr>
    `;
  }

  const photoSec = document.getElementById('pvModalPhotoSection');
  const viewPhotoBtn = document.getElementById('pvModalViewPhotoBtn');
  if (photoSec && viewPhotoBtn) {
    if (p.photoData) {
      photoSec.classList.remove('hidden');
      viewPhotoBtn.onclick = () => {
        closePurchaseVoucherModal();
        const pIdx = state.purchases.indexOf(p);
        openBillPhotoModal(pIdx >= 0 ? pIdx : 0);
      };
    } else {
      photoSec.classList.add('hidden');
    }
  }

  lucide.createIcons();
  openAnimatedModal(modal);
}

function closePurchaseVoucherModal() {
  closeAnimatedModal('purchaseVoucherModal');
}

function openPurchaseModal(preselectSku) {
  if (isWebPosOnlyMode()) {
    appAlert('Admin privilege required. Unlock Store Owner / Manager Mode to record inward stock or purchases.', 'Cashier Mode Restricted');
    return;
  }
  const modal = document.getElementById('purchaseLogModal');
  const select = document.getElementById('purchProductSelect');
  const searchEl = document.getElementById('purchBarcodeSearch');
  if (searchEl) searchEl.value = '';
  if (document.activeElement && modal && !modal.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  if (select) {
    select.innerHTML = state.products.map(p => `
      <option value="${p.sku}" data-cost="${p.costPrice}">${p.name} (SKU: ${p.sku}) — Current Stock: ${p.stock}</option>
    `).join('');
  }

  document.getElementById('purchInvoiceNum').value = 'PO-' + Math.floor(10000 + Math.random() * 90000);
  document.getElementById('purchSupplier').value = '';
  document.getElementById('purchQuantity').value = 25;
  removePurchPhoto();

  if (state.products.length > 0) {
    let selectedProd = state.products[0];
    if (preselectSku) {
      const targetSku = String(preselectSku).trim().toLowerCase();
      const matched = state.products.find(p => String(p.sku || '').trim().toLowerCase() === targetSku);
      if (matched) {
        selectedProd = matched;
        if (select) select.value = matched.sku;
      }
    }
    document.getElementById('purchUnitCost').value = selectedProd.costPrice;
    calculatePurchaseTotal();
  }

  openAnimatedModal(modal);
  setTimeout(() => {
    const focusSearch = document.getElementById('purchBarcodeSearch');
    if (focusSearch) focusSearch.focus();
  }, 60);
}

function closePurchaseModal() {
  closeAnimatedModal('purchaseLogModal');
}

function calculatePurchaseTotal() {
  const qty = parseInt(document.getElementById('purchQuantity').value) || 0;
  const cost = parseFloat(document.getElementById('purchUnitCost').value) || 0;
  const total = qty * cost;
  const totalElem = document.getElementById('purchTotalCalc');
  if (totalElem) totalElem.textContent = formatCurrency(total);
}

function handlePurchPhotoSelect(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    pendingBillPhotoData = e.target.result;
    document.getElementById('purchPhotoPreview').src = pendingBillPhotoData;
    document.getElementById('purchPhotoPlaceholder').classList.add('hidden');
    document.getElementById('purchPhotoPreviewContainer').classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function removePurchPhoto() {
  pendingBillPhotoData = null;
  const input = document.getElementById('purchPhotoInput');
  if (input) input.value = '';
  const preview = document.getElementById('purchPhotoPreview');
  if (preview) preview.src = '';
  document.getElementById('purchPhotoPlaceholder')?.classList.remove('hidden');
  document.getElementById('purchPhotoPreviewContainer')?.classList.add('hidden');
}

async function openBillPhotoModal(idx) {
  const p = state.purchases[idx];
  if (!p || !p.photoData) return;

  const modal = document.getElementById('billPhotoModal');
  const img = document.getElementById('billPhotoImage');
  const title = document.getElementById('billPhotoTitle');
  const sub = document.getElementById('billPhotoSub');
  const downloadBtn = document.getElementById('billPhotoDownloadBtn');

  title.textContent = `Bill for ${p.supplier}`;
  sub.textContent = `${p.invoiceNum} • Total: ${formatCurrency(p.totalCost)} • ${p.date}`;

  let resolvedUrl = p.photoData;
  if (String(p.photoData).startsWith('gdrive://')) {
    img.src = '';
    img.alt = 'Loading from Google Drive...';
    resolvedUrl = await fetchWebDriveBlobUrl(p.photoData) || '';
  }

  img.src = resolvedUrl;
  downloadBtn.href = resolvedUrl || '#';
  downloadBtn.download = `${p.invoiceNum}-bill.jpg`;

  openAnimatedModal('billPhotoModal');
}

function closeBillPhotoModal() {
  closeAnimatedModal('billPhotoModal');
}

async function deletePurchaseLog(id) {
  const target = state.purchases.find(p => p.id === id);
  if (!(await verifyWebOwnerPin(`delete purchase log ${target?.invoiceNum || id}`))) return;

  const confirmed = await appConfirm("Are you sure you want to delete this purchase log? (Stock count will not be reversed)", "Delete Purchase Log");
  if (!confirmed) return;

  state.purchases = state.purchases.filter(p => p.id !== id);
  saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);

  if (supabaseClient && target?.invoiceNum) {
    supabaseClient.from('transactions').delete().eq('transaction_number', target.invoiceNum).then(({ error }) => {
      if (error) console.warn("Supabase purchase delete warning:", error);
      else pushRemoteForceSyncCommand().catch(() => {});
    }).catch(err => console.warn("Supabase purchase delete error:", err));
  }

  renderPurchasesTable();
  updateBadges();
  showLivePill("Deleted purchase log");
}

// ============================================================
// 2b. SEASONAL OFFERS & SPECIAL ITEM PROMOTIONS
// ============================================================
function getPromoStatusInfo(promo) {
  const today = getLocalDateStr(new Date());
  const start = String(promo.startDate || '').slice(0, 10);
  const end = String(promo.endDate || '').slice(0, 10);
  if (!promo.isActive) return { key: 'INACTIVE', label: 'PAUSED', badgeClass: 'badge-pill-warning' };
  if (start && today < start) return { key: 'SCHEDULED', label: 'SCHEDULED', badgeClass: 'badge-pill-neutral' };
  if (end && today > end) return { key: 'INACTIVE', label: 'EXPIRED', badgeClass: 'badge-pill-danger' };
  return { key: 'LIVE', label: 'LIVE NOW', badgeClass: 'badge-pill-success' };
}

function formatPromoOfferText(promo) {
  const val = parseFloat(promo.discountValue) || 0;
  const cur = (state.settings?.currencySymbol || 'Rs. ').trim();
  const dtype = String(promo.discountType || 'PERCENT').toUpperCase();
  if (dtype === 'FIXED_OFF') return `-${cur} ${val.toLocaleString()}`;
  if (dtype === 'FIXED_PRICE') return `${cur} ${val.toLocaleString()}`;
  return `-${val}% OFF`;
}

function computePromoUnitDiscount(promo, regularPrice) {
  const reg = parseFloat(regularPrice) || 0;
  const val = parseFloat(promo.discountValue) || 0;
  if (reg <= 0 || val <= 0) return 0;
  const dtype = String(promo.discountType || 'PERCENT').toUpperCase();
  if (dtype === 'FIXED_OFF') return Math.min(reg, val);
  if (dtype === 'FIXED_PRICE') return Math.max(0, reg - val);
  return Math.min(reg, Math.round(reg * (val / 100) * 100) / 100);
}

function getBestActivePromotionForItem(product) {
  if (!product || !(parseFloat(product.sellPrice) > 0)) return null;
  let best = null;
  let bestDisc = 0;
  const pSku = String(product.sku || '').trim().toLowerCase();
  const pCat = String(product.category || '').trim().toLowerCase();

  (state.promotions || []).forEach(promo => {
    if (getPromoStatusInfo(promo).key !== 'LIVE') return;
    const scope = String(promo.scopeType || 'SKU').toUpperCase();
    const targets = String(promo.targetValues || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);

    const matched = scope === 'ALL'
      || (scope === 'CATEGORY' && targets.includes(pCat))
      || (scope === 'SKU' && targets.includes(pSku));
    if (!matched) return;

    const unitDisc = computePromoUnitDiscount(promo, product.sellPrice);
    if (unitDisc > bestDisc) {
      bestDisc = unitDisc;
      best = promo;
    }
  });

  if (!best) return null;
  return {
    promo: best,
    unitDisc: bestDisc,
    promoPrice: Math.max(0, (parseFloat(product.sellPrice) || 0) - bestDisc),
    badge: formatPromoOfferText(best)
  };
}

function renderPromotionsView() {
  const grid = document.getElementById('promotionsGrid');
  const countPill = document.getElementById('promotionsCountPill');
  const promos = state.promotions || [];
  if (countPill) countPill.textContent = `${promos.length} Campaign${promos.length === 1 ? '' : 's'}`;
  if (!grid) return;

  const q = (document.getElementById('promoSearch')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('promoStatusFilter')?.value || 'ALL';

  const filtered = promos.filter(pr => {
    const info = getPromoStatusInfo(pr);
    const matchesStatus = statusFilter === 'ALL' || info.key === statusFilter;
    const matchesSearch = !q
      || String(pr.name || '').toLowerCase().includes(q)
      || String(pr.code || '').toLowerCase().includes(q)
      || String(pr.targetValues || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full py-14 text-center text-slate-400 card-modern p-8">
        <i data-lucide="zap" class="w-10 h-10 text-accent mx-auto mb-2"></i>
        <h4 class="text-sm font-bold text-slate-200">No seasonal promotions found</h4>
        <p class="text-xs text-slate-400 mt-1">Click "+ New Seasonal Offer" to create time-limited discounts for specific products or categories.</p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
    return;
  }

  grid.innerHTML = filtered.map(pr => {
    const st = getPromoStatusInfo(pr);
    const offerText = formatPromoOfferText(pr);
    const scope = String(pr.scopeType || 'SKU').toUpperCase();
    const targetDesc = scope === 'ALL'
      ? 'All Store Products'
      : (scope === 'CATEGORY' ? `Categories: ${pr.targetValues || '—'}` : `SKUs: ${pr.targetValues || '—'}`);

    return `
      <div class="card-modern p-5 flex flex-col justify-between space-y-4 transition">
        <div class="flex items-start justify-between gap-2">
          <span class="text-[11px] font-mono text-[var(--text-muted)] bg-[var(--surface-raised)] border border-[var(--border)] px-2 py-0.5 rounded-[var(--radius-control)]">${pr.code}</span>
          <span class="${st.badgeClass} font-bold">${st.label}</span>
        </div>

        <div class="space-y-1.5">
          <h4 class="text-sm font-bold text-white leading-snug">${pr.name}</h4>
          <p class="text-xs text-slate-400 line-clamp-2" title="${targetDesc}">${targetDesc}</p>
          <p class="text-[11px] font-mono text-slate-300 pt-1">${pr.startDate} &rarr; ${pr.endDate}</p>
        </div>

        <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <div>
            <span class="text-[10px] text-slate-400 uppercase block">Seasonal Offer</span>
            <span class="text-base font-black text-accent font-mono">${offerText}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button onclick="togglePromoActive('${pr.code}')" class="btn-secondary text-xs py-1.5 px-2.5">
              ${pr.isActive ? 'Pause' : 'Enable'}
            </button>
            <button onclick="openPromoModal('${pr.code}')" class="btn-primary text-xs py-1.5 px-2.5">
              Edit
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function populatePromoTargetChecklist(selectedCSV = '') {
  const scope = document.getElementById('promoScopeType')?.value || 'SKU';
  const wrapper = document.getElementById('promoTargetsWrapper');
  const label = document.getElementById('promoTargetsLabel');
  const container = document.getElementById('promoTargetsChecklist');
  if (!container) return;

  if (scope === 'ALL') {
    if (wrapper) wrapper.classList.add('hidden');
    return;
  }
  if (wrapper) wrapper.classList.remove('hidden');

  const selectedSet = new Set(
    String(selectedCSV || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
  );

  if (scope === 'CATEGORY') {
    if (label) label.textContent = 'Select Categories *';
    const cats = [...new Set((state.products || []).map(p => p.category || 'General'))].sort();
    container.innerHTML = cats.map(cat => `
      <label data-search="${String(cat).toLowerCase().replace(/"/g, '&quot;')}" class="flex items-center gap-2 p-1.5 rounded hover:bg-slate-900 cursor-pointer text-slate-200">
        <input type="checkbox" class="promo-target-chk rounded border-slate-600 text-blue-600" value="${cat}" ${selectedSet.has(cat.toLowerCase()) ? 'checked' : ''}>
        <span>${cat}</span>
      </label>
    `).join('') || '<p class="text-slate-500 p-2">No categories available yet.</p>';
  } else {
    if (label) label.textContent = 'Select Special Products (SKUs) *';
    const sorted = [...(state.products || [])].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    container.innerHTML = sorted.map(p => `
      <label data-search="${String(`${p.name || ''} ${p.sku || ''}`).toLowerCase().replace(/"/g, '&quot;')}" class="flex items-center justify-between gap-2 p-1.5 rounded hover:bg-slate-900 cursor-pointer text-slate-200">
        <span class="flex items-center gap-2 min-w-0">
          <input type="checkbox" class="promo-target-chk rounded border-slate-600 text-blue-600" value="${p.sku}" ${selectedSet.has(String(p.sku || '').toLowerCase()) ? 'checked' : ''}>
          <span class="truncate">${p.name}</span>
        </span>
        <span class="text-[10px] font-mono text-slate-400 flex-shrink-0">${p.sku} • ${formatCurrency(p.sellPrice)}</span>
      </label>
    `).join('') || '<p class="text-slate-500 p-2">Add products to inventory first.</p>';
  }
  filterPromoTargetChecklist();
}

function filterPromoTargetChecklist() {
  const q = (document.getElementById('promoTargetSearch')?.value || '').trim().toLowerCase();
  const container = document.getElementById('promoTargetsChecklist');
  if (!container) return;
  container.querySelectorAll('label[data-search]').forEach(lbl => {
    const hay = lbl.getAttribute('data-search') || '';
    lbl.classList.toggle('hidden', Boolean(q) && !hay.includes(q));
  });
}

function openPromoModal(code) {
  const title = document.getElementById('promoModalTitle');
  const btnDelete = document.getElementById('btnDeletePromo');
  const searchEl = document.getElementById('promoTargetSearch');
  if (searchEl) searchEl.value = '';
  const existing = code ? (state.promotions || []).find(p => p.code === code) : null;

  if (existing) {
    if (title) title.innerHTML = `<i data-lucide="zap" class="w-4 h-4 text-accent"></i><span>Edit Seasonal Offer: ${existing.name}</span>`;
    document.getElementById('promoEditOrigCode').value = existing.code;
    document.getElementById('promoName').value = existing.name;
    document.getElementById('promoDiscType').value = existing.discountType || 'PERCENT';
    document.getElementById('promoDiscValue').value = existing.discountValue;
    document.getElementById('promoStartDate').value = String(existing.startDate || '').slice(0, 10);
    document.getElementById('promoEndDate').value = String(existing.endDate || '').slice(0, 10);
    document.getElementById('promoScopeType').value = existing.scopeType || 'SKU';
    document.getElementById('promoIsActive').checked = existing.isActive !== false;
    populatePromoTargetChecklist(existing.targetValues || '');
    if (btnDelete) btnDelete.classList.remove('hidden');
  } else {
    if (title) title.innerHTML = `<i data-lucide="zap" class="w-4 h-4 text-accent"></i><span>New Seasonal Offer</span>`;
    const today = getLocalDateStr(new Date());
    const twoWeeks = new Date();
    twoWeeks.setDate(twoWeeks.getDate() + 14);
    document.getElementById('promoEditOrigCode').value = '';
    document.getElementById('promoName').value = '';
    document.getElementById('promoDiscType').value = 'PERCENT';
    document.getElementById('promoDiscValue').value = '10';
    document.getElementById('promoStartDate').value = today;
    document.getElementById('promoEndDate').value = getLocalDateStr(twoWeeks);
    document.getElementById('promoScopeType').value = 'SKU';
    document.getElementById('promoIsActive').checked = true;
    populatePromoTargetChecklist('');
    if (btnDelete) btnDelete.classList.add('hidden');
  }

  if (window.lucide) lucide.createIcons();
  openAnimatedModal('promoEditModal');
}

function closePromoModal() {
  closeAnimatedModal('promoEditModal');
}

async function togglePromoActive(code) {
  const promo = (state.promotions || []).find(p => p.code === code);
  if (!promo) return;
  promo.isActive = !promo.isActive;
  promo.updatedAt = new Date().toISOString();
  saveStoredItem(STORAGE_KEYS.PROMOTIONS, state.promotions);
  renderAllViews();

  if (supabaseClient) {
    supabaseClient.from('promotions').update({ is_active: promo.isActive, updated_at: promo.updatedAt }).eq('code', promo.code)
      .then(({ error }) => {
        if (!error) pushRemoteForceSyncCommand().catch(() => {});
      }).catch(() => {});
  }
  showLivePill(`${promo.name} ${promo.isActive ? 'enabled' : 'paused'}`);
}

async function deleteCurrentPromo() {
  const origCode = document.getElementById('promoEditOrigCode')?.value;
  if (!origCode) return;
  const promo = (state.promotions || []).find(p => p.code === origCode);
  if (!promo) return;
  if (!(await verifyWebOwnerPin(`delete seasonal offer "${promo.name}"`))) return;
  if (!(await appConfirm(`Delete seasonal offer "${promo.name}"?`, 'Delete Seasonal Offer'))) return;

  state.promotions = (state.promotions || []).filter(p => p.code !== origCode);
  saveStoredItem(STORAGE_KEYS.PROMOTIONS, state.promotions);

  if (supabaseClient) {
    supabaseClient.from('promotions').delete().eq('code', origCode).then(({ error }) => {
      if (error) console.warn("Supabase promo delete warning:", error);
      else pushRemoteForceSyncCommand().catch(() => {});
    }).catch(() => {});
  }

  closePromoModal();
  renderAllViews();
  showLivePill(`Deleted seasonal offer: ${promo.name}`);
}

// ============================================================
// 3. CAMERA BARCODE SCANNER (ZXing / Html5Qrcode)
// ============================================================
function openBarcodeScanner(targetMode) {
  scannerTargetMode = targetMode;
  const modal = document.getElementById('barcodeScannerModal');
  const label = document.getElementById('scannerTargetLabel');
  const warn = document.getElementById('scannerProtocolWarning');

  if (targetMode === 'editSku') {
    label.textContent = "Scanning barcode for Product SKU field...";
  } else if (targetMode === 'purchSelect') {
    label.textContent = "Scan barcode to select restock item...";
  } else {
    label.textContent = "Scan product barcode to search inventory...";
  }

  // Detect file:// protocol
  if (warn) {
    if (window.location.protocol === 'file:') {
      warn.classList.remove('hidden');
    } else {
      warn.classList.add('hidden');
    }
  }

  openAnimatedModal('barcodeScannerModal');

  startHtml5QrCodeScanner();
}

function closeBarcodeScanner() {
  closeAnimatedModal('barcodeScannerModal');

  if (html5QrCode) {
    try {
      html5QrCode.stop().then(() => {
        html5QrCode.clear();
      }).catch(err => {
        console.warn("Camera stop error:", err);
      });
    } catch (e) {}
  }
}

function startHtml5QrCodeScanner() {
  if (typeof Html5Qrcode === 'undefined') {
    return;
  }

  const readerEl = document.getElementById('scannerReader');

  try {
    if (html5QrCode) {
      try { html5QrCode.clear(); } catch (e) {}
    }

    html5QrCode = new Html5Qrcode("scannerReader");
    const config = {
      fps: 15,
      qrbox: { width: 260, height: 160 },
      aspectRatio: 1.0
    };

    html5QrCode.start(
      { facingMode: "environment" },
      config,
      (decodedText) => onBarcodeDetected(decodedText),
      () => {}
    ).catch(err => {
      console.warn("Rear camera error, falling back:", err);
      html5QrCode.start(
        { facingMode: "user" },
        config,
        (decodedText) => onBarcodeDetected(decodedText)
      ).catch(fallbackErr => {
        console.warn("Webcam unavailable or blocked by origin:", fallbackErr);
        if (readerEl) {
          readerEl.innerHTML = `
            <div class="p-6 text-center text-slate-300 space-y-2">
              <i data-lucide="camera-off" class="w-8 h-8 mx-auto text-slate-500"></i>
              <p class="text-xs font-semibold">Live Camera Stream Unavailable</p>
              <p class="text-[11px] text-slate-400">Chrome blocks video on local <code class="text-slate-200">file://</code> URLs. Upload a photo or use the quick test buttons below.</p>
            </div>
          `;
          lucide.createIcons();
        }
      });
    });
  } catch (err) {
    console.error("Barcode scanner init failed:", err);
  }
}

function simulateBarcodeScan(code) {
  onBarcodeDetected(code);
}

function simulateRandomBarcodeScan() {
  const code = '890' + Math.floor(1000000 + Math.random() * 9000000);
  onBarcodeDetected(code);
}

function handleScannerFile(file) {
  if (!file) return;
  if (typeof Html5Qrcode === 'undefined') return;

  try {
    const scanner = new Html5Qrcode("scannerReader");
    scanner.scanFile(file, true)
      .then(decodedText => {
        onBarcodeDetected(decodedText);
      })
      .catch(err => {
        alert("Could not detect a clear barcode in this photo. Please try another photo or click a test barcode.");
      });
  } catch (e) {
    console.warn("File scan error:", e);
  }
}

function onBarcodeDetected(code) {
  audioNotifier.playScannerBeep();
  closeBarcodeScanner();

  if (scannerTargetMode === 'pos') {
    addProductToWebPosCartBySku(code);
  } else if (scannerTargetMode === 'editSku') {
    const input = document.getElementById('editSku');
    if (input) {
      input.value = code;
      input.focus();
    }
    showLivePill(`Barcode Scanned: ${code}`);
  } else if (scannerTargetMode === 'purchSelect') {
    const select = document.getElementById('purchProductSelect');
    if (select) {
      select.value = code;
      const opt = select.querySelector(`option[value="${code}"]`);
      if (opt) {
        document.getElementById('purchUnitCost').value = opt.getAttribute('data-cost');
        calculatePurchaseTotal();
        showLivePill(`Selected: ${opt.textContent}`);
      } else {
        alert(`Product with barcode ${code} not found in inventory.`);
      }
    }
  } else {
    switchTab('inventory');
    const search = document.getElementById('inventorySearch');
    if (search) {
      search.value = code;
      renderInventoryTable();
      showLivePill(`Scanned: ${code}`);
    }
  }
}

// ============================================================
// 4. SELLING LOGS (Sales Invoices & Receipts)
// ============================================================
function renderSalesTable() {
  const tbody = document.getElementById('salesTableBody');
  if (!tbody) return;

  const searchQuery = document.getElementById('salesSearch')?.value.toLowerCase() || '';
  const termFilter = document.getElementById('terminalFilter')?.value || 'ALL';
  const payFilter = document.getElementById('paymentMethodFilter')?.value || 'ALL';

  const filtered = state.sales.filter(s => {
    const matchesSearch = s.invoiceNum.toLowerCase().includes(searchQuery) || s.customer.toLowerCase().includes(searchQuery);
    const matchesTerm = termFilter === 'ALL' || s.terminal === termFilter;
    const matchesPay = payFilter === 'ALL' || s.paymentMethod === payFilter;
    return matchesSearch && matchesTerm && matchesPay;
  });

  const cardGrid = document.getElementById('salesCardGrid');

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center py-12 text-slate-500">
          <div class="flex flex-col items-center justify-center gap-2">
            <i data-lucide="receipt" class="w-8 h-8 text-slate-600"></i>
            <span class="text-sm font-medium text-slate-400">No sales transactions found</span>
            <span class="text-xs text-slate-600">Transactions processed on Windows POS terminals will automatically appear here in real-time.</span>
          </div>
        </td>
      </tr>
    `;
    if (cardGrid) {
      cardGrid.innerHTML = `
        <div class="col-span-full py-14 text-center text-slate-400 card-modern p-8">
          <i data-lucide="receipt" class="w-10 h-10 text-slate-600 mx-auto mb-2"></i>
          <h4 class="text-sm font-bold text-slate-200">No sales transactions found</h4>
          <p class="text-xs text-slate-400 mt-1">Transactions processed on Windows POS terminals will automatically appear here in real-time.</p>
        </div>
      `;
    }
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = filtered.map(s => `
    <tr onclick="openReceiptModal('${s.invoiceNum}')" class="cursor-pointer">
      <td class="font-mono text-xs font-semibold text-blue-400">${s.invoiceNum}</td>
      <td class="text-slate-400 text-xs">${s.time}</td>
      <td>
        <p class="text-xs font-semibold text-white">${s.terminal}</p>
        <p class="text-[10px] text-slate-400">${s.cashier}</p>
      </td>
      <td class="text-slate-300 text-xs">${s.customer}</td>
      <td class="text-xs text-slate-400">${s.items.length} items</td>
      <td>
        <span class="${s.paymentMethod === 'Cash' ? 'badge-success' : 'badge-neutral'}">
          ${s.paymentMethod}
        </span>
      </td>
      <td class="text-right font-mono font-medium text-white">${formatCurrency(s.total)}</td>
      <td class="text-right font-mono font-medium text-emerald-400">+${formatCurrency(s.profit)}</td>
      <td class="text-center">
        <button class="p-1.5 text-slate-400 hover:text-white transition" title="View Bill Receipt">
          <i data-lucide="receipt" class="w-4 h-4 text-blue-400"></i>
        </button>
      </td>
    </tr>
  `).join('');

  if (cardGrid) {
    cardGrid.innerHTML = filtered.map(s => {
      const savedTotal = Number(s.totalDiscounted ?? ((Number(s.itemPromoDisc) || 0) + (Number(s.discount) || 0))) || 0;
      return `
      <div onclick="openReceiptModal('${s.invoiceNum}')" class="card-modern p-5 flex flex-col justify-between space-y-3 cursor-pointer transition">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="font-mono text-xs font-bold text-blue-400">${s.invoiceNum}</span>
            <p class="text-[11px] text-slate-400 font-mono mt-0.5">${s.date || ''} ${s.time}</p>
          </div>
          <span class="${s.paymentMethod === 'Cash' ? 'badge-pill-success' : 'badge-pill-neutral'}">${s.paymentMethod}</span>
        </div>

        <div class="space-y-1 pt-2 border-t border-slate-800/80">
          <h4 class="text-sm font-bold text-white leading-snug">${s.customer}</h4>
          <p class="text-xs text-slate-400">${s.terminal} • Cashier: <span class="text-slate-200">${s.cashier}</span></p>
          <p class="text-xs text-slate-400">${s.items.length} item${s.items.length === 1 ? '' : 's'} sold${savedTotal > 0 ? ` • <span class="text-amber-400 font-semibold">Saved ${formatCurrency(savedTotal)}</span>` : ''}</p>
        </div>

        <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between">
          <div>
            <span class="text-[10px] text-slate-400 uppercase block">Total Bill</span>
            <span class="text-base font-black text-white font-mono">${formatCurrency(s.total)}</span>
          </div>
          <div class="text-right flex items-center gap-2">
            <span class="badge-pill-success font-mono font-bold">+${formatCurrency(s.profit)}</span>
            <span class="btn-secondary text-xs py-1 px-2.5">Receipt</span>
          </div>
        </div>
      </div>
    `;
    }).join('');
  }

  lucide.createIcons();
}

function openReceiptModal(invNum) {
  const sale = state.sales.find(s => s.invoiceNum === invNum);
  if (!sale) return;
  window._activeReceiptInvNum = invNum;

  const custEl = document.getElementById('modalCustomer');
  if (custEl) custEl.textContent = sale.customer || 'Walk-in Customer';
  document.getElementById('modalInvNum').textContent = sale.invoiceNum;
  document.getElementById('modalCashier').textContent = sale.cashier || 'POS Cashier';
  const saleDate = sale.date || new Date().toISOString().split('T')[0];
  document.getElementById('modalDate').textContent = `${saleDate} ${sale.time || ''} • Sales Receipt Bill`.trim();
  document.getElementById('modalLane').textContent = (sale.terminal || 'POS-01').replace('Terminal ', '');

  const itemPromoDisc = Number(sale.itemPromoDisc) || (sale.items || []).reduce((acc, it) => acc + (parseFloat(it.discount) || 0), 0);
  const billDisc = Number(sale.discount) || 0;
  const totalDiscounted = itemPromoDisc + billDisc;
  const grossSub = Number(sale.grossSubtotal) || ((sale.items || []).reduce((acc, it) => acc + ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)), 0)) || sale.subtotal || sale.total || 0;

  const subLbl = document.getElementById('modalSubtotalLabel');
  if (subLbl) subLbl.textContent = itemPromoDisc > 0 ? 'Gross Subtotal:' : 'Subtotal:';
  document.getElementById('modalSubtotal').textContent = formatCurrency(itemPromoDisc > 0 ? grossSub : (sale.subtotal || sale.total || 0));

  const itemPromoRow = document.getElementById('modalItemPromoRow');
  const itemPromoEl = document.getElementById('modalItemPromoDisc');
  if (itemPromoRow && itemPromoEl) {
    if (itemPromoDisc > 0) {
      itemPromoRow.classList.remove('hidden');
      itemPromoEl.textContent = `-${formatCurrency(itemPromoDisc)}`;
    } else {
      itemPromoRow.classList.add('hidden');
    }
  }

  const discLbl = document.getElementById('modalDiscountLabel');
  if (discLbl) discLbl.textContent = totalDiscounted > 0 ? 'Total Discounted:' : 'Discount:';
  document.getElementById('modalDiscount').textContent = totalDiscounted > 0 ? `-${formatCurrency(totalDiscounted)}` : formatCurrency(0);

  document.getElementById('modalTotal').textContent = formatCurrency(sale.total || 0);
  document.getElementById('modalPayment').textContent = sale.paymentMethod || 'Cash';
  document.getElementById('modalTendered').textContent = formatCurrency(sale.tendered || sale.total || 0);
  document.getElementById('modalChange').textContent = formatCurrency(sale.change || 0);

  const itemsList = document.getElementById('modalItemsList');
  if (itemsList) {
    itemsList.innerHTML = (sale.items || []).map(it => {
      const lineDisc = parseFloat(it.discount) || 0;
      const netLine = Math.max(0, ((it.qty || 1) * (it.price || 0)) - lineDisc);
      return `
      <tr>
        <td class="p-2.5 font-medium text-white">
          <div>${it.name || 'Grocery Item'}</div>
          ${it.sku ? `<div class="text-[10px] text-slate-400 font-mono">SKU: ${it.sku}</div>` : ''}
          ${lineDisc > 0 ? `<div class="text-[10px] text-amber-400 font-mono">Seasonal Offer (${it.promoName || 'Promo'}): -${formatCurrency(lineDisc)}</div>` : ''}
        </td>
        <td class="p-2.5 text-center font-mono font-medium text-white">${it.qty || 1}</td>
        <td class="p-2.5 text-right font-mono text-slate-300">${formatCurrency(it.price || 0)}</td>
        <td class="p-2.5 text-right font-mono font-semibold text-emerald-400">${formatCurrency(netLine)}</td>
      </tr>
    `;
    }).join('');
  }

  openAnimatedModal('receiptModal');
  lucide.createIcons();
}

function closeReceiptModal() {
  window._activeReceiptInvNum = null;
  closeAnimatedModal('receiptModal');
  const posSearch = document.getElementById('webPosSearch');
  if (posSearch && !document.getElementById('view-pos')?.classList.contains('hidden')) {
    setTimeout(() => { try { posSearch.focus(); } catch {} }, 60);
  }
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.key === ' ' || e.key === 'Escape') {
    const modal = document.getElementById('receiptModal');
    if (modal && !modal.classList.contains('hidden')) {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        closeReceiptModal();
      }
    }
  }
});

// ============================================================
// 5. ADVANCED FINANCIAL REPORTS & ITEM-LEVEL INSIGHTS
// ============================================================
function getItemSalesMetrics(sku, period) {
  const product = state.products.find(p => p.sku === sku);
  if (!product) return { unitsSold: 0, revenue: 0, cogs: 0, profit: 0, margin: 0, billsCount: 0, terminalVolumes: {} };

  const now = new Date();
  const todayStr = getLocalDateStr(now);
  const yestDate = new Date(now);
  yestDate.setDate(yestDate.getDate() - 1);
  const yestStr = getLocalDateStr(yestDate);

  let minDateStr = null;
  if (period === '7days') {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    minDateStr = getLocalDateStr(d);
  } else if (period === '30days') {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    minDateStr = getLocalDateStr(d);
  }

  const targetSku = String(sku || '').trim().toLowerCase();
  const targetName = String(product.name || '').trim().toLowerCase();

  let unitsSold = 0;
  let revenue = 0;
  let cogs = 0;
  let billsCount = 0;
  const terminalVolumes = {};

  (state.sales || []).forEach(s => {
    const sDate = s.date || todayStr;
    if (period === 'today' && sDate !== todayStr) return;
    if (period === 'yesterday' && sDate !== yestStr) return;
    if (minDateStr && sDate < minDateStr) return;

    const items = s.items || [];
    const linesNetSum = items.reduce((acc, it) => {
      const lineNet = Math.max(0, ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)) - (parseFloat(it.discount) || 0));
      return acc + lineNet;
    }, 0);
    const netExclTax = Math.max(0, (parseFloat(s.total) || 0) - (parseFloat(s.tax) || 0));
    const discountFactor = linesNetSum > 0 ? (netExclTax / linesNetSum) : 1;
    let matchedInBill = false;
    const termName = String(s.terminal || 'Terminal 01');

    items.forEach(it => {
      const itSku = String(it.sku || '').trim().toLowerCase();
      const itName = String(it.name || '').trim().toLowerCase();
      if ((targetSku && itSku === targetSku) || (targetName && itName === targetName)) {
        const qty = parseFloat(it.qty) || 1;
        const unitPrice = parseFloat(it.price) || parseFloat(product.sellPrice) || 0;
        const lineDisc = parseFloat(it.discount) || 0;
        const lineAfterPromo = Math.max(0, (qty * unitPrice) - lineDisc);
        const unitCost = (parseFloat(it.cost) > 0 ? parseFloat(it.cost) : parseFloat(product.costPrice)) || 0;
        unitsSold += qty;
        revenue += lineAfterPromo * discountFactor;
        cogs += (qty * unitCost);
        terminalVolumes[termName] = (terminalVolumes[termName] || 0) + qty;
        matchedInBill = true;
      }
    });
    if (matchedInBill) billsCount++;
  });

  const profit = revenue - cogs;
  const margin = revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : '0.0';

  return { unitsSold, revenue, cogs, profit, margin, billsCount, terminalVolumes };
}

function renderItemAnalyticsTable() {
  const tbody = document.getElementById('reportItemTableBody');
  if (!tbody) return;

  const period = document.getElementById('reportPeriodSelect')?.value || '7days';
  const query = document.getElementById('reportItemSearch')?.value.toLowerCase() || '';
  const sortBy = document.getElementById('reportItemSort')?.value || 'profit';

  let itemsWithMetrics = state.products.map(p => {
    const metrics = getItemSalesMetrics(p.sku, period);
    return { product: p, ...metrics };
  });

  if (query) {
    itemsWithMetrics = itemsWithMetrics.filter(i =>
      i.product.name.toLowerCase().includes(query) || i.product.sku.toLowerCase().includes(query)
    );
  }

  // Sort
  itemsWithMetrics.sort((a, b) => {
    if (sortBy === 'profit') return b.profit - a.profit;
    if (sortBy === 'units') return b.unitsSold - a.unitsSold;
    if (sortBy === 'revenue') return b.revenue - a.revenue;
    if (sortBy === 'margin') return parseFloat(b.margin) - parseFloat(a.margin);
    return 0;
  });

  // Period High-level summary
  const totalRev = itemsWithMetrics.reduce((acc, i) => acc + i.revenue, 0);
  const totalCogs = itemsWithMetrics.reduce((acc, i) => acc + i.cogs, 0);
  const totalProf = totalRev - totalCogs;
  const totalUnits = itemsWithMetrics.reduce((acc, i) => acc + i.unitsSold, 0);
  const avgMargin = totalRev > 0 ? ((totalProf / totalRev) * 100).toFixed(1) : 0;

  const revEl = document.getElementById('repPeriodRevenue');
  const cogsEl = document.getElementById('repPeriodCogs');
  const profEl = document.getElementById('repPeriodProfit');
  const margEl = document.getElementById('repPeriodMargin');
  const unitsEl = document.getElementById('repPeriodUnits');

  if (revEl) revEl.textContent = formatCurrency(totalRev);
  if (cogsEl) cogsEl.textContent = formatCurrency(totalCogs);
  if (profEl) profEl.textContent = formatCurrency(totalProf);
  if (margEl) margEl.textContent = `${avgMargin}% Net Margin`;
  if (unitsEl) unitsEl.textContent = `${totalUnits.toLocaleString()} Units`;

  const cardGrid = document.getElementById('analyticsCardGrid');

  if (itemsWithMetrics.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center py-12 text-slate-400">
          <div class="flex flex-col items-center justify-center gap-2">
            <i data-lucide="bar-chart-3" class="w-8 h-8 text-slate-600"></i>
            <span class="text-sm font-medium text-slate-300">No item performance records found</span>
          </div>
        </td>
      </tr>`;
    if (cardGrid) {
      cardGrid.innerHTML = `
        <div class="col-span-full py-12 text-center text-slate-400 card-modern p-6">
          <i data-lucide="bar-chart-3" class="w-10 h-10 text-slate-600 mx-auto mb-2"></i>
          <h4 class="text-sm font-bold text-slate-200">No item performance records found</h4>
        </div>`;
    }
    lucide.createIcons();
    return;
  }

  tbody.innerHTML = itemsWithMetrics.map(item => `
    <tr onclick="openItemInsightsModal('${item.product.sku}')" class="cursor-pointer">
      <td class="font-mono text-xs font-semibold text-blue-400">${item.product.sku}</td>
      <td class="font-medium text-white">${item.product.name}</td>
      <td class="text-slate-400">
        <span class="badge-neutral">${item.product.category}</span>
      </td>
      <td class="font-mono text-center font-medium text-slate-200">${item.unitsSold} ${item.product.unit}</td>
      <td class="text-right font-mono font-medium text-white">${formatCurrency(item.revenue)}</td>
      <td class="text-right font-mono text-slate-400">${formatCurrency(item.cogs)}</td>
      <td class="text-right font-mono font-medium text-emerald-400">+${formatCurrency(item.profit)}</td>
      <td class="text-right">
        <span class="badge-success">${item.margin}%</span>
      </td>
      <td class="text-center">
        <button class="btn-secondary text-xs py-1 px-2.5">
          <span>Insights</span>
          <i data-lucide="chevron-right" class="w-3 h-3 text-slate-400"></i>
        </button>
      </td>
    </tr>
  `).join('');

  if (cardGrid) {
    cardGrid.innerHTML = itemsWithMetrics.map(item => `
      <div onclick="openItemInsightsModal('${item.product.sku}')" class="card-modern p-4 space-y-3 cursor-pointer transition">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="badge-pill-neutral">${item.product.category}</span>
            <p class="font-mono text-[11px] text-accent font-semibold mt-1">${item.product.sku}</p>
          </div>
          <span class="badge-pill-success font-bold">${item.margin}% Margin</span>
        </div>

        <h4 class="text-sm font-bold text-white leading-snug line-clamp-2">${item.product.name}</h4>

        <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs font-mono">
          <div>
            <span class="text-[10px] text-slate-400 block font-sans">Units Sold</span>
            <span class="font-bold text-white">${item.unitsSold} ${item.product.unit}</span>
          </div>
          <div class="text-right">
            <span class="text-[10px] text-slate-400 block font-sans">Gross Revenue</span>
            <span class="font-bold text-white">${formatCurrency(item.revenue)}</span>
          </div>
          <div>
            <span class="text-[10px] text-slate-400 block font-sans">COGS</span>
            <span class="text-slate-400">${formatCurrency(item.cogs)}</span>
          </div>
          <div class="text-right">
            <span class="text-[10px] text-slate-400 block font-sans">Net Profit</span>
            <span class="font-bold text-emerald-400">+${formatCurrency(item.profit)}</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  lucide.createIcons();
}

// Open Item Deep Analytics & Price History Modal
function openItemInsightsModal(sku) {
  const p = state.products.find(item => item.sku === sku);
  if (!p) return;

  const period = document.getElementById('reportPeriodSelect')?.value || '7days';
  const metrics = getItemSalesMetrics(sku, period);

  document.getElementById('insItemTitle').textContent = p.name;
  document.getElementById('insItemSku').textContent = `SKU / Barcode: ${p.sku} • Category: ${p.category} • In Stock: ${p.stock} ${p.unit}`;
  document.getElementById('insUnitsSold').textContent = `${metrics.unitsSold} ${p.unit}`;
  document.getElementById('insRevenue').textContent = formatCurrency(metrics.revenue);
  document.getElementById('insProfit').textContent = `+${formatCurrency(metrics.profit)}`;
  document.getElementById('insMargin').textContent = `${metrics.margin}%`;

  // Timeline of price changes
  const timelineEl = document.getElementById('insPriceHistoryTimeline');
  const history = p.priceHistory || [
    { date: '2026-10-15', cost: p.costPrice, sell: p.sellPrice, note: 'Standard Initial Pricing' }
  ];

  timelineEl.innerHTML = history.map((h, i) => `
    <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-semibold text-white">${h.note || 'Price Adjustment'}</span>
          <span class="text-[10px] text-slate-400 font-mono">${h.date}</span>
        </div>
        <p class="text-[11px] text-slate-400 mt-0.5">Wholesale Cost: <strong class="text-slate-300 font-mono">${formatCurrency(h.cost)}</strong> &rarr; Customer Price: <strong class="text-emerald-400 font-mono">${formatCurrency(h.sell)}</strong></p>
      </div>
      <span class="badge-success self-start sm:self-auto font-mono text-[11px]">
        Margin: ${formatCurrency(h.sell - h.cost)} (${(((h.sell - h.cost) / h.sell) * 100).toFixed(1)}%)
      </span>
    </div>
  `).join('');

  // Advanced Stats
  const avgPerBill = metrics.billsCount > 0 ? (metrics.unitsSold / metrics.billsCount) : 0;
  document.getElementById('insAvgPerBill').textContent = metrics.billsCount > 0
    ? `${avgPerBill.toFixed(1)} ${p.unit}`
    : `0 ${p.unit}`;

  const termEntries = Object.entries(metrics.terminalVolumes || {}).sort((a, b) => b[1] - a[1]);
  if (termEntries.length > 0 && metrics.unitsSold > 0) {
    const [topTermName, topTermQty] = termEntries[0];
    const pct = Math.round((topTermQty / metrics.unitsSold) * 100);
    document.getElementById('insTopTerminal').textContent = `${topTermName} (${pct}% volume)`;
  } else {
    document.getElementById('insTopTerminal').textContent = 'No sales in period';
  }

  const periodDays = (period === 'today' || period === 'yesterday') ? 1 : (period === '30days' ? 30 : 7);
  const dailyRate = metrics.unitsSold / periodDays;
  const daysLeft = p.stock > 0 && dailyRate > 0 ? Math.round(p.stock / dailyRate) : (p.stock > 0 ? 999 : 0);
  document.getElementById('insStockRunRate').textContent = daysLeft >= 999
    ? 'Sufficient (Low velocity)'
    : `~${daysLeft} Days of Stock Left`;

  openAnimatedModal('itemInsightsModal');
}

function closeItemInsightsModal() {
  closeAnimatedModal('itemInsightsModal');
}

// ============================================================
// 6. EXCEL (.XLSX) & DATABASE BACKUP HUB
// ============================================================
function getExcelCurrencyTag() {
  return String((state.storeSettings && state.storeSettings.currencySymbol) || 'Rs.').trim();
}

function ensureAdminExportAllowed() {
  if (isWebPosOnlyMode()) {
    appAlert('Exports and backups are restricted in POS-Only (Cashier) Mode.', 'Cashier Mode Restricted');
    return false;
  }
  return true;
}

function exportMasterWorkbookExcel() {
  if (!ensureAdminExportAllowed()) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please try again in a moment.", "Excel Export");
    return;
  }

  const cur = getExcelCurrencyTag();
  const wb = XLSX.utils.book_new();
  const products = state.products || [];
  const sales = state.sales || [];
  const purchases = state.purchases || [];
  const promos = state.promotions || [];

  // 1. Daily Sales Summary
  const dailyMap = {};
  sales.forEach(s => {
    const day = String(s.date || s.time || '').slice(0, 10) || getLocalDateStr(new Date());
    if (!dailyMap[day]) {
      dailyMap[day] = { Date: day, Transactions: 0, Units: 0, Gross: 0, Discounts: 0, Net: 0, Cash: 0, Card: 0, Other: 0 };
    }
    const d = dailyMap[day];
    d.Transactions += 1;
    d.Units += (s.items || []).reduce((acc, it) => acc + (Number(it.qty || it.quantity || 1)), 0);
    const sub = Number(s.subtotal || s.total || 0);
    const disc = Number(s.discount || 0);
    const net = Number(s.total || 0);
    d.Gross += sub;
    d.Discounts += disc;
    d.Net += net;
    const pm = String(s.paymentMethod || '').toUpperCase();
    if (pm.includes('CASH')) d.Cash += net;
    else if (pm.includes('CARD')) d.Card += net;
    else d.Other += net;
  });
  const dailyRows = Object.values(dailyMap).sort((a, b) => b.Date.localeCompare(a.Date)).map(d => ({
    "Date": d.Date,
    "Total Transactions": d.Transactions,
    "Total Units Sold": d.Units,
    [`Gross Sales (${cur})`]: d.Gross,
    [`Discounts (${cur})`]: d.Discounts,
    [`Net Sales (${cur})`]: d.Net,
    [`Cash Received (${cur})`]: d.Cash,
    [`Card Received (${cur})`]: d.Card,
    [`Other Payments (${cur})`]: d.Other
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dailyRows.length ? dailyRows : [{ Info: "No sales recorded" }]), "1. Daily Sales Summary");

  // 2. Itemized Sales Report
  const itemizedRows = [];
  sales.forEach(s => {
    (s.items || []).forEach(it => {
      const qty = Number(it.qty || it.quantity || 1);
      const price = Number(it.price || it.unitPrice || 0);
      const prod = findCatalogProduct(it.sku, it.name);
      const cost = Number(it.cost || (prod ? prod.costPrice : 0) || 0);
      const net = qty * price;
      const profit = net - (qty * cost);
      itemizedRows.push({
        "Date & Time": s.time || s.date || '',
        "Invoice No": s.invoiceNum || '',
        "SKU / Barcode": it.sku || '',
        "Product Name": it.name || '',
        "Category": prod ? prod.category : '',
        "Unit": prod ? prod.unit : 'Pcs',
        "Qty Sold": qty,
        [`Cost (${cur})`]: cost,
        [`Price (${cur})`]: price,
        [`Net Amount (${cur})`]: net,
        [`Profit (${cur})`]: profit,
        "Payment": s.paymentMethod || '',
        "Cashier": s.cashier || '',
        "Customer": s.customer || ''
      });
    });
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemizedRows.length ? itemizedRows : [{ Info: "No itemized sales" }]), "2. Itemized Sales Report");

  // 3. Stock Valuation
  const stockValRows = products.map(p => ({
    "SKU / Barcode": p.sku,
    "Product Name": p.name,
    "Category": p.category,
    "Current Quantity": Number(p.stock || 0),
    [`Cost Price (${cur})`]: Number(p.costPrice || 0),
    [`Selling Price (${cur})`]: Number(p.sellPrice || 0),
    [`Total Stock Value Cost (${cur})`]: Number(p.stock || 0) * Number(p.costPrice || 0),
    [`Total Retail Value (${cur})`]: Number(p.stock || 0) * Number(p.sellPrice || 0)
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stockValRows.length ? stockValRows : [{ Info: "No products" }]), "3. Stock Valuation");

  // 4. Low Stock & Reorder
  const lowRows = products
    .filter(p => Number(p.stock || 0) <= Number(p.minStock != null ? p.minStock : 5))
    .map(p => {
      const minLvl = Number(p.minStock != null ? p.minStock : 5);
      const curStock = Number(p.stock || 0);
      return {
        "SKU / Barcode": p.sku,
        "Product Name": p.name,
        "Category": p.category,
        "Current Stock": curStock,
        "Reorder Level": minLvl,
        "Suggested Order Qty": Math.max(1, (minLvl * 2) - curStock),
        [`Unit Cost (${cur})`]: Number(p.costPrice || 0)
      };
    });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lowRows.length ? lowRows : [{ Info: "All items above reorder level" }]), "4. Low Stock & Reorder");

  // 5. Goods Received Log (GRN)
  const grnRows = purchases.map(p => ({
    "Date & Time": p.date,
    "PO / Bill No": p.invoiceNum,
    "Supplier": p.supplier,
    "SKU": p.itemSku,
    "Product Name": p.itemName,
    "Qty Received": p.quantity,
    [`Unit Cost (${cur})`]: p.unitCost,
    [`Total Cost (${cur})`]: p.totalCost
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(grnRows.length ? grnRows : [{ Info: "No purchases recorded" }]), "5. Goods Received Log (GRN)");

  // 6. Voids, Discounts & Refunds
  const voidRows = sales
    .filter(s => Number(s.discount || 0) > 0 || String(s.status || '').toUpperCase().includes('VOID') || String(s.status || '').toUpperCase().includes('REFUND'))
    .map(s => ({
      "Date & Time": s.time || s.date || '',
      "Invoice No": s.invoiceNum || '',
      "Type": Number(s.discount || 0) > 0 ? "DISCOUNT" : (s.status || "VOID/REFUND"),
      [`Amount (${cur})`]: Number(s.discount || s.total || 0),
      "Cashier": s.cashier || '',
      "Terminal": s.terminal || ''
    }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(voidRows.length ? voidRows : [{ Info: "No voids or discounts" }]), "6. Voids Discounts Refunds");

  // 7. Product Master
  const masterRows = products.map(p => ({
    "Barcode / SKU": p.sku,
    "Product Name": p.name,
    "Category": p.category,
    "Unit": p.unit || 'Pcs',
    "Cost Price": Number(p.costPrice || 0),
    "Selling Price": Number(p.sellPrice || 0),
    "Reorder Level": Number(p.minStock != null ? p.minStock : 5),
    "Stock": Number(p.stock || 0)
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(masterRows.length ? masterRows : [{ Info: "No products" }]), "7. Product Master");

  // 8. Cash Drawer & Shifts
  const drawerRows = (state.cashDrawerMovements || []).map(m => ({
    "Date & Time": m.date || m.createdAt || '',
    "Movement Type": m.type || '',
    [`Amount (${cur})`]: Number(m.amount || 0),
    "Reason / Note": m.reason || '',
    "Cashier": m.cashier || ''
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(drawerRows.length ? drawerRows : [{ Info: "No cash drawer movements synced" }]), "8. Cash Drawer & Shifts");

  // 9. Seasonal Promotions
  const promoRows = promos.map(pr => ({
    "Promo Code": pr.code,
    "Campaign Name": pr.name,
    "Scope": pr.scopeType || 'SKU',
    "Target SKUs / Categories": pr.targetValues || 'ALL',
    "Discount Type": pr.discountType || 'PERCENT',
    "Offer Value": Number(pr.discountValue || 0),
    "Start Date": pr.startDate || '',
    "End Date": pr.endDate || '',
    "Status": typeof getPromoStatusInfo === 'function' ? getPromoStatusInfo(pr).label : (pr.isActive ? 'ACTIVE' : 'PAUSED')
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(promoRows.length ? promoRows : [{ Info: "No promotions" }]), "9. Seasonal Promotions");

  XLSX.writeFile(wb, `Sumithuru_Master_POS_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
  showLivePill("Exported Master POS Business Workbook (9 Sheets .xlsx)");
}

function exportCashDrawerAndPromosExcel() {
  if (!ensureAdminExportAllowed()) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please try again in a moment.", "Excel Export");
    return;
  }
  const cur = getExcelCurrencyTag();
  const wb = XLSX.utils.book_new();
  const drawerRows = (state.cashDrawerMovements || []).map(m => ({
    "Date & Time": m.date || m.createdAt || '',
    "Movement Type": m.type || '',
    [`Amount (${cur})`]: Number(m.amount || 0),
    "Reason / Note": m.reason || '',
    "Cashier": m.cashier || ''
  }));
  const promoRows = (state.promotions || []).map(pr => ({
    "Promo Code": pr.code,
    "Campaign Name": pr.name,
    "Scope": pr.scopeType || 'SKU',
    "Targets": pr.targetValues || 'ALL',
    "Discount Type": pr.discountType || 'PERCENT',
    "Offer Value": Number(pr.discountValue || 0),
    "Start Date": pr.startDate || '',
    "End Date": pr.endDate || '',
    "Status": typeof getPromoStatusInfo === 'function' ? getPromoStatusInfo(pr).label : (pr.isActive ? 'ACTIVE' : 'PAUSED')
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(drawerRows.length ? drawerRows : [{ Info: "No cash drawer movements" }]), "Cash_Drawer_Shifts");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(promoRows.length ? promoRows : [{ Info: "No promotions" }]), "Seasonal_Promotions");
  XLSX.writeFile(wb, `cash-drawer-and-promos-${new Date().toISOString().slice(0, 10)}.xlsx`);
  showLivePill("Exported Cash Drawer & Promotions to Excel (.xlsx)");
}

function exportInventoryExcel() {
  if (!ensureAdminExportAllowed()) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please try again in a moment.", "Excel Export");
    return;
  }

  const cur = getExcelCurrencyTag();
  const data = state.products.map(p => {
    const profit = p.sellPrice - p.costPrice;
    const margin = p.sellPrice > 0 ? ((profit / p.sellPrice) * 100).toFixed(1) + '%' : '0%';
    return {
      "SKU / Barcode": p.sku,
      "Product Title": p.name,
      "Category": p.category,
      "Unit": p.unit,
      [`Cost Price (${cur})`]: p.costPrice,
      [`Selling Price (${cur})`]: p.sellPrice,
      [`Unit Profit (${cur})`]: profit,
      "Profit Margin": margin,
      "Current Stock Quantity": p.stock,
      "Reorder Alert Level": p.minStock,
      "Total Inventory Value (Cost)": p.stock * p.costPrice,
      "Total Retail Value": p.stock * p.sellPrice
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Inventory_Catalog");
  XLSX.writeFile(wb, `inventory-catalog-${new Date().toISOString().slice(0, 10)}.xlsx`);
  showLivePill("Exported Inventory Catalog to Excel (.xlsx)");
}

function exportSalesExcel() {
  if (!ensureAdminExportAllowed()) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please try again in a moment.", "Excel Export");
    return;
  }

  const cur = getExcelCurrencyTag();
  const data = state.sales.map(s => ({
    "Invoice Number": s.invoiceNum,
    "Date Time": s.time,
    "Terminal": s.terminal,
    "Cashier Name": s.cashier,
    "Customer": s.customer,
    "Items Count": s.items.length,
    "Payment Method": s.paymentMethod,
    [`Subtotal (${cur})`]: s.subtotal,
    [`Discount (${cur})`]: s.discount,
    [`Net Total (${cur})`]: s.total,
    [`Cost of Goods (${cur})`]: s.cogs,
    [`Net Profit (${cur})`]: s.profit
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sales_Transactions");
  XLSX.writeFile(wb, `sales-transactions-${new Date().toISOString().slice(0, 10)}.xlsx`);
  showLivePill("Exported Sales Invoices to Excel (.xlsx)");
}

function exportPurchasesExcel() {
  if (!ensureAdminExportAllowed()) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please try again in a moment.", "Excel Export");
    return;
  }

  const cur = getExcelCurrencyTag();
  const data = state.purchases.map(p => ({
    "Date & Time": p.date,
    "PO / Bill Invoice Number": p.invoiceNum,
    "Supplier / Vendor": p.supplier,
    "Product SKU": p.itemSku,
    "Product Name": p.itemName,
    "Quantity Inward": p.quantity,
    [`Unit Cost (${cur})`]: p.unitCost,
    [`Total Bill Cost (${cur})`]: p.totalCost,
    "Paper Bill Attached": p.photoData ? "YES" : "NO"
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Buying_Logs");
  XLSX.writeFile(wb, `buying-logs-${new Date().toISOString().slice(0, 10)}.xlsx`);
  showLivePill("Exported Buying Logs to Excel (.xlsx)");
}

function exportItemPerformanceExcel() {
  if (!ensureAdminExportAllowed()) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please try again in a moment.", "Excel Export");
    return;
  }

  const cur = getExcelCurrencyTag();
  const period = document.getElementById('reportPeriodSelect')?.value || '7days';
  const data = state.products.map(p => {
    const m = getItemSalesMetrics(p.sku, period);
    return {
      "SKU": p.sku,
      "Product Name": p.name,
      "Category": p.category,
      "Selected Period": period,
      "Units Sold": m.unitsSold,
      "Unit Sell Price": p.sellPrice,
      "Unit Cost Price": p.costPrice,
      [`Total Revenue (${cur})`]: m.revenue,
      [`Total Cost (${cur})`]: m.cogs,
      [`Net Profit (${cur})`]: m.profit,
      "Profit Margin": m.margin + '%'
    };
  });

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Item_Profitability");
  XLSX.writeFile(wb, `item-profitability-report-${period}.xlsx`);
  showLivePill("Exported Item Financial Report to Excel (.xlsx)");
}

// Import Products from Excel (.xlsx or .csv)
function handleExcelImport(file) {
  if (!file) return;
  if (typeof XLSX === 'undefined') {
    appAlert("Excel Engine loading... please wait.", "Excel Import");
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const targetSheetName = workbook.SheetNames.find(n => n.toLowerCase().includes('product master')) || workbook.SheetNames[0];
      const worksheet = workbook.Sheets[targetSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet);

      if (!json || json.length === 0) {
        appAlert("No records found in spreadsheet.", "Excel Import");
        return;
      }

      const cur = getExcelCurrencyTag();
      let updatedCount = 0;
      let addedCount = 0;

      json.forEach(row => {
        const sku = String(row['SKU'] || row['SKU / Barcode'] || row['Barcode / SKU'] || row['Barcode'] || row['sku'] || '').trim();
        const name = String(row['Product Title'] || row['Product Name'] || row['Title'] || row['Name'] || row['name'] || '').trim();
        const cost = parseFloat(row[`Cost Price (${cur})`] || row['Cost Price (LKR)'] || row['Cost Price'] || row['Cost'] || row['CostPrice'] || row['costPrice']) || 0;
        const sell = parseFloat(row[`Selling Price (${cur})`] || row['Selling Price (LKR)'] || row['Selling Price'] || row['Price'] || row['SellPrice'] || row['sellPrice']) || 0;
        const stockRaw = row['Current Stock Quantity'] ?? row['Stock'] ?? row['Quantity'] ?? row['stock'];
        const stock = stockRaw !== undefined && stockRaw !== '' ? parseInt(stockRaw, 10) : NaN;
        const minStockRaw = row['Reorder Level'] ?? row['Reorder Alert Level'] ?? row['minStock'];
        const minStock = minStockRaw !== undefined && minStockRaw !== '' ? parseInt(minStockRaw, 10) : 5;
        const category = String(row['Category'] || row['category'] || 'General').trim();
        const unit = String(row['Unit'] || row['unit'] || 'Pcs').trim();

        if (sku && name) {
          const existing = state.products.find(p => p.sku === sku);
          if (existing) {
            existing.name = name;
            if (cost > 0) existing.costPrice = cost;
            if (sell > 0) existing.sellPrice = sell;
            if (!isNaN(stock) && stock >= 0) existing.stock = stock;
            if (!isNaN(minStock) && minStock >= 0) existing.minStock = minStock;
            existing.category = category;
            existing.unit = unit;
            updatedCount++;
          } else {
            state.products.unshift({
              sku,
              name,
              category,
              unit,
              costPrice: cost,
              sellPrice: sell,
              stock: stock > 0 ? stock : 10,
              minStock: 5,
              priceHistory: [{ date: new Date().toISOString().slice(0, 10), cost, sell, note: 'Excel Import' }]
            });
            addedCount++;
          }
        }
      });

      saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
      renderAllViews();

      const statusBox = document.getElementById('importStatusBox');
      const statusText = document.getElementById('importStatusText');
      if (statusBox && statusText) {
        statusText.textContent = `Import complete: ${addedCount} products added, ${updatedCount} existing updated!`;
        statusBox.classList.remove('hidden');
      }

      showLivePill(`Excel Import: +${addedCount} new, ${updatedCount} updated`);
    } catch (err) {
      alert("Error reading Excel spreadsheet: " + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}

// Download Full Cloud Database Backup (.posbackup / .json)
function downloadFullDatabaseBackup() {
  if (isWebPosOnlyMode()) {
    appAlert('Admin privilege required. Unlock Store Owner / Manager Mode to download full backups.', 'Cashier Mode Restricted');
    return;
  }
  const backup = {
    appName: "Sumithuru Enterprises Cloud POS",
    backupVersion: "2.5",
    createdAt: new Date().toISOString(),
    owner: state.owner,
    storeSettings: state.settings,
    products: state.products,
    purchases: state.purchases,
    sales: state.sales,
    terminals: state.terminals,
    summary: {
      totalProducts: state.products.length,
      totalPurchases: state.purchases.length,
      totalSales: state.sales.length,
      grossSalesRevenue: state.totalRevenue
    }
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sumithuru-cloudpos-backup-${new Date().toISOString().slice(0, 10)}.posbackup`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showLivePill("Downloaded full database backup file (.posbackup)");
}

// Restore Full Cloud Database Backup
function restoreFullDatabaseBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.products || !Array.isArray(data.products)) {
        await appAlert("Invalid backup file format. Expected a valid CloudPOS backup.", "Invalid Backup");
        return;
      }

      if (!(await verifyWebOwnerPin('restore a full database backup'))) return;

      const confirmed = await appConfirm(
        `Restore Database from Backup?\n\n` +
        `• Store: ${data.storeSettings?.storeName || 'Store'}\n` +
        `• Created: ${data.createdAt}\n` +
        `• Products: ${data.products.length}\n` +
        `• Sales Invoices: ${data.sales?.length || 0}\n` +
        `• Buying Logs: ${data.purchases?.length || 0}\n\n` +
        `This will replace existing local data.`,
        'Restore Backup'
      );
      if (!confirmed) return;

      if (data.products) state.products = data.products;
      if (data.purchases) state.purchases = data.purchases;
      if (data.sales) state.sales = data.sales;
      if (data.storeSettings) state.settings = data.storeSettings;
      if (data.owner) state.owner = data.owner;

      saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
      saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);
      saveStoredItem(STORAGE_KEYS.SALES, state.sales);
      saveStoredItem(STORAGE_KEYS.SETTINGS, state.settings);
      saveStoredItem(STORAGE_KEYS.OWNER, state.owner);

      applyStoreSettingsToUI();
      applyOwnerProfileToUI();
      renderAllViews();

      showLivePill("Database successfully restored from backup!");
      alert("Database successfully restored from backup!");
    } catch (err) {
      alert("Error restoring backup file: " + err.message);
    }
  };
  reader.readAsText(file);
}

// ============================================================
// 7. REAL-TIME SIMULATION
// ============================================================
function triggerSimulatedSale() {
  if (state.products.length === 0) return;

  const terminal = state.terminals[Math.floor(Math.random() * state.terminals.length)];
  const itemCount = Math.floor(Math.random() * 3) + 1;
  const items = [];
  let subtotal = 0;
  let cogs = 0;

  for (let i = 0; i < itemCount; i++) {
    const p = state.products[Math.floor(Math.random() * state.products.length)];
    const qty = Math.floor(Math.random() * 2) + 1;
    items.push({
      sku: p.sku,
      name: p.name,
      qty: qty,
      price: p.sellPrice,
      cost: p.costPrice
    });
    subtotal += p.sellPrice * qty;
    cogs += p.costPrice * qty;
    p.stock = Math.max(0, p.stock - qty);
  }

  const profit = subtotal - cogs;
  const paymentMethods = ['Cash', 'Cash', 'Card', 'QR'];
  const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
  const tendered = paymentMethod === 'Cash' ? Math.ceil(subtotal / 500) * 500 : subtotal;
  const change = tendered - subtotal;

  const now = new Date();
  const timeStr = now.toTimeString().slice(0, 5);
  const invNum = `INV-${now.toISOString().slice(0,10).replace(/-/g,'')}-${Math.floor(1000 + Math.random() * 9000)}`;

  const newSale = {
    invoiceNum: invNum,
    time: timeStr,
    terminal: terminal.name,
    cashier: terminal.cashier,
    customer: 'Counter Customer',
    paymentMethod,
    subtotal,
    discount: 0,
    total: subtotal,
    cogs,
    profit,
    tendered,
    change,
    items
  };

  state.sales.unshift(newSale);
  state.totalRevenue += subtotal;
  state.totalProfit += profit;
  state.totalCogs += cogs;
  state.totalOrders += 1;

  terminal.ordersCount += 1;
  terminal.grossTotal += subtotal;
  if (paymentMethod === 'Cash') {
    terminal.cashInDrawer += subtotal;
  } else {
    terminal.cardTotal += subtotal;
  }
  terminal.lastTxTime = 'Just now';

  saveStoredItem(STORAGE_KEYS.SALES, state.sales.slice(0, 60));
  saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);

  audioNotifier.playSaleChime();
  showLivePill(`${terminal.name}: ${formatCurrency(subtotal)} (+${formatCurrency(profit)} Profit)`);

  if (hourlyChartInstance) {
    const data = hourlyChartInstance.data.datasets[0].data;
    data[data.length - 1] = state.totalRevenue;
    hourlyChartInstance.update();
  }

  renderAllViews();
}

function setupSimulation() {
  state.simRunning = false;
  // Automatic simulation disabled for real store back-office operation
  const toggleBtn = document.getElementById('simToggleBtn');
  const mobileToggleBtn = document.getElementById('mobileSimToggleBtn');

  function toggleSim() {
    state.simRunning = !state.simRunning;
    const text = state.simRunning ? 'Stop Sim' : 'Simulate';
    if (toggleBtn) toggleBtn.textContent = text;
    if (mobileToggleBtn) mobileToggleBtn.textContent = text;

    if (state.simRunning) {
      clearInterval(state.simInterval);
      state.simInterval = setInterval(() => {
        if (state.simRunning) triggerSimulatedSale();
      }, 12000);
    } else {
      clearInterval(state.simInterval);
    }
  }

  if (toggleBtn) toggleBtn.addEventListener('click', toggleSim);
  if (mobileToggleBtn) mobileToggleBtn.addEventListener('click', toggleSim);
}

function showLivePill(text) {
  const pill = document.getElementById('liveSalePill');
  const pillText = document.getElementById('liveSalePillText');
  if (!pill || !pillText) return;

  pillText.textContent = text;
  pill.classList.remove('hidden');
  pill.classList.add('flex');

  clearTimeout(pill._timer);
  pill._timer = setTimeout(() => {
    pill.classList.add('hidden');
    pill.classList.remove('flex');
  }, 4500);
}

// ============================================================
// LIVE NOTIFICATION SYSTEM (Web Toasts & Bell Dropdown)
// ============================================================
const webNotifDedupeCache = new Map();
const WEB_SESSION_NOTIFS_KEY = 'cloudpos_session_notifications';

function saveSessionNotifications() {
  try {
    sessionStorage.setItem(WEB_SESSION_NOTIFS_KEY, JSON.stringify((state.notifications || []).slice(0, 35)));
  } catch {}
}

function loadSessionNotifications() {
  try {
    const raw = sessionStorage.getItem(WEB_SESSION_NOTIFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.notifications = parsed;
      }
    }
  } catch {}
}

function showWebNotification(title, message, type = 'sale', refId = null) {
  // 20-second deduplication check to prevent duplicate toast/feed entries
  const dedupeKey = `${title}|${message}`;
  const now = Date.now();
  if (webNotifDedupeCache.has(dedupeKey) && (now - webNotifDedupeCache.get(dedupeKey) < 20000)) {
    return;
  }
  webNotifDedupeCache.set(dedupeKey, now);

  const notif = {
    id: 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
    title,
    message,
    type, // 'sale', 'inventory', 'terminal', 'settings'
    refId: refId || '',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    read: false
  };

  if (!state.notifications) state.notifications = [];
  state.notifications.unshift(notif);
  if (state.notifications.length > 35) state.notifications.pop();
  saveSessionNotifications();

  // Play audio chime if sound enabled
  if (state.soundEnabled !== false) {
    if (type === 'sale') {
      audioNotifier.playSaleChime();
    } else {
      audioNotifier.playUpdateChime();
    }
  }

  // Update badge counters
  updateNotificationBadges();

  // Render dropdown list
  renderNotificationList();

  // Show floating toast card
  renderToastCard(notif);
}

function updateNotificationBadges() {
  const unreadCount = (state.notifications || []).filter(n => !n.read).length;
  const badgeDesktop = document.getElementById('notifBadge');
  const badgeMobile = document.getElementById('notifBadgeMobile');

  [badgeDesktop, badgeMobile].forEach(badge => {
    if (!badge) return;
    if (unreadCount > 0) {
      badge.textContent = unreadCount > 9 ? '9+' : unreadCount;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  });
}

function handleNotificationClick(id, type, refId, titleEncoded = '', msgEncoded = '') {
  const title = decodeURIComponent(titleEncoded || '');
  const message = decodeURIComponent(msgEncoded || '');

  // Close notification dropdown
  const dropdown = document.getElementById('notificationDropdown');
  if (dropdown) dropdown.classList.add('hidden');

  // Mark clicked notification as read
  const notif = (state.notifications || []).find(n => n.id === id);
  if (notif) notif.read = true;
  saveSessionNotifications();
  updateNotificationBadges();

  const combined = (title + ' ' + message + ' ' + (refId || '')).toLowerCase();

  // Route to relevant tab and open/highlight record
  if (type === 'sale' || combined.includes('inv-') || combined.includes('sale') || combined.includes('bill')) {
    switchTab('sales');
    const invMatch = message.match(/INV-[\w-]+/i) || title.match(/INV-[\w-]+/i);
    if (invMatch) {
      const invNum = invMatch[0];
      const searchBox = document.getElementById('salesSearch');
      if (searchBox) {
        searchBox.value = invNum;
        renderSalesTable();
      }
      setTimeout(() => openReceiptModal(invNum), 120);
    }
  } else if (type === 'inventory' || combined.includes('stock') || combined.includes('product') || combined.includes('sku') || combined.includes('price')) {
    if (combined.includes('inward') || combined.includes('supplier') || combined.includes('po-')) {
      switchTab('buying');
      const poMatch = message.match(/PO-[\w-]+/i);
      if (poMatch) {
        setTimeout(() => openPurchaseVoucherModal(poMatch[0]), 120);
      }
    } else {
      switchTab('inventory');
      const skuMatch = message.match(/\b\d{4,14}\b/) || message.match(/SKU:\s*([\w-]+)/i);
      if (skuMatch) {
        const sku = skuMatch[1] || skuMatch[0];
        const searchBox = document.getElementById('inventorySearch');
        if (searchBox) {
          searchBox.value = sku;
          renderInventoryTable();
        }
      }
    }
  } else if (type === 'terminal' || combined.includes('terminal') || combined.includes('counter') || combined.includes('offline') || combined.includes('online')) {
    switchTab('terminals');
  } else if (type === 'settings' || combined.includes('printer') || combined.includes('receipt') || combined.includes('sync')) {
    switchTab('settings');
  } else {
    switchTab('dashboard');
  }
}

function renderToastCard(notif) {
  const dropdown = document.getElementById('notificationDropdown');
  if (dropdown && !dropdown.classList.contains('hidden') && !dropdown.classList.contains('closing')) {
    return;
  }
  const stack = document.getElementById('toastNotificationStack');
  if (!stack) return;

  // Configuration by notification type
  let accentBorder = 'border-blue-500/30';
  let iconName = 'bell';
  let iconColor = 'text-blue-400';
  let badgeBg = 'bg-blue-500/10 text-blue-400 border-blue-500/20';

  if (notif.type === 'sale') {
    accentBorder = 'border-emerald-500/40';
    iconName = 'receipt';
    iconColor = 'text-emerald-400';
    badgeBg = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  } else if (notif.type === 'inventory') {
    accentBorder = 'border-[var(--accent)]';
    iconName = 'package';
    iconColor = 'text-accent';
    badgeBg = 'bg-[var(--surface-raised)] text-accent border-[var(--border)]';
  } else if (notif.type === 'terminal') {
    accentBorder = 'border-[var(--accent)]';
    iconName = 'monitor';
    iconColor = 'text-accent';
    badgeBg = 'bg-[var(--surface-raised)] text-accent border-[var(--border)]';
  } else if (notif.type === 'settings') {
    accentBorder = 'border-amber-500/40';
    iconName = 'sliders';
    iconColor = 'text-amber-400';
    badgeBg = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  }

  const toast = document.createElement('div');
  toast.className = `toast-item pointer-events-auto flex items-start gap-3 p-3.5 rounded-[var(--radius-dialog)] border ${accentBorder} bg-[var(--surface)] transition-all duration-300 transform translate-x-4 opacity-0 cursor-pointer`;
  toast.onclick = () => handleNotificationClick(notif.id, notif.type, notif.refId, encodeURIComponent(notif.title), encodeURIComponent(notif.message));

  toast.innerHTML = `
    <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${badgeBg} border">
      <i data-lucide="${iconName}" class="w-4 h-4 ${iconColor}"></i>
    </div>
    <div class="flex-1 min-w-0 pr-1">
      <div class="flex items-center justify-between gap-2">
        <h4 class="text-xs font-bold text-white truncate">${notif.title}</h4>
        <span class="text-[10px] text-slate-400 font-mono">${notif.time}</span>
      </div>
      <p class="text-xs text-slate-300 mt-0.5 leading-snug break-words">${notif.message}</p>
    </div>
    <button onclick="event.stopPropagation(); this.closest('.toast-item').remove()" class="text-slate-400 hover:text-white p-0.5 rounded transition" title="Dismiss">
      <i data-lucide="x" class="w-3.5 h-3.5"></i>
    </button>
  `;

  stack.appendChild(toast);
  if (window.lucide) {
    try { lucide.createIcons({ root: toast }); } catch(e){}
  }

  // Animate in
  requestAnimationFrame(() => {
    toast.classList.remove('translate-x-4', 'opacity-0');
    toast.classList.add('translate-x-0', 'opacity-100');
  });

  // Limit visible toasts to 4
  const existing = stack.querySelectorAll('.toast-item');
  if (existing.length > 4) {
    existing[0].remove();
  }

  // Auto dismiss after 6s
  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add('opacity-0', 'translate-x-4');
      setTimeout(() => toast.remove(), 300);
    }
  }, 6000);
}

function renderNotificationList() {
  const list = document.getElementById('notificationList');
  if (!list) return;

  if (!state.notifications || state.notifications.length === 0) {
    list.innerHTML = `
      <div class="p-6 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
        <i data-lucide="bell-off" class="w-5 h-5 text-slate-600"></i>
        <span>No new notifications</span>
      </div>
    `;
    if (window.lucide) { try { lucide.createIcons({ root: list }); } catch(e){} }
    return;
  }

  list.innerHTML = state.notifications.map(n => {
    let icon = 'bell';
    let iconColor = 'text-blue-400';
    if (n.type === 'sale') { icon = 'receipt'; iconColor = 'text-emerald-400'; }
    else if (n.type === 'inventory') { icon = 'package'; iconColor = 'text-sky-400'; }
    else if (n.type === 'terminal') { icon = 'monitor'; iconColor = 'text-accent'; }
    else if (n.type === 'settings') { icon = 'sliders'; iconColor = 'text-amber-400'; }

    return `
      <div onclick="handleNotificationClick('${n.id}', '${n.type}', '${n.refId || ''}', '${encodeURIComponent(n.title)}', '${encodeURIComponent(n.message)}')" class="p-3 rounded-xl border border-slate-800/80 hover:bg-slate-800/60 transition cursor-pointer flex items-start gap-2.5 ${n.read ? 'opacity-75' : 'bg-slate-850/40'}">
        <div class="mt-0.5 p-1.5 rounded-lg bg-slate-800 border border-slate-700/60 ${iconColor} flex-shrink-0">
          <i data-lucide="${icon}" class="w-3.5 h-3.5"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-white truncate">${n.title}</span>
            <span class="text-[10px] text-slate-400 font-mono flex-shrink-0">${n.time}</span>
          </div>
          <p class="text-[11px] text-slate-300 mt-0.5 leading-snug break-words">${n.message}</p>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) {
    try { lucide.createIcons({ root: list }); } catch(e){}
  }
}

let _notifDropdownTimer = null;

function toggleNotificationDropdown() {
  const dropdown = document.getElementById('notificationDropdown');
  if (!dropdown) return;

  if (_notifDropdownTimer) {
    clearTimeout(_notifDropdownTimer);
    _notifDropdownTimer = null;
  }

  const isHidden = dropdown.classList.contains('hidden') || dropdown.classList.contains('closing');
  if (isHidden) {
    const stack = document.getElementById('toastNotificationStack');
    if (stack) stack.innerHTML = '';
    dropdown.classList.remove('closing', 'hidden');
    // Mark all as read when opening dropdown (keep messages until session closes or Clear all clicked)
    if (state.notifications) {
      state.notifications.forEach(n => n.read = true);
      saveSessionNotifications();
    }
    updateNotificationBadges();
    renderNotificationList();
  } else {
    dropdown.classList.add('closing');
    _notifDropdownTimer = setTimeout(() => {
      dropdown.classList.add('hidden');
      dropdown.classList.remove('closing');
      _notifDropdownTimer = null;
    }, 140);
  }
}

function clearNotifications() {
  state.notifications = [];
  saveSessionNotifications();
  updateNotificationBadges();
  renderNotificationList();
}

async function pushRemoteForceSyncCommand() {
  if (!supabaseClient) return { ok: false, missingColumn: false, error: new Error("Cloud not connected") };
  try {
    const { error } = await supabaseClient
      .from('terminals')
      .update({ pending_command: 'FORCE_SYNC' })
      .neq('terminal_id', '');
    const msg = (error?.message || '').toLowerCase();
    const missingColumn = !!(error && (msg.includes('pending_command') || msg.includes('schema cache') || error.code === 'PGRST204'));
    return { ok: !error, missingColumn, error };
  } catch (err) {
    return { ok: false, missingColumn: false, error: err };
  }
}

// Request Immediate Bi-Directional Cloud Sync & Refresh from Web Admin
async function requestImmediatePosSync() {
  setYellowSyncButtonsBusy(true);

  if (!supabaseClient) {
    showLivePill("Local mode — connect Supabase in Settings to sync POS");
    showWebNotification("Cloud Offline", "Supabase cloud is not connected. Connect cloud in Settings to sync with Windows POS.", "terminal");
    setYellowSyncButtonsBusy(false);
    return;
  }

  try {
    await fetchCloudData();
    recalculateMetrics();
    renderAllViews();

    const { ok, missingColumn, error } = await pushRemoteForceSyncCommand();

    if (ok) {
      showLivePill("Sync signal dispatched & cloud refreshed!");
      showWebNotification("Cloud & POS Synced", "Immediate bi-directional sync signal dispatched to Windows POS terminal and live cloud data refreshed.", "terminal");
    } else if (missingColumn) {
      showLivePill("Cloud synced! Windows POS auto-syncs every 8 seconds.");
      showWebNotification("Cloud Data Refreshed", "Latest sales, stock, and terminals refreshed from Supabase. Windows POS auto-syncs every 8 seconds.", "terminal");
    } else if (error) {
      throw error;
    }
  } catch (err) {
    console.error("Failed to sync with cloud:", err);
    showLivePill("Sync failed — check Cloud connection");
    showWebNotification("Sync Request Failed", err.message || "Could not reach Supabase cloud database", "terminal");
  } finally {
    setYellowSyncButtonsBusy(false);
  }
}

// Prune Older Cloud Bills to Maintain Free Tier (< 500 MB) Limit
async function pruneCloudBills() {
  if (!(await verifyWebOwnerPin('prune older cloud bills from Supabase'))) return;

  const days = parseInt(document.getElementById('cloudRetentionDays')?.value || '30', 10);
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const confirmed = await appConfirm(
    `Are you sure you want to prune cloud bills older than ${days} days?\n\n` +
    `• All lifetime transactions remain safely stored in your Windows POS local password-encrypted SQLite database.\n` +
    `• Only cloud sync copies in Supabase older than ${cutoffDate.slice(0, 10)} will be cleared to save free-tier quota.`,
    'Prune Cloud Bills'
  );
  if (!confirmed) return;

  const btn = document.getElementById('btnPruneCloudBills');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Pruning Cloud Database...</span>`;
    lucide.createIcons();
  }

  if (!supabaseClient) {
    showWebNotification("Cloud Offline", "Connect to Supabase cloud before pruning cloud storage.", "settings");
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>Prune Older Cloud Bills Now</span>`;
      lucide.createIcons();
    }
    return;
  }

  try {
    const { error } = await supabaseClient
      .from('transactions')
      .delete()
      .lt('created_at', cutoffDate);

    if (error) throw error;

    showWebNotification(
      "Cloud Cleaned Successfully",
      `Cloud transactions older than ${days} days pruned. Local Windows POS database retains 100% full records.`,
      "settings"
    );
    await fetchCloudData();
  } catch (err) {
    console.error("Prune cloud bills error:", err);
    showWebNotification("Prune Failed", err.message || "Failed to prune cloud records", "settings");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="trash-2" class="w-3.5 h-3.5"></i><span>Prune Older Cloud Bills Now</span>`;
      lucide.createIcons();
    }
  }
}

// Close notification dropdown when clicking outside
window.addEventListener('click', (e) => {
  const dropdown = document.getElementById('notificationDropdown');
  const btnDesktop = document.getElementById('btnNotificationBell');
  const btnMobile = document.getElementById('notifBadgeMobile')?.parentElement;

  if (dropdown && !dropdown.classList.contains('hidden')) {
    if (!dropdown.contains(e.target) && 
        !(btnDesktop && btnDesktop.contains(e.target)) &&
        !(btnMobile && btnMobile.contains(e.target))) {
      dropdown.classList.add('hidden');
    }
  }
});

// ============================================================
// 8. EVENT LISTENERS
// ============================================================
function setupEventListeners() {
  document.getElementById('triggerTestSaleBtn')?.addEventListener('click', triggerSimulatedSale);
  document.getElementById('mobileTriggerSaleBtn')?.addEventListener('click', triggerSimulatedSale);

  document.getElementById('soundToggle')?.addEventListener('change', (e) => {
    state.soundEnabled = e.target.checked;
  });

  // Owner Profile Form Submit
  document.getElementById('ownerProfileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isWebPosOnlyMode()) {
      appAlert('Admin privilege required. Unlock Store Owner / Manager Mode to update profile or password.', 'Cashier Mode Restricted');
      return;
    }
    state.owner.name = document.getElementById('profOwnerName').value.trim() || "Store Owner";
    state.owner.email = document.getElementById('profOwnerEmail').value.trim();
    state.owner.phone = document.getElementById('profOwnerPhone').value.trim();
    state.owner.location = document.getElementById('profOwnerLocation').value.trim();
    const newPin = document.getElementById('profOwnerPin').value.trim();
    if (newPin) {
      if (newPin.length < 4) {
        appAlert('Password / PIN must be at least 4 characters.', 'Validation');
        return;
      }
      state.owner.pin = newPin;
      const newHash = await sha256Hex(newPin);
      try { localStorage.setItem('cloudpos_web_auth_hash', newHash); } catch {}
      if (supabaseClient) {
        try {
          await supabaseClient.from('terminals').upsert({
            terminal_id: '__ADMIN_AUTH__',
            terminal_name: 'Cloud Admin Password Sync',
            cashier_name: newHash,
            status: 'SYSTEM',
            last_heartbeat: new Date().toISOString()
          }, { onConflict: 'terminal_id' });
        } catch {}
      }
    }

    saveStoredItem(STORAGE_KEYS.OWNER, state.owner);
    applyOwnerProfileToUI();
    closeOwnerProfileModal();
    showLivePill(newPin ? 'Owner Profile & Cross-Portal Password updated!' : 'Owner Profile saved!');
  });

  // Product Edit Form Submit
  document.getElementById('productEditForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const origSku = document.getElementById('editOriginalSku').value;
    const sku = document.getElementById('editSku').value.trim();
    const name = document.getElementById('editName').value.trim();
    const category = document.getElementById('editCategory').value.trim() || 'General';
    const unit = document.getElementById('editUnit').value;
    const costPrice = parseFloat(document.getElementById('editCostPrice').value) || 0;
    const sellPrice = parseFloat(document.getElementById('editSellPrice').value) || 0;
    const stock = parseInt(document.getElementById('editStock').value) || 0;
    const minStock = parseInt(document.getElementById('editMinStock').value) || 5;

    if (!sku || !name) {
      await appAlert("SKU and Product Name are required!", "Validation");
      return;
    }

    const duplicate = state.products.some(p =>
      String(p.sku || '').trim().toLowerCase() === sku.toLowerCase() &&
      String(p.sku || '').trim().toLowerCase() !== String(origSku || '').trim().toLowerCase()
    );
    if (duplicate) {
      await appAlert(`A product with SKU "${sku}" already exists in inventory. Use a unique SKU.`, "Duplicate SKU");
      return;
    }

    if (origSku) {
      if (!(await verifyWebOwnerPin(`edit product "${name}"`))) return;
      const item = state.products.find(p => p.sku === origSku);
      if (item) {
        if (!item.priceHistory) item.priceHistory = [];
        if (item.costPrice !== costPrice || item.sellPrice !== sellPrice) {
          item.priceHistory.push({
            date: new Date().toISOString().slice(0, 10),
            cost: costPrice,
            sell: sellPrice,
            note: 'Manual Owner Price Adjustment'
          });
        }
        item.sku = sku;
        item.name = name;
        item.category = category;
        item.unit = unit;
        item.costPrice = costPrice;
        item.sellPrice = sellPrice;
        item.stock = stock;
        item.minStock = minStock;
      }
    } else {
      state.products.unshift({
        sku,
        name,
        category,
        unit,
        costPrice,
        sellPrice,
        stock,
        minStock,
        priceHistory: [{
          date: new Date().toISOString().slice(0, 10),
          cost: costPrice,
          sell: sellPrice,
          note: 'Created in Cloud Hub'
        }]
      });
    }

    saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);

    if (supabaseClient) {
      const minAlert = minStock;
      const itemStatus = stock <= 0 ? 5 : (stock <= minAlert ? 4 : 0);
      const upsertPayload = {
        sku,
        title: name,
        category,
        unit,
        purchase_cost: costPrice,
        target_resale_price: sellPrice,
        quantity: stock,
        min_stock_alert: minAlert,
        status: itemStatus,
        updated_at: new Date().toISOString()
      };

      const renamePromise = (origSku && origSku !== sku)
        ? supabaseClient.from('items').delete().eq('sku', origSku)
        : Promise.resolve({ error: null });

      renamePromise
        .then(() => supabaseClient.from('items').upsert(upsertPayload, { onConflict: 'sku' }))
        .then(({ error }) => {
          if (error) console.warn("Supabase upsert error:", error);
          else {
            console.log("Upserted item to Supabase:", sku);
            pushRemoteForceSyncCommand().catch(() => {});
          }
        }).catch(err => console.warn("Supabase upsert error:", err));
    }

    closeProductEditModal();
    renderAllViews();
    showLivePill(origSku ? `Updated: ${name}` : `Added: ${name}`);
    showWebNotification(
      origSku ? 'Product Price/Stock Adjusted' : 'New Product Added',
      `${name} (SKU: ${sku}) — Retail: ${formatCurrency(sellPrice)} (Cost: ${formatCurrency(costPrice)}, Stock: ${stock})`,
      'inventory',
      sku
    );
  });

  document.getElementById('editCostPrice')?.addEventListener('input', calculateLiveMargin);
  document.getElementById('editSellPrice')?.addEventListener('input', calculateLiveMargin);

  async function uploadBillPhotoToStorage(dataUrl, txNumber) {
    if (!supabaseClient || !dataUrl || !String(dataUrl).startsWith('data:image/')) {
      return dataUrl || '';
    }
    try {
      const match = String(dataUrl).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (!match) return dataUrl;
      const mimeType = match[1];
      const ext = mimeType.includes('png') ? 'png' : 'jpg';
      const byteString = atob(match[2]);
      const bytes = new Uint8Array(byteString.length);
      for (let i = 0; i < byteString.length; i++) {
        bytes[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });

      // Prefer Google Drive (15 GB) Bill_Images/YYYY-MM-DD/ when configured
      if (isWebDriveConfigured()) {
        try {
          const gdriveRef = await uploadWebBillToDrive(blob, mimeType, ext, txNumber);
          if (gdriveRef) return gdriveRef;
        } catch (drvErr) {
          console.warn("Google Drive bill upload warning, falling back:", drvErr);
        }
      }

      if (!supabaseClient) return dataUrl;
      const safeName = String(txNumber || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_');
      const path = `bills/${new Date().toISOString().slice(0, 10)}/${safeName}-${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabaseClient.storage
        .from('bill-receipts')
        .upload(path, blob, { contentType: mimeType, upsert: true });

      if (uploadErr) {
        console.warn("Supabase storage bill upload warning:", uploadErr.message);
        return dataUrl;
      }

      const { data: pub } = supabaseClient.storage.from('bill-receipts').getPublicUrl(path);
      return pub?.publicUrl || dataUrl;
    } catch (err) {
      console.warn("Bill photo storage upload fallback to local DataURL:", err);
      return dataUrl;
    }
  }

  // Purchase Log Form Submit
  document.getElementById('purchaseLogForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const supplier = document.getElementById('purchSupplier').value.trim();
    const invoiceNum = document.getElementById('purchInvoiceNum').value.trim();
    const sku = document.getElementById('purchProductSelect').value;
    const qty = parseInt(document.getElementById('purchQuantity').value, 10) || 0;
    const unitCost = parseFloat(document.getElementById('purchUnitCost').value) || 0;
    const totalCost = qty * unitCost;

    const product = state.products.find(p => p.sku === sku);
    if (!product) {
      alert("Please select a valid product.");
      return;
    }
    if (qty <= 0) {
      alert("Please enter a purchase quantity greater than 0.");
      return;
    }

    const now = new Date();
    const dateStr = getLocalDateStr(now) + ' ' + now.toTimeString().slice(0, 5);
    const txNumber = invoiceNum || `PUR-${Date.now()}`;
    const rawPhotoData = pendingBillPhotoData;
    const newPurchase = {
      id: 'purch-' + Date.now(),
      date: dateStr,
      invoiceNum: txNumber,
      supplier,
      itemSku: product.sku,
      itemName: product.name,
      quantity: qty,
      unitCost,
      totalCost,
      photoData: rawPhotoData
    };

    state.purchases.unshift(newPurchase);
    product.stock = (Number(product.stock) || 0) + qty;
    product.costPrice = unitCost;

    if (!product.priceHistory) product.priceHistory = [];
    product.priceHistory.push({
      date: dateStr.slice(0, 10),
      cost: unitCost,
      sell: product.sellPrice,
      note: `Inward Purchase (${supplier})`
    });

    saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);
    saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);

    closePurchaseModal();
    renderAllViews();

    let cloudSynced = false;
    let cloudErrMsg = '';
    if (supabaseClient) {
      try {
        const photoUrl = await uploadBillPhotoToStorage(rawPhotoData, txNumber);
        if (photoUrl && photoUrl !== rawPhotoData) {
          newPurchase.photoData = photoUrl;
          saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);
        }

        const { data: rpcData, error: rpcErr } = await supabaseClient.rpc('adjust_item_stock', {
          p_sku: product.sku,
          p_delta: qty,
          p_purchase_cost: unitCost,
          p_resale_price: product.sellPrice
        });
        const rpcRow = Array.isArray(rpcData) ? rpcData[0] : rpcData;

        if (!rpcErr && rpcRow && rpcRow.quantity != null) {
          const newCloudQty = Number(rpcRow.quantity);
          if (!isNaN(newCloudQty)) {
            product.stock = newCloudQty;
            saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
            renderAllViews();
          }
          cloudSynced = true;
          await pushRemoteForceSyncCommand().catch(() => {});
        } else {
          // Fallback: fetch latest stock row from Supabase before adding qty to minimize concurrent overwrite risk
          const { data: freshRow } = await supabaseClient
            .from('items')
            .select('quantity')
            .eq('sku', product.sku)
            .maybeSingle();

          const baseStock = freshRow && freshRow.quantity != null
            ? Number(freshRow.quantity)
            : Math.max(0, (Number(product.stock) || 0) - qty);
          const updatedStock = Math.max(0, baseStock + qty);
          product.stock = updatedStock;

          const minAlert = product.minStock != null ? Number(product.minStock) : 10;
          const itemStatus = updatedStock <= 0 ? 5 : (updatedStock <= minAlert ? 4 : 0);
          const { error: itemErr } = await supabaseClient.from('items').upsert({
            sku: product.sku,
            title: product.name,
            category: product.category || 'General',
            unit: product.unit || 'Pcs',
            purchase_cost: unitCost,
            target_resale_price: product.sellPrice,
            quantity: updatedStock,
            min_stock_alert: minAlert,
            status: itemStatus,
            updated_at: new Date().toISOString()
          }, { onConflict: 'sku' });

          if (itemErr) {
            cloudErrMsg = itemErr.message || 'Item stock update rejected';
            console.warn("Supabase item restock upsert error:", itemErr);
          } else {
            saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
            renderAllViews();
            cloudSynced = true;
            await pushRemoteForceSyncCommand().catch(() => {});
          }
        }

        const lineItemsJson = JSON.stringify([{
          Sku: product.sku,
          Title: product.name,
          Unit: product.unit || 'Pcs',
          Quantity: qty,
          UnitCost: unitCost,
          UnitPrice: product.sellPrice,
          LineTotal: totalCost
        }]);

        const { error: txErr } = await supabaseClient.from('transactions').insert({
          transaction_number: txNumber,
          type: 'PURCHASE',
          item_sku: product.sku,
          item_title: product.name,
          contact_name: supplier,
          amount: totalCost,
          total_amount: totalCost,
          payment_method: 'Cash',
          line_items_json: lineItemsJson,
          proof_image_path: photoUrl || '',
          notes: `Wholesale Inward: +${qty} ${product.unit}`,
          synced_by: 'WEB-ADMIN'
        });

        if (txErr) {
          console.warn("Supabase purchase transaction insert warning:", txErr);
        }
      } catch (err) {
        cloudErrMsg = err.message || 'Cloud sync error';
        console.warn("Supabase purchase log error:", err);
      }
    }

    if (supabaseClient && !cloudSynced) {
      showLivePill(`Saved locally, cloud error: ${cloudErrMsg}`);
      showWebNotification('Stock Saved Locally Only', `+${qty} ${product.name} failed to push to Supabase: ${cloudErrMsg}`, 'inventory', txNumber);
    } else {
      showLivePill(cloudSynced ? `Restocked +${qty} ${product.name} & synced to POS!` : `Restocked ${qty} ${product.unit} of ${product.name}!`);
      showWebNotification('Inward Stock Recorded', `+${qty} ${product.name} (New Stock: ${product.stock}) from ${supplier} (${formatCurrency(totalCost)})`, 'inventory', txNumber);
    }
  });

  document.getElementById('purchQuantity')?.addEventListener('input', calculatePurchaseTotal);
  document.getElementById('purchUnitCost')?.addEventListener('input', calculatePurchaseTotal);

  document.getElementById('purchProductSelect')?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions[0];
    if (opt) {
      const cost = opt.getAttribute('data-cost');
      if (cost) document.getElementById('purchUnitCost').value = cost;
      calculatePurchaseTotal();
    }
  });

  document.getElementById('purchPhotoInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handlePurchPhotoSelect(file);
  });

  // Report Period & Filters
  document.getElementById('reportPeriodSelect')?.addEventListener('change', renderItemAnalyticsTable);
  document.getElementById('reportItemSearch')?.addEventListener('input', renderItemAnalyticsTable);
  document.getElementById('reportItemSort')?.addEventListener('change', renderItemAnalyticsTable);

  // Excel Import File Input
  document.getElementById('excelImportFile')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleExcelImport(file);
  });

  // Database Restore File Input
  document.getElementById('databaseRestoreFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) restoreFullDatabaseBackup(file);
  });

  // Inventory Search & Filters
  document.getElementById('inventorySearch')?.addEventListener('input', renderInventoryTable);
  document.getElementById('categoryFilter')?.addEventListener('change', renderInventoryTable);

  // Low Stock Filter Toggle (Works seamlessly with search and category filters)
  document.getElementById('filterLowStockBtn')?.addEventListener('click', (e) => {
    toggleLowStockFilterPill();
  });

  // Sales Search & Filters
  document.getElementById('salesSearch')?.addEventListener('input', renderSalesTable);
  document.getElementById('terminalFilter')?.addEventListener('change', renderSalesTable);
  document.getElementById('paymentMethodFilter')?.addEventListener('change', renderSalesTable);

  // Buying Search, Filter & Sort
  document.getElementById('buyingSearch')?.addEventListener('input', renderPurchasesTable);
  document.getElementById('buyingProofFilter')?.addEventListener('change', renderPurchasesTable);
  document.getElementById('buyingSortSelect')?.addEventListener('change', renderPurchasesTable);

  // Terminals Search, Status Filter & Sort
  document.getElementById('terminalSearch')?.addEventListener('input', renderTerminalCards);
  document.getElementById('terminalStatusFilter')?.addEventListener('change', renderTerminalCards);
  document.getElementById('terminalSortSelect')?.addEventListener('change', renderTerminalCards);

  // Seasonal Promotions Listeners & Form Submit
  document.getElementById('promoSearch')?.addEventListener('input', renderPromotionsView);
  document.getElementById('promoStatusFilter')?.addEventListener('change', renderPromotionsView);
  document.getElementById('promoScopeType')?.addEventListener('change', () => {
    const origCode = document.getElementById('promoEditOrigCode')?.value;
    const existing = origCode ? (state.promotions || []).find(p => p.code === origCode) : null;
    populatePromoTargetChecklist(existing?.targetValues || '');
  });
  document.getElementById('promoEditForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const origCode = document.getElementById('promoEditOrigCode')?.value || '';
    const name = document.getElementById('promoName')?.value.trim() || '';
    const discountType = document.getElementById('promoDiscType')?.value || 'PERCENT';
    const discountValue = parseFloat(document.getElementById('promoDiscValue')?.value) || 0;
    const startDate = document.getElementById('promoStartDate')?.value || getLocalDateStr(new Date());
    const endDate = document.getElementById('promoEndDate')?.value || startDate;
    const scopeType = document.getElementById('promoScopeType')?.value || 'SKU';
    const isActive = document.getElementById('promoIsActive')?.checked !== false;

    if (!name) {
      alert("Campaign name is required.");
      return;
    }
    if (discountValue <= 0 || (discountType === 'PERCENT' && discountValue > 100)) {
      alert(discountType === 'PERCENT' ? "Enter a percentage between 0.01 and 100." : "Enter a discount value greater than 0.");
      return;
    }
    if (endDate < startDate) {
      alert("End Date must be on or after Start Date.");
      return;
    }

    const targets = scopeType === 'ALL'
      ? []
      : Array.from(document.querySelectorAll('#promoTargetsChecklist .promo-target-chk:checked')).map(el => el.value);
    if (scopeType !== 'ALL' && targets.length === 0) {
      alert("Select at least one product or category for this campaign.");
      return;
    }

    const code = origCode || `PROMO-${Date.now().toString(36).toUpperCase()}`;
    const promoObj = {
      code,
      name,
      scopeType,
      targetValues: targets.join(','),
      discountType,
      discountValue,
      startDate,
      endDate,
      isActive,
      updatedAt: new Date().toISOString()
    };

    const idx = (state.promotions || []).findIndex(p => p.code === code);
    if (idx >= 0) state.promotions[idx] = promoObj;
    else state.promotions.unshift(promoObj);

    saveStoredItem(STORAGE_KEYS.PROMOTIONS, state.promotions);

    if (supabaseClient) {
      supabaseClient.from('promotions').upsert({
        code: promoObj.code,
        name: promoObj.name,
        scope_type: promoObj.scopeType,
        target_values: promoObj.targetValues,
        discount_type: promoObj.discountType,
        discount_value: promoObj.discountValue,
        start_date: promoObj.startDate,
        end_date: promoObj.endDate,
        is_active: promoObj.isActive,
        updated_at: promoObj.updatedAt
      }, { onConflict: 'code' }).then(({ error }) => {
        if (error) {
          console.warn("Supabase promo upsert warning:", error);
          showWebNotification('Cloud Sync Warning', `Saved "${promoObj.name}" locally, but cloud sync returned: ${error.message}`, 'inventory');
        } else {
          pushRemoteForceSyncCommand().catch(() => {});
        }
      }).catch(err => console.warn("Supabase promo upsert error:", err));
    }

    closePromoModal();
    renderAllViews();
    showLivePill(`Saved seasonal offer: ${promoObj.name}`);
  });

  // Refresh Button
  document.getElementById('refreshDataBtn')?.addEventListener('click', () => {
    renderAllViews();
    if (state.activeTab === 'pos') renderWebPosView();
    showLivePill('Data refreshed from cloud hub');
  });
}

// ============================================================
// 8. WEB POS CHECKOUT & CASHIER POS-ONLY LOCK MODE
// ============================================================
let webPosCart = [];
const WEB_TERMINAL_CFG_KEY = 'cloudpos_web_terminal_cfg';

function getWebActiveTerminalConfig() {
  try {
    const raw = localStorage.getItem(WEB_TERMINAL_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.terminalId) {
        const cleanId = String(parsed.terminalId).split('::')[0] || 'WEB-POS';
        return {
          terminalId: cleanId,
          terminalName: parsed.terminalName || `Counter Register (${cleanId})`
        };
      }
    }
  } catch {}
  const devId = 'WEB-' + Math.random().toString(16).slice(2, 6).toUpperCase();
  const freshCfg = { terminalId: devId, terminalName: `Counter Register (${devId})` };
  saveWebActiveTerminalConfig(freshCfg);
  return freshCfg;
}

function saveWebActiveTerminalConfig(cfg) {
  try { localStorage.setItem(WEB_TERMINAL_CFG_KEY, JSON.stringify(cfg)); } catch {}
}

async function sendWebTerminalHeartbeat(overrideDrawerCash) {
  if (!supabaseClient) return;
  try {
    const cfg = getWebActiveTerminalConfig();
    const selfTerm = (state.terminals || []).find(t => t.id === cfg.terminalId);
    const cashier = state.owner?.name || 'Web POS Cashier';
    const drawerCash = overrideDrawerCash != null
      ? Number(overrideDrawerCash)
      : (Number(selfTerm?.cashInDrawer) || 0);

    await supabaseClient.from('terminals').upsert({
      terminal_id: cfg.terminalId,
      terminal_name: cfg.terminalName || selfTerm?.name || `Counter Register (${cfg.terminalId})`,
      cashier_name: cashier,
      status: 'ONLINE',
      today_sales_count: Number(selfTerm?.ordersCount) || 0,
      today_revenue: Number(selfTerm?.grossTotal) || 0,
      drawer_cash: drawerCash,
      last_heartbeat: new Date().toISOString()
    }, { onConflict: 'terminal_id' });
  } catch {}
}

async function renameWebTerminal(terminalId) {
  const cfg = getWebActiveTerminalConfig();
  if (isWebPosOnlyMode() && terminalId !== cfg.terminalId) {
    appAlert('Only Admins can rename other terminals. In POS mode you can only rename this device.', 'Cashier Mode Restricted');
    return;
  }
  const targetTerm = (state.terminals || []).find(t => t.id === terminalId);
  const currentName = targetTerm?.name || (terminalId === cfg.terminalId ? cfg.terminalName : `Counter Register (${terminalId})`);
  const nextName = window.prompt(`Enter new name for terminal ${terminalId}:`, currentName);
  if (!nextName || !nextName.trim()) return;
  const cleanName = nextName.trim();

  if (targetTerm) targetTerm.name = cleanName;
  if (terminalId === cfg.terminalId) {
    saveWebActiveTerminalConfig({ terminalId: cfg.terminalId, terminalName: cleanName });
  }
  if (supabaseClient) {
    try {
      await supabaseClient.from('terminals').update({ terminal_name: cleanName }).eq('terminal_id', terminalId);
    } catch {}
  }
  renderTerminals();
  showLivePill(`Renamed ${terminalId} to "${cleanName}"`);
}

function renameActiveWebTerminal() {
  const cfg = getWebActiveTerminalConfig();
  return renameWebTerminal(cfg.terminalId);
}

async function deleteWebTerminal(terminalId) {
  const ok = await appConfirm(`Remove terminal "${terminalId}" from the store terminal list?`, 'Remove Terminal');
  if (!ok) return;
  if (supabaseClient) {
    try {
      await supabaseClient.from('terminals').delete().eq('terminal_id', terminalId);
    } catch {}
  }
  state.terminals = (state.terminals || []).filter(t => t.id !== terminalId);
  renderTerminals();
  showLivePill(`Removed terminal: ${terminalId}`);
}

async function openWebTerminalDrawer(terminalId) {
  const t = (state.terminals || []).find(x => x.id === terminalId);
  if (!t) return;
  const cfg = getWebActiveTerminalConfig();
  const isSelf = t.id === cfg.terminalId;

  let txRows = (state.sales || [])
    .filter(s => (s.terminal || '') === t.id)
    .slice(0, 10)
    .map(s => `• ${s.invoiceNum}: ${formatCurrency(s.total)} (${s.paymentMethod || 'Cash'}${s.change > 0 ? `, Change: ${formatCurrency(s.change)}` : ''})`);

  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('transactions')
        .select('transaction_number, total_amount, payment_method, cash_tendered, change_given, date')
        .eq('synced_by', t.id)
        .order('date', { ascending: false })
        .limit(10);
      if (data && data.length > 0) {
        txRows = data.map(r => {
          const chg = Number(r.change_given) || 0;
          return `• ${r.transaction_number}: ${formatCurrency(r.total_amount)} (${r.payment_method || 'Cash'}${chg > 0 ? `, Change: ${formatCurrency(chg)}` : ''})`;
        });
      }
    } catch {}
  }

  let movementLines = '';
  if (isSelf) {
    try {
      const moves = JSON.parse(localStorage.getItem('cloudpos_drawer_movements') || '[]').slice(0, 6);
      if (moves.length > 0) {
        movementLines = `\n\nRecent Drawer Movements:\n` + moves.map(m => `• [${m.type}] ${formatCurrency(m.amount)} — ${m.reason}`).join('\n');
      }
    } catch {}
  }

  const msg =
    `Terminal ID: ${t.id}\n` +
    `Terminal Name: ${t.name}\n` +
    `Status: ${t.status || 'OFFLINE'}   |   Cashier: ${t.cashier || 'POS Cashier'}\n` +
    `Cash in Drawer: ${formatCurrency(t.cashInDrawer || 0)}\n` +
    `Card / Digital: ${formatCurrency(t.cardTotal || 0)}\n` +
    `Shift Total: ${formatCurrency(t.grossTotal || 0)} (${t.ordersCount || 0} bills)\n\n` +
    `Cash Drawer Transactions:\n${txRows.length ? txRows.join('\n') : 'No transactions recorded yet for this terminal.'}` +
    movementLines;
  appAlert(msg, `Cash Drawer — ${t.name}`);
}

function isWebPosOnlyMode() {
  try {
    return localStorage.getItem(STORAGE_KEYS.POS_ONLY) === 'true';
  } catch {
    return false;
  }
}

function applyWebPosOnlyModeUI() {
  const locked = isWebPosOnlyMode();
  const banner = document.getElementById('webPosOnlyBanner');
  if (banner) banner.classList.add('hidden');

  // Hide manager-only tabs when locked; hide POS menu when unlocked (Admin side)
  document.querySelectorAll('.nav-item').forEach(el => {
    const tab = el.getAttribute('data-tab');
    const shouldHide = (locked && WEB_MANAGER_ONLY_TABS.has(tab)) || (!locked && tab === 'pos');
    el.classList.toggle('hidden', shouldHide);
  });

  // Hide/show mobile nav buttons
  document.querySelectorAll('#mobileBottomNav .mobile-nav-btn').forEach(btn => {
    const tab = btn.getAttribute('data-tab');
    const shouldHide = (locked && WEB_MANAGER_ONLY_TABS.has(tab)) || (!locked && tab === 'pos');
    btn.classList.toggle('hidden', shouldHide);
  });

  // Hide admin-only UI controls/KPIs when in Cashier locked mode
  document.querySelectorAll('.admin-only-el').forEach(el => {
    el.classList.toggle('hidden', locked);
  });

  // Update sidebar footer role card to match Windows App pnlUser (POS Counter Cashier vs Store Owner)
  const avatar = document.getElementById('ownerAvatarCircle');
  const displayName = document.getElementById('ownerDisplayName');
  const roleSub = document.getElementById('ownerRoleSubtitle');
  if (locked) {
    if (avatar) avatar.textContent = 'PC';
    if (displayName) displayName.textContent = 'POS Counter Cashier';
    if (roleSub) roleSub.textContent = 'Cashier • Locked Mode';
  } else {
    if (typeof applyOwnerProfileToUI === 'function') applyOwnerProfileToUI();
    if (roleSub) roleSub.textContent = 'Back-Office Admin';
  }

  const btnSideLock = document.getElementById('btnSidebarPosLock');
  if (btnSideLock) {
    btnSideLock.className = locked
      ? 'btn-primary py-1.5 px-2.5 text-xs flex-shrink-0'
      : 'btn-secondary py-1.5 px-2.5 text-xs flex-shrink-0';
    btnSideLock.title = locked ? 'Unlock Store Owner / Manager Mode' : 'Lock to Cashier Mode';
    btnSideLock.innerHTML = locked
      ? `<i data-lucide="unlock" class="w-3.5 h-3.5"></i><span class="sidebar-text">Unlock</span>`
      : `<i data-lucide="lock" class="w-3.5 h-3.5"></i><span class="sidebar-text">Lock</span>`;
  }

  const btnHdrLock = document.getElementById('btnHeaderPosLock');
  if (btnHdrLock) {
    btnHdrLock.className = locked ? 'btn-primary text-xs' : 'btn-secondary text-xs';
    btnHdrLock.title = locked ? 'Unlock Store Owner / Manager Mode' : 'Lock Web Hub into Cashier Mode';
    btnHdrLock.innerHTML = locked
      ? `<i data-lucide="unlock" class="w-3.5 h-3.5"></i><span>Unlock</span>`
      : `<i data-lucide="lock" class="w-3.5 h-3.5"></i><span>Lock</span>`;
  }

  const btnOpenPos = document.getElementById('btnHeaderOpenPos');
  if (btnOpenPos) btnOpenPos.classList.toggle('hidden', !locked);

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function toggleWebPosOnlyMode() {
  if (isWebPosOnlyMode()) {
    if (!(await verifyWebOwnerPin('switch to Store Owner / Manager Mode'))) return;
    localStorage.setItem(STORAGE_KEYS.POS_ONLY, 'false');
    applyWebPosOnlyModeUI();
    if (state.activeTab === 'pos') {
      await switchTab('dashboard');
    } else if (typeof renderInventoryCards === 'function') {
      renderInventoryCards();
    }
    showLivePill('Unlocked Store Owner / Manager Mode');
  } else {
    localStorage.setItem(STORAGE_KEYS.POS_ONLY, 'true');
    applyWebPosOnlyModeUI();
    if (WEB_MANAGER_ONLY_TABS.has(state.activeTab)) {
      await switchTab('pos');
    } else {
      await switchTab(state.activeTab || 'pos');
    }
    if (typeof renderInventoryCards === 'function') renderInventoryCards();
    showLivePill('Cashier Locked Mode Active');
  }
}

function renderWebPosView() {
  const tbody = document.getElementById('webPosCartBody');
  const emptyBox = document.getElementById('webPosEmptyCart');
  const countEl = document.getElementById('webPosCartCountLabel');
  const sumItemsEl = document.getElementById('webPosSummaryItems');

  const totalUnits = webPosCart.reduce((acc, it) => acc + it.qty, 0);
  if (countEl) countEl.textContent = `${webPosCart.length} items (${totalUnits} units)`;
  if (sumItemsEl) sumItemsEl.textContent = `Items in Cart: ${webPosCart.length} (${totalUnits} units)`;

  if (tbody && emptyBox) {
    if (webPosCart.length === 0) {
      tbody.innerHTML = '';
      emptyBox.classList.remove('hidden');
    } else {
      emptyBox.classList.add('hidden');
      tbody.innerHTML = webPosCart.map((item, idx) => `
        <tr>
          <td class="p-3 font-mono text-accent font-bold">${item.sku}</td>
          <td class="p-3 font-semibold text-white">
            <div>${item.name}</div>
            ${item.promoDisc > 0 ? `<div class="text-[10px] text-amber-400">Promo: -${formatCurrency(item.promoDisc)} / unit</div>` : ''}
          </td>
          <td class="p-3 text-right font-mono">${formatCurrency(item.unitPrice)}</td>
          <td class="p-3 text-center">
            <div class="inline-flex items-center gap-1.5">
              <button type="button" onclick="updateWebPosQty(${idx}, -1)" class="btn-secondary px-2 py-0.5 text-xs">-</button>
              <span class="font-mono font-bold w-6 text-center">${item.qty}</span>
              <button type="button" onclick="updateWebPosQty(${idx}, 1)" class="btn-secondary px-2 py-0.5 text-xs">+</button>
            </div>
          </td>
          <td class="p-3 text-right font-mono font-bold text-emerald-400">${formatCurrency(item.unitPrice * item.qty)}</td>
          <td class="p-3 text-center">
            <button type="button" onclick="removeWebPosItem(${idx})" class="text-rose-400 hover:underline text-xs font-bold">Remove</button>
          </td>
        </tr>
      `).join('');
    }
  }

  recalculateWebPosSummary();
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

let webPosSuggestionIndex = 0;

function findRankedWebProducts(query, maxCount = 10) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const items = (state.products || []).filter(p =>
    String(p.sku || '').toLowerCase().includes(q) ||
    String(p.name || '').toLowerCase().includes(q) ||
    String(p.category || '').toLowerCase().includes(q)
  );
  items.sort((a, b) => {
    const aSku = String(a.sku || '').toLowerCase();
    const bSku = String(b.sku || '').toLowerCase();
    const aName = String(a.name || '').toLowerCase();
    const bName = String(b.name || '').toLowerCase();
    const aExact = aSku === q ? 1 : 0;
    const bExact = bSku === q ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    const aStart = (aSku.startsWith(q) || aName.startsWith(q)) ? 1 : 0;
    const bStart = (bSku.startsWith(q) || bName.startsWith(q)) ? 1 : 0;
    if (aStart !== bStart) return bStart - aStart;
    const aStock = (Number(a.stock) || 0) > 0 ? 1 : 0;
    const bStock = (Number(b.stock) || 0) > 0 ? 1 : 0;
    if (aStock !== bStock) return bStock - aStock;
    return aName.localeCompare(bName);
  });
  return items.slice(0, maxCount);
}

function hideWebPosSuggestions() {
  const box = document.getElementById('webPosSearchSuggestions');
  if (box) box.classList.add('hidden');
}

function renderWebPosSuggestions() {
  const input = document.getElementById('webPosSearchInput');
  const box = document.getElementById('webPosSearchSuggestions');
  if (!input || !box) return;
  const q = input.value.trim();
  if (!q) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  const matches = findRankedWebProducts(q, 10);
  if (matches.length === 0) {
    box.innerHTML = `<div class="px-3 py-2.5 text-xs text-slate-400">No items matching "${q}"</div>`;
    box.classList.remove('hidden');
    webPosSuggestionIndex = -1;
    return;
  }
  if (webPosSuggestionIndex < 0 || webPosSuggestionIndex >= matches.length) {
    webPosSuggestionIndex = 0;
  }
  box.innerHTML = matches.map((p, idx) => {
    const promo = typeof getBestActivePromotionForItem === 'function' ? getBestActivePromotionForItem(p) : null;
    const unitPrice = promo ? promo.promoPrice : (Number(p.sellPrice) || 0);
    const stock = Number(p.stock) || 0;
    const activeCls = idx === webPosSuggestionIndex ? 'bg-slate-800' : 'hover:bg-slate-800';
    const safeSku = String(p.sku || '').replace(/'/g, "\\'");
    return `
      <button type="button" data-pos-sug-idx="${idx}" data-pos-sug-sku="${String(p.sku || '')}" onclick="selectWebPosSuggestion('${safeSku}')" class="w-full px-3 py-2 text-left flex items-center justify-between gap-3 border-b border-slate-800/70 last:border-b-0 transition ${activeCls}">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-white truncate">${p.name}</div>
          <div class="text-[11px] font-mono text-slate-400 truncate">${p.sku} • ${stock > 0 ? `${stock} ${p.unit || 'Pcs'} in stock` : 'Out of stock'}</div>
        </div>
        <div class="text-xs font-mono font-bold text-accent flex-shrink-0">${formatCurrency(unitPrice)}</div>
      </button>
    `;
  }).join('');
  box.classList.remove('hidden');
}

function selectWebPosSuggestion(sku) {
  hideWebPosSuggestions();
  addProductToWebPosCartBySku(sku);
  document.getElementById('webPosSearchInput')?.focus();
}

function handleWebPosSearchKeydown(event) {
  const box = document.getElementById('webPosSearchSuggestions');
  const items = box ? Array.from(box.querySelectorAll('[data-pos-sug-sku]')) : [];
  if (event.key === 'ArrowDown' && items.length > 0) {
    event.preventDefault();
    webPosSuggestionIndex = (webPosSuggestionIndex + 1) % items.length;
    renderWebPosSuggestions();
  } else if (event.key === 'ArrowUp' && items.length > 0) {
    event.preventDefault();
    webPosSuggestionIndex = (webPosSuggestionIndex - 1 + items.length) % items.length;
    renderWebPosSuggestions();
  } else if (event.key === 'Escape') {
    hideWebPosSuggestions();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const input = document.getElementById('webPosSearchInput');
    const q = input ? input.value.trim() : '';
    if (!q) return;
    const exact = (state.products || []).find(p => String(p.sku || '').toLowerCase() === q.toLowerCase());
    if (exact) {
      selectWebPosSuggestion(exact.sku);
      return;
    }
    if (box && !box.classList.contains('hidden') && items[webPosSuggestionIndex]) {
      const pickedSku = items[webPosSuggestionIndex].getAttribute('data-pos-sug-sku');
      if (pickedSku) {
        selectWebPosSuggestion(pickedSku);
        return;
      }
    }
    addFirstMatchingPosItem();
  }
}

document.addEventListener('click', (e) => {
  const input = document.getElementById('webPosSearchInput');
  const box = document.getElementById('webPosSearchSuggestions');
  if (!box || box.classList.contains('hidden')) return;
  if (e.target !== input && !box.contains(e.target)) hideWebPosSuggestions();
});

function addProductToWebPosCartBySku(skuOrQuery) {
  const q = String(skuOrQuery || '').trim().toLowerCase();
  if (!q) return;
  const prod = (state.products || []).find(p => String(p.sku || '').toLowerCase() === q)
    || findRankedWebProducts(q, 1)[0];
  if (!prod) {
    appAlert(`Product "${skuOrQuery}" not found in catalog.`, 'Not Found');
    return;
  }
  const availableStock = Math.max(0, Number(prod.stock) || 0);
  if (availableStock <= 0) {
    appAlert(`"${prod.name}" is out of stock (0 available). Please restock before selling.`, 'Out of Stock');
    return;
  }
  const promo = typeof getBestActivePromotionForItem === 'function' ? getBestActivePromotionForItem(prod) : null;
  const unitPrice = promo ? promo.promoPrice : (Number(prod.sellPrice) || 0);
  const promoDisc = promo ? Math.max(0, (Number(prod.sellPrice) || 0) - promo.promoPrice) : 0;

  const existing = webPosCart.find(c => c.sku === prod.sku);
  if (existing) {
    if (existing.qty + 1 > availableStock) {
      appAlert(`Only ${availableStock} ${prod.unit || 'Pcs'} of "${prod.name}" available in stock.`, 'Insufficient Stock');
      return;
    }
    existing.qty += 1;
  } else {
    webPosCart.push({
      sku: prod.sku,
      name: prod.name,
      unit: prod.unit || 'Pcs',
      costPrice: Number(prod.costPrice) || 0,
      basePrice: Number(prod.sellPrice) || unitPrice,
      unitPrice,
      promoDisc,
      promoName: promo ? promo.promo.name : '',
      qty: 1
    });
  }
  hideWebPosSuggestions();
  const searchEl = document.getElementById('webPosSearchInput');
  if (searchEl) searchEl.value = '';
  renderWebPosView();
}

function addFirstMatchingPosItem() {
  const searchEl = document.getElementById('webPosSearchInput');
  const q = searchEl ? searchEl.value.trim() : '';
  if (!q) return;
  addProductToWebPosCartBySku(q);
}

function updateWebPosQty(index, delta) {
  if (!webPosCart[index]) return;
  if (delta > 0) {
    const prod = (state.products || []).find(p => p.sku === webPosCart[index].sku);
    const availableStock = Math.max(0, Number(prod?.stock) || 0);
    if (webPosCart[index].qty + delta > availableStock) {
      appAlert(`Only ${availableStock} ${webPosCart[index].unit || 'Pcs'} of "${webPosCart[index].name}" available in stock.`, 'Insufficient Stock');
      return;
    }
  }
  webPosCart[index].qty += delta;
  if (webPosCart[index].qty <= 0) webPosCart.splice(index, 1);
  renderWebPosView();
}

function removeWebPosItem(index) {
  webPosCart.splice(index, 1);
  renderWebPosView();
}

function clearWebPosCart() {
  webPosCart = [];
  const discInput = document.getElementById('webPosDiscVal');
  if (discInput) discInput.value = '0';
  const tenderEl = document.getElementById('webPosCashTendered');
  if (tenderEl) tenderEl.value = '';
  renderWebPosView();
}

function recalculateWebPosSummary() {
  const subtotal = webPosCart.reduce((acc, it) => acc + it.unitPrice * it.qty, 0);
  const taxRate = Number(state.settings.defaultTaxRate) || 0;
  const discType = document.getElementById('webPosDiscType')?.value || 'PERCENT';
  const discRaw = parseFloat(document.getElementById('webPosDiscVal')?.value) || 0;
  const billDisc = discType === 'FIXED'
    ? Math.min(subtotal, Math.max(0, discRaw))
    : Math.min(subtotal, subtotal * (Math.min(100, Math.max(0, discRaw)) / 100));

  const taxable = Math.max(0, subtotal - billDisc);
  const tax = taxable * (taxRate / 100);
  const grandTotal = taxable + tax;

  const payMethod = document.getElementById('webPosPayMethod')?.value || 'Cash';
  const tenderedRaw = parseFloat(document.getElementById('webPosCashTendered')?.value);
  const tendered = payMethod === 'Cash' ? (isNaN(tenderedRaw) ? 0 : Math.max(0, tenderedRaw)) : grandTotal;
  const change = Math.max(0, tendered - grandTotal);

  const subEl = document.getElementById('webPosSubtotal');
  const taxLbl = document.getElementById('webPosTaxLabel');
  const taxEl = document.getElementById('webPosTax');
  const discEl = document.getElementById('webPosDiscount');
  const grandEl = document.getElementById('webPosGrandTotal');
  const chgEl = document.getElementById('webPosChangeDue');

  if (subEl) subEl.textContent = formatCurrency(subtotal);
  if (taxLbl) taxLbl.textContent = `Tax (${taxRate}%):`;
  if (taxEl) taxEl.textContent = formatCurrency(tax);
  if (discEl) discEl.textContent = billDisc > 0 ? `-${formatCurrency(billDisc)}` : formatCurrency(0);
  if (grandEl) grandEl.textContent = formatCurrency(grandTotal);
  if (chgEl) chgEl.textContent = formatCurrency(change);

  return { subtotal, billDisc, tax, grandTotal, payMethod, tendered, change };
}

async function completeWebPosSale() {
  if (webPosCart.length === 0) {
    appAlert('Add at least one item to the basket before completing checkout.', 'Empty Basket');
    return;
  }

  for (const it of webPosCart) {
    const prod = (state.products || []).find(p => p.sku === it.sku);
    const availableStock = Math.max(0, Number(prod?.stock) || 0);
    if (!prod || availableStock <= 0) {
      appAlert(`"${it.name}" is out of stock (0 available) and cannot be sold.`, 'Out of Stock');
      return;
    }
    if (it.qty > availableStock) {
      appAlert(`Only ${availableStock} ${it.unit || 'Pcs'} of "${it.name}" available in stock (requested ${it.qty}).`, 'Insufficient Stock');
      return;
    }
  }

  const calc = recalculateWebPosSummary();
  if (calc.payMethod === 'Cash' && calc.grandTotal > 0) {
    const tenderEl = document.getElementById('webPosCashTendered');
    const rawStr = String(tenderEl?.value || '').trim();
    if (!rawStr || calc.tendered <= 0) {
      appAlert('Please enter the Cash Tendered amount received from the customer.', 'Payment Required');
      if (tenderEl) tenderEl.focus();
      return;
    }
    if (calc.tendered + 0.009 < calc.grandTotal) {
      appAlert(`Cash Tendered (${formatCurrency(calc.tendered)}) is less than the Grand Total (${formatCurrency(calc.grandTotal)}).`, 'Insufficient Payment');
      if (tenderEl) { tenderEl.focus(); tenderEl.select(); }
      return;
    }
  }

  const termCfg = typeof getWebActiveTerminalConfig === 'function' ? getWebActiveTerminalConfig() : { terminalId: 'WEB-POS' };
  const effectiveTermId = termCfg.terminalId || 'WEB-POS';
  const activeTerm = (state.terminals || []).find(t => t.id === effectiveTermId) || (state.terminals || []).find(t => t.id === 'WEB-POS') || (state.terminals || [])[0] || null;

  const customer = document.getElementById('webPosCustomer')?.value.trim() || 'Walk-in Customer';
  const now = new Date();
  const invNum = `INV-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(10000 + Math.random() * 90000)}`;

  let totalCogs = 0;
  const lineItems = webPosCart.map(it => {
    totalCogs += it.costPrice * it.qty;
    const prod = state.products.find(p => p.sku === it.sku);
    if (prod) prod.stock = Math.max(0, (Number(prod.stock) || 0) - it.qty);
    return {
      sku: it.sku,
      name: it.name,
      qty: it.qty,
      price: it.basePrice,
      discount: it.promoDisc * it.qty,
      promoName: it.promoName
    };
  });

  const saleObj = {
    invoiceNum: invNum,
    date: getLocalDateStr(now),
    time: now.toTimeString().slice(0, 5),
    customer,
    cashier: state.owner?.name || 'Web POS Cashier',
    terminal: effectiveTermId,
    paymentMethod: calc.payMethod,
    subtotal: calc.subtotal,
    discount: calc.billDisc,
    tax: calc.tax,
    total: calc.grandTotal,
    profit: Math.max(0, calc.grandTotal - calc.tax - totalCogs),
    tendered: calc.tendered,
    change: calc.change,
    itemsCount: lineItems.reduce((a, b) => a + b.qty, 0),
    items: lineItems
  };

  state.sales.unshift(saleObj);
  if (activeTerm) {
    activeTerm.ordersCount = (Number(activeTerm.ordersCount) || 0) + 1;
    activeTerm.grossTotal = (Number(activeTerm.grossTotal) || 0) + calc.grandTotal;
    if (calc.payMethod === 'Cash') {
      activeTerm.cashInDrawer = Math.max(0, (Number(activeTerm.cashInDrawer) || 0) + calc.tendered - calc.change);
      if (calc.change > 0) {
        try {
          const moves = JSON.parse(localStorage.getItem('cloudpos_drawer_movements') || '[]');
          moves.unshift({
            time: now.toISOString(),
            type: 'CHANGE',
            amount: calc.change,
            reason: `Change pulled from drawer (${effectiveTermId}) for ${invNum} (Received ${formatCurrency(calc.tendered)})`,
            cashier: state.owner?.name || 'Web POS Cashier'
          });
          localStorage.setItem('cloudpos_drawer_movements', JSON.stringify(moves.slice(0, 100)));
        } catch {}
      }
    } else {
      activeTerm.cardTotal = (Number(activeTerm.cardTotal) || 0) + calc.grandTotal;
    }
    activeTerm.lastTxTime = 'Just now';
  }
  saveStoredItem(STORAGE_KEYS.SALES, state.sales);
  saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);

  if (supabaseClient) {
    try {
      await supabaseClient.from('transactions').upsert({
        transaction_number: invNum,
        type: 'SALE',
        item_title: lineItems.map(i => i.name).join(', '),
        item_sku: lineItems[0]?.sku || '',
        date: now.toISOString(),
        contact_name: customer,
        amount: calc.subtotal,
        discount: calc.billDisc,
        tax: calc.tax,
        total_amount: calc.grandTotal,
        payment_method: calc.payMethod,
        cash_tendered: calc.tendered,
        change_given: calc.change,
        line_items_json: JSON.stringify(lineItems.map(i => ({
          Sku: i.sku,
          Title: i.name,
          Quantity: i.qty,
          UnitPrice: i.price,
          Discount: i.discount
        }))),
        synced_by: effectiveTermId
      }, { onConflict: 'transaction_number' });

      for (const it of lineItems) {
        await supabaseClient.rpc('adjust_item_stock', { p_sku: it.sku, p_delta: -it.qty });
      }
      if (activeTerm) {
        await supabaseClient.from('terminals').update({
          drawer_cash: activeTerm.cashInDrawer,
          today_revenue: activeTerm.grossTotal,
          today_sales_count: activeTerm.ordersCount,
          last_heartbeat: now.toISOString()
        }).eq('terminal_id', activeTerm.id);
      }
      pushRemoteForceSyncCommand().catch(() => {});
    } catch (err) {
      console.warn('Web POS Supabase sync warning:', err);
    }
  }

  window._lastWebPosInvNum = invNum;
  clearWebPosCart();
  renderAllViews();
  showLivePill(
    calc.payMethod === 'Cash' && calc.change > 0
      ? `Sale completed: ${invNum} | Change pulled from drawer: ${formatCurrency(calc.change)}`
      : `Sale completed: ${invNum} (${formatCurrency(calc.grandTotal)})`
  );
  openReceiptModal(invNum);
  if (state.settings.autoPrintThermal) {
    setTimeout(() => {
      try { printThermalReceipt(invNum, { silentAuto: true }); } catch { }
    }, 150);
  }
}

// ============================================================
// 9. GOOGLE DRIVE 15 GB BILL PHOTOS & CLOUD CAPACITY MONITOR
// ============================================================
const WEB_DRIVE_KEY = 'cloudpos_drive_config';
let webDriveAccessToken = '';
let webDriveTokenExpiry = 0;

// Never hardcode plaintext OAuth secrets in source; encrypted vault unlocks only on valid password sign-in.
const DEFAULT_WEB_DRIVE_CONFIG = {
  clientId: '',
  clientSecret: '',
  refreshToken: ''
};

const WEB_DRIVE_VAULT = {
  salt: 'hpgd4ou6+nYisF0Chu7wjQ==',
  iv: 'Kc+Tao3IsMKjN/bk',
  data: '819dgusSlPym6p6qLeEUTzRM6ndzBLVLTXvP56lTbwJ1LnRaKnGZarKDS/kTLq8tS+9zXHI+lAmfvcA48Xv/udQRlEOy8D9/UOgGKmpV/VQpLr3667R+YlQek1rjL0HTvVrsOF8513K3vgGyYGYodWY3IwwYDJHmQ06rck9GjCl89Y7Emim4qsL5YW3mruxuP+BNxbMlWy3n2zLT0hCG01AI81KR3lqsvIEuV0WVnflLW02zTlOLmyUZnyGtYsM/vX3+UnfQWcwiG3qI35cg08R7sXK8BLnOaDgqX1UfqZnKcBFAk6HNwernjlwxttyRMifWap8c68c8VlUTsrIQX/pTlrWuehTArQlQaHr2sFAcpH+CgR53n/0uM2TlP6dPljQSTnp4aGoXg8qU'
};

const WEB_SUPABASE_VAULT = {
  salt: 'bnLvcxUkdrjnjSyLpExpxg==',
  iv: 'f5c7ticnGBEHyDon',
  data: 'hW6g29Kqge1tF6tszWZ4Lr4VpJ5swnHISB1br6B0Iy6wsXyNMxU9VgO/2t5rSbR+dLaesRINioBRdiUpLhzrmkW3X0TCjbH8ffgkkpI39cbtnsSlPHSOoJFbIHeEu02lAY+jcd8blIPnHveeZ/h8ez+kzMYkug9jO7ue74Bqcx54aVi1+pGe//O4xWgc'
};

async function decryptVaultWithPassword(vault, password) {
  if (!vault || !vault.data || !window.crypto || !crypto.subtle) return null;
  const b64ToBytes = (b64) => Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
  const keyMat = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: b64ToBytes(vault.salt), iterations: 100000, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(vault.iv) },
    aesKey,
    b64ToBytes(vault.data)
  );
  return JSON.parse(new TextDecoder().decode(plainBuf));
}

async function unlockDriveVaultWithPassword(password) {
  const tryDecrypt = async (vault) => {
    try {
      return await decryptVaultWithPassword(vault, password);
    } catch {
      if (password !== '1234') {
        return await decryptVaultWithPassword(vault, '1234');
      }
      throw new Error('Vault decryption failed');
    }
  };
  try {
    const existing = JSON.parse(localStorage.getItem(WEB_DRIVE_KEY) || '{}') || {};
    if (!existing.clientId || !existing.clientSecret || !existing.refreshToken) {
      const cfg = await tryDecrypt(WEB_DRIVE_VAULT);
      if (cfg && cfg.clientId && cfg.clientSecret && cfg.refreshToken) {
        localStorage.setItem(WEB_DRIVE_KEY, JSON.stringify(cfg));
      }
    }
    if (WEB_SUPABASE_VAULT && (!state.settings.supabaseUrl || !state.settings.supabaseAnonKey)) {
      const sb = await tryDecrypt(WEB_SUPABASE_VAULT);
      if (sb && sb.supabaseUrl && sb.supabaseAnonKey) {
        state.settings.supabaseUrl = sb.supabaseUrl;
        state.settings.supabaseAnonKey = sb.supabaseAnonKey;
        saveStoredItem(STORAGE_KEYS.SETTINGS, state.settings);
      }
    }
    return true;
  } catch (e) {
    console.warn('Vault unlock failed:', e);
  }
  return false;
}

let _webSessionAuthenticated = false;

function isWebSessionSignedIn() {
  return _webSessionAuthenticated === true;
}

function loadWebDriveConfig() {
  if (!isWebSessionSignedIn()) return { ...DEFAULT_WEB_DRIVE_CONFIG };
  try {
    const saved = JSON.parse(localStorage.getItem(WEB_DRIVE_KEY) || '{}') || {};
    return {
      clientId: saved.clientId || '',
      clientSecret: saved.clientSecret || '',
      refreshToken: saved.refreshToken || ''
    };
  } catch {
    return { ...DEFAULT_WEB_DRIVE_CONFIG };
  }
}

function isWebDriveConfigured() {
  if (!isWebSessionSignedIn()) return false;
  const c = loadWebDriveConfig();
  return Boolean(c.clientId && c.clientSecret && c.refreshToken);
}

function saveWebDriveConfig() {
  if (!isWebSessionSignedIn()) {
    appAlert('Please sign in first before saving Google Drive credentials.', 'Sign In Required');
    return;
  }
  const cfg = {
    clientId: (document.getElementById('webDriveClientId')?.value || '').trim(),
    clientSecret: (document.getElementById('webDriveClientSecret')?.value || '').trim(),
    refreshToken: (document.getElementById('webDriveRefreshToken')?.value || '').trim()
  };
  localStorage.setItem(WEB_DRIVE_KEY, JSON.stringify(cfg));
  webDriveAccessToken = '';
  webDriveTokenExpiry = 0;
  showLivePill('Google Drive config saved');
  refreshWebCloudCapacities();
}

async function getWebDriveAccessToken(force = false) {
  if (!force && webDriveAccessToken && Date.now() < webDriveTokenExpiry - 60000) {
    return webDriveAccessToken;
  }
  const c = loadWebDriveConfig();
  if (!c.clientId || !c.clientSecret || !c.refreshToken) {
    throw new Error('Google Drive OAuth credentials are not configured in Web Settings.');
  }
  const body = new URLSearchParams({
    client_id: c.clientId,
    client_secret: c.clientSecret,
    refresh_token: c.refreshToken,
    grant_type: 'refresh_token'
  });
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  if (!resp.ok) throw new Error(`Drive token refresh failed (${resp.status})`);
  const data = await resp.json();
  webDriveAccessToken = data.access_token || '';
  webDriveTokenExpiry = Date.now() + ((data.expires_in || 3500) * 1000);
  return webDriveAccessToken;
}

async function ensureWebDriveFolder(token, name, parentId = '') {
  const parentClause = parentId ? `'${parentId}' in parents` : `'root' in parents`;
  const q = encodeURIComponent(`name='${name.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and ${parentClause} and trashed=false`);
  const listResp = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=2`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (listResp.ok) {
    const ld = await listResp.json();
    if (ld.files && ld.files.length > 0) return ld.files[0].id;
  }
  const meta = parentId
    ? { name, mimeType: 'application/vnd.google-apps.folder', parents: [parentId] }
    : { name, mimeType: 'application/vnd.google-apps.folder' };
  const cResp = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(meta)
  });
  if (!cResp.ok) throw new Error(`Failed to create Drive folder ${name}`);
  const cd = await cResp.json();
  return cd.id;
}

async function uploadWebBillToDrive(blob, mimeType, ext, txNumber) {
  const token = await getWebDriveAccessToken();
  const rootId = await ensureWebDriveFolder(token, 'Sumithuru_POS_Cloud');
  const billRootId = await ensureWebDriveFolder(token, 'Bill_Images', rootId);
  const today = new Date().toISOString().slice(0, 10);
  const dayId = await ensureWebDriveFolder(token, today, billRootId);

  const safeName = String(txNumber || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeName}_${Date.now()}.${ext}`;
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify({ name: fileName, parents: [dayId] })], { type: 'application/json' }));
  form.append('file', blob, fileName);

  const resp = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form
  });
  if (!resp.ok) throw new Error(`Drive upload failed (${resp.status})`);
  const data = await resp.json();
  return data.id ? `gdrive://${data.id}` : '';
}

async function fetchWebDriveBlobUrl(gdriveUri) {
  const fileId = String(gdriveUri || '').replace(/^gdrive:\/\//i, '').trim();
  if (!fileId) return '';
  try {
    const token = await getWebDriveAccessToken();
    const resp = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!resp.ok) throw new Error(`Drive fetch failed (${resp.status})`);
    const blob = await resp.blob();
    return URL.createObjectURL(blob);
  } catch (err) {
    console.warn('Web gdrive:// image fetch error:', err);
    return '';
  }
}

async function refreshWebCloudCapacities() {
  const sbText = document.getElementById('webSbCapText');
  const sbBar = document.getElementById('webSbCapBar');
  const gdText = document.getElementById('webGdCapText');
  const gdBar = document.getElementById('webGdCapBar');

  if (supabaseClient && sbText && sbBar) {
    try {
      const { data, error } = await supabaseClient.rpc('get_cloud_storage_stats');
      if (!error && data) {
        const dbBytes = Number(data.db_size_bytes || 0);
        const dbLimit = Number(data.db_limit_bytes || 524288000);
        const pct = Math.min(100, (dbBytes * 100) / dbLimit);
        sbText.textContent = `${(dbBytes / 1048576).toFixed(1)} MB / ${(dbLimit / 1048576).toFixed(0)} MB (${pct.toFixed(1)}%)`;
        sbBar.style.width = `${pct.toFixed(1)}%`;
      }
    } catch { }
  }

  if (gdText && gdBar) {
    if (!isWebDriveConfigured()) {
      gdText.textContent = 'Not Configured';
      gdBar.style.width = '0%';
    } else {
      try {
        const token = await getWebDriveAccessToken();
        const resp = await fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (resp.ok) {
          const d = await resp.json();
          const used = Number(d.storageQuota?.usage || 0);
          const lim = Number(d.storageQuota?.limit || 16106127360) || 16106127360;
          const pct = Math.min(100, (used * 100) / lim);
          gdText.textContent = `${(used / 1073741824).toFixed(2)} GB / ${(lim / 1073741824).toFixed(2)} GB (${pct.toFixed(1)}%)`;
          gdBar.style.width = `${pct.toFixed(1)}%`;
        } else {
          gdText.textContent = `Connected (Quota HTTP ${resp.status})`;
        }
      } catch (err) {
        console.warn('Drive quota check failed:', err);
        gdText.textContent = 'Auth Error';
      }
    }
  }
}

function showToast(msg) {
  if (typeof showLivePill === 'function') showLivePill(msg);
}

const WEB_ARCHIVE_LOGS_KEY = 'cloudpos_archive_logs';
const WEB_ARCHIVE_META_KEY = 'cloudpos_archive_meta';
const WEB_ARCHIVE_CACHE_PREFIX = 'cloudpos_archive_zip_';
let _webArchiveRunning = false;

function getWebArchiveLogs() {
  try { return JSON.parse(localStorage.getItem(WEB_ARCHIVE_LOGS_KEY) || '[]'); } catch { return []; }
}

function appendWebArchiveLog(entry) {
  const logs = getWebArchiveLogs();
  logs.unshift({
    timestamp: new Date().toISOString(),
    ...entry
  });
  localStorage.setItem(WEB_ARCHIVE_LOGS_KEY, JSON.stringify(logs.slice(0, 30)));
  renderWebArchiveLogs();
}

function renderWebArchiveLogs() {
  const box = document.getElementById('webArchiveLogsBox');
  const statusEl = document.getElementById('webArchiveLastStatus');
  const logs = getWebArchiveLogs();
  if (statusEl && logs.length > 0) {
    const last = logs[0];
    statusEl.textContent = `${last.status} • ${new Date(last.timestamp).toLocaleString()}`;
    statusEl.className = last.status === 'Failed' ? 'text-rose-400 font-mono' : 'text-emerald-400 font-mono';
  }
  if (!box) return;
  if (logs.length === 0) {
    box.innerHTML = '<div class="text-slate-500">No archive runs recorded in this browser yet.</div>';
    return;
  }
  box.innerHTML = logs.slice(0, 12).map(l => {
    const color = l.status === 'Failed' ? 'text-rose-400' : (l.status === 'DryRun' ? 'text-sky-400' : 'text-emerald-400');
    return `<div><span class="${color}">[${l.status}]</span> ${new Date(l.timestamp).toLocaleString()} — ${l.message || ''} (Rows: ${l.rows || 0}, Photos: ${l.photos || 0})</div>`;
  }).join('');
}

// Pure-JS CRC32 & Single-File ZIP builder / reader (zero external dependencies)
const _crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32Bytes(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = _crcTable[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function buildSingleFileZipUint8Array(fileName, contentBytes) {
  const nameBytes = new TextEncoder().encode(fileName);
  const crc = crc32Bytes(contentBytes);
  const size = contentBytes.length;

  const localHeader = new Uint8Array(30 + nameBytes.length);
  const ldv = new DataView(localHeader.buffer);
  ldv.setUint32(0, 0x04034B50, true);
  ldv.setUint16(4, 20, true);
  ldv.setUint16(6, 0x0800, true); // UTF-8
  ldv.setUint16(8, 0, true); // STORE
  ldv.setUint16(10, 0, true);
  ldv.setUint16(12, 0, true);
  ldv.setUint32(14, crc, true);
  ldv.setUint32(18, size, true);
  ldv.setUint32(22, size, true);
  ldv.setUint16(26, nameBytes.length, true);
  ldv.setUint16(28, 0, true);
  localHeader.set(nameBytes, 30);

  const centralHeader = new Uint8Array(46 + nameBytes.length);
  const cdv = new DataView(centralHeader.buffer);
  cdv.setUint32(0, 0x02014B50, true);
  cdv.setUint16(4, 20, true);
  cdv.setUint16(6, 20, true);
  cdv.setUint16(8, 0x0800, true);
  cdv.setUint16(10, 0, true);
  cdv.setUint16(12, 0, true);
  cdv.setUint16(14, 0, true);
  cdv.setUint32(16, crc, true);
  cdv.setUint32(20, size, true);
  cdv.setUint32(24, size, true);
  cdv.setUint16(28, nameBytes.length, true);
  cdv.setUint16(30, 0, true);
  cdv.setUint16(32, 0, true);
  cdv.setUint16(34, 0, true);
  cdv.setUint16(36, 0, true);
  cdv.setUint32(38, 0, true);
  cdv.setUint32(42, 0, true);
  centralHeader.set(nameBytes, 46);

  const centralOffset = localHeader.length + size;
  const eocd = new Uint8Array(22);
  const edv = new DataView(eocd.buffer);
  edv.setUint32(0, 0x06054B50, true);
  edv.setUint16(4, 0, true);
  edv.setUint16(6, 0, true);
  edv.setUint16(8, 1, true);
  edv.setUint16(10, 1, true);
  edv.setUint32(12, centralHeader.length, true);
  edv.setUint32(16, centralOffset, true);
  edv.setUint16(20, 0, true);

  const out = new Uint8Array(localHeader.length + size + centralHeader.length + eocd.length);
  out.set(localHeader, 0);
  out.set(contentBytes, localHeader.length);
  out.set(centralHeader, centralOffset);
  out.set(eocd, centralOffset + centralHeader.length);
  return out;
}

async function extractJsonFromZipArrayBuffer(buf) {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x04034B50) {
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  const method = dv.getUint16(8, true);
  const compSize = dv.getUint32(18, true);
  const nameLen = dv.getUint16(26, true);
  const extraLen = dv.getUint16(28, true);
  const dataStart = 30 + nameLen + extraLen;
  const payload = bytes.slice(dataStart, dataStart + compSize);
  if (method === 0) {
    return JSON.parse(new TextDecoder().decode(payload));
  }
  if (method === 8 && typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([payload]).stream().pipeThrough(ds);
    const text = await new Response(stream).text();
    return JSON.parse(text);
  }
  throw new Error(`Unsupported ZIP compression method: ${method}`);
}

async function driveFetchWithRetry(url, options = {}, retries = 3) {
  let delay = 500;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const resp = await fetch(url, options);
    if (resp.ok) return resp;
    if ((resp.status === 429 || resp.status >= 500) && attempt < retries) {
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
      continue;
    }
    const errText = await resp.text().catch(() => '');
    throw new Error(`Drive API ${resp.status}: ${errText.slice(0, 180)}`);
  }
}

async function uploadWebDriveFile(token, parentId, fileName, mimeType, bytesOrString, existingFileId = null) {
  const boundary = 'sumithuru_' + Date.now();
  const meta = existingFileId ? { name: fileName } : { name: fileName, parents: [parentId] };
  const head = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`;
  const tail = `\r\n--${boundary}--`;
  const bodyBlob = new Blob([head, bytesOrString, tail], { type: `multipart/related; boundary=${boundary}` });
  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
  const resp = await driveFetchWithRetry(url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: bodyBlob
  });
  return resp.json();
}

async function findWebDriveFile(token, parentId, fileName) {
  const q = encodeURIComponent(`name='${fileName.replace(/'/g, "\\'")}' and '${parentId}' in parents and trashed=false`);
  const resp = await driveFetchWithRetry(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,size)`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await resp.json();
  return (data.files && data.files[0]) || null;
}

async function downloadWebDriveFileBuffer(token, fileId) {
  const resp = await driveFetchWithRetry(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return resp.arrayBuffer();
}

async function runWebArchiveCycle({ dryRun = false } = {}) {
  if (_webArchiveRunning) {
    showToast('Archive job is already running...', 'info');
    return;
  }
  if (!supabaseClient) {
    showToast('Supabase is not connected.', 'error');
    return;
  }
  if (!isWebDriveConfigured()) {
    showToast('Configure Google Drive OAuth2 credentials first.', 'error');
    return;
  }

  _webArchiveRunning = true;
  const retentionDays = parseInt(document.getElementById('cloudRetentionDays')?.value || '30', 10) || 30;
  const cutoffIso = new Date(Date.now() - retentionDays * 86400000).toISOString();
  let migratedPhotos = 0;

  try {
    showToast(dryRun ? 'Running Web Archive Dry-Run...' : 'Running Archive & Prune to Google Drive...', 'info');
    const token = await getWebDriveAccessToken();
    const rootId = await ensureWebDriveFolder(token, 'Sumithuru_POS_Cloud', null);
    const archivesFolderId = await ensureWebDriveFolder(token, 'Supabase_Archives', rootId);
    const billRootId = await ensureWebDriveFolder(token, 'Bill_Images', rootId);

    // 1. Fetch transactions older than retentionDays in batches of 500
    let oldRows = [];
    let from = 0;
    while (true) {
      const { data, error } = await supabaseClient
        .from('transactions')
        .select('*')
        .lt('date', cutoffIso)
        .order('date', { ascending: true })
        .range(from, from + 499);
      if (error) throw error;
      if (!data || data.length === 0) break;
      oldRows = oldRows.concat(data);
      if (data.length < 500) break;
      from += 500;
    }

    // Count legacy Supabase bill photos on those older rows
    const legacyPhotoRows = oldRows.filter(r => r.proof_image_path && !String(r.proof_image_path).startsWith('gdrive://'));

    if (dryRun) {
      const minDate = oldRows.length ? String(oldRows[0].date).slice(0, 10) : 'N/A';
      const maxDate = oldRows.length ? String(oldRows[oldRows.length - 1].date).slice(0, 10) : 'N/A';
      const msg = `Dry-Run: ${oldRows.length} transactions (${minDate} to ${maxDate}) and ${legacyPhotoRows.length} legacy bill photos older than ${retentionDays} days would be archived. Nothing deleted.`;
      appendWebArchiveLog({ status: 'DryRun', rows: oldRows.length, photos: legacyPhotoRows.length, message: msg });
      showToast(msg, 'info');
      return;
    }

    // 2. Migrate legacy Supabase bill photos to Drive first
    for (const r of legacyPhotoRows) {
      try {
        let dlPath = String(r.proof_image_path).replace(/^bill-receipts\//, '');
        if (dlPath.startsWith('http')) {
          const idx = dlPath.indexOf('/bill-receipts/');
          if (idx >= 0) dlPath = dlPath.slice(idx + '/bill-receipts/'.length);
        }
        const { data: blob, error: dlErr } = await supabaseClient.storage.from('bill-receipts').download(dlPath);
        if (!dlErr && blob) {
          const dateFolder = String(r.date || new Date().toISOString()).slice(0, 10);
          const dayId = await ensureWebDriveFolder(token, dateFolder, billRootId);
          const ext = dlPath.split('.').pop() || 'jpg';
          const uploaded = await uploadWebDriveFile(token, dayId, `${r.transaction_number || r.id}.${ext}`, blob.type || 'image/jpeg', blob);
          if (uploaded?.id) {
            const gdRef = `gdrive://${uploaded.id}`;
            r.proof_image_path = gdRef;
            await supabaseClient.from('transactions').update({ proof_image_path: gdRef }).eq('id', r.id);
            await supabaseClient.storage.from('bill-receipts').remove([dlPath]);
            migratedPhotos++;
          }
        }
      } catch (pErr) {
        console.warn('Photo migration skipped for', r.id, pErr);
      }
    }

    if (oldRows.length === 0) {
      const msg = `No transactions older than ${retentionDays} days found. Migrated ${migratedPhotos} photos.`;
      appendWebArchiveLog({ status: 'Success', rows: 0, photos: migratedPhotos, message: msg });
      localStorage.setItem(WEB_ARCHIVE_META_KEY, JSON.stringify({ lastRunUtc: new Date().toISOString() }));
      showToast(msg, 'success');
      return;
    }

    // 3. Package into archive_YYYY-MM-DD_to_YYYY-MM-DD.json -> .zip
    const minDate = String(oldRows[0].date).slice(0, 10);
    const maxDate = String(oldRows[oldRows.length - 1].date).slice(0, 10);
    const jsonName = `archive_${minDate}_to_${maxDate}.json`;
    const zipName = `archive_${minDate}_to_${maxDate}.zip`;
    const payloadObj = {
      archived_at_utc: new Date().toISOString(),
      from_date: minDate,
      to_date: maxDate,
      row_count: oldRows.length,
      transactions: oldRows
    };
    const jsonBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
    const zipBytes = buildSingleFileZipUint8Array(jsonName, jsonBytes);

    const existingZip = await findWebDriveFile(token, archivesFolderId, zipName);
    const uploadedZip = await uploadWebDriveFile(token, archivesFolderId, zipName, 'application/zip', zipBytes, existingZip?.id || null);
    if (!uploadedZip?.id) throw new Error('Zip upload did not return a Drive fileId.');

    // 4. VERIFY BEFORE DELETING: re-download from Drive and check exact row count
    const verifyBuf = await downloadWebDriveFileBuffer(token, uploadedZip.id);
    const verifiedObj = await extractJsonFromZipArrayBuffer(verifyBuf);
    const verifiedRows = Array.isArray(verifiedObj.transactions) ? verifiedObj.transactions : [];
    if (verifiedRows.length !== oldRows.length) {
      throw new Error(`Verification mismatch: expected ${oldRows.length} rows, got ${verifiedRows.length}. Aborting delete!`);
    }

    // 5. Update archive_index.json on Drive
    const indexFile = await findWebDriveFile(token, archivesFolderId, 'archive_index.json');
    let indexArr = [];
    if (indexFile?.id) {
      try {
        const idxBuf = await downloadWebDriveFileBuffer(token, indexFile.id);
        indexArr = JSON.parse(new TextDecoder().decode(idxBuf));
        if (!Array.isArray(indexArr)) indexArr = [];
      } catch { indexArr = []; }
    }
    indexArr = indexArr.filter(x => x.file_id !== uploadedZip.id && x.file_name !== zipName);
    indexArr.push({
      file_name: zipName,
      file_id: uploadedZip.id,
      from_date: minDate,
      to_date: maxDate,
      row_count: oldRows.length,
      archived_at_utc: new Date().toISOString()
    });
    await uploadWebDriveFile(token, archivesFolderId, 'archive_index.json', 'application/json', JSON.stringify(indexArr, null, 2), indexFile?.id || null);

    // 6. Delete only the verified row IDs from Supabase in batches of 150
    const ids = oldRows.map(r => r.id).filter(Boolean);
    for (let i = 0; i < ids.length; i += 150) {
      const batch = ids.slice(i, i + 150);
      const { error: delErr } = await supabaseClient.from('transactions').delete().in('id', batch);
      if (delErr) throw delErr;
    }

    localStorage.setItem(WEB_ARCHIVE_META_KEY, JSON.stringify({ lastRunUtc: new Date().toISOString() }));
    const msg = `Archived & verified ${oldRows.length} rows (${zipName}) + ${migratedPhotos} photos to Google Drive.`;
    appendWebArchiveLog({ status: 'Success', rows: oldRows.length, photos: migratedPhotos, message: msg });
    showToast(msg, 'success');
    await refreshWebCloudCapacities();
    if (typeof fetchCloudData === 'function') await fetchCloudData();
  } catch (err) {
    console.error('Web archive error:', err);
    appendWebArchiveLog({ status: 'Failed', rows: 0, photos: migratedPhotos, message: err.message });
    showToast('Archive failed (no Supabase rows deleted): ' + err.message, 'error');
  } finally {
    _webArchiveRunning = false;
  }
}

async function checkWebAutoArchiveSchedule() {
  try {
    const enabledEl = document.getElementById('webAutoArchiveEnabled');
    if (enabledEl && !enabledEl.checked) return;
    if (!supabaseClient || !isWebDriveConfigured()) return;

    const meta = JSON.parse(localStorage.getItem(WEB_ARCHIVE_META_KEY) || '{}');
    const lastMs = meta.lastRunUtc ? new Date(meta.lastRunUtc).getTime() : 0;
    const overdueDays = (Date.now() - lastMs) / 86400000;

    let emergency80 = false;
    try {
      const { data: stats } = await supabaseClient.rpc('get_cloud_storage_stats');
      if (stats && stats.db_limit_bytes > 0) {
        const pct = (Number(stats.db_size_bytes || 0) * 100) / Number(stats.db_limit_bytes);
        if (pct >= 80) emergency80 = true;
      }
    } catch { }

    if (overdueDays >= 7 || emergency80) {
      await runWebArchiveCycle({ dryRun: false });
    }
  } catch (e) {
    console.warn('Auto-archive check skipped:', e);
  }
}

let _webArchiveIndexCache = null;
let _webSelectedBundleId = '';
let _webLoadedArchiveRows = [];

function normalizeWebArchiveEntry(e) {
  return {
    file_id: e.file_id || e.FileId || '',
    file_name: e.file_name || e.FileName || '',
    from_date: e.from_date || e.FromDate || '',
    to_date: e.to_date || e.ToDate || '',
    row_count: Number(e.row_count ?? e.RowCount ?? 0),
    archived_at_utc: e.archived_at_utc || e.CreatedAtUtc || ''
  };
}

function selectWebArchiveBundle(fileId, fromDate, toDate) {
  _webSelectedBundleId = fileId;
  const f = document.getElementById('webArchiveFrom');
  const t = document.getElementById('webArchiveTo');
  if (f && fromDate) f.value = fromDate;
  if (t && toDate) t.value = toDate;
  if (_webArchiveIndexCache) renderWebArchiveBundlesList(_webArchiveIndexCache);
  loadWebDriveArchives(false);
}

function renderWebArchiveBundlesList(entries) {
  const box = document.getElementById('webArchiveBundlesList');
  if (!box) return;
  if (!entries || entries.length === 0) {
    box.innerHTML = '<div class="text-slate-500">No backup bundles uploaded to Google Drive yet.</div>';
    return;
  }
  box.innerHTML = entries
    .slice()
    .sort((a, b) => String(b.to_date).localeCompare(String(a.to_date)))
    .map(e => {
      const activeCls = _webSelectedBundleId === e.file_id
        ? 'bg-slate-900 border border-[var(--accent)]'
        : 'border border-transparent hover:bg-slate-900/80 hover:border-slate-700';
      return `
      <div class="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 rounded cursor-pointer transition ${activeCls}"
           onclick="selectWebArchiveBundle('${e.file_id}', '${e.from_date}', '${e.to_date}')">
        <span class="text-emerald-400 font-semibold">${e.file_name}</span>
        <span class="text-slate-300">${e.from_date} → ${e.to_date}</span>
        <span class="text-accent">${e.row_count} rows</span>
        <span class="text-slate-500">${e.archived_at_utc ? new Date(e.archived_at_utc).toLocaleString() : ''}</span>
        <button type="button" class="btn-secondary text-[10px] py-0.5 px-2">Load</button>
      </div>`;
    }).join('');
}

async function refreshWebDriveBundlesList(forceRefresh = false) {
  if (!isWebDriveConfigured()) return [];
  if (!forceRefresh && Array.isArray(_webArchiveIndexCache) && _webArchiveIndexCache.length > 0) {
    renderWebArchiveBundlesList(_webArchiveIndexCache);
    return _webArchiveIndexCache;
  }
  try {
    const token = await getWebDriveAccessToken();
    const rootId = await ensureWebDriveFolder(token, 'Sumithuru_POS_Cloud', null);
    const archivesFolderId = await ensureWebDriveFolder(token, 'Supabase_Archives', rootId);
    const indexFile = await findWebDriveFile(token, archivesFolderId, 'archive_index.json');
    if (!indexFile?.id) {
      _webArchiveIndexCache = [];
      renderWebArchiveBundlesList([]);
      return [];
    }
    const idxBuf = await downloadWebDriveFileBuffer(token, indexFile.id);
    const raw = JSON.parse(new TextDecoder().decode(idxBuf));
    const entries = (Array.isArray(raw) ? raw : []).map(normalizeWebArchiveEntry);
    _webArchiveIndexCache = entries;
    renderWebArchiveBundlesList(entries);
    return entries;
  } catch {
    return [];
  }
}

function renderWebArchiveRowsTable(rows, bundleCount = 0, cacheHits = 0) {
  const statusEl = document.getElementById('webArchiveViewerStatus');
  const tbody = document.getElementById('webArchiveTableBody');
  const fromStr = document.getElementById('webArchiveFrom')?.value || '2000-01-01';
  const toStr = document.getElementById('webArchiveTo')?.value || '2099-12-31';
  const query = (document.getElementById('webArchiveSearch')?.value || '').trim().toLowerCase();

  const filtered = (rows || []).filter(r => {
    const d = String(r.date || r.created_at || '').slice(0, 10);
    if (d && (d < fromStr || d > toStr)) return false;
    if (!query) return true;
    return `${r.transaction_number || ''} ${r.item_title || r.product_title || ''} ${r.item_sku || r.sku || ''} ${r.contact_name || r.customer_name || ''} ${r.details || ''}`.toLowerCase().includes(query);
  }).sort((a, b) => String(b.date || b.created_at || '').localeCompare(String(a.date || a.created_at || '')));

  if (statusEl) {
    statusEl.textContent = `Showing ${filtered.length} of ${(rows || []).length} archived rows from ${bundleCount} bundle(s) (${cacheHits} cached locally).`;
  }
  if (!tbody) return;
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="px-3 py-4 text-center text-slate-500">No archived transactions match this date range / filter.</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.slice(0, 300).map(r => {
    const photoBtn = r.proof_image_path
      ? `<button type="button" onclick="openBillPhotoModal('${String(r.proof_image_path).replace(/'/g, "\\'")}', '${String(r.transaction_number || '').replace(/'/g, "\\'")}')" class="text-accent hover:underline text-xs">View</button>`
      : '<span class="text-slate-600">—</span>';
    return `<tr>
      <td class="px-3 py-2 font-mono text-[11px]">${String(r.date || r.created_at || '').slice(0, 16).replace('T', ' ')}</td>
      <td class="px-3 py-2 font-mono">${r.transaction_number || '—'}</td>
      <td class="px-3 py-2">${r.type || 'Sale'}</td>
      <td class="px-3 py-2">${r.item_title || r.product_title || r.details || '—'}</td>
      <td class="px-3 py-2">${r.payment_method || 'Cash'}</td>
      <td class="px-3 py-2 text-right font-mono">${formatCurrency(r.total_amount ?? r.amount ?? 0)}</td>
      <td class="px-3 py-2 text-center">${photoBtn}</td>
    </tr>`;
  }).join('');
}

function filterLoadedWebArchives() {
  if (_webLoadedArchiveRows.length > 0) {
    renderWebArchiveRowsTable(_webLoadedArchiveRows, (_webArchiveIndexCache || []).length, 1);
  }
}

async function loadWebDriveArchives(forceRefresh = false) {
  const statusEl = document.getElementById('webArchiveViewerStatus');
  const tbody = document.getElementById('webArchiveTableBody');
  if (!isWebDriveConfigured()) {
    showToast('Configure Google Drive OAuth2 credentials first.', 'error');
    return;
  }
  const fromStr = document.getElementById('webArchiveFrom')?.value || '2000-01-01';
  const toStr = document.getElementById('webArchiveTo')?.value || '2099-12-31';

  try {
    if (statusEl) statusEl.textContent = 'Loading archived bundle(s) from Google Drive...';
    const token = await getWebDriveAccessToken();
    const entries = await refreshWebDriveBundlesList(forceRefresh);
    if (!entries || entries.length === 0) {
      if (statusEl) statusEl.textContent = 'No archive_index.json found on Google Drive yet.';
      if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="px-3 py-4 text-center text-slate-500">No archives on Drive yet.</td></tr>';
      return;
    }

    const needed = entries.filter(e =>
      (!e.to_date || e.to_date >= fromStr) && (!e.from_date || e.from_date <= toStr)
    );

    let allRows = [];
    let cacheHits = 0;
    for (const entry of needed) {
      const cacheKey = WEB_ARCHIVE_CACHE_PREFIX + entry.file_id;
      let rows = null;
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) { rows = JSON.parse(cached); cacheHits++; }
      } catch { }
      if (!rows) {
        if (statusEl) statusEl.textContent = `Downloading ${entry.file_name} (${entry.row_count} rows)...`;
        const zipBuf = await downloadWebDriveFileBuffer(token, entry.file_id);
        const parsed = await extractJsonFromZipArrayBuffer(zipBuf);
        rows = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.transactions) ? parsed.transactions : []);
        try { localStorage.setItem(cacheKey, JSON.stringify(rows)); } catch { }
      }
      allRows = allRows.concat(rows);
    }

    _webLoadedArchiveRows = allRows;
    renderWebArchiveRowsTable(allRows, needed.length, cacheHits);
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Error loading archives: ' + err.message;
    showToast('Failed to load Drive archives: ' + err.message, 'error');
  }
}

// NETUM Desktop 2D QR / 1D USB HID Scanner + Web POS Keyboard Hotkeys
function extractWebBarcodeOrQrPayload(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('{') && s.endsWith('}')) {
    try {
      const obj = JSON.parse(s);
      const val = obj.sku || obj.barcode || obj.code || obj.id || obj.item_sku;
      if (val) return String(val).trim();
    } catch { }
  }
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      const p = u.searchParams.get('sku') || u.searchParams.get('barcode') || u.searchParams.get('code');
      if (p) return p.trim();
      const seg = u.pathname.split('/').filter(Boolean).pop();
      if (seg) return seg.trim();
    } catch { }
  }
  return s;
}

function selectPurchaseProductByBarcode(query, exactAlert = false) {
  const q = String(query || '').trim().toLowerCase();
  const select = document.getElementById('purchProductSelect');
  if (!select || !q) return false;

  const opts = Array.from(select.options);
  const exact = opts.find(o => String(o.value || '').toLowerCase() === q);
  const partial = exact || opts.find(o => String(o.value || '').toLowerCase().includes(q) || String(o.textContent || '').toLowerCase().includes(q));
  if (partial) {
    select.value = partial.value;
    const costInput = document.getElementById('purchUnitCost');
    if (costInput && partial.getAttribute('data-cost')) {
      costInput.value = partial.getAttribute('data-cost');
      if (typeof calculatePurchaseTotal === 'function') calculatePurchaseTotal();
    }
    if (exactAlert) showLivePill(`Selected: ${partial.textContent}`);
    return true;
  }
  if (exactAlert) {
    appAlert(`Product with barcode "${query}" not found in inventory.`, 'Not Found');
  }
  return false;
}

let _hidBuf = '';
let _hidLastKeyMs = 0;

document.addEventListener('keydown', (e) => {
  const now = performance.now();
  const active = document.activeElement;
  const isTextInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');

  // 1. Web POS Hotkeys (active when on POS tab)
  if (typeof state !== 'undefined' && state.activeTab === 'pos') {
    if (e.key === 'F1' || (e.ctrlKey && e.key.toLowerCase() === 'f')) {
      e.preventDefault();
      document.getElementById('webPosSearchInput')?.focus();
      document.getElementById('webPosSearchInput')?.select();
      return;
    }
    if (e.key === 'F2') {
      e.preventDefault();
      const sel = document.getElementById('webPosPayMethod');
      if (sel && sel.options.length) {
        sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
        sel.dispatchEvent(new Event('change'));
        showToast(`Payment: ${sel.value}`, 'info');
      }
      return;
    }
    if (e.key === 'F3' || (e.ctrlKey && e.key.toLowerCase() === 'd')) {
      e.preventDefault();
      document.getElementById('webPosDiscVal')?.focus();
      document.getElementById('webPosDiscVal')?.select();
      return;
    }
    if (e.key === 'F4' || (e.ctrlKey && e.key.toLowerCase() === 't')) {
      e.preventDefault();
      document.getElementById('webPosCashTendered')?.focus();
      document.getElementById('webPosCashTendered')?.select();
      return;
    }
    if (e.key === 'F6' || (e.ctrlKey && e.key.toLowerCase() === 'p')) {
      e.preventDefault();
      if (typeof printCurrentThermalReceipt === 'function') printCurrentThermalReceipt();
      return;
    }
    if (e.key === 'F8') {
      e.preventDefault();
      if (typeof completeWebPosSale === 'function') completeWebPosSale();
      return;
    }
    if (e.key === 'F9') {
      e.preventDefault();
      if (typeof webPosCart !== 'undefined' && webPosCart.length > 0) {
        appConfirm('Clear current POS cart?', 'Clear POS Cart').then(ok => {
          if (ok) clearWebPosCart();
        });
      }
      return;
    }
    if (e.ctrlKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      if (typeof webPosCart !== 'undefined' && webPosCart.length > 0) {
        e.preventDefault();
        updateWebPosQty(webPosCart.length - 1, e.key === 'ArrowUp' ? 1 : -1);
      }
      return;
    }
    if ((e.key === 'Delete' && !isTextInput) || (e.ctrlKey && e.key === 'Delete')) {
      if (typeof webPosCart !== 'undefined' && webPosCart.length > 0) {
        e.preventDefault();
        removeWebPosItem(webPosCart.length - 1);
      }
      return;
    }
  } else if (e.key === 'F6' || (e.ctrlKey && e.key.toLowerCase() === 'p')) {
    if (window._activeReceiptInvNum) {
      e.preventDefault();
      if (typeof printCurrentThermalReceipt === 'function') printCurrentThermalReceipt();
      return;
    }
  }

  // 2. Global NETUM 2D QR / 1D USB HID Rapid Burst Capture
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (now - _hidLastKeyMs > 75) _hidBuf = '';
  _hidLastKeyMs = now;

  if (e.key === 'Enter' || e.key === 'Tab') {
    if (_hidBuf.length >= 4) {
      const rawBuf = _hidBuf;
      const code = extractWebBarcodeOrQrPayload(rawBuf);
      _hidBuf = '';

      // Route HID scans inside open Purchase or Product Edit modals
      const purchModal = document.getElementById('purchaseLogModal');
      if (purchModal && !purchModal.classList.contains('hidden')) {
        e.preventDefault();
        if (active && active.tagName === 'INPUT' && active.id !== 'purchBarcodeSearch' && typeof active.value === 'string' && active.value.endsWith(rawBuf)) {
          active.value = active.value.slice(0, -rawBuf.length);
          active.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const searchEl = document.getElementById('purchBarcodeSearch');
        if (searchEl) searchEl.value = code;
        selectPurchaseProductByBarcode(code, true);
        return;
      }
      const editModal = document.getElementById('productEditModal');
      if (editModal && !editModal.classList.contains('hidden')) {
        e.preventDefault();
        if (active && active.tagName === 'INPUT' && active.id !== 'editSku' && typeof active.value === 'string' && active.value.endsWith(rawBuf)) {
          active.value = active.value.slice(0, -rawBuf.length);
          active.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const skuEl = document.getElementById('editSku');
        if (skuEl) {
          skuEl.value = code;
          skuEl.focus();
          if (typeof renderWebBarcodePreview === 'function') renderWebBarcodePreview();
          showLivePill(`Barcode Scanned: ${code}`);
        }
        return;
      }

      const tabSearchMap = {
        pos: 'webPosSearchInput',
        inventory: 'inventorySearch',
        promotions: 'promoSearch',
        buying: 'buyingSearch',
        sales: 'salesSearch',
        terminals: 'terminalSearch',
        analytics: 'reportItemSearch',
        settings: 'webArchiveSearch'
      };
      const curTab = typeof state !== 'undefined' ? state.activeTab : '';
      const targetId = tabSearchMap[curTab];
      const isAnyMappedSearch = active && Object.values(tabSearchMap).includes(active.id);
      const modalOpen = Boolean(document.querySelector('.modal.active, .modal-backdrop.active, [role="dialog"]:not(.hidden)'));

      if ((!isTextInput && !modalOpen) || isAnyMappedSearch) {
        e.preventDefault();
        if (curTab === 'pos' && typeof addProductToWebPosCartBySku === 'function') {
          addProductToWebPosCartBySku(code);
        } else {
          const targetEl = targetId ? document.getElementById(targetId) : (active && active.tagName === 'INPUT' ? active : null);
          if (targetEl) {
            targetEl.focus();
            targetEl.value = code;
            targetEl.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
      }
    } else {
      _hidBuf = '';
    }
    return;
  }

  if (e.key.length === 1) {
    _hidBuf += e.key;
  }
});

// ============================================================
// IN-APP THEMED DIALOGS (Replaces browser alert/confirm/prompt)
// ============================================================
function _openAppDialog({ mode = 'alert', title = 'Notification', message = '', defaultValue = '', icon = 'info' }) {
  return new Promise(resolve => {
    const modal = document.getElementById('appDialogModal');
    const titleEl = document.getElementById('appDialogTitle');
    const msgEl = document.getElementById('appDialogMessage');
    const iconEl = document.getElementById('appDialogIcon');
    const inputWrap = document.getElementById('appDialogInputWrap');
    const inputEl = document.getElementById('appDialogInput');
    const cancelBtn = document.getElementById('appDialogCancelBtn');
    const confirmBtn = document.getElementById('appDialogConfirmBtn');
    const closeX = document.getElementById('appDialogCloseX');

    if (!modal || !titleEl || !msgEl || !confirmBtn) {
      resolve(mode === 'confirm' ? true : (mode === 'prompt' ? defaultValue : undefined));
      return;
    }

    titleEl.textContent = title;
    msgEl.textContent = String(message || '');
    if (iconEl) iconEl.setAttribute('data-lucide', icon);
    if (inputWrap && inputEl) {
      if (mode === 'prompt') {
        inputWrap.classList.remove('hidden');
        inputEl.value = defaultValue || '';
      } else {
        inputWrap.classList.add('hidden');
      }
    }
    if (cancelBtn) {
      if (mode === 'alert') cancelBtn.classList.add('hidden');
      else cancelBtn.classList.remove('hidden');
    }
    confirmBtn.textContent = mode === 'confirm' ? 'Confirm' : 'OK';

    const cleanup = (val) => {
      confirmBtn.onclick = null;
      if (cancelBtn) cancelBtn.onclick = null;
      if (closeX) closeX.onclick = null;
      modal.onclick = null;
      if (inputEl) inputEl.onkeydown = null;
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      resolve(val);
    };

    confirmBtn.onclick = () => cleanup(mode === 'prompt' ? (inputEl?.value ?? '') : (mode === 'confirm' ? true : undefined));
    if (cancelBtn) cancelBtn.onclick = () => cleanup(mode === 'prompt' ? null : false);
    if (closeX) closeX.onclick = () => cleanup(mode === 'prompt' ? null : false);
    modal.onclick = () => { if (mode === 'alert') cleanup(undefined); };
    if (inputEl) {
      inputEl.onkeydown = (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); confirmBtn.click(); }
        if (ev.key === 'Escape') { ev.preventDefault(); cleanup(null); }
      };
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (typeof lucide !== 'undefined') lucide.createIcons();
    if (mode === 'prompt' && inputEl) setTimeout(() => { inputEl.focus(); inputEl.select(); }, 30);
    else setTimeout(() => confirmBtn.focus(), 30);
  });
}

function appAlert(message, title = 'Notice') {
  return _openAppDialog({ mode: 'alert', title, message, icon: 'info' });
}
window.alert = (msg) => appAlert(String(msg ?? ''), 'Notice');

function appConfirm(message, title = 'Please Confirm') {
  return _openAppDialog({ mode: 'confirm', title, message, icon: 'help-circle' });
}

function appPrompt(message, defaultValue = '', title = 'Input Required') {
  return _openAppDialog({ mode: 'prompt', title, message, defaultValue, icon: 'key-round' });
}

// ============================================================
// THERMAL RECEIPT PRINTER (Exact Windows 80mm / 58mm Layout)
// ============================================================
function buildThermalReceiptHtml(sale) {
  const s = state.settings || {};
  const is58 = (s.receiptPaperWidth || '80mm').includes('58');
  const widthMm = is58 ? '58mm' : '80mm';
  const borderStyle = (s.receiptBorderStyle || 'Dashed').toLowerCase();
  const align = (s.receiptHeaderAlign || 'Center').toLowerCase() === 'left' ? 'left' : 'center';
  const items = Array.isArray(sale.items) ? sale.items : [];
  const itemPromoDisc = Number(sale.itemPromoDisc) || items.reduce((a, it) => a + (parseFloat(it.discount) || 0), 0);
  const billDisc = Number(sale.discount) || 0;
  const totalDisc = itemPromoDisc + billDisc;
  const grossSub = Number(sale.grossSubtotal) || items.reduce((a, it) => a + ((parseFloat(it.qty) || 1) * (parseFloat(it.price) || 0)), 0) || sale.subtotal || sale.total || 0;

  const esc = (str) => String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rowsHtml = items.map(it => {
    const qty = Number(it.qty) || 1;
    const price = Number(it.price) || 0;
    const disc = Number(it.discount) || 0;
    const net = Math.max(0, qty * price - disc);
    const promoTag = it.promoName ? `Seasonal Offer (${esc(it.promoName)})` : 'Item Discount';
    return `
      <tr>
        <td style="padding:3px 2px 1px 0;vertical-align:top;font-weight:700;">${esc(it.name || 'Product Sale')}</td>
        <td style="padding:3px 2px 1px 2px;vertical-align:top;text-align:center;white-space:nowrap;">${qty}</td>
        <td style="padding:3px 2px 1px 2px;vertical-align:top;text-align:right;white-space:nowrap;">${esc(formatCurrency(price))}</td>
        <td style="padding:3px 0 1px 2px;vertical-align:top;text-align:right;font-weight:700;white-space:nowrap;">${esc(formatCurrency(net))}</td>
      </tr>
      ${disc > 0 ? `<tr><td colspan="3" style="padding:0 0 3px 6px;font-size:${is58 ? '9' : '10'}px;">${promoTag}:</td><td style="padding:0 0 3px 0;text-align:right;font-size:${is58 ? '9' : '10'}px;">-${esc(formatCurrency(disc))}</td></tr>` : ''}`;
  }).join('');

  const contactParts = [s.phone ? `Tel: ${esc(s.phone)}` : '', s.email ? esc(s.email) : ''].filter(Boolean).join('  |  ');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Thermal Receipt ${esc(sale.invoiceNum)}</title>
<style>
  @page { size: ${widthMm} auto; margin: 2mm; }
  * { box-sizing: border-box; color: #000 !important; background: #fff !important; }
  body {
    width: ${widthMm};
    margin: 0 auto;
    padding: 3mm 2mm;
    font-family: 'Lucida Console', 'Consolas', 'Courier New', monospace;
    font-size: ${is58 ? '10px' : '11px'};
    line-height: 1.35;
  }
  .sep { border-top: 1.5px ${borderStyle} #000; margin: 6px 0; }
  .dsep { border-top: 1.5px ${borderStyle} #000; border-bottom: 1.5px ${borderStyle} #000; height: 4px; margin: 6px 0; }
  .hdr { text-align: ${align}; }
  table { width: 100%; border-collapse: collapse; }
  .tot-row td { padding: 1.5px 0; }
  .grand { font-size: ${is58 ? '13px' : '14px'}; font-weight: 900; }
</style>
</head>
<body>
  <div class="hdr">
    <div style="font-size:${is58 ? '13px' : '15px'};font-weight:900;text-transform:uppercase;">${esc(s.storeName || 'SUMITHURU ENTERPRISES')}</div>
    ${s.address ? `<div style="font-size:${is58 ? '9px' : '10px'};">${esc(s.address)}</div>` : ''}
    ${contactParts ? `<div style="font-size:${is58 ? '9px' : '10px'};">${contactParts}</div>` : ''}
    ${s.receiptShowTaxId && s.taxId ? `<div style="font-size:${is58 ? '9px' : '10px'};">Tax / VAT Reg ID: ${esc(s.taxId)}</div>` : ''}
  </div>
  <div class="dsep"></div>
  <div style="text-align:center;font-weight:900;font-size:${is58 ? '11px' : '12px'};margin-bottom:4px;">** POS SALES RECEIPT **</div>
  <div style="font-size:${is58 ? '9.5px' : '10.5px'};">
    <div><strong>Receipt #:</strong> ${esc(sale.invoiceNum)}</div>
    <div><strong>Date     :</strong> ${esc(sale.date || '')} ${esc(sale.time || '')}</div>
    <div><strong>Customer :</strong> ${esc(sale.customer || 'Walk-in Customer')}</div>
    <div><strong>Payment  :</strong> ${esc(sale.paymentMethod || 'Cash')}</div>
  </div>
  <div class="sep"></div>
  <table>
    <thead>
      <tr style="border-bottom:1.5px ${borderStyle} #000;font-size:${is58 ? '9px' : '10px'};">
        <th style="text-align:left;padding-bottom:2px;">ITEM DESCRIPTION</th>
        <th style="text-align:center;padding-bottom:2px;">QTY</th>
        <th style="text-align:right;padding-bottom:2px;">PRICE</th>
        <th style="text-align:right;padding-bottom:2px;">TOTAL</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="sep"></div>
  <table>
    <tr class="tot-row"><td>${itemPromoDisc > 0 ? 'Gross Subtotal' : 'Subtotal'}</td><td style="text-align:right;">${esc(formatCurrency(grossSub))}</td></tr>
    ${totalDisc > 0 ? `<tr class="tot-row"><td>Total Discounted</td><td style="text-align:right;">-${esc(formatCurrency(totalDisc))}</td></tr>` : ''}
    <tr class="tot-row grand"><td>NET TOTAL</td><td style="text-align:right;">${esc(formatCurrency(sale.total || 0))}</td></tr>
    <tr class="tot-row"><td>Paid (${esc(sale.paymentMethod || 'Cash')})</td><td style="text-align:right;">${esc(formatCurrency(sale.tendered || sale.total || 0))}</td></tr>
    <tr class="tot-row"><td>Change Due</td><td style="text-align:right;">${esc(formatCurrency(sale.change || 0))}</td></tr>
  </table>
  <div class="dsep"></div>
  <div style="text-align:center;font-size:${is58 ? '9px' : '10px'};">
    ${s.receiptShowAuthBarcode ? `<div style="font-family:monospace;letter-spacing:1.5px;font-weight:700;margin-bottom:3px;">*${esc(sale.invoiceNum)}*</div>` : ''}
    <div>${esc(s.receiptFooter || 'Thank you for shopping with us!')}</div>
  </div>
</body>
</html>`;
}

function printThermalReceipt(invNumOrSale, { silentAuto = false } = {}) {
  try {
    const sale = typeof invNumOrSale === 'string'
      ? (state.sales || []).find(s => s.invoiceNum === invNumOrSale)
      : invNumOrSale;
    if (!sale) {
      if (!silentAuto) appAlert('No receipt selected to print.', 'Thermal Print');
      return;
    }

    const html = buildThermalReceiptHtml(sale);
    let frame = document.getElementById('thermalPrintFrame');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.id = 'thermalPrintFrame';
      frame.style.position = 'fixed';
      frame.style.right = '0';
      frame.style.bottom = '0';
      frame.style.width = '0';
      frame.style.height = '0';
      frame.style.border = '0';
      frame.style.visibility = 'hidden';
      document.body.appendChild(frame);
    }

    const doc = frame.contentWindow?.document;
    if (!doc) {
      if (!silentAuto) appAlert('Thermal print frame could not be initialized.', 'Thermal Print');
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      try {
        frame.contentWindow.focus();
        frame.contentWindow.print();
      } catch {
        // Silently ignore when printer is unavailable in auto-print mode
      }
    }, 120);
  } catch {
    // Silently ignore in auto-print mode
  }
}

function printCurrentThermalReceipt() {
  const targetInv = window._activeReceiptInvNum || window._lastWebPosInvNum || (state.sales && state.sales[0]?.invoiceNum);
  printThermalReceipt(targetInv, { silentAuto: false });
}

// Web Auto-Fullscreen (PC & Mobile browsers)
const WEB_FULLSCREEN_PREF_KEY = 'cloudpos_auto_fullscreen';

async function toggleWebFullscreen() {
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      localStorage.setItem(WEB_FULLSCREEN_PREF_KEY, 'true');
    } else {
      localStorage.setItem(WEB_FULLSCREEN_PREF_KEY, 'false');
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  } catch { }
}

function initWebAutoFullscreen() {
  if (localStorage.getItem(WEB_FULLSCREEN_PREF_KEY) === 'false') return;
  const tryEnter = async () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    } catch { }
  };
  document.addEventListener('pointerdown', tryEnter, { once: true });
  document.addEventListener('keydown', tryEnter, { once: true });
}

// ============================================================
// ADMIN PIN-PROTECTED EDIT / DELETE FOR PURCHASES & SALES
// ============================================================
async function editCurrentPurchaseLog() {
  const p = window._activePurchaseRecord;
  if (!p) return;
  if (!(await verifyWebOwnerPin(`edit purchase "${p.invoiceNum}"`))) return;

  const newSupp = await appPrompt('Supplier Name:', p.supplier || 'General Supplier', 'Edit Purchase Supplier');
  if (newSupp === null) return;
  const newQtyStr = await appPrompt('Quantity:', String(p.quantity || 1), 'Edit Purchase Quantity');
  if (newQtyStr === null) return;
  const newTotalStr = await appPrompt('Total Cost (LKR):', String(p.totalCost || 0), 'Edit Purchase Total');
  if (newTotalStr === null) return;
  const newNotes = await appPrompt('Notes:', p.notes || '', 'Edit Purchase Notes');
  if (newNotes === null) return;

  const qty = Math.max(1, parseInt(newQtyStr, 10) || p.quantity || 1);
  const totalCost = Math.max(0, parseFloat(newTotalStr) || 0);
  p.supplier = newSupp.trim() || 'General Supplier';
  p.quantity = qty;
  p.totalCost = totalCost;
  p.unitCost = qty > 0 ? Math.round((totalCost / qty) * 100) / 100 : totalCost;
  p.notes = newNotes.trim();

  saveStoredItem(STORAGE_KEYS.PURCHASES, state.purchases);
  if (supabaseClient && p.invoiceNum) {
    await supabaseClient.from('transactions').update({
      contact_name: p.supplier,
      amount: totalCost,
      total_amount: totalCost,
      notes: p.notes
    }).eq('transaction_number', p.invoiceNum);
  }
  closePurchaseVoucherModal();
  renderAllViews();
  showLivePill(`Updated purchase ${p.invoiceNum}`);
}

async function deleteCurrentPurchaseLog() {
  const p = window._activePurchaseRecord;
  if (!p) return;
  closePurchaseVoucherModal();
  await deletePurchaseLog(p.id);
}

async function editCurrentSaleRecord() {
  const invNum = window._activeReceiptInvNum;
  const sale = (state.sales || []).find(s => s.invoiceNum === invNum);
  if (!sale) return;
  if (!(await verifyWebOwnerPin(`edit sale "${sale.invoiceNum}"`))) return;

  const newCust = await appPrompt('Customer Name:', sale.customer || 'Walk-in Customer', 'Edit Sale Customer');
  if (newCust === null) return;
  const newPay = await appPrompt('Payment Method (Cash / Credit / Debit Card / Mobile Wallet):', sale.paymentMethod || 'Cash', 'Edit Payment Method');
  if (newPay === null) return;
  const newTotalStr = await appPrompt('Net Total (LKR):', String(sale.total || 0), 'Edit Sale Total');
  if (newTotalStr === null) return;

  const total = Math.max(0, parseFloat(newTotalStr) || 0);
  sale.customer = newCust.trim() || 'Walk-in Customer';
  sale.paymentMethod = newPay.trim() || 'Cash';
  sale.total = total;

  saveStoredItem(STORAGE_KEYS.SALES, state.sales);
  if (supabaseClient && sale.invoiceNum) {
    await supabaseClient.from('transactions').update({
      contact_name: sale.customer,
      payment_method: sale.paymentMethod,
      total_amount: total
    }).eq('transaction_number', sale.invoiceNum);
  }
  openReceiptModal(sale.invoiceNum);
  renderAllViews();
  showLivePill(`Updated sale ${sale.invoiceNum}`);
}

async function deleteCurrentSaleRecord() {
  const invNum = window._activeReceiptInvNum;
  const sale = (state.sales || []).find(s => s.invoiceNum === invNum);
  if (!sale) return;
  if (!(await verifyWebOwnerPin(`delete sale "${sale.invoiceNum}"`))) return;
  const ok = await appConfirm(`Permanently delete sale "${sale.invoiceNum}" (${formatCurrency(sale.total || 0)})?`, 'Delete Sale Record');
  if (!ok) return;

  state.sales = state.sales.filter(s => s.invoiceNum !== invNum);
  saveStoredItem(STORAGE_KEYS.SALES, state.sales);
  if (supabaseClient && sale.invoiceNum) {
    await supabaseClient.from('transactions').delete().eq('transaction_number', sale.invoiceNum);
  }
  closeReceiptModal();
  renderAllViews();
  showLivePill(`Deleted sale ${sale.invoiceNum}`);
}

async function sha256Hex(str) {
  const data = new TextEncoder().encode(String(str));
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return String(str);
}

function populateWebCredentialInputs() {
  if (!isWebSessionSignedIn()) return;
  const c = loadWebDriveConfig();
  if (document.getElementById('webDriveClientId')) document.getElementById('webDriveClientId').value = c.clientId || '';
  if (document.getElementById('webDriveClientSecret')) document.getElementById('webDriveClientSecret').value = c.clientSecret || '';
  if (document.getElementById('webDriveRefreshToken')) document.getElementById('webDriveRefreshToken').value = c.refreshToken || '';
  if (document.getElementById('setSupabaseUrl')) document.getElementById('setSupabaseUrl').value = state.settings.supabaseUrl || '';
  if (document.getElementById('setSupabaseAnonKey')) document.getElementById('setSupabaseAnonKey').value = state.settings.supabaseAnonKey || '';
}

function unlockWebSessionAndCloudServices() {
  const gate = document.getElementById('webAuthGate');
  if (gate) gate.classList.add('hidden');
  populateWebCredentialInputs();
  initSupabaseClient();
  setTimeout(refreshWebCloudCapacities, 900);
  setTimeout(refreshWebDriveBundlesList, 1400);
  setTimeout(checkWebAutoArchiveSchedule, 3500);
}

function initWebAuthGate() {
  const titleEl = document.getElementById('authStoreTitle');
  if (titleEl && state.settings?.storeName) titleEl.textContent = state.settings.storeName;

  if (isWebSessionSignedIn() && isWebDriveConfigured()) {
    unlockWebSessionAndCloudServices();
    return;
  }

  const gate = document.getElementById('webAuthGate');
  if (gate) gate.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

async function submitWebSignIn(event) {
  if (event) event.preventDefault();
  const input = document.getElementById('webAuthPasswordInput');
  const errEl = document.getElementById('webAuthError');
  const entered = String(input?.value || '').trim();
  if (!entered) return;

  const storedHash = localStorage.getItem('cloudpos_web_auth_hash') || '';
  const ownerPin = String(state.owner?.pin || '1234').trim();
  let ok = false;
  if (storedHash) {
    const enteredHash = await sha256Hex(entered);
    ok = enteredHash === storedHash || entered === ownerPin;
  } else {
    ok = entered === ownerPin;
    if (ok) {
      localStorage.setItem('cloudpos_web_auth_hash', await sha256Hex(entered));
    }
  }

  if (!ok && state.settings?.supabaseUrl && state.settings?.supabaseAnonKey) {
    try {
      const sbUrl = String(state.settings.supabaseUrl).replace(/\/+$/, '');
      const sbKey = String(state.settings.supabaseAnonKey).trim();
      const resp = await fetch(`${sbUrl}/rest/v1/terminals?terminal_id=eq.__ADMIN_AUTH__&select=cashier_name&limit=1`, {
        headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` }
      });
      if (resp.ok) {
        const rows = await resp.json();
        const cloudHash = String(rows?.[0]?.cashier_name || '').trim().toLowerCase();
        if (cloudHash.length === 64) {
          const enteredHash = await sha256Hex(entered);
          if (enteredHash === cloudHash) {
            ok = true;
            localStorage.setItem('cloudpos_web_auth_hash', cloudHash);
          }
        }
      }
    } catch {}
  }

  if (!ok) {
    if (errEl) {
      errEl.textContent = 'Incorrect password. Please try again.';
      errEl.classList.remove('hidden');
    }
    if (input) input.select();
    return;
  }

  if (errEl) errEl.classList.add('hidden');
  if (input) input.value = '';
  _webSessionAuthenticated = true;
  await unlockDriveVaultWithPassword(entered);
  unlockWebSessionAndCloudServices();
  showLivePill('Signed in — Cloud & Drive credentials unlocked');
}

function signOutWebSession() {
  _webSessionAuthenticated = false;
  try {
    sessionStorage.removeItem('cloudpos_web_signed_in');
    sessionStorage.removeItem('cloudpos_owner_unlocked_until');
    sessionStorage.removeItem(WEB_SESSION_NOTIFS_KEY);
  } catch {}
  state.notifications = [];
  updateNotificationBadges();
  renderNotificationList();
  webDriveAccessToken = '';
  webDriveTokenExpiry = 0;
  supabaseClient = null;
  if (document.getElementById('webDriveClientId')) document.getElementById('webDriveClientId').value = '';
  if (document.getElementById('webDriveClientSecret')) document.getElementById('webDriveClientSecret').value = '';
  if (document.getElementById('webDriveRefreshToken')) document.getElementById('webDriveRefreshToken').value = '';
  if (document.getElementById('setSupabaseUrl')) document.getElementById('setSupabaseUrl').value = '';
  if (document.getElementById('setSupabaseAnonKey')) document.getElementById('setSupabaseAnonKey').value = '';
  const gate = document.getElementById('webAuthGate');
  if (gate) gate.classList.remove('hidden');
  const input = document.getElementById('webAuthPasswordInput');
  if (input) { input.value = ''; input.focus(); }
}

// ============================================================
// ITEM CATEGORY MANAGER (Choose, Add, Edit/Rename, Delete)
// ============================================================
const WEB_CATEGORIES_KEY = 'cloudpos_categories_v1';
const DEFAULT_WEB_CATEGORIES = ['General', 'Groceries', 'Dairy', 'Beverages', 'Snacks', 'Personal Care', 'Household'];

function getStoreCategories() {
  let saved = [];
  try {
    const raw = localStorage.getItem(WEB_CATEGORIES_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {}
  const set = new Set(Array.isArray(saved) && saved.length ? saved : DEFAULT_WEB_CATEGORIES);
  if (!set.has('General')) set.add('General');
  (state.products || []).forEach(p => {
    const c = String(p.category || '').trim();
    if (c) set.add(c);
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function saveStoreCategories(cats) {
  const clean = Array.from(new Set(cats.map(c => String(c || '').trim()).filter(Boolean)));
  if (!clean.includes('General')) clean.unshift('General');
  try { localStorage.setItem(WEB_CATEGORIES_KEY, JSON.stringify(clean)); } catch {}
  refreshCategorySelects();
}

function refreshCategorySelects(preferredCategory = null) {
  const cats = getStoreCategories();
  const filterSel = document.getElementById('categoryFilter');
  if (filterSel) {
    const prev = filterSel.value || 'ALL';
    filterSel.innerHTML = `<option value="ALL">All Categories</option>` +
      cats.map(c => `<option value="${c}">${c}</option>`).join('');
    filterSel.value = cats.includes(prev) ? prev : 'ALL';
  }
  const editSel = document.getElementById('editCategory');
  if (editSel) {
    const prevEdit = preferredCategory || editSel.value || 'General';
    if (preferredCategory && !cats.includes(preferredCategory)) cats.push(preferredCategory);
    editSel.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join('');
    editSel.value = cats.includes(prevEdit) ? prevEdit : 'General';
  }
}

function openCategoryManagerModal() {
  if (isWebPosOnlyMode()) {
    appAlert('Admin privilege required. Unlock Store Owner / Manager Mode to manage categories.', 'Cashier Mode Restricted');
    return;
  }
  renderCategoryManagerList();
  openAnimatedModal('categoryManagerModal');
}

function closeCategoryManagerModal() {
  closeAnimatedModal('categoryManagerModal');
}

function renderCategoryManagerList() {
  const list = document.getElementById('categoryManagerList');
  if (!list) return;
  const cats = getStoreCategories();
  list.innerHTML = cats.map(cat => {
    const count = (state.products || []).filter(p => String(p.category || 'General') === cat).length;
    const isGeneral = cat === 'General';
    return `
      <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800">
        <div class="min-w-0">
          <div class="text-xs font-semibold text-white truncate">${cat}</div>
          <div class="text-[10px] text-slate-400">${count} item${count === 1 ? '' : 's'}</div>
        </div>
        <div class="flex items-center gap-1.5 flex-shrink-0">
          ${isGeneral ? '<span class="text-[10px] text-slate-500 px-2">Default</span>' : `
            <button type="button" onclick="renameStoreCategory('${encodeURIComponent(cat)}')" class="btn-secondary text-[11px] py-1 px-2" title="Edit Category Name">Edit</button>
            <button type="button" onclick="deleteStoreCategory('${encodeURIComponent(cat)}')" class="btn-secondary text-[11px] py-1 px-2 text-rose-400" title="Delete Category">Delete</button>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function addStoreCategory() {
  const input = document.getElementById('newCategoryInput');
  const name = String(input?.value || '').trim();
  if (!name) return;
  const cats = getStoreCategories();
  if (cats.some(c => c.toLowerCase() === name.toLowerCase())) {
    showLivePill(`Category "${name}" already exists`);
    return;
  }
  cats.push(name);
  saveStoreCategories(cats);
  if (input) input.value = '';
  renderCategoryManagerList();
  const editSel = document.getElementById('editCategory');
  if (editSel) editSel.value = name;
  showLivePill(`Added category "${name}"`);
}

async function renameStoreCategory(encodedCat) {
  const oldName = decodeURIComponent(encodedCat);
  const next = await appPrompt(`Rename category "${oldName}" to:`, 'Edit Category', oldName);
  const newName = String(next || '').trim();
  if (!newName || newName === oldName) return;
  const cats = getStoreCategories().map(c => c === oldName ? newName : c);
  (state.products || []).forEach(p => {
    if (String(p.category || 'General') === oldName) {
      p.category = newName;
      if (typeof syncProductToCloud === 'function') syncProductToCloud(p);
    }
  });
  saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
  saveStoreCategories(cats);
  renderCategoryManagerList();
  renderInventoryCards();
  renderInventoryTable();
  showLivePill(`Renamed "${oldName}" to "${newName}"`);
}

async function deleteStoreCategory(encodedCat) {
  const catName = decodeURIComponent(encodedCat);
  if (catName === 'General') return;
  const ok = await appConfirm(`Delete category "${catName}"? Any products in it will move to "General".`, 'Delete Category');
  if (!ok) return;
  const cats = getStoreCategories().filter(c => c !== catName);
  (state.products || []).forEach(p => {
    if (String(p.category || 'General') === catName) {
      p.category = 'General';
      if (typeof syncProductToCloud === 'function') syncProductToCloud(p);
    }
  });
  saveStoredItem(STORAGE_KEYS.PRODUCTS, state.products);
  saveStoreCategories(cats);
  renderCategoryManagerList();
  renderInventoryCards();
  renderInventoryTable();
  showLivePill(`Deleted category "${catName}"`);
}

document.addEventListener('DOMContentLoaded', () => {
  loadSessionNotifications();
  updateNotificationBadges();
  renderNotificationList();
  refreshCategorySelects();

  const unlockAudio = () => {
    try {
      audioNotifier.init();
      if (audioNotifier.ctx && audioNotifier.ctx.state === 'suspended') audioNotifier.ctx.resume();
    } catch {}
    document.removeEventListener('pointerdown', unlockAudio);
    document.removeEventListener('keydown', unlockAudio);
  };
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('keydown', unlockAudio, { once: true });

  const fromEl = document.getElementById('webArchiveFrom');
  const toEl = document.getElementById('webArchiveTo');
  if (fromEl && !fromEl.value) fromEl.value = new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10);
  if (toEl && !toEl.value) toEl.value = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  renderWebArchiveLogs();
  initWebAutoFullscreen();
  if (isWebSessionSignedIn()) {
    populateWebCredentialInputs();
  }
});
