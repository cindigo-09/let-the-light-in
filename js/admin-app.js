/* ==========================================================================
   LetTheLightIn — Standalone Admin Portal Entry Point (admin.html)
   Backed by Supabase Auth + Postgres RLS (`public.is_admin()`).
   Non-admin accounts are denied both in UI and at the database level.
   ========================================================================== */

import {
  state, subscribe, saveState, applyAppearanceSettings, exportInventoryCsv,
  formatMoney, getCategoryName
} from "./store.js";
import {
  supabase, fetchPublicCatalog, fetchCurrentProfile, fetchAdminData
} from "./supabase-client.js";
import {
  esc, renderThemeLampToggle, buildConfirmModal, buildProductEditorModal,
  buildQuickViewModal, buildCompareModesModal
} from "./components.js";
import { renderAdminView } from "./views.js";

const ui = {
  adminTab: "inventory",
  adminSearch: "",
  adminCategory: "all",
  adminStock: "all"
};

let adminUser = null;
let authChecked = false;
let accessDeniedEmail = "";
let lastFocusedEl = null;
let openMenuEl = null;
let openMenuTrigger = null;

function closeRowMenu() {
  if (openMenuEl) { openMenuEl.remove(); openMenuEl = null; }
  if (openMenuTrigger) { openMenuTrigger.setAttribute("aria-expanded", "false"); openMenuTrigger = null; }
}

function openRowMenu(triggerBtn, menuType, id) {
  if (openMenuTrigger === triggerBtn) { closeRowMenu(); return; }
  closeRowMenu();

  let itemsHtml = "";
  if (menuType === "product") {
    const p = state.products.find(x => x.id === id);
    if (!p) return;
    itemsHtml = `
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-compare-product" data-id="${esc(p.id)}">Compare 4 light modes</button>
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-copy-text" data-copy="${esc(p.sku)}">Copy SKU (${esc(p.sku)})</button>
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-quick-status" data-id="${esc(p.id)}" data-status="Active">Mark Active</button>
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-quick-status" data-id="${esc(p.id)}" data-status="Draft">Mark Draft</button>
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-quick-status" data-id="${esc(p.id)}" data-status="Archived">Mark Archived</button>
      <div class="row-menu-sep" role="separator"></div>
      <button type="button" class="row-menu-item danger" role="menuitem" data-action="delete-product-confirm" data-id="${esc(p.id)}">Delete product</button>
    `;
  } else if (menuType === "category") {
    const c = state.categories.find(x => x.id === id);
    if (!c) return;
    itemsHtml = `
      <a class="row-menu-item" role="menuitem" href="index.html#/products?type=${encodeURIComponent(c.slug)}" target="_blank" rel="noopener">Open in storefront</a>
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-copy-text" data-copy="${esc(c.slug)}">Copy slug</button>
      <div class="row-menu-sep" role="separator"></div>
      <button type="button" class="row-menu-item danger" role="menuitem" data-action="admin-delete-category-confirm" data-id="${esc(c.id)}">Delete category</button>
    `;
  } else if (menuType === "order") {
    const o = state.orders.find(x => x.id === id);
    if (!o) return;
    itemsHtml = `
      <button type="button" class="row-menu-item" role="menuitem" data-action="admin-copy-text" data-copy="${esc(o.id)}">Copy Order ID</button>
      <div class="row-menu-sep" role="separator"></div>
      ${["Pending", "Processing", "Shipped", "Delivered", "Cancelled"].map(st =>
        `<button type="button" class="row-menu-item" role="menuitem" data-action="admin-quick-order-status" data-id="${esc(o.id)}" data-status="${st}">Mark ${st}</button>`
      ).join("")}
    `;
  }

  const menu = document.createElement("div");
  menu.className = "row-menu";
  menu.setAttribute("role", "menu");
  menu.innerHTML = itemsHtml;
  document.body.appendChild(menu);

  const r = triggerBtn.getBoundingClientRect();
  const mw = menu.offsetWidth || 190;
  const mh = menu.offsetHeight || 180;
  let left = r.right - mw;
  if (left < 8) left = 8;
  let top = r.bottom + 6;
  if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  triggerBtn.setAttribute("aria-expanded", "true");
  openMenuEl = menu;
  openMenuTrigger = triggerBtn;
}

function buildOrderDetailModal(orderId) {
  const o = state.orders.find(x => x.id === orderId);
  if (!o) return "";
  return `
    <div class="modal-dialog" role="dialog" aria-modal="true" tabindex="-1">
      <div class="modal-header">
        <h2>Order ${esc(o.id)}</h2>
        <button type="button" class="icon-btn" data-action="close-modal">Close</button>
      </div>
      <div class="modal-body stack-3">
        <div class="table-wrap">
          <table class="data-table">
            <tbody>
              <tr><th>Customer</th><td>${esc(o.customer)}</td></tr>
              <tr><th>Date</th><td>${esc(o.date)}</td></tr>
              <tr><th>Items</th><td class="tabular">${o.items}</td></tr>
              <tr><th>Total</th><td class="tabular"><strong>${formatMoney(o.total)}</strong></td></tr>
              <tr><th>Status</th><td><span class="status-cell status-info">${esc(o.status)}</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" data-action="close-modal">Close</button>
        <button type="button" class="btn btn-primary" data-action="admin-edit-order" data-id="${esc(o.id)}">Edit status</button>
      </div>
    </div>
  `;
}

function buildOrderEditModal(orderId) {
  const o = state.orders.find(x => x.id === orderId);
  if (!o) return "";
  return `
    <div class="modal-dialog" role="dialog" aria-modal="true" tabindex="-1">
      <div class="modal-header">
        <h2>Edit Order ${esc(o.id)}</h2>
        <button type="button" class="icon-btn" data-action="close-modal">Close</button>
      </div>
      <div class="modal-body">
        <form id="admin-order-edit-form" class="stack-3">
          <input type="hidden" id="aoe-id" value="${esc(o.id)}">
          <div class="form-field">
            <label for="aoe-status">Order status</label>
            <select id="aoe-status">
              ${["Pending", "Processing", "Shipped", "Delivered", "Cancelled"].map(st => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" data-action="close-modal">Cancel</button>
        <button type="submit" form="admin-order-edit-form" class="btn btn-primary">Save status</button>
      </div>
    </div>
  `;
}

function buildCategoryEditModal(catId) {
  const c = state.categories.find(x => x.id === catId);
  if (!c) return "";
  return `
    <div class="modal-dialog" role="dialog" aria-modal="true" tabindex="-1">
      <div class="modal-header">
        <h2>Edit Category</h2>
        <button type="button" class="icon-btn" data-action="close-modal">Close</button>
      </div>
      <div class="modal-body">
        <form id="admin-cat-edit-form" class="stack-3">
          <input type="hidden" id="ace-id" value="${esc(c.id)}">
          <div class="form-field">
            <label for="ace-name">Category name</label>
            <input id="ace-name" type="text" required value="${esc(c.name)}">
          </div>
          <div class="form-field">
            <label for="ace-desc">Description placeholder</label>
            <textarea id="ace-desc">${esc(c.placeholderDesc)}</textarea>
          </div>
        </form>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" data-action="close-modal">Cancel</button>
        <button type="submit" form="admin-cat-edit-form" class="btn btn-primary">Save category</button>
      </div>
    </div>
  `;
}

function showToast(msg, isError = false) {
  const region = document.getElementById("toast-region");
  if (!region) return;
  const el = document.createElement("div");
  el.className = `toast ${isError ? "error" : ""}`;
  el.textContent = msg;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function openModal(html) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  if (root.hidden) lastFocusedEl = document.activeElement;
  root.className = "modal-backdrop";
  root.innerHTML = html;
  root.hidden = false;
  document.body.style.overflow = "hidden";
  root.querySelector(".modal-dialog")?.focus();
}

function closeModal() {
  const root = document.getElementById("modal-root");
  if (!root || root.hidden) return;
  root.hidden = true;
  root.innerHTML = "";
  document.body.style.overflow = "";
  if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
    lastFocusedEl.focus();
    lastFocusedEl = null;
  }
}

async function logAdminAction(action) {
  if (!adminUser) return;
  await supabase.from("activity_logs").insert({
    actor_id: adminUser.id,
    actor_name: adminUser.full_name || adminUser.email || "Admin",
    action
  });
}

async function refreshAllAdminData() {
  try {
    const catData = await fetchPublicCatalog();
    if (catData.categories.length) state.categories = catData.categories;
    if (catData.products.length) state.products = catData.products;
    if (catData.storefront) {
      state.storefront.announcementEnabled = !!catData.storefront.announcement_enabled;
      state.storefront.announcementText = catData.storefront.announcement_text || state.storefront.announcementText;
      state.settings.previewRealAssets = !!catData.storefront.preview_real_assets;
      state.settings.showWireframeLabels = !!catData.storefront.show_wireframe_labels;
    }
    if (adminUser) {
      const adm = await fetchAdminData();
      state.orders = adm.orders;
      state.activityLog = adm.logs;
    }
    saveState(true);
  } catch (err) {
    console.error("Supabase admin refresh error:", err);
    showToast(err?.message || "Failed to refresh Supabase data.", true);
  }
}

async function restoreAdminSession() {
  try {
    const res = await fetchCurrentProfile();
    if (res?.profile?.role === "admin") {
      adminUser = res.profile;
      accessDeniedEmail = "";
      state.user.loggedIn = true;
      state.user.role = "admin";
      state.user.fullName = res.profile.full_name || res.profile.email;
      state.user.displayName = res.profile.display_name || "Admin";
      state.user.email = res.profile.email;
    } else if (res?.session?.user) {
      adminUser = null;
      accessDeniedEmail = res.session.user.email || "signed-in account";
    } else {
      adminUser = null;
      accessDeniedEmail = "";
    }
  } catch (err) {
    console.error("Admin session check failed:", err);
  }
  authChecked = true;
  await refreshAllAdminData();
  render();
}

function renderAdminLogin() {
  const deniedBox = accessDeniedEmail ? `
    <div class="wf-box" style="border-color:var(--status-bad-fg); background:var(--status-bad-bg); color:var(--status-bad-fg); padding:0.75rem 1rem; font-size:var(--text-sm);">
      <strong>Access denied:</strong> <code>${accessDeniedEmail}</code> does not have <code>role = 'admin'</code> in <code>public.profiles</code>. Sign out or promote this account in Supabase SQL Editor.
      <div style="margin-top:0.5rem;">
        <button type="button" class="btn btn-sm" data-action="admin-logout">Sign out</button>
      </div>
    </div>
  ` : "";

  return `
    <div class="auth-wrap" style="max-width:520px;">
      <section class="wf-box stack-4" aria-labelledby="adm-login-title">
        <div class="stack-2">
          <h1 id="adm-login-title" class="section-title">Admin Portal Sign-In</h1>
          <p class="text-sm muted" style="margin:0;">Authenticated via <strong>Supabase Auth</strong> and locked by Postgres RLS (<code>public.is_admin()</code>). Only accounts with <code>role = 'admin'</code> can enter or edit inventory.</p>
        </div>
        ${deniedBox}
        <form id="admin-login-form" class="stack-3">
          <div class="form-field">
            <label for="adm-email">Admin email</label>
            <input id="adm-email" type="email" required placeholder="admin@yourdomain.com" autocomplete="email">
          </div>
          <div class="form-field">
            <label for="adm-pass">Password</label>
            <input id="adm-pass" type="password" required placeholder="••••••••" autocomplete="current-password">
          </div>
          <button type="submit" class="btn btn-primary btn-block">Sign in to Admin Portal</button>
        </form>
        <div class="wf-box" style="padding:0.75rem 1rem; font-size:0.78rem;">
          <strong>First-time setup:</strong> Register an account on <a href="index.html#/register" style="color:var(--accent); font-weight:600;">Customer Storefront</a>, then run in Supabase SQL Editor:
          <pre style="margin:0.45rem 0 0; padding:0.5rem; background:var(--bg-page); border-radius:4px; overflow-x:auto; border:1px solid var(--border-default);">update public.profiles set role = 'admin' where email = 'you@example.com';</pre>
        </div>
        <p class="text-sm muted" style="margin:0; text-align:center;">
          <a href="index.html" style="color:var(--accent); font-weight:600;">Open Customer Storefront</a>
        </p>
      </section>
    </div>
  `;
}

function render() {
  applyAppearanceSettings();
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const header = document.getElementById("admin-header-actions");
  if (header) {
    header.innerHTML = `
      ${adminUser ? `
        <button type="button" class="btn btn-sm ${!state.settings.previewRealAssets ? "btn-primary" : ""}" data-action="admin-toggle-wireframe" title="Switch between labeled wireframe boxes and real product images">
          ${state.settings.previewRealAssets ? "Mode: Real Images" : "Mode: Wireframe Boxes"}
        </button>
        <button type="button" class="btn btn-sm" data-action="admin-toggle-labels" aria-pressed="${state.settings.showWireframeLabels}" title="Show or hide wireframe SKU & slot labels">
          ${state.settings.showWireframeLabels ? "Labels: ON" : "Labels: OFF"}
        </button>
      ` : ""}
      ${renderThemeLampToggle(isDark)}
      <a href="index.html" target="_blank" rel="noopener" class="btn btn-sm">Open Storefront</a>
      ${adminUser ? `<button type="button" class="btn btn-danger btn-sm" data-action="admin-logout">Admin Logout</button>` : ""}
    `;
  }
  const main = document.getElementById("admin-main");
  if (!main) return;
  if (!authChecked) {
    main.innerHTML = `<div class="wf-placeholder" style="min-height:180px;"><strong>Connecting to Supabase...</strong></div>`;
    return;
  }
  main.innerHTML = adminUser ? renderAdminView(ui) : renderAdminLogin();
}

async function updateStorefrontFlag(patch, msg) {
  const { error } = await supabase.from("storefront_settings").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", 1);
  if (error) { showToast(error.message, true); return; }
  await refreshAllAdminData();
  showToast(msg);
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeRowMenu(); closeModal(); }
});

document.addEventListener("scroll", () => closeRowMenu(), true);

document.getElementById("modal-root")?.addEventListener("click", e => {
  if (e.target.id === "modal-root") closeModal();
});

document.addEventListener("click", async e => {
  if (openMenuEl && !e.target.closest(".row-menu") && !e.target.closest('[data-action="admin-row-menu"]')) {
    closeRowMenu();
  }
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const action = el.dataset.action;

  if (action !== "admin-row-menu") closeRowMenu();

  switch (action) {
    case "close-modal": closeModal(); break;
    case "admin-row-menu":
      e.stopPropagation();
      openRowMenu(el, el.dataset.menuType, el.dataset.id);
      break;
    case "admin-view-product":
      openModal(buildQuickViewModal(el.dataset.id));
      break;
    case "open-quick-view":
      openModal(buildQuickViewModal(el.dataset.id));
      break;
    case "open-compare":
    case "admin-compare-product":
      openModal(buildCompareModesModal(el.dataset.id));
      break;
    case "admin-copy-text":
      navigator.clipboard?.writeText(el.dataset.copy || "").catch(() => {});
      showToast(`Copied: ${el.dataset.copy}`);
      break;
    case "admin-quick-status": {
      const p = state.products.find(x => x.id === el.dataset.id);
      if (!p) break;
      const { error } = await supabase.from("products").update({ status: el.dataset.status, updated_at: new Date().toISOString() }).eq("id", p.id);
      if (error) { showToast(error.message, true); break; }
      await logAdminAction(`Status for ${p.sku} changed to ${el.dataset.status}`);
      await refreshAllAdminData();
      showToast(`${p.sku} marked ${el.dataset.status}.`);
      break;
    }
    case "admin-view-category":
      ui.adminCategory = el.dataset.id;
      ui.adminTab = "inventory";
      render();
      break;
    case "admin-edit-category":
      openModal(buildCategoryEditModal(el.dataset.id));
      break;
    case "admin-delete-category-confirm": {
      const c = state.categories.find(x => x.id === el.dataset.id);
      if (!c) break;
      openModal(buildConfirmModal({
        title: `Delete "${c.name}"?`,
        message: "Categories that still have products cannot be removed until products are moved or deleted.",
        confirmLabel: "Delete category",
        danger: true,
        confirmAction: "confirm-delete-category",
        payload: c.id
      }));
      break;
    }
    case "confirm-delete-category": {
      const { error } = await supabase.from("categories").delete().eq("id", el.dataset.payload);
      if (error) { showToast(error.message, true); break; }
      await logAdminAction(`Deleted category ${el.dataset.payload}`);
      closeModal();
      await refreshAllAdminData();
      showToast("Category deleted.");
      break;
    }
    case "admin-view-order":
      openModal(buildOrderDetailModal(el.dataset.id));
      break;
    case "admin-edit-order":
      openModal(buildOrderEditModal(el.dataset.id));
      break;
    case "admin-quick-order-status": {
      const { error } = await supabase.from("orders").update({ status: el.dataset.status }).eq("id", el.dataset.id);
      if (error) { showToast(error.message, true); break; }
      await logAdminAction(`Order ${el.dataset.id} status set to ${el.dataset.status}`);
      await refreshAllAdminData();
      showToast(`Order ${el.dataset.id} marked ${el.dataset.status}.`);
      break;
    }
    case "toggle-theme": {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      state.settings.theme = next;
      try { localStorage.setItem("letthelightin_template_state_v2_ph", JSON.stringify(state)); } catch {}
      applyAppearanceSettings();
      document.querySelectorAll(".lamp-theme-toggle").forEach(btn => {
        btn.setAttribute("data-theme-state", next);
        btn.setAttribute("aria-checked", String(next === "dark"));
        btn.setAttribute("aria-label", `Toggle dark mode (${next === "dark" ? "Dark / Lamp on" : "Light / Lamp off"})`);
      });
      break;
    }
    case "admin-toggle-wireframe": {
      const next = !state.settings.previewRealAssets;
      await logAdminAction(`Switched preview mode to ${next ? "Real Images" : "Wireframe Boxes"}`);
      await updateStorefrontFlag({ preview_real_assets: next }, next ? "Switched storefront to Real Images." : "Switched storefront to Wireframe Boxes.");
      break;
    }
    case "admin-toggle-labels": {
      const next = !state.settings.showWireframeLabels;
      await updateStorefrontFlag({ show_wireframe_labels: next }, next ? "Wireframe labels shown." : "Wireframe labels hidden.");
      break;
    }
    case "admin-logout":
      await supabase.auth.signOut();
      adminUser = null;
      accessDeniedEmail = "";
      showToast("Signed out of Admin Portal.");
      render();
      break;
    case "set-admin-tab": ui.adminTab = el.dataset.tab; render(); break;
    case "export-csv": exportInventoryCsv(); showToast("Exported inventory CSV."); break;
    case "open-product-editor": openModal(buildProductEditorModal(el.dataset.id || null)); break;
    case "admin-stock-step": {
      const p = state.products.find(x => x.id === el.dataset.id);
      if (!p) break;
      const nextStock = Math.max(0, p.stock + Number(el.dataset.delta));
      const { error } = await supabase.from("products").update({ stock: nextStock, updated_at: new Date().toISOString() }).eq("id", p.id);
      if (error) { showToast(error.message, true); break; }
      await logAdminAction(`Stock for ${p.sku} changed to ${nextStock}`);
      await refreshAllAdminData();
      break;
    }
    case "delete-product-confirm": {
      const p = state.products.find(x => x.id === el.dataset.id);
      if (!p) break;
      openModal(buildConfirmModal({
        title: `Delete ${p.sku}?`,
        message: `Permanently delete "${p.name}" from Supabase?`,
        confirmLabel: "Delete product",
        danger: true,
        confirmAction: "confirm-delete-product",
        payload: p.id
      }));
      break;
    }
    case "confirm-delete-product": {
      const id = el.dataset.payload;
      const p = state.products.find(x => x.id === id);
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) { showToast(error.message, true); break; }
      if (p) await logAdminAction(`Deleted product ${p.sku} (${p.name})`);
      closeModal();
      await refreshAllAdminData();
      showToast(`Deleted ${p?.sku || id}.`);
      break;
    }
    case "save-storefront": {
      const enabled = !!document.getElementById("sf-enable")?.checked;
      const text = document.getElementById("sf-text")?.value.trim() || "[Announcement Placeholder]";
      await logAdminAction("Updated storefront announcement banner");
      await updateStorefrontFlag({ announcement_enabled: enabled, announcement_text: text }, "Announcement banner updated in Supabase.");
      break;
    }
  }
});

document.addEventListener("change", async e => {
  const t = e.target;
  if (t.dataset.adminToggle === "previewRealAssets") {
    await updateStorefrontFlag({ preview_real_assets: !!t.checked }, "Preview mode saved in Supabase.");
    return;
  }
  if (t.dataset.adminToggle === "showWireframeLabels") {
    await updateStorefrontFlag({ show_wireframe_labels: !!t.checked }, "Wireframe labels saved in Supabase.");
    return;
  }
  const action = t.dataset.action;
  if (action === "admin-cat-filter") { ui.adminCategory = t.value; render(); }
  else if (action === "admin-stock-filter") { ui.adminStock = t.value; render(); }
  else if (action === "admin-stock-input") {
    const p = state.products.find(x => x.id === t.dataset.id);
    if (!p) return;
    const val = Math.max(0, Math.floor(Number(t.value) || 0));
    const { error } = await supabase.from("products").update({ stock: val, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Stock for ${p.sku} set to ${val}`);
    await refreshAllAdminData();
    showToast(`Updated ${p.sku} stock to ${val}.`);
  } else if (action === "admin-price-input") {
    const p = state.products.find(x => x.id === t.dataset.id);
    if (!p) return;
    const val = Math.max(0, Number(t.value) || 0);
    const { error } = await supabase.from("products").update({ price: val, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Price for ${p.sku} set to ₱${val.toFixed(2)}`);
    await refreshAllAdminData();
    showToast(`Updated ${p.sku} price.`);
  } else if (action === "admin-status-change") {
    const p = state.products.find(x => x.id === t.dataset.id);
    if (!p) return;
    const { error } = await supabase.from("products").update({ status: t.value, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Status for ${p.sku} changed to ${t.value}`);
    await refreshAllAdminData();
  } else if (action === "admin-order-status") {
    const { error } = await supabase.from("orders").update({ status: t.value }).eq("id", t.dataset.id);
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Order ${t.dataset.id} status set to ${t.value}`);
    await refreshAllAdminData();
    showToast(`Order ${t.dataset.id} marked ${t.value}.`);
  }
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset.action === "admin-search-input") {
    ui.adminSearch = t.value;
    const pos = t.selectionStart;
    render();
    const restored = document.getElementById("adm-search");
    if (restored) {
      restored.focus();
      restored.setSelectionRange(pos, pos);
    }
  }
});

document.addEventListener("submit", async e => {
  const form = e.target;
  if (form.id === "admin-login-form") {
    e.preventDefault();
    const email = document.getElementById("adm-email")?.value.trim() || "";
    const password = document.getElementById("adm-pass")?.value || "";
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { showToast(error.message, true); return; }
    await restoreAdminSession();
    if (adminUser) showToast("Signed in to Admin Portal.");
  } else if (form.id === "admin-order-edit-form") {
    e.preventDefault();
    const id = document.getElementById("aoe-id").value;
    const status = document.getElementById("aoe-status").value;
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Order ${id} status set to ${status}`);
    closeModal();
    await refreshAllAdminData();
    showToast(`Order ${id} marked ${status}.`);
  } else if (form.id === "admin-cat-edit-form") {
    e.preventDefault();
    const id = document.getElementById("ace-id").value;
    const name = document.getElementById("ace-name").value.trim();
    const placeholder_desc = document.getElementById("ace-desc").value.trim();
    const { error } = await supabase.from("categories").update({ name, placeholder_desc }).eq("id", id);
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Updated category "${name}"`);
    closeModal();
    await refreshAllAdminData();
    showToast(`Saved category "${name}".`);
  } else if (form.id === "admin-add-cat-form") {
    e.preventDefault();
    const name = document.getElementById("new-cat-name").value.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const { error } = await supabase.from("categories").insert({
      id: slug, name, slug,
      placeholder_desc: `[Placeholder description for ${name}]`,
      sort_order: state.categories.length + 1
    });
    if (error) { showToast(error.message, true); return; }
    await logAdminAction(`Added category "${name}"`);
    await refreshAllAdminData();
    showToast(`Added category "${name}".`);
  } else if (form.id === "admin-product-form") {
    e.preventDefault();
    const id = document.getElementById("ap-id").value;
    const payload = {
      sku: document.getElementById("ap-sku").value.trim() || `SKU-${Date.now()}`,
      name: document.getElementById("ap-name").value.trim() || "[Untitled Fixture]",
      category_id: document.getElementById("ap-cat").value,
      status: document.getElementById("ap-status").value,
      price: Math.max(0, Number(document.getElementById("ap-price").value) || 0),
      stock: Math.max(0, Math.floor(Number(document.getElementById("ap-stock").value) || 0)),
      low_stock_threshold: Math.max(0, Math.floor(Number(document.getElementById("ap-low").value) || 5)),
      sales: Math.max(0, Math.floor(Number(document.getElementById("ap-sales").value) || 0)),
      finish_placeholder: document.getElementById("ap-finish").value.trim() || "[Finish]",
      wattage_placeholder: document.getElementById("ap-watt").value.trim() || "[00W]",
      description: document.getElementById("ap-desc").value.trim(),
      featured: !!document.getElementById("ap-featured").checked,
      updated_at: new Date().toISOString()
    };
    let error = null;
    if (id) {
      ({ error } = await supabase.from("products").update(payload).eq("id", id));
      if (!error) await logAdminAction(`Updated product ${payload.sku}`);
    } else {
      ({ error } = await supabase.from("products").insert({
        id: `prod-${Date.now()}`,
        trending_score: 70,
        default_mode: "warm",
        dimensions_placeholder: "[00 cm]",
        asset_prefix: "",
        ...payload
      }));
      if (!error) await logAdminAction(`Created new product ${payload.sku}`);
    }
    if (error) { showToast(error.message, true); return; }
    closeModal();
    await refreshAllAdminData();
    showToast(id ? `Saved changes to ${payload.sku}.` : `Created ${payload.sku}.`);
  }
});

subscribe(() => render());
restoreAdminSession();
