/* ==========================================================================
   LetTheLightIn — Router, Event Delegation, Modal Manager & Toast System
   ========================================================================== */

import {
  state, subscribe, saveState, resetTemplateData, logActivity,
  applyAppearanceSettings, getCartTotals, addToCart, updateCartQty,
  removeFromCart, toggleWishlist, setProductMode, placePlaceholderOrder,
  exportUserDataJson, isDemoOrGuest
} from "./store.js";
import {
  supabase, fetchPublicCatalog, fetchCurrentProfile, placeOrderViaSupabase
} from "./supabase-client.js";
import {
  esc, renderMediaBox, renderThemeLampToggle,
  buildAuthRequiredModal,
  buildQuickViewModal, buildCompareModesModal, buildCartDrawerModal,
  buildCheckoutModal, buildOrderConfirmModal, buildSearchModal,
  buildCookiesModal, buildNewsletterModal, buildForgotPasswordModal,
  buildConfirmModal
} from "./components.js";
import {
  renderHomeView, renderProductsView, renderLoginView, renderRegisterView,
  renderAboutView, renderProfileView, renderSettingsView
} from "./views.js";

const ui = {
  popularTab: "top-selling",
  productSort: "sales-desc",
  stockFilter: "all",
  maxPrice: 20000,
  productPage: 1,
  settingsTab: "appearance"
};

let lastFocusedEl = null;
let currentModalName = null;

function parseRoute() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart] = raw.split("?");
  const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
  return { path, params: new URLSearchParams(queryPart || "") };
}

function navigate(hashPath) {
  if (location.hash === `#${hashPath}`) {
    render();
  } else {
    location.hash = hashPath;
  }
}

function showToast(msg, isError = false) {
  const region = document.getElementById("toast-region");
  if (!region) return;
  const el = document.createElement("div");
  el.className = `toast ${isError ? "error" : ""}`;
  el.textContent = msg;
  region.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function openModal(html, { drawer = false, name = "generic" } = {}) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  if (root.hidden) {
    lastFocusedEl = document.activeElement;
  }
  currentModalName = name;
  root.className = `modal-backdrop ${drawer ? "drawer-right" : ""}`;
  root.innerHTML = html;
  root.hidden = false;
  document.body.style.overflow = "hidden";
  const dialog = root.querySelector(".modal-dialog");
  if (dialog) dialog.focus();
}

function closeModal() {
  const root = document.getElementById("modal-root");
  if (!root || root.hidden) return;
  root.hidden = true;
  root.innerHTML = "";
  currentModalName = null;
  document.body.style.overflow = "";
  if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
    lastFocusedEl.focus();
    lastFocusedEl = null;
  }
}

function renderChrome(activePath) {
  // Desktop nav active state
  document.querySelectorAll("#desktop-nav .nav-link").forEach(link => {
    const r = link.getAttribute("data-route");
    link.classList.toggle("active", r === activePath);
    if (r === activePath) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  // Mobile nav drawer links
  const mob = document.getElementById("mobile-nav-links");
  if (mob) {
    const links = [
      ["/", "Home"],
      ["/products", "Products"],
      ["/about", "About"],
      ["/profile", "Profile Edit Details"],
      ["/settings", "Settings"],
      ["/login", "Login"],
      ["/register", "Register"]
    ];
    mob.innerHTML = links.map(([r, label]) =>
      `<a href="#${r}" class="nav-link ${activePath === r ? "active" : ""}" data-action="close-mobile-nav">${label}</a>`
    ).join("");
  }

  // Header actions (Theme toggle, Cart, Account / Login / Logout)
  const actions = document.getElementById("header-actions");
  const totals = getCartTotals();
  if (actions) {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const authBtns = state.user.loggedIn
      ? `<a href="#/profile" class="icon-btn" title="Profile Edit Details">${esc(state.user.displayName)}</a>
         <button type="button" class="icon-btn" data-action="open-logout">Logout</button>`
      : `<a href="#/login" class="icon-btn">Login</a>
         <a href="#/register" class="btn btn-primary btn-sm">Register</a>`;
    actions.innerHTML = `
      ${renderThemeLampToggle(isDark)}
      <button type="button" class="icon-btn" data-action="open-cart" aria-label="Open cart (${totals.count} items)">
        <span>Cart</span>
        <span class="count-tag tabular">${totals.count}</span>
      </button>
      ${authBtns}
    `;
  }

  // Footer lamp theme toggle
  const footerSlot = document.getElementById("footer-theme-toggle-slot");
  if (footerSlot) {
    footerSlot.innerHTML = renderThemeLampToggle(document.documentElement.getAttribute("data-theme") === "dark");
  }

  // Footer shop links
  const fShop = document.getElementById("footer-shop-links");
  if (fShop) {
    fShop.innerHTML = state.categories.slice(0, 8).map(c =>
      `<li><a href="#/products?type=${encodeURIComponent(c.id)}">${esc(c.name)}</a></li>`
    ).join("");
  }
}

function render() {
  applyAppearanceSettings();
  const { path, params } = parseRoute();
  renderChrome(path);

  const main = document.getElementById("app-main");
  if (!main) return;

  // Keep search input synced when on /products?q=...
  const searchInput = document.getElementById("header-search-input");
  if (searchInput && document.activeElement !== searchInput) {
    searchInput.value = path === "/products" ? (params.get("q") || "") : "";
  }

  let html = "";
  switch (path) {
    case "/products": html = renderProductsView(params, ui); break;
    case "/login": html = renderLoginView(); break;
    case "/register": html = renderRegisterView(); break;
    case "/about": html = renderAboutView(); break;
    case "/profile": html = renderProfileView(); break;
    case "/settings": html = renderSettingsView(ui); break;
    case "/admin":
      // Admin is strictly inaccessible from the customer storefront!
      html = `
        <div class="auth-wrap">
          <section class="wf-box stack-4" style="text-align:center;">
            <div class="wf-placeholder" style="min-height:140px;">
              <strong>Access Restricted</strong>
              <span>This page is not available on the customer storefront.</span>
            </div>
            <div class="row-wrap" style="justify-content:center;">
              <a href="#/" class="btn btn-primary">Return to Home</a>
              <a href="#/products" class="btn">Browse Lights</a>
            </div>
          </section>
        </div>
      `;
      break;
    default: html = renderHomeView(ui); break;
  }
  main.innerHTML = html;
}

function handleSearchSubmit(rawQuery) {
  const q = (rawQuery || "").trim();
  if (q) {
    state.searchHistory = [q, ...state.searchHistory.filter(x => x !== q)].slice(0, 6);
    saveState(false);
  }
  ui.productPage = 1;
  closeModal();
  navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
}

function setFieldError(id, msg) {
  const input = document.getElementById(id);
  const err = document.getElementById(`${id}-err`);
  if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
  if (err) {
    err.textContent = msg || "";
    err.hidden = !msg;
  }
}

function transitionMediaBoxMode(mediaEl, product, mode) {
  if (!mediaEl || !product) return;
  const modeInfo = {
    off: "Off (Dark)",
    warm: "Warm / Cozy (2700K)",
    neutral: "Neutral / Work (4000K)",
    bright: "Bright / Lumens (5500K)"
  };
  const labelShort = { off: "OFF", warm: "Warm", neutral: "Neutral", bright: "Bright" };
  mediaEl.setAttribute("data-light-mode", mode);

  if (state.settings.previewRealAssets && product.assetPrefix) {
    const suffix = mode === "off" ? "off" : `on-${mode}`;
    const nextSrc = `${product.assetPrefix}-${suffix}.jpg`;
    const slotTag = mediaEl.querySelector(".wf-slot-tag");
    if (slotTag) slotTag.textContent = `${product.sku} · ${labelShort[mode] || mode}`;

    const existingImgs = Array.from(mediaEl.querySelectorAll("img"));
    const latest = existingImgs[existingImgs.length - 1];
    if (latest && latest.getAttribute("src") === nextSrc) return;

    const nextImg = document.createElement("img");
    nextImg.src = nextSrc;
    nextImg.alt = `${product.name} - ${modeInfo[mode] || mode}`;
    nextImg.className = "fade-enter";
    mediaEl.insertBefore(nextImg, slotTag || null);

    const startFade = () => {
      requestAnimationFrame(() => {
        nextImg.classList.add("fade-in");
      });
      setTimeout(() => {
        existingImgs.forEach(oldImg => oldImg.remove());
        nextImg.classList.remove("fade-enter", "fade-in");
      }, 390);
    };

    if (nextImg.complete) startFade();
    else nextImg.addEventListener("load", startFade, { once: true });
    return;
  }

  const subEl = mediaEl.querySelector(".wf-media-sub");
  if (subEl) subEl.textContent = `${modeInfo[mode] || mode} · 1:1 · 1024×1024`;
}

function applyGlobalModeInPlace(mode) {
  const modes = ["off", "warm", "neutral", "bright"];
  const idx = Math.max(0, modes.indexOf(mode));
  state.settings.globalLightMode = mode;
  state.cardModeState = {};
  try { localStorage.setItem("letthelightin_template_state_v2_ph", JSON.stringify(state)); } catch {}
  document.querySelectorAll(".bulb-toggle").forEach(tg => {
    tg.setAttribute("data-active-mode", mode);
    tg.style.setProperty("--stop", String(idx));
    tg.querySelectorAll(".bulb-stop-hit").forEach(btn => {
      const isActive = btn.dataset.mode === mode;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-checked", String(isActive));
    });
    tg.querySelectorAll(".bulb-label-btn").forEach(lbl => {
      lbl.classList.toggle("active", lbl.dataset.mode === mode);
    });
  });
  document.querySelectorAll(".product-card[data-product-id]").forEach(card => {
    const p = state.products.find(x => x.id === card.dataset.productId);
    const mediaEl = card.querySelector(".wf-media");
    if (p && mediaEl) transitionMediaBoxMode(mediaEl, p, mode);
  });
}

function bindEvents() {
  // Route changes
  window.addEventListener("hashchange", () => {
    render();
    window.scrollTo(0, 0);
    const drawer = document.getElementById("mobile-nav-drawer");
    const btn = document.getElementById("mobile-menu-btn");
    if (drawer && !drawer.hidden) {
      drawer.hidden = true;
      btn?.setAttribute("aria-expanded", "false");
    }
  });

  // Live header search form
  document.getElementById("header-search-form")?.addEventListener("submit", e => {
    e.preventDefault();
    const val = document.getElementById("header-search-input")?.value || "";
    handleSearchSubmit(val);
  });

  // Mobile nav toggle
  document.getElementById("mobile-menu-btn")?.addEventListener("click", () => {
    const drawer = document.getElementById("mobile-nav-drawer");
    const btn = document.getElementById("mobile-menu-btn");
    if (!drawer || !btn) return;
    const opening = drawer.hidden;
    drawer.hidden = !opening;
    btn.setAttribute("aria-expanded", String(opening));
  });

  // Global keyboard shortcuts (Escape closes modal, "/" opens search, arrows step bulb toggle)
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeModal();
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      document.getElementById("header-search-input")?.focus();
    }
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && document.activeElement?.classList.contains("bulb-stop-hit")) {
      e.preventDefault();
      const modes = ["off", "warm", "neutral", "bright"];
      const cur = modes.indexOf(document.activeElement.dataset.mode);
      const nextIdx = (cur + (e.key === "ArrowRight" ? 1 : -1) + modes.length) % modes.length;
      const nextMode = modes[nextIdx];
      applyGlobalModeInPlace(nextMode);
      const tg = document.activeElement.closest(".bulb-toggle");
      tg?.querySelector(`.bulb-stop-hit[data-mode="${nextMode}"]`)?.focus();
    }
  });

  // Close modal when clicking backdrop
  document.getElementById("modal-root")?.addEventListener("click", e => {
    if (e.target.id === "modal-root") closeModal();
  });

  // Click delegation
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;

    switch (action) {
      case "close-modal": closeModal(); break;
      case "close-mobile-nav": {
        const drawer = document.getElementById("mobile-nav-drawer");
        if (drawer) drawer.hidden = true;
        document.getElementById("mobile-menu-btn")?.setAttribute("aria-expanded", "false");
        break;
      }
      case "toggle-theme": {
        const cur = document.documentElement.getAttribute("data-theme");
        const next = cur === "dark" ? "light" : "dark";
        state.settings.theme = next;
        try { localStorage.setItem("letthelightin_template_state_v2_ph", JSON.stringify(state)); } catch {}
        applyAppearanceSettings();
        // Animate every lamp toggle in place so the knob & scene transition smoothly!
        document.querySelectorAll(".lamp-theme-toggle").forEach(btn => {
          btn.setAttribute("data-theme-state", next);
          btn.setAttribute("aria-checked", String(next === "dark"));
          btn.setAttribute("aria-label", `Toggle dark mode (${next === "dark" ? "Dark / Lamp on" : "Light / Lamp off"})`);
          btn.setAttribute("title", `Switch to ${next === "dark" ? "Light" : "Dark"} mode`);
        });
        break;
      }
      case "toggle-real-assets": {
        state.settings.previewRealAssets = !state.settings.previewRealAssets;
        saveState(true);
        showToast(state.settings.previewRealAssets ? "Previewing real images from assets/." : "Showing wireframe template boxes.");
        break;
      }
      case "select-type": {
        const type = el.dataset.type;
        ui.productPage = 1;
        navigate(type === "all" ? "/products" : `/products?type=${encodeURIComponent(type)}`);
        break;
      }
      case "select-type-close": {
        closeModal();
        ui.productPage = 1;
        navigate(`/products?type=${encodeURIComponent(el.dataset.type)}`);
        break;
      }
      case "set-popular-tab": ui.popularTab = el.dataset.tab; render(); break;
      case "set-settings-tab": ui.settingsTab = el.dataset.tab; render(); break;
      case "set-page": ui.productPage = Number(el.dataset.page); render(); window.scrollTo(0, 0); break;
      case "reset-filters":
        ui.productSort = "sales-desc";
        ui.stockFilter = "all";
        ui.maxPrice = 20000;
        ui.productPage = 1;
        navigate("/products");
        break;
      case "set-global-mode":
        applyGlobalModeInPlace(el.dataset.mode);
        break;
      case "set-card-mode": setProductMode(el.dataset.id, el.dataset.mode); break;
      case "set-card-mode-modal": {
        const pid = el.dataset.id;
        const mode = el.dataset.mode;
        state.cardModeState[pid] = mode;
        try { localStorage.setItem("letthelightin_template_state_v2_ph", JSON.stringify(state)); } catch {}
        const p = state.products.find(x => x.id === pid);
        const modalRoot = document.getElementById("modal-root");
        const mediaEl = modalRoot?.querySelector(".wf-media");
        if (p && mediaEl) {
          transitionMediaBoxMode(mediaEl, p, mode);
          modalRoot.querySelectorAll('[data-action="set-card-mode-modal"]').forEach(b => {
            b.classList.toggle("active", b.dataset.mode === mode);
          });
        } else {
          openModal(buildQuickViewModal(pid), { name: "quick-view" });
        }
        break;
      }
      case "add-to-cart": {
        if (isDemoOrGuest()) {
          openModal(buildAuthRequiredModal(el.dataset.id, "add items to your cart"), { name: "auth-required" });
          break;
        }
        const res = addToCart(el.dataset.id, 1);
        showToast(res.msg, !res.ok);
        break;
      }
      case "qv-add-to-cart": {
        if (isDemoOrGuest()) {
          openModal(buildAuthRequiredModal(el.dataset.id, "add items to your cart"), { name: "auth-required" });
          break;
        }
        const qty = Number(document.getElementById("qv-qty")?.value || 1);
        const res = addToCart(el.dataset.id, Math.max(1, qty));
        showToast(res.msg, !res.ok);
        if (res.ok) openModal(buildCartDrawerModal(), { drawer: true, name: "cart" });
        break;
      }
      case "cart-qty":
        updateCartQty(el.dataset.id, el.dataset.mode, Number(el.dataset.delta));
        if (currentModalName === "cart") openModal(buildCartDrawerModal(), { drawer: true, name: "cart" });
        break;
      case "cart-remove":
        removeFromCart(el.dataset.id, el.dataset.mode);
        showToast("Item removed from cart.");
        if (currentModalName === "cart") openModal(buildCartDrawerModal(), { drawer: true, name: "cart" });
        break;
      case "clear-cart-confirm":
        openModal(buildConfirmModal({
          title: "Clear shopping cart?",
          message: "All items in your cart will be removed.",
          confirmLabel: "Clear cart",
          danger: true,
          confirmAction: "confirm-clear-cart"
        }), { name: "confirm" });
        break;
      case "confirm-clear-cart":
        state.cart = [];
        state.promoCode = "";
        saveState(true);
        closeModal();
        showToast("Cart cleared.");
        break;
      case "toggle-wishlist": {
        if (isDemoOrGuest()) {
          openModal(buildAuthRequiredModal(el.dataset.id, "save items to your wishlist"), { name: "auth-required" });
          break;
        }
        const pid = el.dataset.id;
        const saved = toggleWishlist(pid);
        if (state.user.loggedIn) {
          supabase.auth.getUser().then(({ data }) => {
            const uid = data?.user?.id;
            if (!uid) return;
            if (saved) supabase.from("wishlist_items").upsert({ user_id: uid, product_id: pid });
            else supabase.from("wishlist_items").delete().eq("user_id", uid).eq("product_id", pid);
          });
        }
        showToast(saved ? "Saved to wishlist." : "Removed from wishlist.");
        if (currentModalName === "quick-view") openModal(buildQuickViewModal(pid), { name: "quick-view" });
        break;
      }
      case "open-quick-view":
        if (isDemoOrGuest()) {
          openModal(buildAuthRequiredModal(el.dataset.id, "view product details"), { name: "auth-required" });
          break;
        }
        openModal(buildQuickViewModal(el.dataset.id), { name: "quick-view" });
        break;
      case "open-compare":
        if (isDemoOrGuest()) {
          openModal(buildAuthRequiredModal(el.dataset.id, "compare product details"), { name: "auth-required" });
          break;
        }
        openModal(buildCompareModesModal(el.dataset.id), { name: "compare" });
        break;
      case "open-cart": openModal(buildCartDrawerModal(), { drawer: true, name: "cart" }); break;
      case "open-checkout": openModal(buildCheckoutModal(), { name: "checkout" }); break;
      case "open-search-modal": openModal(buildSearchModal(), { name: "search" }); document.getElementById("modal-search-input")?.focus(); break;
      case "run-search-term": handleSearchSubmit(el.dataset.term); break;
      case "open-cookies": openModal(buildCookiesModal(), { name: "cookies" }); break;
      case "cookies-accept":
        state.settings.cookieAnalytics = true;
        state.settings.cookieMarketing = true;
        state.settings.cookieBannerSeen = true;
        saveState(true); closeModal(); showToast("All cookie categories accepted."); break;
      case "cookies-reject":
        state.settings.cookieAnalytics = false;
        state.settings.cookieMarketing = false;
        state.settings.cookieBannerSeen = true;
        saveState(true); closeModal(); showToast("Optional cookies disabled."); break;
      case "cookies-save":
        state.settings.cookieAnalytics = !!document.getElementById("ck-analytics")?.checked;
        state.settings.cookieMarketing = !!document.getElementById("ck-marketing")?.checked;
        state.settings.cookieBannerSeen = true;
        saveState(true); closeModal(); showToast("Cookie preferences saved."); break;
      case "open-newsletter": openModal(buildNewsletterModal(), { name: "newsletter" }); break;
      case "open-forgot": openModal(buildForgotPasswordModal(), { name: "forgot" }); break;
      case "open-logout":
        openModal(buildConfirmModal({
          title: "Log out?",
          message: "You will be signed out of your current template session.",
          confirmLabel: "Log out",
          danger: true,
          confirmAction: "confirm-logout"
        }), { name: "logout" });
        break;
      case "confirm-logout":
        supabase.auth.signOut().catch(() => {});
        state.user.loggedIn = false;
        state.user.isDemo = false;
        state.user.role = "guest";
        saveState(true);
        closeModal();
        showToast("You have been logged out.");
        navigate("/login");
        break;
      case "demo-login": {
        state.user.loggedIn = true;
        state.user.isDemo = true;
        state.user.role = "customer";
        state.user.fullName = "[Demo Customer Name]";
        state.user.displayName = "Demo";
        state.user.email = "customer@example.com";
        saveState(true);
        showToast("Browsing as Demo user.");
        navigate("/");
        break;
      }
      case "set-setting":
        state.settings[el.dataset.key] = el.dataset.val;
        saveState(true);
        showToast("Setting updated.");
        break;
      case "clear-search-history":
        state.searchHistory = [];
        saveState(true);
        showToast("Search history cleared.");
        break;
      case "export-user-data": exportUserDataJson(); showToast("Downloaded account data JSON."); break;
      case "delete-account-confirm":
        openModal(buildConfirmModal({
          title: "Delete account?",
          message: "This template action clears your session and resets local profile details.",
          confirmLabel: "Delete account",
          danger: true,
          confirmAction: "confirm-delete-account"
        }), { name: "del-acct" });
        break;
      case "confirm-delete-account":
        resetTemplateData();
        closeModal();
        showToast("Placeholder account deleted.");
        navigate("/");
        break;
      case "set-default-addr":
        state.user.addresses.forEach(a => { a.isDefault = a.id === el.dataset.id; });
        saveState(true); showToast("Default address updated."); break;
      case "delete-addr":
        state.user.addresses = state.user.addresses.filter(a => a.id !== el.dataset.id);
        saveState(true); showToast("Address removed."); break;
      case "toggle-accordion": {
        const panelId = el.getAttribute("aria-controls");
        const panel = document.getElementById(panelId);
        if (panel) {
          const open = el.getAttribute("aria-expanded") === "true";
          el.setAttribute("aria-expanded", String(!open));
          panel.hidden = open;
          const sign = el.querySelector("span[aria-hidden='true']");
          if (sign) sign.textContent = open ? "+" : "-";
        }
        break;
      }
      case "toast-placeholder":
        showToast(el.dataset.msg || "Placeholder action completed.");
        break;
    }
  });

  // Change / Input delegation
  document.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.settingToggle) {
      state.settings[t.dataset.settingToggle] = !!t.checked;
      saveState(true);
      showToast("Setting saved.");
      return;
    }
    if (t.dataset.settingSelect) {
      state.settings[t.dataset.settingSelect] = t.value;
      saveState(true);
      showToast("Setting saved.");
      return;
    }
    const action = t.dataset.action;
    if (action === "mobile-type-change") {
      ui.productPage = 1;
      navigate(t.value === "all" ? "/products" : `/products?type=${encodeURIComponent(t.value)}`);
    } else if (action === "change-sort") {
      ui.productSort = t.value; ui.productPage = 1; render();
    } else if (action === "change-stock-filter") {
      ui.stockFilter = t.value; ui.productPage = 1; render();
    } else if (action === "change-max-price") {
      ui.maxPrice = Number(t.value); ui.productPage = 1; render();
    }
  });

  // Form submissions
  document.addEventListener("submit", e => {
    const form = e.target;
    if (form.id === "modal-search-form") {
      e.preventDefault();
      handleSearchSubmit(document.getElementById("modal-search-input")?.value || "");
    } else if (form.id === "promo-form") {
      e.preventDefault();
      const code = (document.getElementById("promo-input")?.value || "").trim().toUpperCase();
      state.promoCode = code;
      saveState(false);
      openModal(buildCartDrawerModal(), { drawer: true, name: "cart" });
      showToast(code === "LIGHT10" ? "10% discount applied!" : "Promo code saved (try LIGHT10).", code !== "LIGHT10" && !!code);
    } else if (form.id === "checkout-form") {
      e.preventDefault();
      const name = document.getElementById("co-name")?.value.trim();
      const email = document.getElementById("co-email")?.value.trim() || state.user.email;
      const addr = document.getElementById("co-address")?.value.trim() || "";
      const ship = document.getElementById("co-ship")?.value || state.settings.defaultShipping;
      if (ship) state.settings.defaultShipping = ship;
      const cartSnap = [...state.cart];
      placeOrderViaSupabase({
        name, email, address: addr, shippingMethod: ship,
        promoCode: state.promoCode, cart: cartSnap
      }).then(async order => {
        state.cart = [];
        state.promoCode = "";
        state.orders.unshift(order);
        await syncFromSupabase();
        openModal(buildOrderConfirmModal(order), { name: "order-confirm" });
      }).catch(err => {
        console.error("Order RPC failed, falling back locally:", err);
        showToast(err?.message || "Could not place order in Supabase.", true);
      });
    } else if (form.id === "newsletter-form") {
      e.preventDefault();
      closeModal();
      showToast("Subscribed to placeholder newsletter.");
    } else if (form.id === "forgot-form") {
      e.preventDefault();
      closeModal();
      showToast("Password reset link placeholder sent.");
    } else if (form.id === "contact-form") {
      e.preventDefault();
      form.reset();
      showToast("Message sent (placeholder confirmation).");
    } else if (form.id === "password-form") {
      e.preventDefault();
      form.reset();
      showToast("Password updated (placeholder).");
    } else if (form.id === "login-form") {
      e.preventDefault();
      const email = (document.getElementById("login-email")?.value || "").trim();
      const pass = document.getElementById("login-password")?.value || "";
      let ok = true;
      if (!email || !email.includes("@")) { setFieldError("login-email", "Enter a valid email address."); ok = false; } else setFieldError("login-email", "");
      if (!pass || pass.length < 4) { setFieldError("login-password", "Password is required."); ok = false; } else setFieldError("login-password", "");
      if (!ok) return;
      supabase.auth.signInWithPassword({ email, password: pass }).then(async ({ data, error }) => {
        if (error) {
          setFieldError("login-password", error.message);
          showToast(error.message, true);
          return;
        }
        await syncProfileFromSupabase();
        showToast(`Signed in as ${state.user.displayName}.`);
        navigate("/");
      });
    } else if (form.id === "register-form") {
      e.preventDefault();
      const name = (document.getElementById("reg-name")?.value || "").trim();
      const email = (document.getElementById("reg-email")?.value || "").trim();
      const pass = document.getElementById("reg-pass")?.value || "";
      const pass2 = document.getElementById("reg-pass2")?.value || "";
      const terms = !!document.getElementById("reg-terms")?.checked;
      let ok = true;
      if (!name) { setFieldError("reg-name", "Full name is required."); ok = false; } else setFieldError("reg-name", "");
      if (!email || !email.includes("@")) { setFieldError("reg-email", "Enter a valid email."); ok = false; } else setFieldError("reg-email", "");
      if (pass.length < 6) { setFieldError("reg-pass", "Minimum 6 characters."); ok = false; } else setFieldError("reg-pass", "");
      if (pass2 !== pass) { setFieldError("reg-pass2", "Passwords do not match."); ok = false; } else setFieldError("reg-pass2", "");
      if (!terms) { setFieldError("reg-terms", "Please accept the placeholder terms."); ok = false; } else setFieldError("reg-terms", "");
      if (!ok) return;
      const display = (document.getElementById("reg-display")?.value || "").trim() || name.split(" ")[0];
      const phone = document.getElementById("reg-phone")?.value.trim() || "";
      supabase.auth.signUp({
        email,
        password: pass,
        options: { data: { full_name: name, display_name: display } }
      }).then(async ({ data, error }) => {
        if (error) {
          setFieldError("reg-email", error.message);
          showToast(error.message, true);
          return;
        }
        if (data?.session) {
          await supabase.from("profiles").update({ full_name: name, display_name: display, phone }).eq("id", data.user.id);
          await syncProfileFromSupabase();
          showToast("Account created and signed in.");
          navigate("/profile");
        } else {
          showToast("Account created! Check your email to confirm your address.");
          navigate("/login");
        }
      });
    } else if (form.id === "profile-form") {
      e.preventDefault();
      state.user.fullName = document.getElementById("pf-name").value.trim() || state.user.fullName;
      state.user.displayName = document.getElementById("pf-display").value.trim() || state.user.displayName;
      state.user.email = document.getElementById("pf-email").value.trim() || state.user.email;
      state.user.phone = document.getElementById("pf-phone").value.trim();
      state.user.taxId = document.getElementById("pf-tax").value.trim();
      state.user.bio = document.getElementById("pf-bio").value.trim();
      if (state.user.loggedIn) {
        supabase.auth.getUser().then(({ data }) => {
          const uid = data?.user?.id;
          if (!uid) return;
          supabase.from("profiles").update({
            full_name: state.user.fullName,
            display_name: state.user.displayName,
            phone: state.user.phone,
            tax_id: state.user.taxId,
            bio: state.user.bio
          }).eq("id", uid);
        });
      }
      saveState(true);
      showToast("Profile details saved.");
    } else if (form.id === "add-address-form") {
      e.preventDefault();
      state.user.addresses.push({
        id: `addr-${Date.now()}`,
        label: document.getElementById("ad-label").value.trim(),
        line1: document.getElementById("ad-line").value.trim(),
        city: document.getElementById("ad-city").value.trim(),
        region: "Cebu",
        postal: "6015",
        country: "Philippines",
        isDefault: state.user.addresses.length === 0
      });
      saveState(true);
      showToast("Address added.");
    }
  });
}

async function syncProfileFromSupabase() {
  try {
    const res = await fetchCurrentProfile();
    if (!res) return;
    state.user.loggedIn = true;
    state.user.isDemo = false;
    state.user.role = res.profile.role || "customer";
    state.user.fullName = res.profile.full_name || res.profile.email || state.user.fullName;
    state.user.displayName = res.profile.display_name || res.profile.full_name || "User";
    state.user.email = res.profile.email || state.user.email;
    state.user.phone = res.profile.phone || "";
    state.user.bio = res.profile.bio || "";
    state.user.taxId = res.profile.tax_id || "";
    if (res.addresses.length) state.user.addresses = res.addresses;
    state.wishlist = res.wishlist;
    state.orders = res.orders;
    saveState(true);
  } catch (err) {
    console.warn("Supabase profile sync skipped:", err?.message || err);
  }
}

async function syncFromSupabase() {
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
    saveState(true);
  } catch (err) {
    console.warn("Using local catalog cache (Supabase unreachable):", err?.message || err);
  }
}

// Re-render automatically whenever store changes
subscribe(() => {
  render();
});

bindEvents();
render();
syncFromSupabase();
syncProfileFromSupabase();
