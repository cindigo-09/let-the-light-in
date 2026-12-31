/* ==========================================================================
   LetTheLightIn — Supabase Client & Live Data Adapter
   Uses the project's modern publishable key (safe for browser with strict RLS).
   ========================================================================== */

import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://qjpaxipxfiwvrbmzzvrr.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hiG2J_PNx14M0r1O83-n-w_O0DEEc8S";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Map DB snake_case product -> UI camelCase product
export function mapProductFromDb(row) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category_id,
    price: Number(row.price),
    stock: Number(row.stock),
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    sales: Number(row.sales ?? 0),
    trendingScore: Number(row.trending_score ?? 0),
    status: row.status,
    featured: !!row.featured,
    modes: ["off", "warm", "neutral", "bright"],
    defaultMode: row.default_mode || "warm",
    finishPlaceholder: row.finish_placeholder || "[Finish Name]",
    wattagePlaceholder: row.wattage_placeholder || "[00W LED]",
    dimensionsPlaceholder: row.dimensions_placeholder || "[00 cm]",
    description: row.description || "",
    assetPrefix: row.asset_prefix || ""
  };
}

export function mapCategoryFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    placeholderDesc: row.placeholder_desc || ""
  };
}

export function mapOrderFromDb(row) {
  return {
    id: row.id,
    customer: row.customer_name,
    date: String(row.created_at || "").slice(0, 10),
    items: Number(row.item_count ?? 0),
    total: Number(row.total ?? 0),
    status: row.status
  };
}

export async function fetchPublicCatalog() {
  const [catsRes, prodsRes, sfRes] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("products").select("*").order("sales", { ascending: false }),
    supabase.from("storefront_settings").select("*").eq("id", 1).maybeSingle()
  ]);
  if (catsRes.error) throw catsRes.error;
  if (prodsRes.error) throw prodsRes.error;
  return {
    categories: (catsRes.data || []).map(mapCategoryFromDb),
    products: (prodsRes.data || []).map(mapProductFromDb),
    storefront: sfRes.data || null
  };
}

export async function fetchCurrentProfile() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;
  const uid = session.user.id;
  const [profRes, addrRes, wishRes, ordRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
    supabase.from("addresses").select("*").eq("user_id", uid).order("created_at", { ascending: true }),
    supabase.from("wishlist_items").select("product_id").eq("user_id", uid),
    supabase.from("orders").select("*").eq("user_id", uid).order("created_at", { ascending: false }).limit(20)
  ]);
  return {
    session,
    profile: profRes.data || { id: uid, email: session.user.email, full_name: session.user.email?.split("@")[0] || "User", display_name: "User", role: "customer" },
    addresses: (addrRes.data || []).map(a => ({
      id: String(a.id), line1: a.line1, label: a.label, city: a.city,
      region: a.region, postal: a.postal, country: a.country, isDefault: !!a.is_default
    })),
    wishlist: (wishRes.data || []).map(w => w.product_id),
    orders: (ordRes.data || []).map(mapOrderFromDb)
  };
}

export async function fetchAdminData() {
  const [ordersRes, logsRes] = await Promise.all([
    supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(60)
  ]);
  if (ordersRes.error) throw ordersRes.error;
  return {
    orders: (ordersRes.data || []).map(mapOrderFromDb),
    logs: (logsRes.data || []).map(l => ({
      id: String(l.id),
      time: String(l.created_at || "").replace("T", " ").slice(0, 16),
      actor: l.actor_name,
      action: l.action
    }))
  };
}

export async function placeOrderViaSupabase({ name, email, address, shippingMethod, promoCode, cart }) {
  const { data, error } = await supabase.rpc("place_order", {
    p_customer_name: name,
    p_customer_email: email,
    p_shipping_address: address,
    p_shipping_method: shippingMethod,
    p_promo_code: promoCode,
    p_items: cart.map(i => ({ productId: i.productId, qty: i.qty, mode: i.mode }))
  });
  if (error) throw error;
  return data;
}
