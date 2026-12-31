/* ==========================================================================
   LetTheLightIn — Page View Renderers
   Covers: Home, Products, Login, Register, About, Profile, Settings, Admin
   ========================================================================== */

import { state, formatMoney, getCategoryName, getStockStatus, getCartTotals } from "./store.js";
import { CURRENCY_RATES } from "./data.js";
import { esc, renderProductCard, renderTypeSidebar, renderMobileTypeBar, renderLightModeButtons, renderThemeLampToggle, renderMediaBox } from "./components.js";

/* 1. HOMEPAGE — Sidebar + Highlight Banner Box + Popular Tab (based on sales) */
export function renderHomeView(ui) {
  const activeTab = ui.popularTab || "top-selling";
  const liveProducts = state.products.filter(p => p.status === "Active");

  let popularList = [...liveProducts];
  if (activeTab === "top-selling") {
    popularList.sort((a, b) => b.sales - a.sales);
  } else if (activeTab === "trending") {
    popularList.sort((a, b) => (b.trendingScore || 0) - (a.trendingScore || 0));
  } else if (activeTab === "low-stock") {
    popularList = popularList.filter(p => p.stock > 0 && p.stock <= Math.max(8, p.lowStockThreshold)).sort((a, b) => b.sales - a.sales);
  } else if (activeTab === "featured") {
    popularList = popularList.filter(p => p.featured).sort((a, b) => b.sales - a.sales);
  }
  const shown = popularList.slice(0, 6);

  const tabs = [
    { id: "top-selling", label: "Top Selling (Sales)" },
    { id: "trending", label: "Trending" },
    { id: "featured", label: "Featured" },
    { id: "low-stock", label: "Low Stock Picks" }
  ].map(t => `
    <button type="button" class="seg-btn" role="tab" aria-selected="${activeTab === t.id}" data-action="set-popular-tab" data-tab="${t.id}">${t.label}</button>
  `).join("");

  const catBoxes = state.categories.map(cat => {
    const count = liveProducts.filter(p => p.category === cat.id).length;
    return `
      <button type="button" class="category-box" data-action="select-type" data-type="${esc(cat.id)}">
        <div class="wf-placeholder" style="height:76px; width:100%;">
          <span>[Box]</span>
        </div>
        <strong class="text-sm">${esc(cat.name)}</strong>
        <span class="text-sm muted tabular">${count} placeholder item${count === 1 ? "" : "s"}</span>
      </button>
    `;
  }).join("");

  const mainContent = `
    <div class="stack-6">
      <section class="wf-box-highlight home-banner">
        <h1 class="page-title">[Headline Placeholder: Lighting Storefront Template]</h1>
        <p>[Short banner summary box showing where seasonal lighting promos, new fixture collections, or room guides appear.]</p>
        <div class="row-wrap" style="margin-top:0.25rem;">
          <a href="#/products" class="btn btn-primary">Browse all lights</a>
          <button type="button" class="btn" data-action="open-search-modal">Quick search</button>
        </div>
      </section>

      <section aria-labelledby="popular-heading">
        <div class="section-header">
          <div>
            <h2 id="popular-heading" class="section-title">Popular Lights</h2>
            <p class="text-sm muted" style="margin:0.2rem 0 0;">Best-selling fixtures ranked by total customer orders.</p>
          </div>
          <div class="segmented" role="tablist" aria-label="Popular product tabs">
            ${tabs}
          </div>
        </div>
        <div class="toolbar">
          <div class="toolbar-group">
            <button type="button" class="btn btn-sm" data-action="toggle-real-assets">${state.settings.previewRealAssets ? "Template boxes" : "Preview real images"}</button>
          </div>
          <div class="toolbar-group toolbar-right">
            <span class="text-sm muted">Light</span>
            ${renderLightModeButtons(state.settings.globalLightMode || "warm", "Light preview mode")}
          </div>
        </div>
        ${shown.length
          ? `<div class="product-grid">${shown.map((p, i) => renderProductCard(p, i)).join("")}</div>`
          : `<div class="wf-placeholder" style="min-height:140px;"><strong>No matching items</strong><span>Try switching to another tab above.</span></div>`
        }
      </section>

      <section aria-labelledby="categories-heading">
        <div class="section-header">
          <h2 id="categories-heading" class="section-title">Shop by Light Type</h2>
          <a href="#/products" class="text-sm" style="font-weight:600; color:var(--accent);">View full grid</a>
        </div>
        <div class="category-grid">${catBoxes}</div>
      </section>
    </div>
  `;

  return `
    ${renderMobileTypeBar("all")}
    <div class="catalog-layout">
      ${renderTypeSidebar("all")}
      <div>${mainContent}</div>
    </div>
  `;
}

/* 2. PRODUCT PAGE — Grid style filtered by selected type & search query */
export function renderProductsView(params, ui) {
  const activeType = params.get("type") || "all";
  const query = (params.get("q") || "").trim();
  const sort = ui.productSort || "sales-desc";
  const stockFilter = ui.stockFilter || "all";
  const maxPrice = Number(ui.maxPrice || 20000);
  const page = Number(ui.productPage || 1);
  const perPage = 6;

  let list = state.products.filter(p => p.status !== "Archived");
  if (activeType !== "all") {
    list = list.filter(p => p.category === activeType);
  }
  if (query) {
    const q = query.toLowerCase();
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      getCategoryName(p.category).toLowerCase().includes(q)
    );
  }
  if (stockFilter === "in") list = list.filter(p => p.stock > (p.lowStockThreshold || 5));
  if (stockFilter === "low") list = list.filter(p => p.stock > 0 && p.stock <= (p.lowStockThreshold || 5));
  if (stockFilter === "out") list = list.filter(p => p.stock <= 0);
  list = list.filter(p => p.price <= maxPrice);

  switch (sort) {
    case "price-asc": list.sort((a, b) => a.price - b.price); break;
    case "price-desc": list.sort((a, b) => b.price - a.price); break;
    case "name-asc": list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case "stock-desc": list.sort((a, b) => b.stock - a.stock); break;
    default: list.sort((a, b) => b.sales - a.sales); break;
  }

  const totalPages = Math.max(1, Math.ceil(list.length / perPage));
  const curPage = Math.min(page, totalPages);
  const paged = list.slice((curPage - 1) * perPage, curPage * perPage);

  const heading = activeType === "all"
    ? (query ? `Search results for "${query}"` : "All Lighting Products")
    : getCategoryName(activeType);

  const filterExtras = `
    <div class="sidebar-section stack-3">
      <div class="sidebar-title" style="margin-bottom:0;">Filters</div>
      <div class="form-field">
        <label for="side-stock">Availability</label>
        <select id="side-stock" data-action="change-stock-filter">
          <option value="all" ${stockFilter === "all" ? "selected" : ""}>All availability</option>
          <option value="in" ${stockFilter === "in" ? "selected" : ""}>In stock</option>
          <option value="low" ${stockFilter === "low" ? "selected" : ""}>Low stock</option>
          <option value="out" ${stockFilter === "out" ? "selected" : ""}>Out of stock</option>
        </select>
      </div>
      <div class="form-field">
        <label for="side-price">Max price: <span class="tabular">${formatMoney(maxPrice)}</span></label>
        <input id="side-price" type="range" min="200" max="20000" step="200" value="${maxPrice}" data-action="change-max-price">
      </div>
      <button type="button" class="btn btn-sm btn-block" data-action="reset-filters">Reset filters</button>
    </div>
  `;

  const paginationHtml = totalPages > 1 ? `
    <nav class="pagination" aria-label="Pagination">
      <button type="button" class="btn btn-sm" data-action="set-page" data-page="${curPage - 1}" ${curPage <= 1 ? "disabled" : ""}>Previous</button>
      ${Array.from({ length: totalPages }, (_, i) => `
        <button type="button" class="btn btn-sm ${curPage === i + 1 ? "btn-primary" : ""}" data-action="set-page" data-page="${i + 1}" aria-current="${curPage === i + 1 ? "page" : "false"}">${i + 1}</button>
      `).join("")}
      <button type="button" class="btn btn-sm" data-action="set-page" data-page="${curPage + 1}" ${curPage >= totalPages ? "disabled" : ""}>Next</button>
    </nav>
  ` : "";

  return `
    ${renderMobileTypeBar(activeType)}
    <div class="catalog-layout">
      ${renderTypeSidebar(activeType, filterExtras)}
      <div class="stack-4">
        <div class="row-between">
          <div>
            <h1 class="section-title">${esc(heading)}</h1>
            <p class="text-sm muted tabular" style="margin:0.2rem 0 0;">Showing ${list.length} product${list.length === 1 ? "" : "s"}${query ? ` matching "${esc(query)}"` : ""}</p>
          </div>
          ${(query || activeType !== "all" || stockFilter !== "all" || maxPrice < 20000)
            ? `<button type="button" class="btn btn-sm" data-action="reset-filters">Clear all</button>`
            : ""
          }
        </div>

        <div class="toolbar">
          <div class="toolbar-group">
            <label for="sort-select" class="text-sm muted">Sort by</label>
            <select id="sort-select" data-action="change-sort">
              <option value="sales-desc" ${sort === "sales-desc" ? "selected" : ""}>Popular (Highest sales)</option>
              <option value="price-asc" ${sort === "price-asc" ? "selected" : ""}>Price: Low to High</option>
              <option value="price-desc" ${sort === "price-desc" ? "selected" : ""}>Price: High to Low</option>
              <option value="name-asc" ${sort === "name-asc" ? "selected" : ""}>Name: A to Z</option>
              <option value="stock-desc" ${sort === "stock-desc" ? "selected" : ""}>Stock: Highest first</option>
            </select>
          </div>
          <div class="toolbar-group toolbar-right">
            <button type="button" class="btn btn-sm" data-action="open-search-modal">Search overlay</button>
            <button type="button" class="btn btn-sm" data-action="toggle-real-assets">${state.settings.previewRealAssets ? "Switch to template boxes" : "Preview real images"}</button>
            <span class="toolbar-sep" aria-hidden="true"></span>
            ${renderLightModeButtons(state.settings.globalLightMode || "warm", "Lighting mode", activeType)}
          </div>
        </div>

        ${paged.length
          ? `<div class="product-grid">${paged.map(p => renderProductCard(p)).join("")}</div>`
          : `
            <div class="wf-placeholder" style="min-height:220px;">
              <strong>No products found</strong>
              <span>Try another lighting type or clear your search query.</span>
              <button type="button" class="btn btn-primary btn-sm" style="margin-top:0.75rem;" data-action="reset-filters">Reset filters</button>
            </div>
          `
        }
        ${paginationHtml}
      </div>
    </div>
  `;
}

/* 3. LOGIN PAGE */
export function renderLoginView() {
  return `
    <div class="auth-wrap">
      <section class="wf-box stack-4" aria-labelledby="login-title">
        <div class="stack-2">
          <h1 id="login-title" class="section-title">Login</h1>
          <p class="text-sm muted" style="margin:0;">[Sign in to manage your profile, saved wishlist, shipping addresses, and orders.]</p>
        </div>

        <form id="login-form" class="stack-3" novalidate>
          <div class="form-field">
            <label for="login-email">Email <span aria-hidden="true">*</span></label>
            <input id="login-email" type="email" required aria-required="true" autocomplete="email" placeholder="user@example.com">
            <span class="field-error" id="login-email-err" role="alert" hidden></span>
          </div>
          <div class="form-field">
            <label for="login-password">Password <span aria-hidden="true">*</span></label>
            <input id="login-password" type="password" required aria-required="true" autocomplete="current-password" placeholder="••••••••">
            <span class="field-error" id="login-password-err" role="alert" hidden></span>
          </div>
          <div class="row-between">
            <label class="checkbox-row">
              <input id="login-remember" type="checkbox" checked>
              <span>Remember me</span>
            </label>
            <button type="button" class="btn btn-sm" data-action="open-forgot">Forgot password?</button>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Sign in</button>
        </form>

        <div class="auth-divider">Quick preview sign-in</div>
        <button type="button" class="btn btn-sm btn-block" data-action="demo-login" data-role="customer">Continue as Demo Customer</button>

        <p class="text-sm muted" style="margin:0; text-align:center;">
          Need an account? <a href="#/register" style="color:var(--accent); font-weight:600;">Create one on Register Page</a>
        </p>
      </section>
    </div>
  `;
}

/* 4. REGISTER PAGE */
export function renderRegisterView() {
  return `
    <div class="auth-wrap" style="max-width:560px;">
      <section class="wf-box stack-4" aria-labelledby="reg-title">
        <div class="stack-2">
          <h1 id="reg-title" class="section-title">Register Account</h1>
          <p class="text-sm muted" style="margin:0;">[Registration form placeholder with client-side validation and account type selector.]</p>
        </div>

        <form id="register-form" class="form-grid" novalidate>
          <div class="form-field">
            <label for="reg-name">Full name <span aria-hidden="true">*</span></label>
            <input id="reg-name" type="text" required aria-required="true" placeholder="[Full Name]">
            <span class="field-error" id="reg-name-err" role="alert" hidden></span>
          </div>
          <div class="form-field">
            <label for="reg-display">Display name</label>
            <input id="reg-display" type="text" placeholder="[Display Name]">
          </div>
          <div class="form-field full">
            <label for="reg-email">Email <span aria-hidden="true">*</span></label>
            <input id="reg-email" type="email" required aria-required="true" placeholder="name@example.com">
            <span class="field-error" id="reg-email-err" role="alert" hidden></span>
          </div>
          <div class="form-field full">
            <label for="reg-phone">Mobile number (optional)</label>
            <input id="reg-phone" type="tel" placeholder="+63 9XX XXX XXXX">
          </div>
          <div class="form-field">
            <label for="reg-pass">Password <span aria-hidden="true">*</span></label>
            <input id="reg-pass" type="password" required aria-required="true" minlength="6" placeholder="At least 6 characters">
            <span class="field-error" id="reg-pass-err" role="alert" hidden></span>
          </div>
          <div class="form-field">
            <label for="reg-pass2">Confirm password <span aria-hidden="true">*</span></label>
            <input id="reg-pass2" type="password" required aria-required="true" placeholder="Repeat password">
            <span class="field-error" id="reg-pass2-err" role="alert" hidden></span>
          </div>
          <div class="form-field full">
            <label class="checkbox-row">
              <input id="reg-terms" type="checkbox" required>
              <span>I accept the placeholder Terms of Service and Privacy Policy.</span>
            </label>
            <span class="field-error" id="reg-terms-err" role="alert" hidden></span>
          </div>
          <div class="form-field full">
            <button type="submit" class="btn btn-primary btn-block">Create account</button>
          </div>
        </form>

        <p class="text-sm muted" style="margin:0; text-align:center;">
          Already have an account? <a href="#/login" style="color:var(--accent); font-weight:600;">Go to Login Page</a>
        </p>
      </section>
    </div>
  `;
}

/* 5. ABOUT PAGE */
export function renderAboutView() {
  const faqs = [
    { id: "faq-1", q: "[FAQ Question 01: Warranty & replacement placeholder?]", a: "[Answer placeholder covering warranty duration, bulb replacement eligibility, and support contact.]" },
    { id: "faq-2", q: "[FAQ Question 02: Warm vs. Neutral vs. Bright color temperatures?]", a: "[Answer placeholder describing 2700K cozy rooms, 4000K workspace clarity, and 5500K high-lumen task areas.]" },
    { id: "faq-3", q: "[FAQ Question 03: Shipping rates & returns policy?]", a: "[Answer placeholder outlining dispatch times, fragile glass packaging, and return windows.]" }
  ].map(f => `
    <div class="accordion-item">
      <button type="button" class="accordion-trigger" aria-expanded="false" aria-controls="${f.id}" data-action="toggle-accordion">
        <span>${esc(f.q)}</span>
        <span aria-hidden="true">+</span>
      </button>
      <div id="${f.id}" class="accordion-panel" hidden>${esc(f.a)}</div>
    </div>
  `).join("");

  return `
    <div class="stack-6">
      <section class="wf-box-highlight stack-2">
        <h1 class="page-title">About [Brand Name Placeholder]</h1>
        <p class="muted" style="margin:0; max-width:65ch;">[Company story placeholder box: describe who you supply, what electrical lighting types you carry, and how fixtures are tested.]</p>
      </section>

      <section class="grid-3">
        <div class="wf-box stack-2">
          <div class="wf-placeholder" style="height:100px;"><span>[Icon / Graphic Box 01]</span></div>
          <h3>[Value Heading 01]</h3>
          <p class="text-sm muted" style="margin:0;">[Placeholder text for quality inspection and UL/CE compliance details.]</p>
        </div>
        <div class="wf-box stack-2">
          <div class="wf-placeholder" style="height:100px;"><span>[Icon / Graphic Box 02]</span></div>
          <h3>[Value Heading 02]</h3>
          <p class="text-sm muted" style="margin:0;">[Placeholder text for protective shipping packaging and glass guarantees.]</p>
        </div>
        <div class="wf-box stack-2">
          <div class="wf-placeholder" style="height:100px;"><span>[Icon / Graphic Box 03]</span></div>
          <h3>[Value Heading 03]</h3>
          <p class="text-sm muted" style="margin:0;">[Placeholder text for electrician trade pricing and bulk support.]</p>
        </div>
      </section>

      <section aria-labelledby="team-heading" class="stack-4">
        <h2 id="team-heading" class="section-title">Built By</h2>
        <div class="grid-2">
          <article class="wf-box stack-3">
            <div class="row-wrap" style="gap:0.9rem; flex-wrap:nowrap; align-items:flex-start;">
              <div class="wf-placeholder" style="width:76px; height:76px; flex-shrink:0; padding:0.25rem; font-size:0.75rem;">
                <strong>AM</strong>
                <span>Photo Box</span>
              </div>
              <div class="stack-2" style="gap:0.15rem;">
                <h3 style="font-size:1.1rem;">Arlindo B. Mayor Jr.</h3>
                <div class="text-sm" style="color:var(--accent); font-weight:600;">Developer, IoT &amp; QA</div>
                <div class="text-sm muted">BSIT Student (Dean&rsquo;s Lister) &middot; University of Cebu &ndash; Lapu-Lapu &amp; Mandaue</div>
                <div class="text-sm muted">Lapu-Lapu City, Cebu, Philippines</div>
              </div>
            </div>
            <p class="text-sm muted" style="margin:0;">
              Full-stack web, Flutter mobile, ESP32/IoT systems, and software QA testing. Built SafeDegrees, RestockSense, and Musika.AI, and authored 115 QA test cases for the AquaGas Capstone.
            </p>
            <div class="row-wrap">
              <a href="https://arlindomayor-portfolio.vercel.app/" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Portfolio</a>
              <a href="https://github.com/cindigo-09" target="_blank" rel="noopener noreferrer" class="btn btn-sm">GitHub</a>
              <a href="https://www.linkedin.com/in/arlindomayor1104" target="_blank" rel="noopener noreferrer" class="btn btn-sm">LinkedIn</a>
              <a href="mailto:arlindo.mayoruc@gmail.com" class="btn btn-sm">Email</a>
            </div>
          </article>

          <article class="wf-box stack-3">
            <div class="row-wrap" style="gap:0.9rem; flex-wrap:nowrap; align-items:flex-start;">
              <div class="wf-placeholder" style="width:76px; height:76px; flex-shrink:0; padding:0.25rem; font-size:0.75rem;">
                <strong>JS</strong>
                <span>Photo Box</span>
              </div>
              <div class="stack-2" style="gap:0.15rem;">
                <h3 style="font-size:1.1rem;">Jodelyn Seno</h3>
                <div class="text-sm muted" style="font-weight:600;">[Role / Title Placeholder]</div>
                <div class="text-sm muted">[School / Organization Placeholder]</div>
                <div class="text-sm muted">[Location Placeholder]</div>
              </div>
            </div>
            <p class="text-sm muted" style="margin:0;">
              [Short bio placeholder for Jodelyn Seno: responsibilities, focus areas, and key contributions to LetTheLightIn.]
            </p>
            <div class="row-wrap">
              <span class="btn btn-sm" style="opacity:0.65; cursor:default;">[Portfolio Placeholder]</span>
              <span class="btn btn-sm" style="opacity:0.65; cursor:default;">[LinkedIn / Social]</span>
              <span class="btn btn-sm" style="opacity:0.65; cursor:default;">[Email Placeholder]</span>
            </div>
          </article>
        </div>
      </section>

      <section class="grid-2">
        <div class="wf-box stack-3">
          <h2 class="section-title">Showroom &amp; Contact Placeholder</h2>
          <div class="wf-placeholder" style="height:160px;"><strong>[Map / Showroom Photo Box]</strong><span>16:9 location embed slot</span></div>
          <div class="text-sm stack-2">
            <div><strong>Location:</strong> Lapu-Lapu City, Cebu, Philippines</div>
            <div><strong>Hours:</strong> [Mon-Sat · 09:00-18:00 Placeholder]</div>
            <div><strong>Email:</strong> <a href="mailto:arlindo.mayoruc@gmail.com" style="color:var(--accent);">arlindo.mayoruc@gmail.com</a></div>
            <div><strong>Phone:</strong> +63 928-934-6427</div>
          </div>
        </div>

        <div class="wf-box stack-3">
          <h2 class="section-title">Send a Message</h2>
          <form id="contact-form" class="stack-3">
            <div class="form-field">
              <label for="ct-name">Name</label>
              <input id="ct-name" type="text" required placeholder="[Your Name]">
            </div>
            <div class="form-field">
              <label for="ct-email">Email</label>
              <input id="ct-email" type="email" required placeholder="name@example.com">
            </div>
            <div class="form-field">
              <label for="ct-msg">Message</label>
              <textarea id="ct-msg" required placeholder="[Question about fixtures, bulk quotes, or orders...]"></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Send placeholder message</button>
          </form>
        </div>
      </section>

      <section class="wf-box">
        <h2 class="section-title" style="margin-bottom:0.5rem;">Frequently Asked Questions</h2>
        ${faqs}
      </section>
    </div>
  `;
}

/* 6. PROFILE EDIT DETAILS PAGE */
export function renderProfileView() {
  const u = state.user;
  const savedProducts = state.products.filter(p => state.wishlist.includes(p.id));

  const authNotice = !u.loggedIn ? `
    <div class="wf-box-highlight row-between">
      <div class="text-sm"><strong>Signed out preview:</strong> You are editing the template profile locally. Sign in via Login Page to attach a session.</div>
      <a href="#/login" class="btn btn-primary btn-sm">Go to Login</a>
    </div>
  ` : "";

  const addressRows = u.addresses.map(a => `
    <div class="wf-box row-between" style="padding:0.85rem 1rem;">
      <div class="text-sm">
        <strong>${esc(a.label)}</strong> ${a.isDefault ? `<span class="status-cell status-info">Default</span>` : ""}
        <div class="muted">${esc(a.line1)}, ${esc(a.city)}, ${esc(a.region)} ${esc(a.postal)}, ${esc(a.country)}</div>
      </div>
      <div class="row-wrap">
        ${!a.isDefault ? `<button type="button" class="btn btn-sm" data-action="set-default-addr" data-id="${esc(a.id)}">Set default</button>` : ""}
        <button type="button" class="btn btn-sm" data-action="delete-addr" data-id="${esc(a.id)}">Remove</button>
      </div>
    </div>
  `).join("");

  const savedHtml = savedProducts.length
    ? `<div class="grid-3">${savedProducts.map(p => renderProductCard(p)).join("")}</div>`
    : `<div class="wf-placeholder" style="min-height:110px;"><span>No saved wishlist items yet.</span></div>`;

  const ordersRows = state.orders.slice(0, 5).map(o => `
    <tr>
      <td class="tabular"><strong>${esc(o.id)}</strong></td>
      <td>${esc(o.date)}</td>
      <td class="tabular">${o.items}</td>
      <td class="tabular">${formatMoney(o.total)}</td>
      <td><span class="status-cell ${o.status === "Delivered" ? "status-ok" : o.status === "Cancelled" ? "status-bad" : "status-info"}">${esc(o.status)}</span></td>
    </tr>
  `).join("");

  return `
    <div class="stack-6">
      <div class="row-between">
        <div>
          <h1 class="section-title">Profile Edit Details</h1>
          <p class="text-sm muted" style="margin:0.2rem 0 0;">Status: <strong>${u.loggedIn ? "Signed in" : "Guest preview"}</strong></p>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-action="open-logout">Logout</button>
      </div>

      ${authNotice}

      <div class="grid-2" style="grid-template-columns: 280px minmax(0, 1fr);">
        <section class="wf-box stack-3" style="align-items:center; text-align:center;">
          <div class="wf-placeholder" style="width:140px; height:140px; border-radius:var(--radius-md);">
            <strong>[Avatar Box]</strong>
            <span>1:1 Upload Slot</span>
          </div>
          <div>
            <strong>${esc(u.fullName)}</strong>
            <div class="text-sm muted">${esc(u.email)}</div>
          </div>
          <button type="button" class="btn btn-sm btn-block" data-action="toast-placeholder" data-msg="Avatar upload placeholder triggered.">Change avatar placeholder</button>
          <a href="#/settings" class="btn btn-sm btn-block">Open Settings</a>
        </section>

        <section class="wf-box stack-4">
          <h2 class="section-title">Personal Information</h2>
          <form id="profile-form" class="form-grid">
            <div class="form-field">
              <label for="pf-name">Full name</label>
              <input id="pf-name" type="text" required value="${esc(u.fullName)}">
            </div>
            <div class="form-field">
              <label for="pf-display">Display name</label>
              <input id="pf-display" type="text" value="${esc(u.displayName)}">
            </div>
            <div class="form-field">
              <label for="pf-email">Email address</label>
              <input id="pf-email" type="email" required value="${esc(u.email)}">
            </div>
            <div class="form-field">
              <label for="pf-phone">Phone number</label>
              <input id="pf-phone" type="tel" value="${esc(u.phone)}">
            </div>
            <div class="form-field full">
              <label for="pf-tax">Business / Tax ID (optional)</label>
              <input id="pf-tax" type="text" value="${esc(u.taxId)}" placeholder="[Trade / VAT Placeholder]">
            </div>
            <div class="form-field full">
              <label for="pf-bio">Notes / lighting preferences</label>
              <textarea id="pf-bio">${esc(u.bio)}</textarea>
            </div>
            <div class="form-field full row-wrap" style="flex-direction:row; justify-content:flex-end;">
              <button type="submit" class="btn btn-primary">Save profile details</button>
            </div>
          </form>
        </section>
      </div>

      <section class="wf-box stack-3">
        <div class="row-between">
          <h2 class="section-title">Saved Addresses</h2>
        </div>
        <div class="stack-2">${addressRows}</div>
        <form id="add-address-form" class="form-grid" style="border-top:1px solid var(--border-default); padding-top:1rem;">
          <div class="form-field">
            <label for="ad-label">Address label</label>
            <input id="ad-label" type="text" required placeholder="e.g. Warehouse">
          </div>
          <div class="form-field">
            <label for="ad-line">Barangay / Street line</label>
            <input id="ad-line" type="text" required placeholder="[Brgy. / Street & Unit Placeholder]">
          </div>
          <div class="form-field">
            <label for="ad-city">City / Municipality</label>
            <input id="ad-city" type="text" required placeholder="e.g. Lapu-Lapu City">
          </div>
          <div class="form-field">
            <label for="ad-country">Province / Postal Code</label>
            <input id="ad-country" type="text" required placeholder="e.g. Cebu / 6015">
          </div>
          <div class="form-field full">
            <button type="submit" class="btn btn-sm">Add address</button>
          </div>
        </form>
      </section>

      <section class="wf-box stack-3">
        <h2 class="section-title">Recent Orders (Placeholder)</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Order ID</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>${ordersRows}</tbody>
          </table>
        </div>
      </section>

      <section class="stack-3">
        <h2 class="section-title">Saved Wishlist (${savedProducts.length})</h2>
        ${savedHtml}
      </section>
    </div>
  `;
}

/* 7. SETTINGS PAGE — Light/Dark + Every Standard Website Setting */
export function renderSettingsView(ui) {
  const s = state.settings;
  const tab = ui.settingsTab || "appearance";
  const tabs = [
    { id: "appearance", label: "Appearance & Display" },
    { id: "regional", label: "Language & Currency" },
    { id: "notifications", label: "Notifications" },
    { id: "privacy", label: "Privacy & Cookies" },
    { id: "security", label: "Security & Sessions" },
    { id: "shopping", label: "Shopping Defaults" }
  ];

  const navHtml = tabs.map(t => `
    <li>
      <button type="button" class="sidebar-item ${tab === t.id ? "active" : ""}" data-action="set-settings-tab" data-tab="${t.id}" aria-current="${tab === t.id ? "true" : "false"}">
        <span>${t.label}</span>
      </button>
    </li>
  `).join("");

  let panel = "";
  if (tab === "appearance") {
    panel = `
      <h2 class="section-title" style="margin-bottom:0.5rem;">Appearance &amp; Display</h2>
      <div class="setting-row">
        <div class="setting-text"><strong>Theme mode</strong><span>Switch between Light, Dark, or follow your OS theme.</span></div>
        <div class="segmented">
          ${["light", "dark", "system"].map(th => `<button type="button" class="seg-btn ${s.theme === th ? "active" : ""}" data-action="set-setting" data-key="theme" data-val="${th}">${th[0].toUpperCase() + th.slice(1)}</button>`).join("")}
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Highlight accent</strong><span>Warm amber highlight or pure monochrome wireframe.</span></div>
        <div class="segmented">
          <button type="button" class="seg-btn ${s.accent === "amber" ? "active" : ""}" data-action="set-setting" data-key="accent" data-val="amber">Amber</button>
          <button type="button" class="seg-btn ${s.accent === "mono" ? "active" : ""}" data-action="set-setting" data-key="accent" data-val="mono">Monochrome</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Text size</strong><span>Adjust global readability scale across the template.</span></div>
        <div class="segmented">
          ${["small", "default", "large"].map(sz => `<button type="button" class="seg-btn ${s.textScale === sz ? "active" : ""}" data-action="set-setting" data-key="textScale" data-val="${sz}">${sz[0].toUpperCase() + sz.slice(1)}</button>`).join("")}
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Layout density</strong><span>Comfortable spacing or tighter grid padding.</span></div>
        <div class="segmented">
          <button type="button" class="seg-btn ${s.density === "comfortable" ? "active" : ""}" data-action="set-setting" data-key="density" data-val="comfortable">Comfortable</button>
          <button type="button" class="seg-btn ${s.density === "compact" ? "active" : ""}" data-action="set-setting" data-key="density" data-val="compact">Compact</button>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>High-contrast borders</strong><span>Strengthen box edges for improved visibility.</span></div>
        <label class="switch-input"><input type="checkbox" data-setting-toggle="highContrast" ${s.highContrast ? "checked" : ""} aria-label="High-contrast borders"><span class="switch-slider"></span></label>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Reduce motion</strong><span>Disable UI transitions across all views and modals.</span></div>
        <label class="switch-input"><input type="checkbox" data-setting-toggle="reducedMotion" ${s.reducedMotion ? "checked" : ""} aria-label="Reduce motion"><span class="switch-slider"></span></label>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Preview real lighting assets</strong><span>Off keeps pure template placeholder boxes; On shows the 48 images inside <code>assets/</code>.</span></div>
        <label class="switch-input"><input type="checkbox" data-setting-toggle="previewRealAssets" ${s.previewRealAssets ? "checked" : ""} aria-label="Preview real lighting assets"><span class="switch-slider"></span></label>
      </div>
    `;
  } else if (tab === "regional") {
    panel = `
      <h2 class="section-title" style="margin-bottom:0.75rem;">Language, Currency &amp; Region</h2>
      <div class="form-grid">
        <div class="form-field">
          <label for="set-lang">Language</label>
          <select id="set-lang" data-setting-select="language">
            <option value="en-ph" ${s.language === "en-ph" ? "selected" : ""}>English (Philippines)</option>
            <option value="fil" ${s.language === "fil" ? "selected" : ""}>Filipino / Tagalog (Placeholder)</option>
            <option value="ceb" ${s.language === "ceb" ? "selected" : ""}>Cebuano / Bisaya (Placeholder)</option>
            <option value="en" ${s.language === "en" ? "selected" : ""}>English (International)</option>
          </select>
        </div>
        <div class="form-field">
          <label for="set-curr">Currency (updates all prices live)</label>
          <select id="set-curr" data-setting-select="currency">
            ${Object.entries(CURRENCY_RATES).map(([k, v]) => `<option value="${k}" ${s.currency === k ? "selected" : ""}>${v.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="set-tz">Timezone</label>
          <select id="set-tz" data-setting-select="timezone">
            <option value="UTC+08:00" ${s.timezone === "UTC+08:00" ? "selected" : ""}>UTC+08:00 (Philippine Standard Time · Manila / Cebu)</option>
            <option value="UTC+00:00" ${s.timezone === "UTC+00:00" ? "selected" : ""}>UTC+00:00 (London)</option>
            <option value="UTC-05:00" ${s.timezone === "UTC-05:00" ? "selected" : ""}>UTC-05:00 (New York)</option>
            <option value="UTC-08:00" ${s.timezone === "UTC-08:00" ? "selected" : ""}>UTC-08:00 (Los Angeles)</option>
          </select>
        </div>
        <div class="form-field">
          <label for="set-units">Dimension units</label>
          <select id="set-units" data-setting-select="units">
            <option value="metric" ${s.units === "metric" ? "selected" : ""}>Metric (cm / m)</option>
            <option value="imperial" ${s.units === "imperial" ? "selected" : ""}>Imperial (in / ft)</option>
          </select>
        </div>
      </div>
    `;
  } else if (tab === "notifications") {
    panel = `
      <h2 class="section-title" style="margin-bottom:0.5rem;">Notifications</h2>
      <div class="setting-row"><div class="setting-text"><strong>Order &amp; shipping updates</strong><span>Email updates for order confirmation and delivery status.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="notifyOrders" ${s.notifyOrders ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>Back-in-stock alerts</strong><span>Notify when saved out-of-stock lights return.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="notifyRestock" ${s.notifyRestock ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>Price drop alerts</strong><span>Alert when saved items go on discount.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="notifyPriceDrop" ${s.notifyPriceDrop ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>SMS notifications</strong><span>Text message placeholder alerts for urgent deliveries.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="notifySms" ${s.notifySms ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>Weekly catalog digest</strong><span>Summary of top-selling lighting types.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="notifyDigest" ${s.notifyDigest ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>Marketing promotions</strong><span>Seasonal coupons and newsletter offers.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="notifyPromos" ${s.notifyPromos ? "checked" : ""}><span class="switch-slider"></span></label></div>
    `;
  } else if (tab === "privacy") {
    panel = `
      <h2 class="section-title" style="margin-bottom:0.5rem;">Privacy, Cookies &amp; Data</h2>
      <div class="setting-row">
        <div class="setting-text"><strong>Cookie preferences</strong><span>Analytics: ${s.cookieAnalytics ? "On" : "Off"} &middot; Marketing: ${s.cookieMarketing ? "On" : "Off"}</span></div>
        <button type="button" class="btn btn-sm" data-action="open-cookies">Manage cookies</button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Personalized recommendations</strong><span>Tailor popular items from browsing history.</span></div>
        <label class="switch-input"><input type="checkbox" data-setting-toggle="personalization" ${s.personalization ? "checked" : ""}><span class="switch-slider"></span></label>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Search history</strong><span>Clear ${state.searchHistory.length} saved local search term(s).</span></div>
        <button type="button" class="btn btn-sm" data-action="clear-search-history">Clear history</button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Export account data</strong><span>Download your local account data as JSON.</span></div>
        <button type="button" class="btn btn-sm" data-action="export-user-data">Download JSON</button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Delete account</strong><span>Permanent account removal placeholder confirmation.</span></div>
        <button type="button" class="btn btn-danger btn-sm" data-action="delete-account-confirm">Delete account</button>
      </div>
    `;
  } else if (tab === "security") {
    panel = `
      <h2 class="section-title" style="margin-bottom:0.75rem;">Security &amp; Active Sessions</h2>
      <form id="password-form" class="form-grid" style="margin-bottom:1.25rem;">
        <div class="form-field"><label for="pw-cur">Current password</label><input id="pw-cur" type="password" required placeholder="••••••••"></div>
        <div class="form-field"><label for="pw-new">New password</label><input id="pw-new" type="password" required minlength="6" placeholder="Min 6 characters"></div>
        <div class="form-field full"><button type="submit" class="btn btn-sm">Update password placeholder</button></div>
      </form>
      <div class="setting-row"><div class="setting-text"><strong>Two-factor authentication (2FA)</strong><span>Require verification code placeholder on sign-in.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="twoFactorEnabled" ${s.twoFactorEnabled ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>New device login alerts</strong><span>Email notification placeholder on unrecognized sign-in.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="loginAlerts" ${s.loginAlerts ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="wf-box stack-2" style="margin-top:1rem;">
        <div class="row-between">
          <div class="text-sm"><strong>Current browser session</strong><div class="muted">[Device Placeholder &middot; Active now]</div></div>
          <span class="status-cell status-ok">Active</span>
        </div>
        <div class="row-between" style="border-top:1px solid var(--border-default); padding-top:0.65rem;">
          <div class="text-sm"><strong>Mobile preview session</strong><div class="muted">[Phone Placeholder &middot; 2 days ago]</div></div>
          <button type="button" class="btn btn-sm" data-action="toast-placeholder" data-msg="Other sessions signed out (placeholder).">Sign out others</button>
        </div>
      </div>
    `;
  } else {
    panel = `
      <h2 class="section-title" style="margin-bottom:0.5rem;">Shopping &amp; Checkout Defaults</h2>
      <div class="setting-row">
        <div class="setting-text"><strong>Default shipping speed</strong><span>Pre-selected option in cart and checkout modals.</span></div>
        <select data-setting-select="defaultShipping" style="min-height:34px; padding:0 0.65rem; border:1px solid var(--border-strong); border-radius:var(--radius-sm); background:var(--bg-page); font-size:var(--text-sm);">
          <option value="standard" ${s.defaultShipping === "standard" ? "selected" : ""}>Standard PH (₱150 / Free ≥ ₱5,000)</option>
          <option value="express" ${s.defaultShipping === "express" ? "selected" : ""}>Express Cebu / NCR (₱350)</option>
        </select>
      </div>
      <div class="setting-row"><div class="setting-text"><strong>Auto-apply eligible promo codes</strong><span>Automatically check codes like <code>LIGHT10</code> at checkout.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="autoApplyCoupon" ${s.autoApplyCoupon ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row"><div class="setting-text"><strong>Save cart across sessions</strong><span>Keep items stored in your browser between visits.</span></div><label class="switch-input"><input type="checkbox" data-setting-toggle="saveCartAcrossSessions" ${s.saveCartAcrossSessions ? "checked" : ""}><span class="switch-slider"></span></label></div>
      <div class="setting-row">
        <div class="setting-text"><strong>Saved payment methods</strong><span>[GCash 09XX-XXX-XXXX &middot; Default placeholder]</span></div>
        <button type="button" class="btn btn-sm" data-action="toast-placeholder" data-msg="Payment method editor placeholder opened.">Manage payments</button>
      </div>
    `;
  }

  return `
    <div class="stack-4">
      <div class="row-between">
        <div>
          <h1 class="section-title">Settings</h1>
          <p class="text-sm muted" style="margin:0.2rem 0 0;">All standard storefront preferences saved locally in your browser.</p>
        </div>
        ${renderThemeLampToggle(document.documentElement.getAttribute("data-theme") === "dark")}
      </div>
      <div class="split-shell">
        <aside class="sidebar" aria-label="Settings sections" style="position:static;">
          <ul class="sidebar-list">${navHtml}</ul>
        </aside>
        <section class="wf-box">${panel}</section>
      </div>
    </div>
  `;
}

/* 8. ADMIN PAGE — Stocks, Products, Categories, Orders, Activity Log & Banner */
export function renderAdminView(ui) {
  const tab = ui.adminTab || "inventory";
  const aSearch = (ui.adminSearch || "").trim().toLowerCase();
  const aCat = ui.adminCategory || "all";
  const aStock = ui.adminStock || "all";

  const totalUnits = state.products.reduce((s, p) => s + p.stock, 0);
  const lowCount = state.products.filter(p => p.stock > 0 && p.stock <= p.lowStockThreshold).length;
  const outCount = state.products.filter(p => p.stock <= 0).length;
  const revenue = state.products.reduce((s, p) => s + p.sales * p.price, 0);

  const tabs = [
    { id: "inventory", label: "Products & Inventory" },
    { id: "categories", label: "Lighting Types" },
    { id: "orders", label: "Orders" },
    { id: "logs", label: "Activity Log" },
    { id: "storefront", label: "Storefront Banner" }
  ].map(t => `<button type="button" class="seg-btn ${tab === t.id ? "active" : ""}" data-action="set-admin-tab" data-tab="${t.id}">${t.label}</button>`).join("");

  let body = "";
  if (tab === "inventory") {
    let rows = [...state.products];
    if (aCat !== "all") rows = rows.filter(p => p.category === aCat);
    if (aStock === "low") rows = rows.filter(p => p.stock > 0 && p.stock <= p.lowStockThreshold);
    if (aStock === "out") rows = rows.filter(p => p.stock <= 0);
    if (aStock === "in") rows = rows.filter(p => p.stock > p.lowStockThreshold);
    if (aSearch) rows = rows.filter(p => p.name.toLowerCase().includes(aSearch) || p.sku.toLowerCase().includes(aSearch));

    const trs = rows.map(p => {
      const st = getStockStatus(p);
      const hasAssets = !!p.assetPrefix;
      return `
        <tr>
          <td style="width:68px;">
            <div style="width:56px;">${renderMediaBox(p, state.settings.globalLightMode || "warm", "1:1")}</div>
          </td>
          <td>
            <strong>${esc(p.sku)}</strong>
            ${state.settings.showWireframeLabels ? `<div class="muted" style="font-size:0.72rem;">${hasAssets ? "4 assets mapped" : "[Placeholder only]"}</div>` : ""}
          </td>
          <td>${esc(p.name)}</td>
          <td>${esc(getCategoryName(p.category))}</td>
          <td>
            <label for="pr-${esc(p.id)}" class="sr-only">Price for ${esc(p.name)}</label>
            <input id="pr-${esc(p.id)}" class="inline-input tabular" type="number" step="0.01" min="0" value="${p.price.toFixed(2)}" data-action="admin-price-input" data-id="${esc(p.id)}">
          </td>
          <td>
            <div class="row-wrap" style="flex-wrap:nowrap; gap:0.25rem;">
              <button type="button" class="btn btn-sm" style="padding:0 0.45rem;" data-action="admin-stock-step" data-id="${esc(p.id)}" data-delta="-1" aria-label="Decrease stock for ${esc(p.name)}">-</button>
              <label for="sk-${esc(p.id)}" class="sr-only">Stock for ${esc(p.name)}</label>
              <input id="sk-${esc(p.id)}" class="inline-input tabular" style="width:62px;" type="number" min="0" value="${p.stock}" data-action="admin-stock-input" data-id="${esc(p.id)}">
              <button type="button" class="btn btn-sm" style="padding:0 0.45rem;" data-action="admin-stock-step" data-id="${esc(p.id)}" data-delta="1" aria-label="Increase stock for ${esc(p.name)}">+</button>
            </div>
          </td>
          <td class="tabular">${p.sales}</td>
          <td><span class="status-cell ${st.cls}">${st.label}</span></td>
          <td>
            <label for="st-${esc(p.id)}" class="sr-only">Status for ${esc(p.name)}</label>
            <select id="st-${esc(p.id)}" class="inline-input" style="width:96px;" data-action="admin-status-change" data-id="${esc(p.id)}">
              <option value="Active" ${p.status === "Active" ? "selected" : ""}>Active</option>
              <option value="Draft" ${p.status === "Draft" ? "selected" : ""}>Draft</option>
              <option value="Archived" ${p.status === "Archived" ? "selected" : ""}>Archived</option>
            </select>
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn-sm" data-action="admin-view-product" data-id="${esc(p.id)}">View</button>
              <button type="button" class="btn btn-sm" data-action="open-product-editor" data-id="${esc(p.id)}">Edit</button>
              <button type="button" class="btn btn-sm" data-action="admin-row-menu" data-menu-type="product" data-id="${esc(p.id)}" aria-haspopup="menu" aria-expanded="false">Menu &#9662;</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    body = `
      <div class="toolbar">
        <div class="toolbar-group">
          <label for="adm-search" class="sr-only">Filter inventory</label>
          <input id="adm-search" type="search" placeholder="Search SKU or name..." value="${esc(ui.adminSearch || "")}" data-action="admin-search-input">
          <label for="adm-cat" class="sr-only">Filter category</label>
          <select id="adm-cat" data-action="admin-cat-filter">
            <option value="all" ${aCat === "all" ? "selected" : ""}>All types</option>
            ${state.categories.map(c => `<option value="${esc(c.id)}" ${aCat === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
          </select>
          <label for="adm-stock" class="sr-only">Filter stock status</label>
          <select id="adm-stock" data-action="admin-stock-filter">
            <option value="all" ${aStock === "all" ? "selected" : ""}>All stock states</option>
            <option value="in" ${aStock === "in" ? "selected" : ""}>In stock</option>
            <option value="low" ${aStock === "low" ? "selected" : ""}>Low stock</option>
            <option value="out" ${aStock === "out" ? "selected" : ""}>Out of stock</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-sm" data-action="export-csv">Export CSV</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-product-editor">+ Add product</button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Preview</th><th>SKU</th><th>Product</th><th>Type</th><th>Price (PHP ₱)</th><th>Stock</th><th>Sales</th><th>Alert</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${trs || `<tr><td colspan="10" style="text-align:center; padding:1.5rem;" class="muted">No matching inventory rows.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  } else if (tab === "categories") {
    const trs = state.categories.map(c => {
      const items = state.products.filter(p => p.category === c.id);
      const units = items.reduce((s, p) => s + p.stock, 0);
      return `
        <tr>
          <td><strong>${esc(c.name)}</strong></td>
          <td class="muted">${esc(c.slug)}</td>
          <td class="tabular">${items.length}</td>
          <td class="tabular">${units}</td>
          <td class="muted">${esc(c.placeholderDesc)}</td>
          <td>
            <div class="row-actions">
              <button type="button" class="btn btn-sm" data-action="admin-view-category" data-id="${esc(c.id)}">View</button>
              <button type="button" class="btn btn-sm" data-action="admin-edit-category" data-id="${esc(c.id)}">Edit</button>
              <button type="button" class="btn btn-sm" data-action="admin-row-menu" data-menu-type="category" data-id="${esc(c.id)}" aria-haspopup="menu" aria-expanded="false">Menu &#9662;</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
    body = `
      <div class="stack-4">
        <form id="admin-add-cat-form" class="wf-box row-wrap">
          <label for="new-cat-name" class="sr-only">New lighting category name</label>
          <input id="new-cat-name" type="text" required placeholder="Add new lighting type..." style="flex:1; min-height:36px; padding:0 0.75rem; border:1px solid var(--border-strong); border-radius:var(--radius-sm); background:var(--bg-page); font-size:var(--text-sm);">
          <button type="submit" class="btn btn-primary btn-sm">+ Add category</button>
        </form>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Slug</th><th>Products</th><th>Total Stock</th><th>Description Placeholder</th><th>Actions</th></tr></thead>
            <tbody>${trs}</tbody>
          </table>
        </div>
      </div>
    `;
  } else if (tab === "orders") {
    const trs = state.orders.map(o => `
      <tr>
        <td class="tabular"><strong>${esc(o.id)}</strong></td>
        <td>${esc(o.customer)}</td>
        <td>${esc(o.date)}</td>
        <td class="tabular">${o.items}</td>
        <td class="tabular">${formatMoney(o.total)}</td>
        <td><span class="status-cell ${o.status === "Delivered" ? "status-ok" : o.status === "Cancelled" ? "status-bad" : o.status === "Pending" ? "status-warn" : "status-info"}">${esc(o.status)}</span></td>
        <td>
          <div class="row-actions">
            <button type="button" class="btn btn-sm" data-action="admin-view-order" data-id="${esc(o.id)}">View</button>
            <button type="button" class="btn btn-sm" data-action="admin-edit-order" data-id="${esc(o.id)}">Edit</button>
            <button type="button" class="btn btn-sm" data-action="admin-row-menu" data-menu-type="order" data-id="${esc(o.id)}" aria-haspopup="menu" aria-expanded="false">Menu &#9662;</button>
          </div>
        </td>
      </tr>
    `).join("");
    body = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>
    `;
  } else if (tab === "logs") {
    const trs = state.activityLog.map(l => `
      <tr>
        <td class="tabular muted" style="white-space:nowrap;">${esc(l.time)}</td>
        <td><strong>${esc(l.actor)}</strong></td>
        <td>${esc(l.action)}</td>
      </tr>
    `).join("");
    body = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th></tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>
    `;
  } else {
    body = `
      <div class="stack-4">
        <section class="wf-box stack-2">
          <h2 class="section-title" style="margin-bottom:0.25rem;">Wireframe &amp; Placeholder Controls</h2>
          <div class="setting-row">
            <div class="setting-text"><strong>Preview real lighting assets</strong><span>Off shows labeled wireframe placeholder boxes; On shows the 48 real product images across both Admin and Storefront.</span></div>
            <label class="switch-input"><input type="checkbox" data-admin-toggle="previewRealAssets" ${state.settings.previewRealAssets ? "checked" : ""} aria-label="Preview real lighting assets"><span class="switch-slider"></span></label>
          </div>
          <div class="setting-row">
            <div class="setting-text"><strong>Show wireframe slot labels</strong><span>Display SKU tags, asset mapping notes, and placeholder identifiers so admins can verify every slot.</span></div>
            <label class="switch-input"><input type="checkbox" data-admin-toggle="showWireframeLabels" ${state.settings.showWireframeLabels ? "checked" : ""} aria-label="Show wireframe slot labels"><span class="switch-slider"></span></label>
          </div>
        </section>

        <section class="wf-box stack-4">
          <h2 class="section-title">Storefront Banner &amp; Notices</h2>
          <div class="setting-row">
            <div class="setting-text"><strong>Show top announcement bar</strong><span>Displays the highlighted strip across all storefront pages.</span></div>
            <label class="switch-input"><input type="checkbox" id="sf-enable" ${state.storefront.announcementEnabled ? "checked" : ""}><span class="switch-slider"></span></label>
          </div>
          <div class="form-field">
            <label for="sf-text">Announcement text</label>
            <input id="sf-text" type="text" value="${esc(state.storefront.announcementText)}">
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-primary btn-sm" data-action="save-storefront">Save banner settings</button>
          </div>
        </section>
      </div>
    `;
  }

  return `
    <div class="stack-5">
      <div class="row-between">
        <div>
          <h1 class="section-title">Admin Dashboard &amp; Inventory</h1>
          <p class="text-sm muted" style="margin:0.2rem 0 0;">Manage stocks, prices, products, orders, and categories. Changes update the storefront live.</p>
        </div>
        <div class="segmented">${tabs}</div>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box"><div class="kpi-label">Total Products</div><div class="kpi-val tabular">${state.products.length}</div></div>
        <div class="kpi-box"><div class="kpi-label">Total Stock Units</div><div class="kpi-val tabular">${totalUnits}</div></div>
        <div class="kpi-box"><div class="kpi-label">Low Stock</div><div class="kpi-val tabular" style="color:var(--status-warn-fg);">${lowCount}</div></div>
        <div class="kpi-box"><div class="kpi-label">Out of Stock</div><div class="kpi-val tabular" style="color:var(--status-bad-fg);">${outCount}</div></div>
        <div class="kpi-box"><div class="kpi-label">Est. Sales Revenue</div><div class="kpi-val tabular">${formatMoney(revenue)}</div></div>
      </div>

      ${body}
    </div>
  `;
}
