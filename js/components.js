/* ==========================================================================
   LetTheLightIn — Reusable Wireframe Components & Standard E-Commerce Modals
   ========================================================================== */

import { state, formatMoney, getCategoryName, getStockStatus, getProductMode, getCartTotals } from "./store.js";
import { LIGHT_MODE_META } from "./data.js";

export function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderMediaBox(product, modeOverride = null, sizeLabel = "1:1 · 1024×1024") {
  const mode = modeOverride || getProductMode(product);
  const modeInfo = LIGHT_MODE_META[mode] || LIGHT_MODE_META.off;

  if (state.settings.previewRealAssets && product.assetPrefix) {
    const suffix = mode === "off" ? "off" : `on-${mode}`;
    const src = `${product.assetPrefix}-${suffix}.jpg`;
    return `
      <div class="wf-media" data-light-mode="${esc(mode)}">
        <img src="${esc(src)}" alt="${esc(product.name)} - ${esc(modeInfo.full)}" loading="lazy">
        ${state.settings.showWireframeLabels ? `<span class="wf-slot-tag">${esc(product.sku)} · ${esc(modeInfo.label)}</span>` : ""}
      </div>
    `;
  }

  return `
    <div class="wf-media" data-light-mode="${esc(mode)}">
      <div class="wf-media-frame">
        <div class="wf-media-label">[IMG: ${esc(product.name)}]</div>
        <div class="wf-media-sub">${esc(modeInfo.full)} &middot; ${esc(sizeLabel)}</div>
        ${state.settings.showWireframeLabels && product.assetPrefix ? `<div class="wf-media-sub" style="margin-top:0.2rem; opacity:0.7;">${esc(product.sku)}</div>` : ""}
      </div>
    </div>
  `;
}

export function renderThemeLampToggle(isDark) {
  return `
    <button type="button" class="lamp-theme-toggle" data-action="toggle-theme" data-theme-state="${isDark ? "dark" : "light"}" role="switch" aria-checked="${isDark}" aria-label="Toggle dark mode (${isDark ? "Dark / Lamp on" : "Light / Lamp off"})" title="Switch to ${isDark ? "Light" : "Dark"} mode">
      <span class="lamp-scene" aria-hidden="true">
        <!-- Layered soft warm glow clouds / waves (visible in Light / Lamp ON state) -->
        <svg class="lamp-waves" viewBox="0 0 80 34" preserveAspectRatio="none">
          <path class="lamp-wave-back" d="M20 34c4-9 14-14 23-10 4-9 13-15 24-12 5 1 10 4 13 9v13H20z"/>
          <path class="lamp-wave-front" d="M28 34c3-7 10-10 17-7 4-6 11-9 19-7 6 1 12 5 16 11v3H28z"/>
        </svg>
        <!-- Subtle 4-point stars (visible in Dark / Lamp OFF state) -->
        <svg class="lamp-stars" viewBox="0 0 80 34">
          <path d="M12 7l.9 2.3L15.2 10l-2.3.8L12 13.1l-.9-2.3L8.8 10l2.3-.7L12 7z"/>
          <path d="M23 18l.7 1.7L25.4 20.4l-1.7.6L23 22.7l-.7-1.7L20.6 20.4l1.7-.7L23 18z"/>
          <path d="M31 8l.55 1.35L33 10l-1.45.55L31 12l-.55-1.45L29 10l1.45-.65L31 8z"/>
          <path d="M15 23l.5 1.2L16.7 24.7l-1.2.5L15 26.4l-.5-1.2L13.3 24.7l1.2-.5L15 23z"/>
          <path d="M36 22l.65 1.55L38.2 24.2l-1.55.65L36 26.4l-.65-1.55L33.8 24.2l1.55-.65L36 22z"/>
        </svg>
      </span>
      <span class="lamp-knob" aria-hidden="true">
        <svg class="lamp-knob-svg" viewBox="0 0 24 24" fill="none">
          <!-- Shade -->
          <path class="lamp-shade" d="M7.5 6.5h9l2.4 7.2H5.1l2.4-7.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
          <!-- Soft glow cone underneath shade (visible when ON) -->
          <path class="lamp-cone" d="M6.8 13.7h10.4l1.6 4.8H5.2l1.6-4.8Z"/>
          <!-- Stem & base -->
          <line x1="12" y1="13.7" x2="12" y2="19.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M8.8 19.6h6.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
          <!-- Pull cord -->
          <line class="lamp-cord" x1="15.2" y1="13.7" x2="15.2" y2="16.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          <circle class="lamp-cord-bead" cx="15.2" cy="16.9" r="0.9" fill="currentColor"/>
        </svg>
      </span>
    </button>
  `;
}

function getFixtureToggleSvg(fixtureType = "all") {
  switch (fixtureType) {
    case "flush-mount-lights":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
            <line x1="6.2" y1="15.4" x2="4.4" y2="17.8"/>
            <line x1="12" y1="16.8" x2="12" y2="20"/>
            <line x1="17.8" y1="15.4" x2="19.6" y2="17.8"/>
          </g>
          <line x1="3.5" y1="6.5" x2="20.5" y2="6.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
          <rect x="4.8" y="6.5" width="14.4" height="2.4" rx="0.8" fill="currentColor"/>
          <path class="bulb-glass" d="M5.6 8.9h12.8a6.4 6.4 0 0 1-12.8 0Z" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/>
        </svg>`;
    case "semi-flush-mount-lights":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="12" y1="19.4" x2="12" y2="21.5"/>
            <line x1="4.4" y1="16.5" x2="3.1" y2="18.2"/>
            <line x1="19.6" y1="16.5" x2="20.9" y2="18.2"/>
          </g>
          <rect x="8.2" y="3.2" width="7.6" height="2.2" rx="0.7" fill="currentColor"/>
          <path d="M12 5.4v6.8M12 8.8l-5.2 2.4M12 8.8l5.2 2.4" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>
          <circle class="bulb-glass" cx="5.8" cy="12.5" r="3" stroke="currentColor" stroke-width="1.45"/>
          <circle class="bulb-glass" cx="18.2" cy="12.5" r="3" stroke="currentColor" stroke-width="1.45"/>
          <circle class="bulb-glass" cx="12" cy="14.8" r="3" stroke="currentColor" stroke-width="1.45"/>
        </svg>`;
    case "recessed-lighting":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <line x1="8.2" y1="13.8" x2="5.6" y2="19.4"/>
            <line x1="12" y1="14.2" x2="12" y2="20.4"/>
            <line x1="15.8" y1="13.8" x2="18.4" y2="19.4"/>
          </g>
          <line x1="2.5" y1="6.8" x2="21.5" y2="6.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M6.2 6.8h11.6l-1.8 4.4H8L6.2 6.8Z" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" fill="rgba(0,0,0,0.08)"/>
          <ellipse class="bulb-glass" cx="12" cy="11.2" rx="4.2" ry="1.45" stroke="currentColor" stroke-width="1.35"/>
        </svg>`;
    case "chandeliers":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.35" stroke-linecap="round">
            <line x1="4.4" y1="7.2" x2="4.4" y2="5.2"/>
            <line x1="19.6" y1="7.2" x2="19.6" y2="5.2"/>
            <line x1="8.2" y1="5.8" x2="7.3" y2="4.1"/>
            <line x1="15.8" y1="5.8" x2="16.7" y2="4.1"/>
            <line x1="12" y1="19.4" x2="12" y2="21.4"/>
          </g>
          <path d="M9.6 3.2h4.8M12 3.2v12.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M12 13.6c-4.2 0-6.9-1.2-7.6-4.2M12 13.6c4.2 0 6.9-1.2 7.6-4.2M12 11.4c-2.3 0-3.5-1.1-3.8-3.4M12 11.4c2.3 0 3.5-1.1 3.8-3.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
          <circle class="bulb-glass" cx="4.4" cy="9.2" r="1.9" stroke="currentColor" stroke-width="1.3"/>
          <circle class="bulb-glass" cx="19.6" cy="9.2" r="1.9" stroke="currentColor" stroke-width="1.3"/>
          <circle class="bulb-glass" cx="8.2" cy="7.8" r="1.7" stroke="currentColor" stroke-width="1.3"/>
          <circle class="bulb-glass" cx="15.8" cy="7.8" r="1.7" stroke="currentColor" stroke-width="1.3"/>
          <circle class="bulb-glass" cx="12" cy="15.8" r="2.1" stroke="currentColor" stroke-width="1.35"/>
        </svg>`;
    case "pendant-lights":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <line x1="8" y1="17.8" x2="6.1" y2="20.6"/>
            <line x1="12" y1="18.2" x2="12" y2="21.2"/>
            <line x1="16" y1="17.8" x2="17.9" y2="20.6"/>
          </g>
          <path d="M9.6 2.8h4.8M12 2.8v4.8" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>
          <rect x="10.2" y="7.2" width="3.6" height="2.2" rx="0.6" fill="currentColor"/>
          <path class="bulb-glass" d="M6.2 15.6c0-3.7 2.6-6.2 5.8-6.2s5.8 2.5 5.8 6.2H6.2Z" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/>
          <circle class="bulb-glass" cx="12" cy="16.2" r="1.5" stroke="currentColor" stroke-width="1.1"/>
        </svg>`;
    case "led-panel-lights":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <line x1="6.8" y1="16.4" x2="5.4" y2="19.6"/>
            <line x1="12" y1="17.2" x2="12" y2="20.6"/>
            <line x1="17.2" y1="16.4" x2="18.6" y2="19.6"/>
          </g>
          <polygon class="bulb-glass" points="3,10.5 9.8,6.2 21,9.5 14.2,14.6" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>
          <path d="M3 10.5v1.6l11.2 4.1 6.8-5.1V9.5" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/>
        </svg>`;
    case "track-lights":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
            <line x1="6.6" y1="15.4" x2="5.4" y2="19.2"/>
            <line x1="12.1" y1="15.4" x2="11.4" y2="19.4"/>
            <line x1="17.6" y1="15.4" x2="19" y2="19.2"/>
          </g>
          <rect x="2.6" y="4.8" width="18.8" height="2.4" rx="0.6" fill="currentColor"/>
          <path d="M6.8 7.2v2.4M12 7.2v2.4M17.2 7.2v2.4" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>
          <path class="bulb-glass" d="M5.2 9.4h3.2l.6 4.8H4.6l.6-4.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
          <path class="bulb-glass" d="M10.4 9.4h3.2l.6 4.8H9.8l.6-4.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
          <path class="bulb-glass" d="M15.6 9.4h3.2l.6 4.8h-4.4l.6-4.8Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
        </svg>`;
    case "bulbs":
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
            <line x1="12" y1="1.3" x2="12" y2="3.1"/>
            <line x1="4.8" y1="4.6" x2="6.1" y2="5.9"/>
            <line x1="19.2" y1="4.6" x2="17.9" y2="5.9"/>
            <line x1="2.8" y1="11.2" x2="4.6" y2="11.2"/>
            <line x1="21.2" y1="11.2" x2="19.4" y2="11.2"/>
          </g>
          <path class="bulb-glass" d="M12 4.6c-2.9 0-4.9 2.3-4.9 5.5 0 2.1 1.1 3.7 1.8 5 .3.5.5 1.1.5 1.8h5.2c0-.7.2-1.3.5-1.8.7-1.3 1.8-2.9 1.8-5 0-3.2-2-5.5-4.9-5.5Z" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/>
          <path class="bulb-filament" d="M10.7 8.4c2.6 0 2.6 1.6 0 1.6s2.6 1.6 0 1.6 2.6 1.6 0 1.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          <path class="bulb-base" d="M9.7 18.8h4.6M10.1 20.6h3.8M10.9 22.1h2.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>`;
    default:
      return `
        <svg class="bulb-svg" width="20" height="20" viewBox="0 0 24 24" fill="none">
          <g class="bulb-rays" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <line x1="12" y1="1.6" x2="12" y2="3.6"/>
            <line x1="4.7" y1="4.7" x2="6.1" y2="6.1"/>
            <line x1="19.3" y1="4.7" x2="17.9" y2="6.1"/>
            <line x1="2.2" y1="11.2" x2="4.2" y2="11.2"/>
            <line x1="21.8" y1="11.2" x2="19.8" y2="11.2"/>
          </g>
          <path class="bulb-glass" d="M12 5.4a5.6 5.6 0 0 0-3.45 10.02c.66.52 1.05 1.13 1.1 1.98h4.7c.05-.85.44-1.46 1.1-1.98A5.6 5.6 0 0 0 12 5.4Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/>
          <path class="bulb-filament" d="M10.4 13.8l.9-2.2.7 1.3.7-1.3.9 2.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
          <path class="bulb-base" d="M9.7 19.6h4.6M10.5 21.8h3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>`;
  }
}

export function renderLightModeButtons(activeMode, groupLabel = "Global light mode", fixtureType = "all") {
  const modes = [
    { id: "off", label: "OFF", full: "Off (Dark)" },
    { id: "warm", label: "Warm", full: "Warm / Cozy (2700K)" },
    { id: "neutral", label: "Neutral", full: "Neutral / Work (4000K)" },
    { id: "bright", label: "Bright", full: "Bright / Lumens (5500K)" }
  ];
  const stopIdx = Math.max(0, modes.findIndex(m => m.id === activeMode));
  const curId = modes[stopIdx].id;

  return `
    <div class="bulb-toggle" role="radiogroup" aria-label="${esc(groupLabel)}" data-active-mode="${esc(curId)}" data-fixture-type="${esc(fixtureType)}" style="--stop:${stopIdx};">
      <div class="bulb-track">
        <span class="bulb-thumb" aria-hidden="true">
          ${getFixtureToggleSvg(fixtureType)}
        </span>
        ${modes.map(m => `
          <button type="button" class="bulb-stop-hit ${curId === m.id ? "active" : ""}" role="radio" data-mode-pill="${m.id}" data-action="set-global-mode" data-mode="${m.id}" aria-checked="${curId === m.id}" aria-label="${esc(m.full)}" title="${esc(m.full)}">
            <span class="bulb-detent" aria-hidden="true"></span>
          </button>
        `).join("")}
      </div>
      <div class="bulb-labels" aria-hidden="true">
        ${modes.map(m => `
          <button type="button" class="bulb-label-btn ${curId === m.id ? "active" : ""}" tabindex="-1" data-action="set-global-mode" data-mode="${m.id}">${m.label}</button>
        `).join("")}
      </div>
    </div>
  `;
}

export function renderProductCard(product, rankIndex = null) {
  const mode = getProductMode(product);
  const stock = getStockStatus(product);
  const isSaved = state.wishlist.includes(product.id);

  return `
    <article class="product-card" data-product-id="${esc(product.id)}">
      <button type="button" class="product-media-btn" data-action="open-quick-view" data-id="${esc(product.id)}" aria-label="View details for ${esc(product.name)}">
        ${renderMediaBox(product, mode)}
      </button>
      <div class="product-info">
        <div class="product-meta">
          <span>${esc(getCategoryName(product.category))}</span>
          <span class="tabular">${rankIndex !== null ? `#${rankIndex + 1} · ` : ""}${product.sales} sold</span>
        </div>
        <h3 class="product-title">
          <button type="button" class="product-title-btn" data-action="open-quick-view" data-id="${esc(product.id)}">${esc(product.name)}</button>
        </h3>
        <div class="product-price-row">
          <span class="product-price tabular">${formatMoney(product.price)}</span>
          <span class="status-cell ${stock.cls}">${stock.label} (${product.stock})</span>
        </div>
      </div>
      <div class="product-actions">
        <button type="button" class="btn btn-primary btn-sm" data-action="add-to-cart" data-id="${esc(product.id)}" ${product.stock <= 0 ? "disabled" : ""}>
          ${product.stock <= 0 ? "Out of stock" : "Add to cart"}
        </button>
        <button type="button" class="btn btn-sm" data-action="open-quick-view" data-id="${esc(product.id)}" aria-label="Quick view ${esc(product.name)}">View</button>
        <button type="button" class="btn btn-sm" data-action="toggle-wishlist" data-id="${esc(product.id)}" aria-pressed="${isSaved}" aria-label="${isSaved ? "Remove from wishlist" : "Save to wishlist"}: ${esc(product.name)}">
          ${isSaved ? "Saved" : "Save"}
        </button>
      </div>
    </article>
  `;
}

export function renderTypeSidebar(activeType = "all", extraHtml = "") {
  const activeProducts = state.products.filter(p => p.status !== "Archived");
  const countAll = activeProducts.length;
  const items = state.categories.map(cat => {
    const count = activeProducts.filter(p => p.category === cat.id).length;
    const isActive = activeType === cat.id;
    return `
      <li>
        <button type="button" class="sidebar-item ${isActive ? "active" : ""}" data-action="select-type" data-type="${esc(cat.id)}" aria-current="${isActive ? "true" : "false"}">
          <span>${esc(cat.name)}</span>
          <span class="sidebar-count tabular">${count}</span>
        </button>
      </li>
    `;
  }).join("");

  return `
    <aside class="sidebar" aria-label="Lighting categories">
      <div class="sidebar-title">
        <span>Types of lights</span>
        <span class="sidebar-count tabular">${state.categories.length}</span>
      </div>
      <ul class="sidebar-list">
        <li>
          <button type="button" class="sidebar-item ${activeType === "all" ? "active" : ""}" data-action="select-type" data-type="all" aria-current="${activeType === "all" ? "true" : "false"}">
            <span>All lighting types</span>
            <span class="sidebar-count tabular">${countAll}</span>
          </button>
        </li>
        ${items}
      </ul>
      ${extraHtml}
    </aside>
  `;
}

export function renderMobileTypeBar(activeType = "all") {
  const opts = state.categories.map(c =>
    `<option value="${esc(c.id)}" ${activeType === c.id ? "selected" : ""}>${esc(c.name)}</option>`
  ).join("");
  return `
    <div class="mobile-filter-bar">
      <label for="mobile-type-select" class="sr-only">Filter by lighting type</label>
      <select id="mobile-type-select" class="btn" style="flex:1; justify-content:flex-start;" data-action="mobile-type-change">
        <option value="all" ${activeType === "all" ? "selected" : ""}>All lighting types</option>
        ${opts}
      </select>
    </div>
  `;
}

/* ==========================================================================
   Modal Renderers (Standard E-Commerce Modals)
   ========================================================================== */

function modalShell({ id, title, bodyHtml, footerHtml = "", sizeClass = "" }) {
  return `
    <div class="modal-dialog ${sizeClass}" role="dialog" aria-modal="true" aria-labelledby="${id}-title" tabindex="-1">
      <div class="modal-header">
        <h2 id="${id}-title">${esc(title)}</h2>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close modal">Close</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
    </div>
  `;
}

export function buildAuthRequiredModal(productId = null, actionLabel = "view product details") {
  const p = productId ? state.products.find(x => x.id === productId) : null;
  const previewHtml = p ? `
    <div class="wf-box row-wrap" style="gap:0.85rem; padding:0.75rem 1rem; flex-wrap:nowrap;">
      <div style="width:62px; flex-shrink:0;">${renderMediaBox(p, state.settings.globalLightMode || "warm", "1:1")}</div>
      <div class="stack-2" style="gap:0.15rem;">
        <strong class="text-sm">${esc(p.name)}</strong>
        <span class="text-sm muted">${esc(getCategoryName(p.category))} &middot; ${formatMoney(p.price)}</span>
      </div>
    </div>
  ` : "";

  const body = `
    <div class="stack-3">
      ${previewHtml}
      <p class="text-sm muted" style="margin:0;">
        You are browsing as a <strong>${state.user.isDemo ? "Demo user" : "Guest"}</strong>. Home, Products, and About are open to explore, but you need to sign in or create an account to ${esc(actionLabel)}.
      </p>
    </div>
  `;
  const footer = `
    <button type="button" class="btn" data-action="close-modal">Keep browsing</button>
    <a href="#/register" class="btn" data-action="close-modal">Register</a>
    <a href="#/login" class="btn btn-primary" data-action="close-modal">Sign in</a>
  `;
  return modalShell({ id: "auth-required-modal", title: "Sign in to proceed", bodyHtml: body, footerHtml: footer });
}

export function buildQuickViewModal(productId) {
  const p = state.products.find(x => x.id === productId);
  if (!p) return "";
  const mode = getProductMode(p);
  const stock = getStockStatus(p);
  const modeTabs = ["off", "warm", "neutral", "bright"].map(m => `
    <button type="button" class="seg-btn ${mode === m ? "active" : ""}" data-action="set-card-mode-modal" data-id="${esc(p.id)}" data-mode="${m}">${LIGHT_MODE_META[m].label}</button>
  `).join("");

  const body = `
    <div class="qv-grid">
      <div class="stack-3">
        ${renderMediaBox(p, mode, "1:1 · Quick View Box")}
        <div class="segmented" style="width:100%; display:grid; grid-template-columns:repeat(4,1fr);">
          ${modeTabs}
        </div>
        <button type="button" class="btn btn-sm btn-block" data-action="open-compare" data-id="${esc(p.id)}">Compare all 4 light modes</button>
      </div>
      <div class="stack-3">
        <div class="text-sm muted">${esc(getCategoryName(p.category))} &middot; ${esc(p.sku)}</div>
        <h3 style="font-size:1.35rem;">${esc(p.name)}</h3>
        <div class="row-wrap">
          <span class="tabular" style="font-size:1.25rem; font-weight:700;">${formatMoney(p.price)}</span>
          <span class="status-cell ${stock.cls}">${stock.label} (${p.stock} units)</span>
        </div>
        <p class="text-sm muted" style="margin:0;">${esc(p.description)}</p>
        <div class="table-wrap">
          <table class="data-table">
            <tbody>
              <tr><th>Finish</th><td>${esc(p.finishPlaceholder)}</td></tr>
              <tr><th>Wattage</th><td>${esc(p.wattagePlaceholder)}</td></tr>
              <tr><th>Dimensions</th><td>${esc(p.dimensionsPlaceholder)}</td></tr>
              <tr><th>Total Sales</th><td class="tabular">${p.sales} units</td></tr>
            </tbody>
          </table>
        </div>
        <div class="form-field">
          <label for="qv-qty">Quantity</label>
          <input id="qv-qty" type="number" min="1" max="${Math.max(1, p.stock)}" value="1" ${p.stock <= 0 ? "disabled" : ""}>
        </div>
      </div>
    </div>
  `;

  const footer = `
    <button type="button" class="btn" data-action="toggle-wishlist" data-id="${esc(p.id)}">${state.wishlist.includes(p.id) ? "Remove saved" : "Save item"}</button>
    <button type="button" class="btn btn-primary" data-action="qv-add-to-cart" data-id="${esc(p.id)}" ${p.stock <= 0 ? "disabled" : ""}>${p.stock <= 0 ? "Out of stock" : "Add to cart"}</button>
  `;
  return modalShell({ id: "qv-modal", title: "Product Quick View", bodyHtml: body, footerHtml: footer, sizeClass: "modal-lg" });
}

export function buildCompareModesModal(productId) {
  const p = state.products.find(x => x.id === productId);
  if (!p) return "";
  const cards = ["off", "warm", "neutral", "bright"].map(m => `
    <div class="stack-2">
      ${renderMediaBox(p, m, LIGHT_MODE_META[m].label)}
      <div class="text-sm" style="font-weight:600; text-align:center;">${LIGHT_MODE_META[m].full}</div>
    </div>
  `).join("");
  return modalShell({
    id: "compare-modal",
    title: `Light Mode Comparison: ${p.name}`,
    bodyHtml: `<div class="compare-grid">${cards}</div><p class="text-sm muted" style="margin:1rem 0 0;">[Template box showing how OFF, Warm, Neutral, and Bright product states line up side-by-side.]</p>`,
    footerHtml: `<button type="button" class="btn" data-action="open-quick-view" data-id="${esc(p.id)}">Back to quick view</button><button type="button" class="btn btn-primary" data-action="close-modal">Done</button>`,
    sizeClass: "modal-lg"
  });
}

export function buildCartDrawerModal() {
  const totals = getCartTotals();
  let body = "";
  if (state.cart.length === 0) {
    body = `
      <div class="wf-placeholder" style="min-height:180px;">
        <strong>Your cart is empty</strong>
        <span>[Placeholder box: browse lighting categories to add items]</span>
      </div>
    `;
  } else {
    const rows = state.cart.map(item => {
      const p = state.products.find(pr => pr.id === item.productId);
      if (!p) return "";
      return `
        <div class="cart-row">
          <div style="width:64px;">${renderMediaBox(p, item.mode, "Thumb")}</div>
          <div class="stack-2" style="gap:0.2rem;">
            <strong class="text-sm">${esc(p.name)}</strong>
            <span class="text-sm muted">${esc(LIGHT_MODE_META[item.mode]?.full || item.mode)}</span>
            <div class="row-wrap" style="margin-top:0.25rem;">
              <div class="qty-stepper">
                <button type="button" data-action="cart-qty" data-id="${esc(p.id)}" data-mode="${esc(item.mode)}" data-delta="-1" aria-label="Decrease quantity">-</button>
                <span class="tabular">${item.qty}</span>
                <button type="button" data-action="cart-qty" data-id="${esc(p.id)}" data-mode="${esc(item.mode)}" data-delta="1" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="btn btn-sm" data-action="cart-remove" data-id="${esc(p.id)}" data-mode="${esc(item.mode)}">Remove</button>
            </div>
          </div>
          <div class="tabular" style="font-weight:700; font-size:var(--text-sm);">${formatMoney(p.price * item.qty)}</div>
        </div>
      `;
    }).join("");

    body = `
      <div>${rows}</div>
      <div class="wf-box" style="margin-top:1rem;">
        <form id="promo-form" class="row-wrap" style="margin-bottom:0.75rem;">
          <label for="promo-input" class="sr-only">Promo code</label>
          <input id="promo-input" type="text" placeholder="Promo code (try LIGHT10)" value="${esc(state.promoCode)}" style="flex:1; min-height:34px; padding:0 0.65rem; border:1px solid var(--border-strong); border-radius:var(--radius-sm); background:var(--bg-page); font-size:var(--text-sm);">
          <button type="submit" class="btn btn-sm">Apply</button>
        </form>
        <div class="stack-2 text-sm">
          <div class="row-between"><span class="muted">Subtotal</span><span class="tabular">${formatMoney(totals.subtotal)}</span></div>
          ${totals.discount > 0 ? `<div class="row-between"><span class="muted">Promo (LIGHT10)</span><span class="tabular">-${formatMoney(totals.discount)}</span></div>` : ""}
          <div class="row-between"><span class="muted">Shipping (${esc(state.settings.defaultShipping)})</span><span class="tabular">${totals.shipping === 0 ? "Free" : formatMoney(totals.shipping)}</span></div>
          <div class="row-between"><span class="muted">VAT (12% PH)</span><span class="tabular">${formatMoney(totals.tax)}</span></div>
          <div class="row-between" style="border-top:1px solid var(--border-default); padding-top:0.5rem; font-weight:700; font-size:var(--text-body);">
            <span>Total</span><span class="tabular">${formatMoney(totals.total)}</span>
          </div>
        </div>
      </div>
    `;
  }

  const footer = state.cart.length === 0
    ? `<button type="button" class="btn btn-primary" data-action="close-modal">Continue shopping</button>`
    : `<button type="button" class="btn" data-action="clear-cart-confirm">Clear cart</button><button type="button" class="btn btn-primary" data-action="open-checkout">Proceed to checkout</button>`;

  return modalShell({ id: "cart-modal", title: `Shopping Cart (${totals.count})`, bodyHtml: body, footerHtml: footer, sizeClass: "modal-drawer" });
}

export function buildCheckoutModal() {
  const totals = getCartTotals();
  const body = `
    <form id="checkout-form" class="stack-4" novalidate>
      <div class="wf-box-highlight text-sm">
        <strong>Template Checkout Notice:</strong> No real payment is processed. Submitting creates a placeholder order and updates inventory stock live.
      </div>
      <div class="form-grid">
        <div class="form-field">
          <label for="co-name">Full name <span aria-hidden="true">*</span></label>
          <input id="co-name" type="text" required value="${esc(state.user.fullName)}">
        </div>
        <div class="form-field">
          <label for="co-email">Email <span aria-hidden="true">*</span></label>
          <input id="co-email" type="email" required value="${esc(state.user.email)}">
        </div>
        <div class="form-field full">
          <label for="co-address">Shipping address <span aria-hidden="true">*</span></label>
          <input id="co-address" type="text" required value="${esc(state.user.addresses[0]?.line1 || "[Street Address Placeholder]")}">
        </div>
        <div class="form-field">
          <label for="co-ship">Delivery method</label>
          <select id="co-ship">
            <option value="standard" ${state.settings.defaultShipping === "standard" ? "selected" : ""}>Standard Shipping PH (3-5 days · ₱150 / Free ≥ ₱5,000)</option>
            <option value="express" ${state.settings.defaultShipping === "express" ? "selected" : ""}>Express Delivery (Metro Cebu / NCR · ₱350)</option>
          </select>
        </div>
        <div class="form-field">
          <label for="co-pay">Payment method</label>
          <select id="co-pay">
            <option value="gcash">GCash</option>
            <option value="maya">Maya</option>
            <option value="bank">Bank Transfer (BDO / BPI / UnionBank)</option>
            <option value="card">Credit / Debit Card</option>
            <option value="cod">Cash on Delivery (COD)</option>
          </select>
        </div>
      </div>
      <div class="wf-box">
        <div class="row-between text-sm">
          <span>Order items (${totals.count})</span>
          <strong class="tabular">${formatMoney(totals.total)}</strong>
        </div>
      </div>
    </form>
  `;
  const footer = `
    <button type="button" class="btn" data-action="open-cart">Back to cart</button>
    <button type="submit" form="checkout-form" class="btn btn-primary">Place placeholder order</button>
  `;
  return modalShell({ id: "checkout-modal", title: "Checkout", bodyHtml: body, footerHtml: footer, sizeClass: "modal-lg" });
}

export function buildOrderConfirmModal(order) {
  const body = `
    <div class="stack-4" style="text-align:center;">
      <div class="wf-box-highlight">
        <div class="text-sm muted">Order reference</div>
        <div class="tabular" style="font-size:1.5rem; font-weight:700; margin-top:0.25rem;">${esc(order.id)}</div>
      </div>
      <p class="text-sm muted" style="margin:0;">Placeholder order saved for <strong>${esc(order.customer)}</strong> (${order.items} items, <span class="tabular">${formatMoney(order.total)}</span>). You can review it in your Profile order history.</p>
    </div>
  `;
  return modalShell({
    id: "order-confirm-modal",
    title: "Order Confirmed",
    bodyHtml: body,
    footerHtml: `<a href="#/profile" class="btn" data-action="close-modal">View order history</a><button type="button" class="btn btn-primary" data-action="close-modal">Continue shopping</button>`
  });
}

export function buildSearchModal() {
  const historyHtml = state.searchHistory.length
    ? `<div class="stack-2"><div class="text-sm" style="font-weight:600;">Recent searches</div><div class="row-wrap">${state.searchHistory.map(q => `<button type="button" class="btn btn-sm" data-action="run-search-term" data-term="${esc(q)}">${esc(q)}</button>`).join("")}</div></div>`
    : `<div class="text-sm muted">No recent searches yet.</div>`;

  const body = `
    <form id="modal-search-form" class="stack-4">
      <div class="form-field">
        <label for="modal-search-input">Search catalog by product name, SKU, or lighting type</label>
        <input id="modal-search-input" type="search" placeholder="e.g. Pendant, SKU-BL-001, Chandelier...">
      </div>
      ${historyHtml}
      <div class="stack-2">
        <div class="text-sm" style="font-weight:600;">Browse lighting types</div>
        <div class="row-wrap">
          ${state.categories.map(c => `<button type="button" class="btn btn-sm" data-action="select-type-close" data-type="${esc(c.id)}">${esc(c.name)}</button>`).join("")}
        </div>
      </div>
    </form>
  `;
  return modalShell({
    id: "search-modal",
    title: "Quick Search",
    bodyHtml: body,
    footerHtml: `<button type="button" class="btn" data-action="close-modal">Cancel</button><button type="submit" form="modal-search-form" class="btn btn-primary">Search products</button>`
  });
}

export function buildCookiesModal() {
  const s = state.settings;
  const body = `
    <div class="stack-2">
      <p class="text-sm muted" style="margin:0 0 0.5rem;">[Standard e-commerce privacy consent box. Choose which cookie categories remain active.]</p>
      <div class="setting-row">
        <div class="setting-text"><strong>Essential cookies</strong><span>Required for cart, session, and theme settings.</span></div>
        <span class="status-cell status-ok">Always on</span>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Analytics cookies</strong><span>Anonymous storefront metrics placeholder.</span></div>
        <label class="switch-input"><input type="checkbox" id="ck-analytics" ${s.cookieAnalytics ? "checked" : ""}><span class="switch-slider"></span></label>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>Marketing cookies</strong><span>Personalized offers and ad consent placeholder.</span></div>
        <label class="switch-input"><input type="checkbox" id="ck-marketing" ${s.cookieMarketing ? "checked" : ""}><span class="switch-slider"></span></label>
      </div>
    </div>
  `;
  const footer = `
    <button type="button" class="btn" data-action="cookies-reject">Reject optional</button>
    <button type="button" class="btn" data-action="cookies-save">Save preferences</button>
    <button type="button" class="btn btn-primary" data-action="cookies-accept">Accept all</button>
  `;
  return modalShell({ id: "cookies-modal", title: "Cookie & Privacy Preferences", bodyHtml: body, footerHtml: footer });
}

export function buildNewsletterModal() {
  const body = `
    <form id="newsletter-form" class="stack-4">
      <div class="wf-box-highlight text-sm">
        <strong>[Promo Highlight Box]</strong> Get 10% off placeholder order with code <code>LIGHT10</code>.
      </div>
      <div class="form-field">
        <label for="nl-email">Email address</label>
        <input id="nl-email" type="email" required placeholder="name@example.com">
      </div>
      <label class="checkbox-row">
        <input id="nl-consent" type="checkbox" required>
        <span>I agree to receive placeholder updates and promotions.</span>
      </label>
    </form>
  `;
  return modalShell({
    id: "newsletter-modal",
    title: "Newsletter Signup Modal",
    bodyHtml: body,
    footerHtml: `<button type="button" class="btn" data-action="close-modal">No thanks</button><button type="submit" form="newsletter-form" class="btn btn-primary">Subscribe</button>`
  });
}

export function buildForgotPasswordModal() {
  const body = `
    <form id="forgot-form" class="stack-3">
      <p class="text-sm muted" style="margin:0;">Enter your email address and we will display a placeholder reset link confirmation.</p>
      <div class="form-field">
        <label for="fp-email">Account email</label>
        <input id="fp-email" type="email" required placeholder="user@example.com">
      </div>
    </form>
  `;
  return modalShell({
    id: "forgot-modal",
    title: "Reset Password",
    bodyHtml: body,
    footerHtml: `<button type="button" class="btn" data-action="close-modal">Cancel</button><button type="submit" form="forgot-form" class="btn btn-primary">Send reset link</button>`
  });
}

export function buildConfirmModal({ title, message, confirmLabel = "Confirm", danger = false, confirmAction, payload = "" }) {
  return modalShell({
    id: "confirm-modal",
    title,
    bodyHtml: `<p class="text-sm muted" style="margin:0;">${esc(message)}</p>`,
    footerHtml: `
      <button type="button" class="btn" data-action="close-modal">Cancel</button>
      <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-action="${esc(confirmAction)}" data-payload="${esc(payload)}">${esc(confirmLabel)}</button>
    `
  });
}

export function buildProductEditorModal(productId = null) {
  const editing = productId ? state.products.find(p => p.id === productId) : null;
  const p = editing || {
    id: "",
    sku: `SKU-NEW-${String(state.products.length + 1).padStart(3, "0")}`,
    name: "",
    category: state.categories[0]?.id || "flush-mount-lights",
    price: 0,
    stock: 0,
    lowStockThreshold: 5,
    sales: 0,
    status: "Active",
    featured: false,
    finishPlaceholder: "[Finish Name]",
    wattagePlaceholder: "[00W LED]",
    dimensionsPlaceholder: "[00 cm]",
    description: "[Product description placeholder.]"
  };

  const catOpts = state.categories.map(c =>
    `<option value="${esc(c.id)}" ${p.category === c.id ? "selected" : ""}>${esc(c.name)}</option>`
  ).join("");

  const body = `
    <form id="admin-product-form" class="form-grid" novalidate>
      <input type="hidden" id="ap-id" value="${esc(p.id)}">
      <div class="form-field">
        <label for="ap-name">Product name <span aria-hidden="true">*</span></label>
        <input id="ap-name" type="text" required value="${esc(p.name)}" placeholder="[New Fixture Name]">
      </div>
      <div class="form-field">
        <label for="ap-sku">SKU <span aria-hidden="true">*</span></label>
        <input id="ap-sku" type="text" required value="${esc(p.sku)}">
      </div>
      <div class="form-field">
        <label for="ap-cat">Lighting type</label>
        <select id="ap-cat">${catOpts}</select>
      </div>
      <div class="form-field">
        <label for="ap-status">Status</label>
        <select id="ap-status">
          <option value="Active" ${p.status === "Active" ? "selected" : ""}>Active</option>
          <option value="Draft" ${p.status === "Draft" ? "selected" : ""}>Draft</option>
          <option value="Archived" ${p.status === "Archived" ? "selected" : ""}>Archived</option>
        </select>
      </div>
      <div class="form-field">
        <label for="ap-price">Price (PHP ₱)</label>
        <input id="ap-price" type="number" step="0.01" min="0" value="${p.price}">
      </div>
      <div class="form-field">
        <label for="ap-stock">Stock quantity</label>
        <input id="ap-stock" type="number" min="0" value="${p.stock}">
      </div>
      <div class="form-field">
        <label for="ap-low">Low-stock alert threshold</label>
        <input id="ap-low" type="number" min="0" value="${p.lowStockThreshold}">
      </div>
      <div class="form-field">
        <label for="ap-sales">Total sales count</label>
        <input id="ap-sales" type="number" min="0" value="${p.sales}">
      </div>
      <div class="form-field">
        <label for="ap-finish">Finish placeholder</label>
        <input id="ap-finish" type="text" value="${esc(p.finishPlaceholder)}">
      </div>
      <div class="form-field">
        <label for="ap-watt">Wattage placeholder</label>
        <input id="ap-watt" type="text" value="${esc(p.wattagePlaceholder)}">
      </div>
      <div class="form-field full">
        <label for="ap-desc">Description placeholder</label>
        <textarea id="ap-desc">${esc(p.description)}</textarea>
      </div>
      <div class="form-field full">
        <div class="wf-box" style="padding:0.75rem 1rem;">
          <div class="row-wrap" style="gap:0.85rem; flex-wrap:nowrap;">
            <div style="width:68px; flex-shrink:0;">
              ${editing ? renderMediaBox(editing, state.settings.globalLightMode || "warm", "1:1") : `<div class="wf-placeholder" style="width:68px; height:68px; padding:0.25rem; font-size:0.7rem;"><span>[NEW 1:1]</span></div>`}
            </div>
            <div class="stack-2" style="gap:0.15rem;">
              <strong class="text-sm">Asset slot (${state.settings.previewRealAssets ? "Real Images" : "Wireframe Boxes"})</strong>
              <span class="text-sm muted">${p.assetPrefix ? `Path: <code>${esc(p.assetPrefix)}-{off,on-warm,on-neutral,on-bright}.jpg</code>` : "[Placeholder box only: no real image files assigned yet]"}</span>
            </div>
          </div>
        </div>
      </div>
      <div class="form-field full">
        <label class="checkbox-row">
          <input id="ap-featured" type="checkbox" ${p.featured ? "checked" : ""}>
          <span>Highlight in Popular / Featured placements</span>
        </label>
      </div>
    </form>
  `;
  return modalShell({
    id: "admin-product-modal",
    title: editing ? `Edit Product: ${editing.sku}` : "Add New Product",
    bodyHtml: body,
    footerHtml: `<button type="button" class="btn" data-action="close-modal">Cancel</button><button type="submit" form="admin-product-form" class="btn btn-primary">${editing ? "Save changes" : "Create product"}</button>`,
    sizeClass: "modal-lg"
  });
}
