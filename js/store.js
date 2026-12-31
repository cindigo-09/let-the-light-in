/* ==========================================================================
   LetTheLightIn — Client-Side State Store (localStorage persisted)
   Handles Auth, Cart, Wishlist, Profile, Settings, Inventory CRUD, Orders, Logs
   ========================================================================== */

import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_ORDERS, CURRENCY_RATES } from "./data.js";

const STORAGE_KEY = "letthelightin_template_state_v2_ph";

export function defaultState() {
  return {
    user: {
      loggedIn: false,
      isDemo: false,
      role: "guest", // "customer" | "admin"
      fullName: "[Placeholder User Name]",
      displayName: "[Display Name]",
      email: "user@example.com",
      phone: "+63 9XX XXX XXXX",
      bio: "[Optional account note or lighting preference placeholder.]",
      taxId: "",
      addresses: [
        { id: "addr-1", label: "Home", line1: "[Brgy. / Street Name Placeholder]", city: "Lapu-Lapu City", region: "Cebu", postal: "6015", country: "Philippines", isDefault: true },
        { id: "addr-2", label: "Studio", line1: "[Unit / Building Ave Placeholder]", city: "Cebu City", region: "Cebu", postal: "6000", country: "Philippines", isDefault: false }
      ]
    },
    settings: {
      // Appearance
      theme: "light", // "light" | "dark" | "system"
      accent: "amber", // "amber" | "mono"
      textScale: "default", // "small" | "default" | "large"
      density: "comfortable", // "comfortable" | "compact"
      highContrast: false,
      reducedMotion: false,
      previewRealAssets: false, // Defaults OFF so site is pure template boxes!
      showWireframeLabels: true, // Admin wireframe label overlay toggle
      globalLightMode: "warm", // "off" | "warm" | "neutral" | "bright"
      // Regional
      language: "en-ph",
      currency: "PHP",
      timezone: "UTC+08:00",
      units: "metric",
      // Notifications
      notifyOrders: true,
      notifyRestock: true,
      notifyPriceDrop: false,
      notifySms: false,
      notifyDigest: false,
      notifyPromos: false,
      // Privacy & Cookies
      cookieEssential: true,
      cookieAnalytics: false,
      cookieMarketing: false,
      cookieBannerSeen: false,
      personalization: false,
      // Security
      twoFactorEnabled: false,
      loginAlerts: true,
      // Shopping defaults
      defaultShipping: "standard",
      autoApplyCoupon: true,
      saveCartAcrossSessions: true
    },
    storefront: {
      announcementEnabled: true,
      announcementText: "Free nationwide shipping on orders ₱5,000+ · Prices in PHP (VAT incl. at checkout)",
      maintenancePreview: false
    },
    categories: structuredClone(INITIAL_CATEGORIES),
    products: structuredClone(INITIAL_PRODUCTS),
    orders: structuredClone(INITIAL_ORDERS),
    cart: [
      { productId: "prod-pd-01", qty: 1, mode: "warm" }
    ],
    wishlist: ["prod-ch-01", "prod-bl-01"],
    promoCode: "",
    activityLog: [
      { id: "log-1", time: "2026-12-31 09:00", actor: "[System]", action: "Template inventory initialized (12 placeholder SKUs)" }
    ],
    cardModeState: {}, // per-product selected mode preview ("off" | "warm" | "neutral" | "bright")
    searchHistory: []
  };
}

let listeners = new Set();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      user: { ...base.user, ...(parsed.user || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      storefront: { ...base.storefront, ...(parsed.storefront || {}) }
    };
  } catch {
    return defaultState();
  }
}

export let state = loadState();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function saveState(notify = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in template mode
  }
  applyAppearanceSettings();
  if (notify) {
    listeners.forEach(fn => fn(state));
  }
}

export function resetTemplateData() {
  state = defaultState();
  saveState(true);
}

export function logActivity(action) {
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  state.activityLog.unshift({
    id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    time: stamp,
    actor: state.user.loggedIn ? state.user.fullName : "[Template Session]",
    action
  });
  state.activityLog = state.activityLog.slice(0, 60);
}

export function applyAppearanceSettings() {
  const root = document.documentElement;
  const { theme, accent, textScale, density, highContrast, reducedMotion } = state.settings;
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolvedTheme = theme === "system" ? (prefersDark ? "dark" : "light") : theme;
  root.setAttribute("data-theme", resolvedTheme);
  root.setAttribute("data-accent", accent);
  root.setAttribute("data-text-scale", textScale);
  root.setAttribute("data-density", density);
  root.setAttribute("data-contrast", highContrast ? "high" : "normal");
  root.setAttribute("data-reduced-motion", reducedMotion ? "true" : "false");
  root.setAttribute("data-wf-labels", state.settings.showWireframeLabels ? "on" : "off");

  const bar = document.getElementById("announcement-bar");
  if (bar) {
    bar.hidden = !state.storefront.announcementEnabled;
    bar.textContent = state.storefront.announcementText;
  }
}

export function formatMoney(phpAmount) {
  const cfg = CURRENCY_RATES[state.settings.currency] || CURRENCY_RATES.PHP;
  const converted = Number(phpAmount || 0) * cfg.rate;
  const decimals = state.settings.currency === "JPY" ? 0 : 2;
  return `${cfg.symbol}${converted.toLocaleString("en-PH", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

export function getCategoryName(categoryId) {
  const cat = state.categories.find(c => c.id === categoryId);
  return cat ? cat.name : "[Category]";
}

export function getStockStatus(product) {
  if (product.stock <= 0) return { label: "Out of stock", cls: "status-bad", key: "out" };
  if (product.stock <= (product.lowStockThreshold || 5)) return { label: "Low stock", cls: "status-warn", key: "low" };
  return { label: "In stock", cls: "status-ok", key: "in" };
}

export function getProductMode(product) {
  return state.cardModeState[product.id] || state.settings.globalLightMode || product.defaultMode || "warm";
}

export function isDemoOrGuest() {
  return !state.user.loggedIn || !!state.user.isDemo;
}

export function setGlobalLightMode(mode) {
  state.settings.globalLightMode = mode;
  // Clear per-card overrides so all visible cards switch cleanly together
  state.cardModeState = {};
  saveState(true);
}

export function setProductMode(productId, mode) {
  state.cardModeState[productId] = mode;
  saveState(true);
}

export function addToCart(productId, qty = 1, mode = null) {
  const product = state.products.find(p => p.id === productId);
  if (!product) return { ok: false, msg: "Product not found." };
  if (product.stock <= 0) return { ok: false, msg: "This item is currently out of stock." };
  const chosenMode = mode || getProductMode(product);
  const existing = state.cart.find(c => c.productId === productId && c.mode === chosenMode);
  if (existing) {
    existing.qty = Math.min(product.stock, existing.qty + qty);
  } else {
    state.cart.push({ productId, qty: Math.min(product.stock, qty), mode: chosenMode });
  }
  saveState(true);
  return { ok: true, msg: `Added ${product.name} to cart.` };
}

export function updateCartQty(productId, mode, delta) {
  const item = state.cart.find(c => c.productId === productId && c.mode === mode);
  const product = state.products.find(p => p.id === productId);
  if (!item) return;
  const max = product ? Math.max(1, product.stock) : 99;
  item.qty = item.qty + delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(c => !(c.productId === productId && c.mode === mode));
  } else if (item.qty > max) {
    item.qty = max;
  }
  saveState(true);
}

export function removeFromCart(productId, mode) {
  state.cart = state.cart.filter(c => !(c.productId === productId && c.mode === mode));
  saveState(true);
}

export function getCartTotals() {
  const subtotal = state.cart.reduce((sum, item) => {
    const p = state.products.find(pr => pr.id === item.productId);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
  const discount = state.promoCode.trim().toUpperCase() === "LIGHT10" ? subtotal * 0.1 : 0;
  const shipping = subtotal === 0 ? 0 : (state.settings.defaultShipping === "express" ? 350 : (subtotal >= 5000 ? 0 : 150));
  const tax = (subtotal - discount) * 0.12;
  return {
    count: state.cart.reduce((s, i) => s + i.qty, 0),
    subtotal,
    discount,
    shipping,
    tax,
    total: Math.max(0, subtotal - discount + shipping + tax)
  };
}

export function toggleWishlist(productId) {
  if (state.wishlist.includes(productId)) {
    state.wishlist = state.wishlist.filter(id => id !== productId);
    saveState(true);
    return false;
  } else {
    state.wishlist.push(productId);
    saveState(true);
    return true;
  }
}

export function placePlaceholderOrder(customerName) {
  const totals = getCartTotals();
  if (totals.count === 0) return null;
  const orderId = `ORD-${Math.floor(10042 + Math.random() * 8900)}`;
  // Decrement stock & bump sales live
  for (const item of state.cart) {
    const p = state.products.find(pr => pr.id === item.productId);
    if (p) {
      p.stock = Math.max(0, p.stock - item.qty);
      p.sales += item.qty;
    }
  }
  const order = {
    id: orderId,
    customer: customerName || state.user.fullName || "[Guest Customer]",
    date: new Date().toISOString().slice(0, 10),
    items: totals.count,
    total: Number(totals.total.toFixed(2)),
    status: "Pending"
  };
  state.orders.unshift(order);
  state.cart = [];
  state.promoCode = "";
  logActivity(`Placed placeholder order ${orderId} (${totals.count} items)`);
  saveState(true);
  return order;
}

export function exportUserDataJson() {
  const blob = new Blob([JSON.stringify({ user: state.user, settings: state.settings, wishlist: state.wishlist, cart: state.cart }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "letthelightin-account-data.json";
  a.click();
  URL.revokeObjectURL(url);
}

export function exportInventoryCsv() {
  const headers = ["SKU", "Name", "Category", "PricePHP", "Stock", "LowStockThreshold", "Sales", "Status"];
  const rows = state.products.map(p => [
    p.sku,
    `"${String(p.name).replace(/"/g, '""')}"`,
    p.category,
    p.price.toFixed(2),
    p.stock,
    p.lowStockThreshold,
    p.sales,
    p.status
  ].join(","));
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "letthelightin-inventory.csv";
  a.click();
  URL.revokeObjectURL(url);
}
