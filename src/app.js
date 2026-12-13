import { PLANS, createLicence, formatUGX, isLicenceActive } from "./licensing.js";
import "./styles.css";

const STORAGE_KEY = "joes-tradebot-studio-demo-v1";
const app = document.querySelector("#app");
const state = { page: "overview", billing: "subscription", licences: loadLicences() };

function loadLicences() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []; }
  catch { return []; }
}
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.licences)); }
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function dateLabel(value) {
  return value ? new Date(value).toLocaleDateString() : "No expiry";
}
function navItem(id, label, icon) {
  return `<button class="nav-item ${state.page === id ? "active" : ""}" data-page="${id}"><span>${icon}</span>${label}</button>`;
}
function shell(content) {
  app.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <a class="brand" href="#" data-page="overview"><span class="brand-mark">JT</span><span><b>JOES</b><small>TRADEBOT STUDIO</small></span></a>
        <div class="workspace-label">WORKSPACE</div>
        <nav>${navItem("overview", "Overview", "▦")}${navItem("bots", "Bot products", "⌘")}${navItem("licences", "Licences", "▤")}${navItem("pricing", "Plans & pricing", "◇")}</nav>
        <div class="sidebar-bottom"><div class="demo-pill"><i></i> DEMO ENVIRONMENT</div><p>Services with precision and care.</p></div>
      </aside>
      <main class="main">
        <header class="topbar"><div><span class="eyebrow">JOES TECHNOLOGIES</span><h1>${pageTitle()}</h1></div><div class="top-actions"><span class="status-chip">● Prototype</span><div class="avatar">JT</div></div></header>
        <section class="content">${content}</section>
        <footer>© ${new Date().getFullYear()} JOES TECHNOLOGIES <span>Trade software. Built with discipline.</span></footer>
      </main>
    </div>`;
}
function pageTitle() {
  return ({ overview: "Overview", bots: "Bot products", licences: "Licence management", pricing: "Plans & pricing" })[state.page];
}
function overview() {
  const active = state.licences.filter(item => isLicenceActive(item)).length;
  const subscriptions = state.licences.filter(item => item.type === "subscription").length;
  const lifetime = state.licences.filter(item => item.type === "lifetime").length;
  return `
    <div class="welcome"><div><span class="eyebrow light">TRADING SOFTWARE MANAGEMENT</span><h2>Build. License. Trade.</h2><p>Manage trading bot products and the licences that power client access.</p></div><button class="button button-light" data-page="licences">＋ Issue a licence</button></div>
    <div class="stats-grid">
      ${stat("Total licences", state.licences.length, "Across all bot products", "▤")}
      ${stat("Active licences", active, "Currently valid in this demo", "✓")}
      ${stat("Subscriptions", subscriptions, "Recurring access", "↻")}
      ${stat("Lifetime purchases", lifetime, "Permanent version access", "∞")}
    </div>
    <div class="section-heading"><div><h3>Getting started</h3><p>Your first product and licensing workspace.</p></div></div>
    <div class="quick-grid">
      <article class="panel quick-card"><span class="quick-icon">⌘</span><h3>Set up bot products</h3><p>Register the bots you develop and define the product tiers available to clients.</p><button class="text-button" data-page="bots">View bot products →</button></article>
      <article class="panel quick-card"><span class="quick-icon">▤</span><h3>Issue client licences</h3><p>Create monthly subscriptions or permanent licences for a purchased bot version.</p><button class="text-button" data-page="licences">Manage licences →</button></article>
      <article class="panel quick-card"><span class="quick-icon">◇</span><h3>Choose a pricing model</h3><p>Compare recurring subscription pricing with one-time lifetime purchases.</p><button class="text-button" data-page="pricing">Explore plans →</button></article>
    </div>
    <div class="notice"><b>Prototype notice</b><span>This first release stores demo licence records in this browser only. It does not process payments, securely validate licences online or activate trading terminals.</span></div>`;
}
function stat(label, value, helper, icon) {
  return `<article class="panel stat-card"><div class="stat-top"><span>${label}</span><b>${icon}</b></div><strong>${value}</strong><small>${helper}</small></article>`;
}
function bots() {
  const products = [
    ["JOES MT5 Bot Framework", "MetaTrader 5 · Expert Advisor", "In development", "MT5"],
    ["JOES MT4 Bot Framework", "MetaTrader 4 · Expert Advisor", "Planned", "MT4"],
    ["JOES TradingView Signals", "TradingView · Pine Script", "Planned", "TV"],
    ["JOES Python Trading Engine", "Python · Broker / exchange APIs", "Planned", "PY"]
  ];
  return `<div class="section-heading"><div><h3>Trading bot catalogue</h3><p>Products planned for development and commercial licensing.</p></div><span class="count-chip">4 products</span></div>
    <div class="product-grid">${products.map(([name,desc,status,tag]) => `<article class="panel product-card"><div class="product-top"><span class="product-tag">${tag}</span><span class="small-status">${status}</span></div><h3>${name}</h3><p>${desc}</p><div class="product-foot"><span>Subscription + lifetime</span><span>›</span></div></article>`).join("")}</div>
    <div class="notice"><b>Development scope</b><span>MT5 is the first implementation target. MT4, TradingView and Python adapters will be added in later milestones.</span></div>`;
}
function licences() {
  const rows = state.licences.map(item => {
    const active = isLicenceActive(item);
    return `<tr><td><b>${escapeHtml(item.customer)}</b><small>${escapeHtml(item.email)}</small></td><td>${escapeHtml(item.bot)}</td><td><span class="type-pill ${item.type}">${item.type === "lifetime" ? "Lifetime" : "Monthly"}</span></td><td>${escapeHtml(item.planName)}</td><td>${dateLabel(item.expiresAt)}</td><td><span class="state ${active ? "active" : "expired"}">${active ? "Active" : "Expired"}</span></td><td><button class="icon-button" data-copy="${escapeHtml(item.key)}" title="Copy licence key">⧉</button></td></tr>`;
  }).join("");
  return `<div class="section-heading"><div><h3>Client licences</h3><p>Issue and review monthly and lifetime demo licences.</p></div><button class="button button-primary" id="new-licence">＋ Create licence</button></div>
    <div class="panel table-panel"><div class="table-title"><b>All licences</b><span>${state.licences.length} records</span></div><div class="table-wrap"><table><thead><tr><th>CLIENT</th><th>BOT</th><th>TYPE</th><th>PLAN</th><th>EXPIRES</th><th>STATUS</th><th>KEY</th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="empty">No licences yet. Create a demo licence to test the workflow.</td></tr>'}</tbody></table></div></div>
    <div class="notice"><b>Licence enforcement is not live</b><span>These records are local prototype data. A production licence API, authentication, payment verification and bot-side validation are required before commercial use.</span></div>`;
}
function pricing() {
  const lifetime = state.billing === "lifetime";
  return `<div class="section-heading"><div><h3>Simple, flexible bot pricing</h3><p>Clients choose recurring access or a one-time purchase.</p></div><div class="segmented"><button data-billing="subscription" class="${!lifetime ? "selected" : ""}">Monthly</button><button data-billing="lifetime" class="${lifetime ? "selected" : ""}">Lifetime</button></div></div>
    <div class="pricing-grid">${Object.entries(PLANS).map(([id,plan],index) => `<article class="panel price-card ${index === 1 ? "featured" : ""}">${index === 1 ? '<span class="popular">POPULAR</span>' : ""}<span class="plan-name">${plan.name}</span><div class="price">${formatUGX(lifetime ? plan.lifetime : plan.monthly)}<small>${lifetime ? "one-time" : "/ month"}</small></div><p>${lifetime ? "Permanent use of the purchased bot version." : "Access while the subscription is active."}</p><ul>${plan.features.map(feature => `<li>✓ ${feature}</li>`).join("")}</ul><button class="button ${index === 1 ? "button-primary" : "button-outline"}" data-create-plan="${id}" data-create-type="${state.billing}">Issue ${plan.name} licence</button></article>`).join("")}</div>
    <p class="fine-print">Lifetime means permanent use of the purchased version. Future major upgrades, hosting and ongoing support may be separately priced. All prices are proposed UGX launch prices and can be changed before commercial release.</p>`;
}
function render() {
  const pages = { overview, bots, licences, pricing };
  shell(pages[state.page]());
}
function showLicenceDialog(plan = "basic", type = "subscription") {
  const dialog = document.createElement("dialog");
  dialog.className = "modal";
  dialog.innerHTML = `<form method="dialog" id="licence-form"><div class="modal-head"><div><span class="eyebrow">CLIENT ACCESS</span><h2>Create licence</h2></div><button class="icon-button" value="cancel" aria-label="Close">×</button></div>
    <label>Customer name<input name="customer" required maxlength="100" placeholder="Business or client name"></label>
    <label>Customer email<input name="email" type="email" required maxlength="160" placeholder="client@example.com"></label>
    <label>Bot product<select name="bot"><option>JOES MT5 Bot Framework</option><option>JOES MT4 Bot Framework</option><option>JOES TradingView Signals</option><option>JOES Python Trading Engine</option></select></label>
    <div class="form-row"><label>Plan<select name="plan">${Object.entries(PLANS).map(([id,item]) => `<option value="${id}" ${id === plan ? "selected" : ""}>${item.name}</option>`).join("")}</select></label><label>Licence type<select name="type"><option value="subscription" ${type === "subscription" ? "selected" : ""}>Monthly subscription</option><option value="lifetime" ${type === "lifetime" ? "selected" : ""}>Lifetime purchase</option></select></label></div>
    <p class="modal-hint">Demo only: creating a record does not confirm payment or activate a real trading bot.</p><div class="modal-actions"><button class="button button-outline" value="cancel">Cancel</button><button class="button button-primary" id="save-licence" value="default">Create demo licence</button></div></form>`;
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector("form").addEventListener("submit", event => {
    if (event.submitter?.id !== "save-licence") return;
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      state.licences.unshift(createLicence({ customer: data.get("customer"), email: data.get("email"), bot: data.get("bot"), plan: data.get("plan"), type: data.get("type") }));
      save();
      dialog.close();
      dialog.remove();
      state.page = "licences";
      render();
    } catch (error) {
      alert(error.message);
    }
  });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
}
document.addEventListener("click", async event => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) { event.preventDefault(); state.page = pageButton.dataset.page; render(); return; }
  const billing = event.target.closest("[data-billing]");
  if (billing) { state.billing = billing.dataset.billing; render(); return; }
  const create = event.target.closest("[data-create-plan]");
  if (create) { showLicenceDialog(create.dataset.createPlan, create.dataset.createType); return; }
  if (event.target.closest("#new-licence")) { showLicenceDialog(); return; }
  const copy = event.target.closest("[data-copy]");
  if (copy) {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = "✓"; }
    catch { alert("Clipboard access is unavailable in this browser."); }
  }
});
render();
