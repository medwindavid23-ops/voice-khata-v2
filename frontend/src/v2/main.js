import './styles.css';
import * as api from '../services/api.js';
import { VoiceRecorder, isRecordingSupported, speak, stopSpeaking } from '../services/audio.js';
import {
  LANG_CHIPS,
  clearShopSession,
  getShopEmail,
  markWelcomeSeen,
  setShopEmail,
  shouldShowWelcome,
} from '../features/login.js';
import { ALL_PAGES, MOBILE_NAV_IDS, NAV_GROUPS, PLANNED_FEATURES, pageById } from './registry.js';
import { mountUiSwitcher } from '../ui-switcher.js';

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */
const esc = (value = '') =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const fromPaise = (p) => rupees((Number(p || 0) / 100).toFixed(2));
const shortDate = (s) => {
  if (!s) return '—';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};
const shortTime = (s) => {
  if (!s) return '';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
};
const todayLine = () =>
  new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const P = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ${d}>`;
const ICONS = {
  home: `${P('')}<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-6h5v6"/></svg>`,
  users: `${P('')}<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20v-1a6.2 6.2 0 0 1 12.4 0v1"/><path d="M16 5.2a3.4 3.4 0 0 1 0 6.6M17.6 14.2a5.2 5.2 0 0 1 3.6 5V20h-2.8"/></svg>`,
  box: `${P('')}<path d="m12 3 9 5-9 5-9-5z"/><path d="M3 8v9l9 5 9-5V8"/><path d="M12 13v9"/></svg>`,
  chart: `${P('')}<path d="M4 20h16"/><path d="M7 16V9M12 16V5M17 16v-4"/></svg>`,
  bag: `${P('')}<path d="M4 8h16l-1.4 12H5.4z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/></svg>`,
  user: `${P('')}<circle cx="12" cy="8" r="4"/><path d="M4.5 20v-1a7.5 7.5 0 0 1 15 0v1"/></svg>`,
  grid: `${P('')}<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>`,
  receipt: `${P('')}<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>`,
  wallet: `${P('')}<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5z"/><path d="M15 12h5"/></svg>`,
  truck: `${P('')}<path d="M3 6.5h11v10H3z"/><path d="M14 10h4l3 3.5v3H14z"/><circle cx="7" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/></svg>`,
  calendar: `${P('')}<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>`,
  spark: `${P('')}<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16.5 19.2 19l2.3.8-2.3.8-.7 2.4-.7-2.4-2.3-.8 2.3-.8z"/></svg>`,
  check: `${P('stroke-width="2"')}<path d="m5 12 4.5 4.5L19 7"/></svg>`,
  mic: `${P('stroke-width="1.8"')}<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21M8.5 21h7"/></svg>`,
  stop: `${P('stroke-width="2"')}<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/></svg>`,
  search: `${P('')}<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>`,
  plus: `${P('stroke-width="2"')}<path d="M12 5v14M5 12h14"/></svg>`,
  minus: `${P('stroke-width="2"')}<path d="M5 12h14"/></svg>`,
  bell: `${P('')}<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>`,
  undo: `${P('')}<path d="M9 7 4 12l5 5"/><path d="M4 12h9a7 7 0 1 1 0 14h-2"/></svg>`,
  play: `${P('')}<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/></svg>`,
  close: `${P('stroke-width="2"')}<path d="M6 6l12 12M18 6 6 18"/></svg>`,
  arrow: `${P('')}<path d="M5 12h14m-6-6 6 6-6 6"/></svg>`,
  logout: `${P('')}<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4M9 12h10"/></svg>`,
};
const icon = (name) => ICONS[name] || '';

const EXAMPLES = [
  'Ramesh ka 340 rupaye udhaar likho',
  'Suresh ne 500 rupaye diye',
  'Ramesh ka kitna baaki hai',
  'aaj ka summary',
];

const STT_LANG = {
  en: 'en-IN', hi: 'hi-IN,en-IN', bn: 'bn-IN,en-IN', mr: 'mr-IN,en-IN',
  te: 'te-IN,en-IN', kn: 'kn-IN,en-IN', ta: 'ta-IN,en-IN', or: 'or-IN,en-IN', ml: 'ml-IN,en-IN',
};

/* ------------------------------------------------------------------ *
 * State
 * ------------------------------------------------------------------ */
const state = {
  view: pageFromHash(),
  snapshot: null,
  customers: [],
  stock: [],
  stockSummary: null,
  result: null,
  busy: false,
  ttsBackend: null,
  recording: false,
  seconds: 0,
  tts: true,
  uiLang: 'en',
  typed: '',
  search: '',
  customerFilter: 'all',
  stockSearch: '',
  week: null,
  offers: null,
  marketQuery: '',
  toastTimer: null,
};

const root = document.getElementById('app');
const overlays = document.getElementById('overlays');
let recorder = null;
let timerId = null;

/* ------------------------------------------------------------------ *
 * Shell + routing (registry-driven page system)
 * ------------------------------------------------------------------ */
function pageFromHash() {
  const raw = (window.location.hash || '').replace(/^#\/?/, '').split('/')[0];
  return ALL_PAGES.some((page) => page.id === raw) ? raw : 'home';
}

function navButton(item, mobile = false) {
  const active = state.view === item.id;
  return `<button type="button" class="${mobile ? '' : 'nav-item '}${active ? 'active' : ''}" data-nav="${item.id}" aria-label="${esc(item.label)}" ${active ? 'aria-current="page"' : ''}>
    ${icon(item.icon)}<span>${esc(mobile ? item.short : item.label)}</span>
  </button>`;
}

function mountShell() {
  root.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">🎙️</div>
          <div><div class="brand-name">Voice Khata</div><div class="brand-sub">Udhaar, made easy</div></div>
        </div>
        <nav class="side-nav" aria-label="Main navigation">
          ${NAV_GROUPS.map((group) => `
            <div class="nav-group">
              <p class="nav-group-label">${esc(group.label)}</p>
              ${group.pages.map((item) => navButton(item)).join('')}
            </div>`).join('')}
        </nav>
        <div class="sidebar-foot">
          <div class="shop-chip"><span class="shop-chip-dot"></span><span id="shopLabel">${esc(getShopEmail() || 'Demo shop')}</span></div>
          <button type="button" class="signout-link" data-action="signout">Sign out</button>
        </div>
      </aside>
      <div>
        <header class="mobile-topbar">
          <div class="brand"><div class="brand-mark">🎙️</div><div class="brand-name">Voice Khata</div></div>
          <div class="topbar-actions">
            <button class="btn btn-icon btn-saffron" type="button" data-action="new-customer" aria-label="Add customer">${icon('plus')}</button>
          </div>
        </header>
        <main class="main"><div class="content" id="view-root"></div></main>
      </div>
      <nav class="bottom-nav" aria-label="Main navigation">
        ${MOBILE_NAV_IDS.map((id) => navButton(pageById(id), true)).join('')}
      </nav>
    </div>`;
}

function syncNavState() {
  const mobileActive = state.view === 'profile' || state.view === 'market' ? 'more' : state.view;
  document.querySelectorAll('.sidebar [data-nav]').forEach((el) => {
    const active = el.dataset.nav === state.view;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  document.querySelectorAll('.bottom-nav [data-nav]').forEach((el) => {
    const active = el.dataset.nav === mobileActive;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
}

function navigate(id, { updateHash = true } = {}) {
  const page = pageById(id);
  if (!page) return;
  stopVoiceTimer();
  state.recording = false;
  state.result = null;
  state.view = id;
  if (updateHash) {
    const target = `#/${id}`;
    if (window.location.hash !== target) window.location.hash = target;
  }
  document.title = `${page.label} · Voice Khata`;
  renderView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderView() {
  const host = document.getElementById('view-root');
  if (!host) return;
  const RENDERERS = {
    home: viewHome, customers: viewCustomers, stock: viewStock,
    reports: viewReports, market: viewMarket, profile: viewProfile,
    more: viewMore,
  };
  host.innerHTML = (RENDERERS[state.view] || viewHome)();
  syncNavState();
  if (state.view === 'home' && state.recording) startVoiceTimer();
  const input = document.getElementById('customerSearch');
  if (input && state.search) { input.focus(); input.setSelectionRange(state.search.length, state.search.length); }
  const typed = document.getElementById('voiceInput');
  if (typed && state.typed) { typed.focus(); typed.setSelectionRange(state.typed.length, state.typed.length); }
}

/* ------------------------------------------------------------------ *
 * Views
 * ------------------------------------------------------------------ */
function pageHead(eyebrow, title, sub = '', actions = '') {
  return `<div class="page-head">
    <div><p class="eyebrow">${esc(eyebrow)}</p><h1 class="page-title">${esc(title)}</h1>${sub ? `<p class="page-sub">${esc(sub)}</p>` : ''}</div>
    ${actions ? `<div class="head-actions">${actions}</div>` : ''}
  </div>`;
}

function viewHome() {
  const summary = state.snapshot?.summary || {};
  const shopName = state.snapshot?.shop?.name || 'your store';
  const recent = state.snapshot?.recent || [];
  const customers = state.customers || [];
  return `
    ${pageHead(todayLine(), `Namaste, ${esc(shopName)}`, 'Speak an entry, check a balance, or just ask for today’s hisaab.', `<button class="btn btn-primary" type="button" data-nav="customers">${icon('arrow')} Open khata</button>`)}
    <div class="hero-grid">
      <section class="voice-card ${state.recording ? 'is-recording' : ''}" aria-label="Voice entry">
        <div class="voice-top">
          <span class="voice-tag"><i></i> Voice entry</span>
          <button class="tts-toggle" type="button" data-action="tts">${state.tts ? '🔊 Reply on' : '🔇 Reply off'}</button>
        </div>
        <div class="voice-center">
          <div class="mic-wrap">
            <span class="mic-ring"></span><span class="mic-ring two"></span>
            <button type="button" class="mic-btn" data-action="voice" ${state.busy || !isRecordingSupported() ? 'disabled' : ''} aria-label="${state.recording ? 'Stop and send' : 'Start voice entry'}">
              ${state.recording ? icon('stop') : icon('mic')}
            </button>
          </div>
          <p class="voice-status" id="voiceStatus">${state.recording ? 'Sun raha hoon…' : state.busy ? 'Process ho raha hai…' : isRecordingSupported() ? 'Bolne ke liye dabaiye' : 'Mic unavailable — type below'}</p>
          <p class="voice-hint">${state.recording ? 'Kaam ho jaye to dobara dabaiye. Hindi, English ya Hinglish chalega.' : 'Try: “Ramesh ka 340 rupaye udhaar likho” ya “aaj ka summary”.'}</p>
        </div>
        <div class="voice-examples">${EXAMPLES.map((e) => `<button type="button" class="example-chip" data-action="example" data-text="${esc(e)}">${esc(e)}</button>`).join('')}</div>
        <form class="voice-form" id="voiceForm">
          <input class="input" id="voiceInput" name="typed" value="${esc(state.typed)}" placeholder="Ya yahan likhiye…" autocomplete="off" />
          <button class="btn" type="submit" ${state.busy || !state.typed.trim() ? 'disabled' : ''}>Bhejein ${icon('arrow')}</button>
        </form>
      </section>
      <section class="card summary-card">
        <div class="card-head" style="padding:0"><div><p class="card-title">Aaj ka hisaab</p><p class="card-sub">${esc(summary.date || '—')} · ${summary.transaction_count || 0} entries</p></div><span class="badge neutral">Today</span></div>
        <p class="net-amount">${fromPaise(summary.net_paise)}</p>
        <p class="net-label">Net udhaar (credit − payment)</p>
        <div class="summary-rows">
          <div class="summary-row"><span class="muted">Udhaar diya</span><strong style="color:var(--coral)">${fromPaise(summary.total_credit_paise)}</strong></div>
          <div class="summary-row"><span class="muted">Payment aaya</span><strong style="color:var(--mint)">${fromPaise(summary.total_payment_paise)}</strong></div>
          <div class="summary-row"><span class="muted">Customers served</span><strong>${summary.customers_served ?? '—'}</strong></div>
        </div>
        <p class="summary-foot">Paise-safe ledger · every entry is recorded with an audit trail.</p>
      </section>
    </div>
    <div class="quick-grid" aria-label="Quick actions">
      <button type="button" class="quick-card sun" data-action="quick" data-quick="udhaar">${icon('mic')}<span><strong>Udhaar likho</strong><small>Bolein ya type karein</small></span>${icon('arrow')}</button>
      <button type="button" class="quick-card teal" data-action="quick" data-quick="payment">${icon('wallet')}<span><strong>Payment lo</strong><small>Baaki wale customers</small></span>${icon('arrow')}</button>
      <button type="button" class="quick-card violet" data-action="quick" data-quick="balance">${icon('users')}<span><strong>Balance dekho</strong><small>Kisi ka hisaab</small></span>${icon('arrow')}</button>
      <button type="button" class="quick-card coral" data-action="quick" data-quick="summary">${icon('chart')}<span><strong>Aaj ka hisaab</strong><small>Din ka summary</small></span>${icon('arrow')}</button>
    </div>
    ${state.result ? resultCard(state.result) : ''}
    <div class="stat-grid">
      <div class="card stat-card coral"><p class="stat-label">Total udhaar</p><p class="stat-value">${rupees(state.customers.reduce((s, c) => s + Math.max(0, c.balance_rupees || 0), 0))}</p><p class="stat-hint">Across ${state.customers.length} customers</p></div>
      <div class="card stat-card mint"><p class="stat-label">Today collected</p><p class="stat-value">${fromPaise(summary.total_payment_paise)}</p><p class="stat-hint">Payments recorded today</p></div>
      <div class="card stat-card amber"><p class="stat-label">Low stock</p><p class="stat-value">${state.stockSummary?.low_stock_count ?? state.stock.filter((i) => i.low_stock).length}</p><p class="stat-hint">Items need restocking</p></div>
    </div>
    <div class="two-col">
      <section class="card list-block">
        <div class="card-head"><div><p class="card-title">Recent activity</p><p class="card-sub">Latest ledger entries</p></div><button class="btn btn-sm" type="button" data-nav="reports">Full report</button></div>
        <div style="margin-top:10px">${recent.length ? recent.slice(0, 5).map((item) => `
          <div class="list-row"><span class="avatar ${item.type === 'credit' ? 'coral' : 'mint'}">${item.type === 'credit' ? '↑' : '↓'}</span>
            <div class="row-main"><p class="row-title">${esc(item.customer)}</p><p class="row-meta">${esc(item.type)} · ${esc(shortTime(item.created_at))}</p></div>
            <span class="row-amount ${item.type === 'credit' ? 'coral' : 'mint'}">${item.type === 'credit' ? '+' : '−'}${rupees(item.amount_rupees)}</span>
          </div>`).join('') : `<p class="empty">Abhi koi entry nahi. Mic dabakar shuru karein.</p>`}</div>
      </section>
      <section class="card list-block">
        <div class="card-head"><div><p class="card-title">Top khata</p><p class="card-sub">Customers with the highest balance</p></div><button class="btn btn-sm" type="button" data-nav="customers">View all</button></div>
        <div style="margin-top:10px">${customers.length ? [...customers].sort((a, b) => b.balance_rupees - a.balance_rupees).slice(0, 5).map((c) => `
          <div class="list-row"><span class="avatar">${esc((c.name || '?').slice(0, 1).toUpperCase())}</span>
            <div class="row-main"><p class="row-title">${esc(c.name)}</p><p class="row-meta">${esc(c.code || c.phone || '—')}</p></div>
            <span class="row-amount ${c.balance_rupees > 0 ? 'coral' : 'mint'}">${rupees(c.balance_rupees)}</span>
          </div>`).join('') : `<p class="empty">Koi customer nahi abhi.</p>`}</div>
      </section>
    </div>`;
}

function resultCard(result) {
  const intent = (result.intent || '').replaceAll('_', ' ').toLowerCase();
  return `<section class="card result-card">
    <div class="result-head">
      <span class="badge violet">${esc(intent || 'reply')}</span>
      ${result.confidence ? `<span class="meta-line">confidence ${Math.round(result.confidence * 100)}%</span>` : ''}
      ${result.stt?.engine ? `<span class="badge neutral">${esc(result.stt.engine)}</span>` : ''}
      ${result.stt?.latency != null ? `<span class="meta-line">STT ${Math.round(result.stt.latency * 1000)} ms</span>` : ''}
    </div>
    <p class="eyebrow" style="margin-top:14px">Aapne kaha</p>
    <p class="result-quote">${esc(result.transcript || '(kuch nahi suna)')}</p>
    <div class="result-reply"><span class="result-reply-icon">${icon('play')}</span><div><p class="eyebrow">Jawab</p><p>${esc(result.reply_text || '')}</p></div></div>
    <div class="result-actions">
      ${state.tts ? `<button class="btn btn-sm" type="button" data-action="replay">${icon('play')} Dobara sunein</button>` : ''}
      <button class="btn btn-sm btn-danger" type="button" data-action="undo">${icon('undo')} Undo last entry</button>
    </div>
  </section>`;
}

function filteredCustomers() {
  const q = state.search.trim().toLowerCase();
  return state.customers.filter((c) => {
    const matches = `${c.name} ${c.phone} ${c.code || ''}`.toLowerCase().includes(q);
    const bucket = state.customerFilter === 'due' ? (c.balance_rupees || 0) > 0
      : state.customerFilter === 'clear' ? (c.balance_rupees || 0) <= 0 : true;
    return matches && bucket;
  });
}

function customerRowsHtml() {
  const list = filteredCustomers();
  if (!list.length) return `<p class="empty">${state.customers.length ? 'Koi customer nahi mila.' : 'Abhi koi customer nahi. Add karein ya voice se entry karein.'}</p>`;
  return list.map((c) => `
    <div class="list-row">
      <span class="avatar ${c.balance_rupees > 0 ? 'coral' : 'mint'}">${esc((c.name || '?').slice(0, 1).toUpperCase())}</span>
      <div class="row-main">
        <p class="row-title">${esc(c.name)} <span class="meta-line">${esc(c.code || '')}</span></p>
        <p class="row-meta">${esc(c.phone || '— phone nahi')}</p>
      </div>
      <span class="row-amount ${c.balance_rupees > 0 ? 'coral' : 'mint'}">${rupees(c.balance_rupees)}</span>
      <div class="row-actions">
        <button class="btn btn-icon btn-sm" type="button" data-action="payment" data-id="${esc(c.id)}" title="Record payment" aria-label="Record payment for ${esc(c.name)}">↓</button>
        <button class="btn btn-icon btn-sm" type="button" data-action="remind" data-id="${esc(c.id)}" title="Remind" aria-label="Remind ${esc(c.name)}">${icon('bell')}</button>
        <button class="btn btn-icon btn-sm btn-danger" type="button" data-action="archive" data-id="${esc(c.id)}" title="Archive" aria-label="Archive ${esc(c.name)}">${icon('close')}</button>
      </div>
    </div>`).join('');
}

function viewCustomers() {
  return `
    ${pageHead('Khata ledger', 'Khata', 'Sab ka baaki hisaab ek jagah.', `<button class="btn btn-primary" type="button" data-action="new-customer">${icon('plus')} Naya customer</button>`)}
    <div class="toolbar">
      <div class="search-wrap">${icon('search')}<input class="input" id="customerSearch" type="search" value="${esc(state.search)}" placeholder="Naam, phone ya customer ID se khojein…" /></div>
      <div class="toolbar-chips">
        ${[['all', 'Sab'], ['due', 'Baaki wale'], ['clear', 'Clear']].map(([id, label]) => `<button class="filter-chip ${state.customerFilter === id ? 'active' : ''}" type="button" data-action="customer-filter" data-filter="${id}">${label}</button>`).join('')}
      </div>
    </div>
    <section class="card list-block"><div id="customerRows">${customerRowsHtml()}</div></section>`;
}

function filteredStock() {
  const q = state.stockSearch.trim().toLowerCase();
  return state.stock.filter((i) => (i.name || '').toLowerCase().includes(q));
}

function stockRowsHtml() {
  const list = filteredStock();
  if (!list.length) return `<tr><td colspan="5"><p class="empty">Koi item nahi mila.</p></td></tr>`;
  return list.map((i) => {
    const qty = Number(i.quantity ?? 0);
    const reorder = Number(i.reorder_level ?? i.minimum_quantity ?? 5);
    const badge = qty <= 0 ? 'coral' : i.low_stock || qty <= reorder ? 'amber' : 'mint';
    const label = qty <= 0 ? 'Out' : badge === 'amber' ? 'Low' : 'In stock';
    return `<tr>
      <td><strong>${esc(i.name)}</strong><div class="row-meta">${esc(i.category || 'general')}</div></td>
      <td class="num">${qty} ${esc(i.unit || '')}</td>
      <td class="num">${rupees(i.unit_cost_rupees ?? i.unit_price_rupees ?? 0)}</td>
      <td><span class="badge ${badge}">${label}</span></td>
      <td class="num">
        <button class="btn btn-icon btn-sm" type="button" data-action="stock-adjust" data-id="${esc(i.id)}" data-mode="remove" aria-label="Remove stock">${icon('minus')}</button>
        <button class="btn btn-icon btn-sm" type="button" data-action="stock-adjust" data-id="${esc(i.id)}" data-mode="add" aria-label="Add stock">${icon('plus')}</button>
      </td>
    </tr>`;
  }).join('');
}

function viewStock() {
  return `
    ${pageHead('Inventory', 'Stock', 'Kam stock pe nazar rakhein.', `<button class="btn btn-primary" type="button" data-action="new-stock">${icon('plus')} Naya item</button>`)}
    <div class="stat-grid">
      <div class="card stat-card"><p class="stat-label">Items</p><p class="stat-value">${state.stock.length}</p><p class="stat-hint">Tracked in stock</p></div>
      <div class="card stat-card amber"><p class="stat-label">Low stock</p><p class="stat-value">${state.stock.filter((i) => i.low_stock).length}</p><p class="stat-hint">Below reorder level</p></div>
      <div class="card stat-card coral"><p class="stat-label">Out of stock</p><p class="stat-value">${state.stock.filter((i) => Number(i.quantity) <= 0).length}</p><p class="stat-hint">Need immediate attention</p></div>
    </div>
    <div class="toolbar" style="margin-top:18px">
      <div class="search-wrap">${icon('search')}<input class="input" id="stockSearch" type="search" value="${esc(state.stockSearch)}" placeholder="Item khojein…" /></div>
    </div>
    <section class="card table-wrap"><table class="table">
      <thead><tr><th>Item</th><th class="num">Stock</th><th class="num">Rate</th><th>Status</th><th class="num">Adjust</th></tr></thead>
      <tbody id="stockRows">${stockRowsHtml()}</tbody>
    </table></section>`;
}

function viewReports() {
  const summary = state.snapshot?.summary || {};
  const week = state.week || [];
  const max = Math.max(1, ...week.map((d) => Math.max(d.total_credit_paise, d.total_payment_paise)));
  return `
    ${pageHead('Insights', 'Reports', 'Aaj ka hisaab aur pichhle 7 din ka trend.', `<button class="btn" type="button" data-action="refresh-week">Refresh week</button>`)}
    <div class="stat-grid">
      <div class="card stat-card coral"><p class="stat-label">Credit given</p><p class="stat-value">${fromPaise(summary.total_credit_paise)}</p></div>
      <div class="card stat-card mint"><p class="stat-label">Payments</p><p class="stat-value">${fromPaise(summary.total_payment_paise)}</p></div>
      <div class="card stat-card amber"><p class="stat-label">Net</p><p class="stat-value">${fromPaise(summary.net_paise)}</p></div>
    </div>
    <section class="card chart-card">
      <div class="card-head" style="padding:0"><div><p class="card-title">Last 7 days</p><p class="card-sub">Udhaar vs payment</p></div>
        <div class="legend"><span><i style="background:var(--coral)"></i>Udhaar</span><span><i style="background:var(--mint)"></i>Payment</span></div>
      </div>
      <div class="bars">${week.length ? week.map((d) => `
        <div class="bar-col">
          <div class="bar-stack">
            <div class="bar credit" style="height:${Math.max(3, (d.total_credit_paise / max) * 100)}%" title="Credit ${fromPaise(d.total_credit_paise)}"></div>
            <div class="bar payment" style="height:${Math.max(3, (d.total_payment_paise / max) * 100)}%" title="Payment ${fromPaise(d.total_payment_paise)}"></div>
          </div>
          <span class="bar-label">${esc(shortDate(d.date))}</span>
        </div>`).join('') : '<p class="empty">Chart load ho raha hai…</p>'}</div>
    </section>`;
}

function viewMarket() {
  const offers = state.offers?.offers || [];
  return `
    ${pageHead('Wholesale finder', 'Market', 'Compare supplier prices before you buy.', '')}
    <section class="card" style="padding:22px">
      <form id="marketForm" style="display:flex;gap:10px;flex-wrap:wrap">
        <div class="search-wrap" style="flex:1;min-width:220px">${icon('search')}<input class="input" id="marketQuery" value="${esc(state.marketQuery)}" placeholder="Jaise: atta 10 kg, doodh 1 litre…" /></div>
        <button class="btn btn-primary" type="submit">Search prices</button>
      </form>
      <p class="card-sub" style="margin-top:12px">${esc(state.offers?.data_disclaimer || 'Demo catalogue and partner results may be mixed. Confirm final price on the supplier platform.')}</p>
    </section>
    ${state.offers ? (offers.length ? `<div class="offer-grid">${offers.slice(0, 12).map((o) => `
      <article class="card offer-card">
        <div><p class="offer-name">${esc(o.title)}</p><p class="offer-meta">${esc(o.provider_name)} · ${esc(o.package_quantity)} ${esc(o.unit)} · MOQ ${o.moq}</p></div>
        <p class="offer-price">${rupees(o.landed_cost_rupees ?? o.base_price_rupees)}</p>
        <p class="offer-meta">Effective: ${rupees(o.effective_unit_rupees ?? o.base_price_rupees)} / unit · ${esc(o.delivery_estimate_days ?? '—')} days</p>
        ${o.has_redirect ? `<button class="btn btn-sm" type="button" data-action="offer-redirect" data-id="${esc(o.offer_id)}">Visit supplier ${icon('arrow')}</button>` : ''}
      </article>`).join('')}</div>` : `<p class="empty">Koi offer nahi mila. Doosra search try karein.</p>`) : ''}`;
}

function viewProfile() {
  const email = getShopEmail() || '—';
  const savedLang = localStorage.getItem('voiceKhata.language') || state.uiLang;
  return `
    ${pageHead('Settings', 'Profile', 'Shop, language aur voice preferences.', '')}
    <div class="profile-grid">
      <section class="card profile-card">
        <div class="avatar-xl">${esc((email === '—' ? 'VK' : email.slice(0, 2)).toUpperCase())}</div>
        <p class="card-title">${esc(state.snapshot?.shop?.name || 'Voice Khata shop')}</p>
        <p class="card-sub" style="margin-top:6px">Signed in as ${esc(email)}</p>
        <div style="margin-top:20px;display:grid;gap:12px">
          <div class="summary-row"><span class="muted">Shop ID</span><strong>${esc(state.snapshot?.shop?.id || '—')}</strong></div>
          <div class="summary-row"><span class="muted">Voice replies</span><button class="btn btn-sm" type="button" data-action="tts">${state.tts ? 'On' : 'Off'}</button></div>
        </div>
        <button class="btn btn-danger" style="margin-top:22px" type="button" data-action="signout">${icon('logout')} Sign out</button>
      </section>
      <section class="card profile-card">
        <p class="card-title">Interface language</p>
        <p class="card-sub">Voice input language is updated automatically.</p>
        <div class="lang-grid">${LANG_CHIPS.map((l) => `<button class="lang-chip ${savedLang === l.code ? 'active' : ''}" type="button" data-action="lang" data-lang="${l.code}">${esc(l.label)}</button>`).join('')}</div>
        <p class="card-sub" style="margin-top:18px">Tip: sabse zyada kaam aane wale commands home screen pe chips mein hain.</p>
      </section>
    </div>`;
}

function viewMore() {
  const ready = ALL_PAGES.filter((page) => page.id !== 'more' && page.id !== 'profile');
  return `
    ${pageHead('Sab tools', 'More', 'Jo aaj chal raha hai aur jo aane wala hai — sab ek jagah.', '')}
    <section class="card more-banner">
      <div class="more-banner-icon">${icon('spark')}</div>
      <div>
        <p class="card-title">Naya feature add karna ab easy hai</p>
        <p class="card-sub">Har screen registry se aata hai. Nayi page ko navigation, mobile tab, URL aur is list mein apne aap jagah mil jati hai.</p>
      </div>
      <span class="badge mint">Ready to grow</span>
    </section>
    <div class="section-title"><h2>Ready to use</h2><span>${ready.length} tools</span></div>
    <div class="feature-grid">
      ${ready.map((page) => `
        <button type="button" class="feature-card tone-${page.tone}" data-nav="${page.id}">
          <span class="feature-icon">${icon(page.icon)}</span>
          <span class="feature-copy"><strong>${esc(page.label)}</strong><small>${esc(page.description)}</small></span>
          <span class="feature-open">${icon('arrow')}</span>
        </button>`).join('')}
    </div>
    <div class="section-title"><h2>Aane wale features</h2><span>Roadmap</span></div>
    <div class="feature-grid">
      ${PLANNED_FEATURES.map((feature) => `
        <div class="feature-card planned" title="${esc(feature.description)}">
          <span class="feature-icon">${icon(feature.icon)}</span>
          <span class="feature-copy"><strong>${esc(feature.title)}</strong><small>${esc(feature.description)}</small></span>
          <span class="feature-tag">${esc(feature.tag)}</span>
        </div>`).join('')}
    </div>`;
}

/* ------------------------------------------------------------------ *
 * Modals, toasts, auth
 * ------------------------------------------------------------------ */
function openModal(html) {
  overlays.innerHTML = `<div class="modal-backdrop" id="modalBackdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const first = overlays.querySelector('input, button');
  first?.focus();
}
function closeModal() { overlays.innerHTML = ''; }
function modalHead(title, sub = '') {
  return `<div class="modal-head"><div><h2 class="modal-title">${esc(title)}</h2>${sub ? `<p class="card-sub">${esc(sub)}</p>` : ''}</div><button class="btn btn-icon btn-sm" type="button" data-action="close-modal" aria-label="Close">${icon('close')}</button></div>`;
}
function toast(message, isError = false) {
  let stack = document.getElementById('toastStack');
  if (!stack) { stack = document.createElement('div'); stack.id = 'toastStack'; stack.className = 'toast-stack'; document.body.append(stack); }
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'error' : ''}`;
  el.textContent = message;
  stack.append(el);
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.remove(), 3200);
}

function showLanguageOverlay(email, { onDone } = {}) {
  return new Promise((resolve) => {
    overlays.innerHTML = `<div class="auth-overlay"><div class="auth-card" role="dialog" aria-modal="true">
      <p class="welcome-eyebrow">VoiceKhata</p>
      <h2 class="welcome-title">Choose language</h2>
      <p class="welcome-sub">You can change this anytime in Profile.</p>
      <div class="welcome-lang-grid">${LANG_CHIPS.map((l) => `<button type="button" class="welcome-lang-btn" data-auth-lang="${l.code}" aria-pressed="${l.code === state.uiLang}">${esc(l.label)}</button>`).join('')}</div>
      <div class="auth-actions"><button type="button" class="welcome-enter" id="authLanguageDone">Enter shop</button></div>
    </div></div>`;
    let chosen = state.uiLang;
    overlays.querySelectorAll('[data-auth-lang]').forEach((btn) => btn.addEventListener('click', () => {
      chosen = btn.dataset.authLang;
      overlays.querySelectorAll('[data-auth-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    }));
    overlays.querySelector('#authLanguageDone').addEventListener('click', () => {
      setLanguage(chosen);
      markWelcomeSeen(email);
      overlays.innerHTML = '';
      onDone?.();
      resolve();
    });
  });
}

function showEmailOverlay() {
  return new Promise((resolve) => {
    overlays.innerHTML = `<div class="auth-overlay"><div class="auth-card" role="dialog" aria-modal="true">
      <p class="welcome-eyebrow">VoiceKhata</p>
      <h2 class="welcome-title">Shop login</h2>
      <p class="welcome-sub">Enter your shop email — no password. A new email starts a fresh shop.</p>
      <form class="auth-form" id="authEmailForm">
        <div class="field"><label for="authEmail">Shop email</label><input class="input" id="authEmail" type="email" required autocomplete="email" placeholder="shop@example.com" /></div>
        <p id="authNotice" class="notice" hidden></p>
        <div class="auth-actions"><button class="welcome-enter" type="submit" id="authContinue">Continue</button></div>
      </form>
    </div></div>`;
    overlays.querySelector('#authEmail').focus();
    overlays.querySelector('#authEmailForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const btn = overlays.querySelector('#authContinue');
      const notice = overlays.querySelector('#authNotice');
      const email = overlays.querySelector('#authEmail').value.trim().toLowerCase();
      btn.disabled = true;
      notice.hidden = true;
      try {
        const data = await api.loginWithEmail(email);
        api.setToken(data.access_token);
        setShopEmail(data.email || email);
        if (data.shop_reset) { notice.textContent = 'Fresh shop ready for this email.'; notice.hidden = false; }
        await showLanguageOverlay(data.email || email);
        resolve();
      } catch (err) {
        notice.textContent = err.message || 'Could not sign in';
        notice.classList.add('error');
        notice.hidden = false;
        btn.disabled = false;
      }
    });
  });
}

async function requireSession() {
  const email = getShopEmail();
  if (email && api.getToken()) {
    if (shouldShowWelcome(email)) await showLanguageOverlay(email);
    return;
  }
  await showEmailOverlay();
}

function setLanguage(code) {
  state.uiLang = code;
  try { localStorage.setItem('voiceKhata.language', code); } catch { /* storage blocked */ }
}

/* ------------------------------------------------------------------ *
 * Data loading
 * ------------------------------------------------------------------ */
async function loadAll() {
  const [snap, listed, stock, stockSummary] = await Promise.all([
    api.getState(), api.listCustomers(), api.listStock(), api.getStockSummary(),
  ]);
  state.snapshot = snap;
  state.stock = Array.isArray(stock) ? stock.map((i) => ({
    ...i,
    reorder_level: Number(i.minimum_quantity ?? i.reorder_level ?? 5),
    unit_cost_rupees: Number(i.unit_price_rupees ?? i.unit_cost_rupees ?? 0),
    low_stock: Boolean(i.low_stock ?? Number(i.quantity ?? 0) <= Number(i.minimum_quantity ?? i.reorder_level ?? 5)),
  })) : [];
  state.stockSummary = stockSummary;
  const balances = new Map((snap.customers || []).map((c) => [String(c.id), c]));
  state.customers = ((listed.items || []).length ? listed.items : snap.customers || []).map((c) => {
    const bal = balances.get(String(c.id));
    const balance = Number(bal?.balance_rupees ?? c.balance_rupees ?? 0);
    return {
      id: String(c.id), name: c.name || 'Customer', phone: c.phone || '',
      code: c.customer_code || c.code || '', balance_rupees: balance,
      created_at: c.created_at || '',
    };
  });
}

async function loadWeek() {
  const days = [];
  const base = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  try {
    state.week = await Promise.all(days.map((date) => api.getDailyReport(date)));
  } catch {
    state.week = [];
  }
  if (state.view === 'reports') renderView();
}

/* ------------------------------------------------------------------ *
 * Voice
 * ------------------------------------------------------------------ */
function startVoiceTimer() {
  stopVoiceTimer();
  timerId = setInterval(() => {
    state.seconds += 1;
    const el = document.getElementById('voiceStatus');
    if (el) el.textContent = `Sun raha hoon… ${state.seconds}s`;
  }, 1000);
}
function stopVoiceTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

async function playReply(text) {
  if (!text) return;
  if (state.ttsBackend === false) { speak(text); return; }
  let played = false;
  try {
    await Promise.race([
      api.speakText(text, 'hi-en').then(() => { played = true; }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('tts timeout')), 4000)),
    ]);
  } catch {
    state.ttsBackend = false;
  }
  if (!played) speak(text);
}

async function toggleVoice() {
  if (state.busy) return;
  if (!state.recording) {
    if (!isRecordingSupported()) { toast('Microphone supported nahi hai. Text se try karein.', true); return; }
    try {
      stopSpeaking();
      recorder = new VoiceRecorder();
      await recorder.start();
      state.recording = true;
      state.seconds = 0;
      state.result = null;
      renderView();
    } catch (err) {
      toast(`Mic permission chahiye: ${err.message}`, true);
    }
    return;
  }

  state.recording = false;
  state.busy = true;
  stopVoiceTimer();
  renderView();
  try {
    const wav = await recorder?.stop();
    recorder = null;
    if (!wav) throw new Error('Koi audio capture nahi hua.');
    const result = await api.sendAudio(wav, STT_LANG[state.uiLang] || 'hi-IN,en-IN');
    state.result = result;
    if (state.tts && result.reply_text) await playReply(result.reply_text);
    await loadAll();
    navigate('home');
    state.result = result;
    renderView();
  } catch (err) {
    toast(err.message || 'Voice command failed', true);
    renderView();
  } finally {
    recorder = null;
    state.busy = false;
  }
}

async function submitText(text) {
  const clean = String(text || '').trim();
  if (!clean || state.busy) return;
  state.busy = true;
  state.typed = '';
  stopSpeaking();
  renderView();
  try {
    const result = await api.sendText(clean);
    state.result = result;
    if (state.tts && result.reply_text) await playReply(result.reply_text);
    await loadAll();
    navigate('home');
    state.result = result;
    renderView();
  } catch (err) {
    toast(err.message || 'Command fail ho gaya', true);
  } finally {
    state.busy = false;
    renderView();
  }
}

/* ------------------------------------------------------------------ *
 * Actions
 * ------------------------------------------------------------------ */
function openNewCustomer() {
  openModal(`${modalHead('Add customer', 'Naam aur phone se naya khata banayein.')}
    <form class="modal-form" id="customerForm">
      <div class="field"><label for="custName">Customer name</label><input class="input" id="custName" placeholder="Ramesh" /></div>
      <div class="field"><label for="custPhone">Phone number</label><input class="input" id="custPhone" type="tel" required placeholder="98765 43210" /></div>
      <div class="field"><label>Entry type</label><div class="segmented" id="entryType"><button type="button" class="active" data-type="credit" data-segment="entry">Udhaar diya</button><button type="button" data-type="payment" data-segment="entry">Payment aaya</button></div></div>
      <div class="field"><label for="custAmount">Amount (₹)</label><input class="input" id="custAmount" type="number" min="0" step="0.01" placeholder="0" /></div>
      <div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Save customer</button></div>
    </form>`);
}

function openPayment(customerId) {
  const c = state.customers.find((x) => x.id === customerId);
  if (!c) return;
  openModal(`${modalHead(`Payment — ${c.name}`, `Current baaki: ${rupees(c.balance_rupees)}`)}
    <form class="modal-form" id="paymentForm" data-id="${esc(c.id)}">
      <div class="field"><label for="payAmount">Amount received (₹)</label><input class="input" id="payAmount" type="number" min="0.01" step="0.01" required placeholder="0" /></div>
      <p class="notice">Payment recorded as a ledger entry; balance updates automatically.</p>
      <div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Record payment</button></div>
    </form>`);
}

function openNewStock() {
  openModal(`${modalHead('Add stock item', 'Naya item inventory mein add karein.')}
    <form class="modal-form" id="stockForm">
      <div class="field"><label for="stockName">Item name</label><input class="input" id="stockName" required placeholder="Atta" /></div>
      <div class="field"><label for="stockQty">Quantity</label><input class="input" id="stockQty" type="number" min="0" step="0.01" value="10" /></div>
      <div class="field"><label for="stockReorder">Reorder level</label><input class="input" id="stockReorder" type="number" min="0" step="1" value="5" /></div>
      <div class="field"><label for="stockRate">Unit rate (₹)</label><input class="input" id="stockRate" type="number" min="0" step="0.01" value="0" /></div>
      <div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Add item</button></div>
    </form>`);
}

function openStockAdjust(id, mode) {
  const item = state.stock.find((i) => String(i.id) === String(id));
  if (!item) return;
  openModal(`${modalHead(`${mode === 'add' ? 'Restock' : 'Remove stock'} — ${item.name}`, `Current: ${item.quantity} ${item.unit || ''}`)}
    <form class="modal-form" id="adjustForm" data-id="${esc(item.id)}" data-mode="${mode}">
      <div class="field"><label for="adjustQty">Quantity</label><input class="input" id="adjustQty" type="number" min="1" step="1" value="1" required /></div>
      <div class="modal-actions"><button class="btn" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">${mode === 'add' ? 'Add stock' : 'Remove stock'}</button></div>
    </form>`);
}

async function runQuick(kind) {
  if (kind === 'udhaar') {
    const input = document.getElementById('voiceInput');
    if (input) {
      input.focus();
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      navigate('home');
    }
    return;
  }
  if (kind === 'payment') { state.customerFilter = 'due'; navigate('customers'); return; }
  if (kind === 'balance') {
    state.search = '';
    navigate('customers');
    setTimeout(() => document.getElementById('customerSearch')?.focus(), 150);
    return;
  }
  if (kind === 'summary') { navigate('reports'); return; }
  if (kind === 'add-customer') openNewCustomer();
}

async function handleAction(action, el) {
  const id = el.dataset.id;
  switch (action) {
    case 'voice': await toggleVoice(); break;
    case 'quick': await runQuick(el.dataset.quick); break;
    case 'tts': state.tts = !state.tts; renderView(); break;
    case 'example': await submitText(el.dataset.text); break;
    case 'undo':
      try { const r = await api.undoLast(); toast(r.reply_text || 'Undo ho gaya'); await loadAll(); state.result = null; renderView(); }
      catch (err) { toast(err.message, true); }
      break;
    case 'replay': await playReply(state.result?.reply_text); break;
    case 'new-customer': openNewCustomer(); break;
    case 'payment': openPayment(id); break;
    case 'new-stock': openNewStock(); break;
    case 'stock-adjust': openStockAdjust(id, el.dataset.mode); break;
    case 'close-modal': closeModal(); break;
    case 'remind': toast(`Reminder scheduled for ${state.customers.find((c) => c.id === id)?.name || 'customer'}`); break;
    case 'archive':
      if (window.confirm('Is customer ko active list se hatayein?')) {
        try { await api.archiveCustomer(id); await loadAll(); renderView(); toast('Customer archived'); }
        catch (err) { toast(err.message, true); }
      }
      break;
    case 'customer-filter': state.customerFilter = el.dataset.filter; renderView(); break;
    case 'lang': setLanguage(el.dataset.lang); renderView(); toast('Language updated'); break;
    case 'refresh-week': await loadWeek(); break;
    case 'signout': clearShopSession(); window.location.reload(); break;
    case 'offer-redirect':
      try { const r = await api.marketplaceRedirect(id); if (r.url || r.redirect_url) window.open(r.url || r.redirect_url, '_blank', 'noopener'); else toast('Redirect link unavailable', true); }
      catch (err) { toast(err.message, true); }
      break;
    default: break;
  }
}

/* ------------------------------------------------------------------ *
 * Global events
 * ------------------------------------------------------------------ */
document.addEventListener('click', (event) => {
  const nav = event.target.closest('[data-nav]');
  if (nav) { navigate(nav.dataset.nav); return; }
  const el = event.target.closest('[data-action]');
  if (el) { handleAction(el.dataset.action, el); return; }
  const seg = event.target.closest('[data-segment="entry"]');
  if (seg) {
    seg.parentElement.querySelectorAll('[data-segment="entry"]').forEach((b) => b.classList.toggle('active', b === seg));
    return;
  }
  if (event.target.id === 'modalBackdrop') closeModal();
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'voiceInput') {
    state.typed = event.target.value;
    const submit = document.querySelector('#voiceForm button[type="submit"]');
    if (submit) submit.disabled = !state.typed.trim();
  }
  if (event.target.id === 'customerSearch') {
    state.search = event.target.value;
    const rows = document.getElementById('customerRows');
    if (rows) rows.innerHTML = customerRowsHtml();
  }
  if (event.target.id === 'stockSearch') {
    state.stockSearch = event.target.value;
    const rows = document.getElementById('stockRows');
    if (rows) rows.innerHTML = stockRowsHtml();
  }
  if (event.target.id === 'marketQuery') state.marketQuery = event.target.value;
});

document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (form.id === 'voiceForm') {
    event.preventDefault();
    const value = form.querySelector('#voiceInput')?.value || '';
    await submitText(value);
    return;
  }
  if (form.id === 'customerForm') {
    event.preventDefault();
    const name = form.querySelector('#custName').value.trim();
    const phone = form.querySelector('#custPhone').value.trim();
    const amount = Number(form.querySelector('#custAmount').value || 0);
    const type = form.querySelector('#entryType .active')?.dataset.type || 'credit';
    if (!phone) { toast('Phone number zaroori hai', true); return; }
    try {
      const created = await api.createCustomer({ name: name || `Customer ${phone.slice(-4)}`, phone });
      if (amount > 0) {
        await api.createTransaction({
          customerId: created.id,
          type: type === 'payment' ? 'payment' : 'credit',
          amountRupees: amount,
          txnDate: new Date().toISOString().slice(0, 10),
          idempotencyKey: `ui2-${created.id}-${type}-${amount}-${Date.now()}`,
        });
      }
      closeModal(); await loadAll(); renderView(); toast('Customer saved');
    } catch (err) { toast(err.message, true); }
    return;
  }
  if (form.id === 'paymentForm') {
    event.preventDefault();
    const amount = Number(form.querySelector('#payAmount').value || 0);
    if (amount <= 0) { toast('Amount > 0 daalein', true); return; }
    try {
      await api.createTransaction({
        customerId: form.dataset.id, type: 'payment', amountRupees: amount,
        txnDate: new Date().toISOString().slice(0, 10),
        idempotencyKey: `ui2-pay-${form.dataset.id}-${amount}-${Date.now()}`,
      });
      closeModal(); await loadAll(); renderView(); toast('Payment recorded');
    } catch (err) { toast(err.message, true); }
    return;
  }
  if (form.id === 'stockForm') {
    event.preventDefault();
    try {
      await api.createStockItem({
        name: form.querySelector('#stockName').value.trim(),
        quantity: Number(form.querySelector('#stockQty').value || 0),
        minimum_quantity: Number(form.querySelector('#stockReorder').value || 0),
        unit_price_rupees: Number(form.querySelector('#stockRate').value || 0),
        category: 'general',
      });
      closeModal(); await loadAll(); renderView(); toast('Item added');
    } catch (err) { toast(err.message, true); }
    return;
  }
  if (form.id === 'adjustForm') {
    event.preventDefault();
    const qty = Number(form.querySelector('#adjustQty').value || 0);
    if (qty <= 0) { toast('Quantity > 0 daalein', true); return; }
    try {
      const fn = form.dataset.mode === 'add' ? api.addStock : api.removeStock;
      await fn(form.dataset.id, qty, form.dataset.mode === 'add' ? 'restock' : 'sold');
      closeModal(); await loadAll(); renderView(); toast('Stock updated');
    } catch (err) { toast(err.message, true); }
    return;
  }
  if (form.id === 'marketForm') {
    event.preventDefault();
    const q = (form.querySelector('#marketQuery').value || '').trim();
    if (!q) return;
    state.busy = true;
    try {
      state.offers = await api.marketplaceSearch(q);
      renderView();
    } catch (err) { toast(err.message, true); }
    finally { state.busy = false; }
  }
});

window.addEventListener('hashchange', () => {
  const id = pageFromHash();
  if (id !== state.view) navigate(id, { updateHash: false });
});

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */
(async function boot() {
  mountShell();
  mountUiSwitcher('v2');
  if (window.location.hash !== `#/${state.view}`) {
    window.history.replaceState(null, '', `#/${state.view}`);
  }
  document.title = `${pageById(state.view).label} · Voice Khata`;
  const saved = localStorage.getItem('voiceKhata.language');
  if (saved) state.uiLang = saved;
  try {
    const health = await api.healthCheck();
    state.ttsBackend = health?.tts_available !== false;
    await requireSession();
    await loadAll();
    renderView();
    loadWeek();
  } catch (err) {
    renderView();
    toast(`Backend offline: ${err.message}`, true);
  }
})();
