const root = document.querySelector('#root');
import { predictorItems } from './sample-data.js';
import { loadInventoryForecast } from './api.js';
import { trackingPageHTML, bindTrackingPage, cleanupTrackingPage } from './tracking.js';

const data = {
  shipments: [
    { id: 'SHP-2048', order: 'ORD-8132', product: 'Premium copy paper', supplier: 'Northstar Paper Co.', origin: 'Portland, OR', destination: 'Seattle, WA', status: 'Delayed', eta: 'Today, 4:30 PM', updated: '18 min ago', tone: 'red' },
    { id: 'SHP-2047', order: 'ORD-8129', product: 'Recycled letter paper', supplier: 'Evergreen Pulp', origin: 'Tacoma, WA', destination: 'Bellevue, WA', status: 'In transit', eta: 'Dec 19, 11:00 AM', updated: '42 min ago', tone: 'blue' },
    { id: 'SHP-2046', order: 'ORD-8125', product: 'Kraft mailers', supplier: 'Cascadia Packaging', origin: 'Spokane, WA', destination: 'Seattle, WA', status: 'On time', eta: 'Dec 18, 2:00 PM', updated: '1 hr ago', tone: 'green' },
    { id: 'SHP-2045', order: 'ORD-8118', product: 'Premium copy paper', supplier: 'Evergreen Pulp', origin: 'Tacoma, WA', destination: 'Redmond, WA', status: 'Delivered', eta: 'Dec 16, 9:22 AM', updated: 'Yesterday', tone: 'green' },
  ],
  inventory: [
    { sku: 'PPR-A4-80', name: 'Premium copy paper · A4', warehouse: 'Seattle Central', onhand: 1240, reserved: 180, threshold: 400, unit: 'reams' },
    { sku: 'PPR-RC-75', name: 'Recycled letter paper', warehouse: 'Seattle Central', onhand: 286, reserved: 64, threshold: 350, unit: 'reams' },
    { sku: 'PKG-KF-12', name: 'Kraft mailers · 12 × 16 in', warehouse: 'Tacoma North', onhand: 820, reserved: 120, threshold: 300, unit: 'units' },
    { sku: 'PPR-LTR-20', name: 'Copy paper · letter', warehouse: 'Seattle Central', onhand: 0, reserved: 0, threshold: 200, unit: 'reams' },
  ],
  suppliers: [
    { name: 'Evergreen Pulp', initials: 'EP', color: 'mint', rate: 96, deliveries: 24, delay: '0.4 days', trend: 'Reliable' },
    { name: 'Cascadia Packaging', initials: 'CP', color: 'lavender', rate: 89, deliveries: 18, delay: '1.2 days', trend: 'Stable' },
    { name: 'Northstar Paper Co.', initials: 'NP', color: 'peach', rate: 68, deliveries: 19, delay: '3.6 days', trend: 'Needs attention' },
  ],
  orders: [
    { id: 'ORD-8132', customer: 'Rainier Office Group', items: 'Premium copy paper · 240 reams', amount: '$3,840', status: 'At risk', tone: 'red', date: 'Dec 17, 2026' },
    { id: 'ORD-8129', customer: 'Pine & Co. Studio', items: 'Recycled letter paper · 120 reams', amount: '$1,920', status: 'In progress', tone: 'blue', date: 'Dec 19, 2026' },
    { id: 'ORD-8125', customer: 'Juniper Learning', items: 'Kraft mailers · 600 units', amount: '$2,100', status: 'Confirmed', tone: 'green', date: 'Dec 18, 2026' },
    { id: 'ORD-8118', customer: 'Rainier Office Group', items: 'Premium copy paper · 180 reams', amount: '$2,880', status: 'Delivered', tone: 'green', date: 'Dec 16, 2026' },
  ],
};

const routeLabels = {
  '/app': 'Overview', '/app/shipments': 'Shipments', '/app/inventory': 'Inventory',
  '/app/suppliers': 'Suppliers', '/app/orders': 'Orders', '/app/distribution': 'Distribution',
  '/app/analytics': 'Analytics', '/app/ai-insights': 'AI insights', '/app/inventory-predictor': 'Inventory predictor', '/app/tracking': 'Live tracking', '/app/notifications': 'Notifications', '/app/profile': 'My profile',
};

const icons = {
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  box: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></svg>',
  truck: '<svg viewBox="0 0 24 24"><path d="M3 6h11v12H3zM14 10h4l3 3v5h-7"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></svg>',
  people: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6m3-3h-6"/></svg>',
  receipt: '<svg viewBox="0 0 24 24"><path d="M4 3h16v18l-4-2-4 2-4-2-4 2V3Z"/><path d="M8 8h8M8 12h8M8 16h4"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18M8 15l4-4 4 3 5-7"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24"><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3ZM19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};

function icon(name, cls = '') { return `<span class="icon ${cls}" aria-hidden="true">${icons[name] || icons.grid}</span>`; }
function badge(text, tone = 'gray') { return `<span class="badge ${tone}"><i></i>${text}</span>`; }
function escapeHtml(value = '') { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }
function getUser() { try { return JSON.parse(sessionStorage.getItem('smartsupply-user')); } catch { return null; } }
function go(path) { history.pushState({}, '', path); render(); window.scrollTo(0, 0); }

function landing() {
  return `<div class="public-shell">
    <header class="public-nav wrap"><a class="brand" href="/" data-route="/"><span class="brand-mark"><span></span><span></span><span></span></span><span>smart<span class="brand-strong">supply</span><small>AI</small></span></a>
      <nav class="public-links"><a href="#home">Home</a><a href="#features">Features</a><a href="#how">How it works</a><a href="#impact">SDG impact</a></nav>
      <div class="nav-actions"><a class="text-link" href="/signin" data-route="/signin">Sign in</a><a class="button button-dark button-small" href="/signup" data-route="/signup">Get started ${icon('arrow')}</a></div>
    </header>
    <main>
      <section class="hero wrap" id="home"><div class="hero-copy"><div class="eyebrow"><span class="eyebrow-dot"></span> THE SUPPLY CHAIN, IN SYNC</div><h1>Make every shipment visible.<br><span>Keep every supply chain moving.</span></h1><p>Track shipments, prevent stockouts, understand supplier performance, and make smarter distribution decisions from one intelligent workspace.</p><div class="hero-buttons"><a href="/signup" data-route="/signup" class="button button-dark">Get started <span>→</span></a><a href="/signin" data-route="/signin" class="button button-white">Sign in</a></div><div class="hero-proof"><div class="proof-avatars"><span>J</span><span>M</span><span>A</span></div><span>Built for the people who keep things moving</span></div></div>
        <div class="hero-art"><div class="art-glow"></div><div class="float-card float-card-top"><span class="float-icon green-bg">↗</span><div><strong>On-time delivery</strong><small>+8.4% this month</small></div><span class="mini-bars"><i></i><i></i><i></i><i></i><i></i></span></div>
          <div class="preview-card"><div class="preview-head"><div><small>MONITORING OVERVIEW</small><h3>Supply chain health</h3></div><span class="live-pill"><i></i> Demo data</span></div><div class="preview-stats"><div><span>Active shipments</span><strong>128</strong><small class="positive">↑ 12% <em>vs last month</em></small></div><div><span>On-time delivery</span><strong>94.2%</strong><small class="positive">↑ 3.1% <em>vs last month</em></small></div></div><div class="chart-wrap"><div class="chart-y"><span>150</span><span>100</span><span>50</span><span>0</span></div><svg class="hero-chart" viewBox="0 0 440 130" preserveAspectRatio="none" aria-label="Demo shipment trend"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#75aa85" stop-opacity=".24"/><stop offset="1" stop-color="#75aa85" stop-opacity="0"/></linearGradient></defs><path d="M0 101 C35 94 40 70 75 80 S117 95 150 64 S195 74 220 52 S267 68 290 40 S335 51 360 30 S404 43 440 9 V130 H0Z" fill="url(#fill)"/><path d="M0 101 C35 94 40 70 75 80 S117 95 150 64 S195 74 220 52 S267 68 290 40 S335 51 360 30 S404 43 440 9" fill="none" stroke="#578a68" stroke-width="3" stroke-linecap="round"/></svg><div class="chart-x"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div><div class="preview-bottom"><div class="route-avatars"><span>EP</span><span>NP</span><span>CP</span></div><span>Shipments moving across <b>8 locations</b></span><span class="route-dot">●</span></div></div>
          <div class="float-card float-card-bottom"><span class="float-icon amber-bg">!</span><div><strong>Stock running low</strong><small>Recycled letter paper</small></div><span class="low-stock">286 <small>reams</small></span></div>
        </div>
      </section>
      <section class="trust-strip wrap"><span>ONE CLEAR VIEW OF YOUR OPERATIONS</span><div><b>◉</b> Shipment visibility</div><div><b>▦</b> Inventory intelligence</div><div><b>⌁</b> Delivery insights</div></section>
      <section class="section wrap" id="features"><div class="section-heading"><div><div class="eyebrow">A CONNECTED WORKSPACE</div><h2>Clarity at every step.</h2></div><p>One source of truth for the moving parts behind every delivery.</p></div><div class="feature-grid">
        <article class="feature-card"><span class="feature-icon sage">${icon('truck')}</span><h3>Shipment visibility</h3><p>Know where deliveries are, when they're due, and which ones need attention.</p><a href="/signup" data-route="/signup">Explore tracking <b>↗</b></a></article>
        <article class="feature-card"><span class="feature-icon sand">${icon('box')}</span><h3>Inventory intelligence</h3><p>See what's available, what's committed, and what needs a reorder.</p><a href="/signup" data-route="/signup">Explore inventory <b>↗</b></a></article>
        <article class="feature-card"><span class="feature-icon lilac">${icon('people')}</span><h3>Supplier performance</h3><p>Compare delivery reliability and spot recurring delays before they ripple.</p><a href="/signup" data-route="/signup">Explore suppliers <b>↗</b></a></article>
        <article class="feature-card"><span class="feature-icon blue-bg">${icon('chart')}</span><h3>Distribution efficiency</h3><p>Review delivery patterns and find opportunities to reduce delays and waste.</p><a href="/signup" data-route="/signup">Explore distribution <b>↗</b></a></article>
      </div></section>
      <section class="how-section" id="how"><div class="wrap"><div class="section-heading"><div><div class="eyebrow">SIMPLE BY DESIGN</div><h2>From scattered data to clear action.</h2></div></div><div class="steps"><article><span>01</span><h3>Bring your data together</h3><p>Connect or enter shipment, inventory, supplier, and order information.</p></article><article><span>02</span><h3>See the whole picture</h3><p>Monitor movement, stock levels, supplier reliability, and exceptions.</p></article><article><span>03</span><h3>Make the next move</h3><p>Use useful analytics and transparent recommendations to act with confidence.</p></article></div></div></section>
      <section class="impact-section wrap" id="impact"><div class="impact-intro"><div class="eyebrow">BUILT WITH PURPOSE</div><h2>Better operations can support a better future.</h2><p>SmartSupply AI helps make supply chain work more visible and thoughtful. These are areas of contribution, not claims of measured impact.</p></div><div class="impact-list"><article><b class="sdg sdg-9">9</b><div><h3>Industry, Innovation and Infrastructure</h3><p>Improve operational visibility and strengthen digital supply-chain infrastructure.</p></div><span>↗</span></article><article><b class="sdg sdg-12">12</b><div><h3>Responsible Consumption and Production</h3><p>Use clearer stock signals to help prevent excess and insufficient inventory.</p></div><span>↗</span></article><article><b class="sdg sdg-13">13</b><div><h3>Climate Action</h3><p>Support more efficient distribution and reduce unnecessary trips where route data is available.</p></div><span>↗</span></article></div></section>
      <section class="cta-band wrap"><div><div class="eyebrow">START WITH A CLEARER PICTURE</div><h2>Keep good work moving.</h2><p>Explore the SmartSupply AI demo workspace.</p></div><a href="/signup" data-route="/signup" class="button button-light">Get started <span>→</span></a></section>
    </main>
    <footer class="footer wrap"><a class="brand" href="/" data-route="/"><span class="brand-mark"><span></span><span></span><span></span></span><span>smart<span class="brand-strong">supply</span><small>AI</small></span></a><p>One connected view of your supply chain.</p><div class="footer-links"><a href="#features">Features</a><a href="#how">How it works</a><a href="#impact">SDG impact</a><a href="/signin" data-route="/signin">Sign in</a></div><small>EXCEPTIONS 2026 · Path 4 hackathon project</small></footer>
  </div>`;
}

function authPage(mode) {
  const signup = mode === 'signup';
  return `<main class="auth-shell"><a class="brand auth-brand" href="/" data-route="/"><span class="brand-mark"><span></span><span></span><span></span></span><span>smart<span class="brand-strong">supply</span><small>AI</small></span></a><div class="auth-card"><div class="auth-top"><div class="eyebrow">${signup ? 'YOUR SUPPLY CHAIN, IN SYNC' : 'WELCOME BACK'}</div><h1>${signup ? 'Create your workspace' : 'Sign in to SmartSupply'}</h1><p>${signup ? 'Get a clearer view of the work that keeps everything moving.' : 'Your operations are right where you left them.'}</p></div>
      <form id="auth-form" novalidate>${signup ? `<label>Full name<input name="name" autocomplete="name" placeholder="e.g. Jamie Rivera" required /></label>` : ''}<label>Work email<input name="email" type="email" autocomplete="email" placeholder="you@company.com" required /></label><label>Password<div class="password-wrap"><input name="password" type="password" autocomplete="${signup ? 'new-password' : 'current-password'}" placeholder="${signup ? 'At least 8 characters' : 'Enter your password'}" required /><button type="button" class="show-password" aria-label="Show password">Show</button></div></label>${signup ? `<label>Confirm password<input name="confirmPassword" type="password" autocomplete="new-password" placeholder="Re-enter your password" required /><small class="field-hint">Use at least 8 characters.</small></label><label>Role<select name="role"><option>Customer</option><option>Inventory Manager</option><option>Logistics Manager</option><option>Supplier</option></select><small class="field-hint">Demo role selection; admin access is not available for self sign-up.</small></label>` : `<div class="form-meta"><label class="checkbox-label"><input type="checkbox" name="remember" /> Remember me</label><a href="/forgot-password" data-route="/forgot-password">Forgot password?</a></div>`}<div class="form-error" id="form-error" role="alert"></div><button class="button button-dark auth-submit" type="submit">${signup ? 'Create account' : 'Sign in'} <span>→</span></button></form>
      <div class="auth-switch">${signup ? 'Already have an account?' : 'New to SmartSupply?'} <a href="/${signup ? 'signin' : 'signup'}" data-route="/${signup ? 'signin' : 'signup'}">${signup ? 'Sign in' : 'Create an account'}</a></div>
      <div class="demo-box"><span class="demo-label">DEMO ACCESS</span><div><b>Admin</b><span>admin@smartsupply.demo</span><code>demo1234</code></div><div><b>Logistics</b><span>logistics@smartsupply.demo</span><code>demo1234</code></div><div><b>Inventory</b><span>inventory@smartsupply.demo</span><code>demo1234</code></div><div><b>Driver</b><span>driver@smartsupply.demo</span><code>demo1234</code></div><p>Demo accounts authenticate through the FastAPI backend. Demo mode is not production authentication.</p></div>
    </div><a class="auth-back" href="/" data-route="/">← Back to home</a></main>`;
}

const navGroups = [
  { title: 'WORKSPACE', links: [['/app', 'grid', 'Overview'], ['/app/shipments', 'truck', 'Shipments'], ['/app/tracking', 'truck', 'Live tracking'], ['/app/inventory', 'box', 'Inventory'], ['/app/inventory-predictor', 'chart', 'Inventory predictor'], ['/app/suppliers', 'people', 'Suppliers'], ['/app/orders', 'receipt', 'Orders'], ['/app/distribution', 'chart', 'Distribution']] },
  { title: 'INTELLIGENCE', links: [['/app/analytics', 'chart', 'Analytics'], ['/app/ai-insights', 'sparkle', 'AI insights']] },
];

function appShell(path, content) {
  const user = getUser() || { name: 'Demo User', role: 'Admin' };
  const title = routeLabels[path] || 'Shipment details';
  return `<div class="app-layout"><aside class="sidebar"><a class="brand sidebar-brand" href="/app" data-route="/app"><span class="brand-mark"><span></span><span></span><span></span></span><span>smart<span class="brand-strong">supply</span><small>AI</small></span></a><div class="org-switch"><span class="org-icon">D</span><span><b>Dunder Mifflin</b><small>Seattle Operations</small></span><span class="chevron">⌄</span></div><nav class="side-nav">${navGroups.map(group => `<div class="nav-group"><small>${group.title}</small>${group.links.map(([href, ico, label]) => `<a class="side-link ${path === href || (href !== '/app' && path.startsWith(`${href}/`)) ? 'active' : ''}" href="${href}" data-route="${href}">${icon(ico)}<span>${label}</span>${label === 'AI insights' ? '<i class="new-dot"></i>' : ''}</a>`).join('')}</div>`).join('')}</nav><div class="sidebar-bottom"><a class="side-link ${path === '/app/notifications' ? 'active' : ''}" href="/app/notifications" data-route="/app/notifications">${icon('bell')}<span>Notifications</span><b class="nav-count">3</b></a><a class="side-link ${path === '/app/profile' ? 'active' : ''}" href="/app/profile" data-route="/app/profile">${icon('people')}<span>My profile</span></a><div class="sidebar-user"><span class="avatar">${escapeHtml(user.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'DU')}</span><span><b>${escapeHtml(user.name)}</b><small>${escapeHtml(user.role)}</small></span><button data-action="signout" title="Sign out">↪</button></div></div></aside>
    <main class="app-main"><header class="app-header"><button class="mobile-menu" data-action="menu" aria-label="Toggle navigation">☰</button><div class="breadcrumbs"><span>Workspace</span><b>/</b><strong>${title}</strong></div><div class="header-actions"><label class="global-search">${icon('search')}<input id="global-search" placeholder="Search anything..." /><kbd>⌘ K</kbd></label><button class="header-bell" data-route="/app/notifications" aria-label="Notifications">${icon('bell')}<i></i></button><button class="header-profile" data-route="/app/profile"><span class="avatar">${escapeHtml(user.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'DU')}</span><span><b>${escapeHtml(user.name)}</b><small>${escapeHtml(user.role)}</small></span><span>⌄</span></button></div></header><div class="app-content">${content}</div></main></div>`;
}

function dashboard() {
  const user = getUser() || { name: 'Jamie Rivera', role: 'Admin' };
  const first = user.name?.split(' ')[0] || 'there';
  return `<div class="page-heading"><div><div class="eyebrow">DECEMBER 17, 2026 <span class="demo-tag">DEMO DATA</span></div><h1>Good morning, ${escapeHtml(first)} <span class="wave">✳</span></h1><p>Here's what's happening across your supply chain today.</p></div><button class="button button-dark" data-route="/app/shipments">View shipments ${icon('arrow')}</button></div>
    <div class="alert-banner"><span class="alert-symbol">!</span><div><b>One shipment needs your attention</b><span>SHP-2048 from Northstar Paper Co. is running 1 day behind schedule.</span></div><button data-route="/app/shipments/SHP-2048">Review shipment →</button><button class="banner-close" data-action="dismiss" aria-label="Dismiss">×</button></div>
    <div class="metric-grid"><article class="metric-card"><div class="metric-label">Active shipments <span class="metric-icon mint">${icon('truck')}</span></div><div class="metric-value">128 <small class="metric-change up">↑ 12%</small></div><div class="metric-foot">Across 8 active routes</div><div class="sparkline"><i style="height:28%"></i><i style="height:42%"></i><i style="height:34%"></i><i style="height:53%"></i><i style="height:47%"></i><i style="height:72%"></i><i style="height:62%"></i><i style="height:90%"></i></div></article><article class="metric-card"><div class="metric-label">On-time delivery <span class="metric-icon lavender">${icon('clock')}</span></div><div class="metric-value">94.2% <small class="metric-change up">↑ 3.1%</small></div><div class="metric-foot">Last 30 days · completed shipments</div><div class="metric-progress"><span style="width:94.2%"></span></div></article><article class="metric-card"><div class="metric-label">Low-stock items <span class="metric-icon sand">${icon('box')}</span></div><div class="metric-value">07 <small class="metric-change down">2 critical</small></div><div class="metric-foot">Below reorder threshold</div><div class="stock-mini"><span>Recycled paper</span><b>286 / 350 reams</b></div></article><article class="metric-card"><div class="metric-label">Active suppliers <span class="metric-icon blue-bg">${icon('people')}</span></div><div class="metric-value">24 <small class="metric-change neutral">↔ 0%</small></div><div class="metric-foot">3 with delivery exceptions</div><div class="supplier-mini"><span class="mini-avatar">EP</span><span class="mini-avatar">CP</span><span class="mini-avatar">NP</span><small>+21</small></div></article></div>
    <div class="dashboard-grid"><section class="panel shipments-panel"><div class="panel-heading"><div><h2>Shipment overview</h2><p>Track movement across your active deliveries</p></div><a href="/app/shipments" data-route="/app/shipments">View all <span>→</span></a></div><div class="shipment-summary"><div><i class="legend-dot blue-dot"></i><span>In transit</span><b>86</b></div><div><i class="legend-dot green-dot"></i><span>On time</span><b>34</b></div><div><i class="legend-dot red-dot"></i><span>Delayed</span><b>08</b></div></div><div class="map-demo"><div class="map-grid"></div><svg viewBox="0 0 720 240" preserveAspectRatio="none" class="route-map" aria-label="Demo shipment routes"><path d="M65 159 C145 123 130 77 235 89 S354 170 424 122 S527 70 648 92"/><path d="M83 169 C168 191 180 117 298 145 S411 90 486 116 S566 170 661 147" class="route-secondary"/><path d="M75 140 C193 100 214 166 333 106 S506 148 621 69" class="route-dashed"/><circle cx="65" cy="159" r="5"/><circle cx="235" cy="89" r="5"/><circle cx="424" cy="122" r="5"/><circle cx="648" cy="92" r="6" class="warn-point"/><circle cx="83" cy="169" r="5"/><circle cx="298" cy="145" r="5"/><circle cx="486" cy="116" r="5"/><circle cx="661" cy="147" r="5"/></svg><span class="map-label portland">Portland</span><span class="map-label tacoma">Tacoma</span><span class="map-label seattle">Seattle</span><span class="map-label spokane">Spokane</span><span class="map-caption">Illustrative demo routes · not live GPS data</span></div></section>
      <section class="panel exceptions-panel"><div class="panel-heading"><div><h2>Needs attention</h2><p>Exceptions to review today</p></div><span class="count-pill">3</span></div><div class="exception-list"><a href="/app/shipments/SHP-2048" data-route="/app/shipments/SHP-2048"><span class="exception-icon red-icon">!</span><span><b>Shipment delayed</b><small>SHP-2048 · Northstar Paper Co.</small><em>Updated 18 min ago</em></span><span class="row-arrow">→</span></a><a href="/app/inventory" data-route="/app/inventory"><span class="exception-icon amber-icon">↓</span><span><b>Stock below threshold</b><small>Recycled letter paper · 286 reams</small><em>Threshold: 350 reams</em></span><span class="row-arrow">→</span></a><a href="/app/suppliers" data-route="/app/suppliers"><span class="exception-icon violet-icon">↗</span><span><b>Supplier reliability dipped</b><small>Northstar Paper Co. · 68% on-time</small><em>Past 90 days · 19 deliveries</em></span><span class="row-arrow">→</span></a></div><a class="panel-footer-link" href="/app/notifications" data-route="/app/notifications">View all notifications <span>→</span></a></section>
      <section class="panel recent-panel"><div class="panel-heading"><div><h2>Recent shipments</h2><p>The latest activity across your network</p></div><a href="/app/shipments" data-route="/app/shipments">See all <span>→</span></a></div>${shipmentTable(data.shipments.slice(0, 3), false)}</section>
      <section class="panel supplier-performance"><div class="panel-heading"><div><h2>Supplier performance</h2><p>On-time delivery · last 90 days</p></div><a href="/app/suppliers" data-route="/app/suppliers">Compare <span>→</span></a></div><div class="supplier-bars">${data.suppliers.map(s => `<div class="supplier-bar-row"><div class="supplier-name"><span class="supplier-avatar ${s.color}">${s.initials}</span><span><b>${s.name}</b><small>${s.deliveries} completed deliveries</small></span><strong>${s.rate}%</strong></div><div class="bar-track"><i class="${s.rate < 75 ? 'bar-warn' : ''}" style="width:${s.rate}%"></i></div></div>`).join('')}</div><div class="formula-note">On-time rate = on-time completed deliveries ÷ total completed deliveries. Incomplete deliveries are excluded.</div></section></div>`;
}

function shipmentTable(items, full = true) {
  return `<div class="table-scroll"><table class="data-table"><thead><tr><th>SHIPMENT</th><th>ROUTE</th><th>SUPPLIER</th><th>STATUS</th><th>ETA</th><th></th></tr></thead><tbody>${items.map(s => `<tr data-search="${escapeHtml(`${s.id} ${s.order} ${s.product} ${s.supplier} ${s.origin} ${s.destination}`.toLowerCase())}"><td><a class="table-id" href="/app/shipments/${s.id}" data-route="/app/shipments/${s.id}">${s.id}</a><small>${s.order} · ${s.product}</small></td><td>${s.origin}<small>to ${s.destination}</small></td><td>${s.supplier}</td><td>${badge(s.status, s.tone)}</td><td>${s.eta}</td><td><a class="row-arrow" href="/app/shipments/${s.id}" data-route="/app/shipments/${s.id}" aria-label="Open ${s.id}">→</a></td></tr>`).join('')}</tbody></table>${items.length === 0 ? '<div class="empty-state">No shipments match your search.</div>' : ''}</div>`;
}

let predictorSelection = predictorItems[0].sku;
let predictorForecast = null;
let predictorForecastError = '';
let predictorLoading = false;
let predictorHorizon = 14;
let trackingPageActive = false;
const orderedRestocks = new Set(JSON.parse(localStorage.getItem('smartsupply-ordered-restocks') || '[]'));

function predictorDays(item) { return item.usage > 0 ? Math.ceil(item.stock / item.usage) : null; }
function predictorShortage(item) {
  const days = predictorDays(item);
  if (days === null) return 'Usage unavailable';
  if (days === 0) return 'Now';
  const date = new Date(); date.setDate(date.getDate() + days);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function predictorOrderQty(item) { return Math.max(0, Math.ceil(item.reorderPoint + item.usage * item.leadDays - item.stock)); }
function predictorChart(item, horizon, forecast) {
  const history = forecast?.daily_usage || item.history;
  const projected = forecast?.projected_usage || Array.from({ length: horizon }, (_, i) => Math.max(0, Math.round(item.usage * (0.94 + i * 0.008))));
  const values = [...history, ...projected];
  const max = Math.max(...values, 1); const points = values.map((value, index) => `${24 + index * (552 / Math.max(values.length - 1, 1))},${148 - value / max * 112}`);
  const split = history.length - 1; const histPoints = points.slice(0, history.length).join(' '); const forecastPoints = points.slice(Math.max(split, 0)).join(' ');
  const bars = history.map((value, index) => { const x = 24 + index * (552 / Math.max(values.length - 1, 1)); const height = value / max * 112; return `<rect x="${x - 3}" y="${148 - height}" width="6" height="${height}" rx="2" fill="#d9e7df"/>`; }).join('');
  return `<div class="predictor-chart-wrap"><div class="predictor-chart-legend"><span><i class="legend-actual"></i>Recent daily usage</span><span><i class="legend-forecast"></i>Projected usage · ${horizon} days</span></div><svg class="predictor-chart" viewBox="0 0 600 190" role="img" aria-label="Recent and projected daily inventory usage"><line x1="24" y1="148" x2="576" y2="148"/><line x1="24" y1="92" x2="576" y2="92"/><line x1="24" y1="36" x2="576" y2="36"/>${bars}<polyline points="${histPoints}" fill="none" stroke="#50745d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${forecastPoints}" fill="none" stroke="#7199b3" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${points[split]?.split(',')[0] || 24}" cy="${points[split]?.split(',')[1] || 148}" r="4" fill="#7199b3"/></svg><div class="predictor-axis"><span>7 days ago</span><span>Today</span><span>Day ${horizon}</span></div></div>`;
}
function inventoryPredictorPage() {
  const selected = predictorItems.find(item => item.sku === predictorSelection) || predictorItems[0];
  const forecast = predictorForecast?.sku === selected.sku ? predictorForecast.data : null;
  const modeLabel = inventoryForecastMode() ? 'LIVE API' : 'SAMPLE DATA';
  const restockItems = predictorItems.filter(item => item.stock <= item.reorderPoint);
  const riskCount = restockItems.length;
  const rows = predictorItems.map(item => {
    const days = predictorDays(item); const urgency = item.stock === 0 ? 'Critical' : item.stock <= item.reorderPoint ? 'Reorder' : 'Healthy';
    return `<tr data-predictor-search="${escapeHtml(`${item.sku} ${item.name} ${item.warehouse}`.toLowerCase())}" class="${item.sku === selected.sku ? 'is-selected' : ''}"><td><button class="predictor-item-link" data-select-sku="${item.sku}">${escapeHtml(item.name)}<small>${item.sku}</small></button></td><td>${item.stock.toLocaleString()} <span>${item.unit}</span></td><td>${item.usage} <span>${item.unit}/day</span></td><td>${item.reorderPoint.toLocaleString()} <span>${item.unit}</span></td><td>${days === null ? '—' : days === 0 ? '<b class="text-red">Now</b>' : `${days} days`}</td><td>${badge(urgency, urgency === 'Healthy' ? 'green' : urgency === 'Critical' ? 'red' : 'amber')}</td></tr>`;
  }).join('');
  const restockRows = restockItems.map(item => {
    const ordered = orderedRestocks.has(item.sku); const quantity = predictorOrderQty(item);
    return `<article class="restock-row"><span class="restock-mark ${item.stock === 0 ? 'urgent' : ''}">${item.stock === 0 ? '!' : '↗'}</span><div class="restock-copy"><b>${escapeHtml(item.name)}</b><small>${item.sku} · ${escapeHtml(item.warehouse)}</small><p>${escapeHtml(item.reason)}</p></div><div class="restock-qty"><b>${quantity.toLocaleString()}</b><small>${item.unit}</small></div><button class="button ${ordered ? 'button-ordered' : 'button-white'}" data-restock-sku="${item.sku}" ${ordered ? 'disabled' : ''}>${ordered ? 'Ordered' : 'Mark ordered'}</button></article>`;
  }).join('');
  const stockAtRiskDays = predictorDays(selected);
  const shortage = forecast?.predicted_shortage_date || predictorShortage(selected);
  const explanation = forecast?.explanation || selected.reason;
  const sourceNote = inventoryForecastMode() ? 'Forecast data is requested from the configured backend service.' : 'Sample data · shortage dates and restock quantities are illustrative estimates derived from seeded usage rates. Replace with backend forecasts before the demo.';
  return `<div class="page-heading predictor-heading"><div><div class="eyebrow">CHECKPOINT 2 · INVENTORY PREDICTOR <span class="demo-tag ${inventoryForecastMode() ? 'live-tag' : ''}">${modeLabel}</span></div><h1>Predict shortages before they happen.</h1><p>Connect stock levels with usage and supplier lead times to prioritize the next restock.</p></div><a class="button button-white" href="/app/inventory" data-route="/app/inventory">View inventory →</a></div>
    <div class="predictor-banner"><span class="predictor-banner-icon">↗</span><div><b>${inventoryForecastMode() ? 'Forecast service connected' : 'Predictor is running in sample mode'}</b><p>${escapeHtml(sourceNote)}</p></div><span class="sample-pill">${modeLabel}</span></div>
    <div class="predictor-kpis"><article><small>ITEMS TRACKED</small><b>${predictorItems.length}</b><span>Across 2 warehouses</span></article><article class="risk-kpi"><small>BELOW REORDER POINT</small><b>${riskCount.toString().padStart(2, '0')}</b><span>Needs replenishment review</span></article><article><small>NEXT PROJECTED STOCKOUT</small><b>${predictorShortage(predictorItems.filter(i => predictorDays(i) !== null).sort((a,b) => predictorDays(a)-predictorDays(b))[0])}</b><span>${escapeHtml(predictorItems.filter(i => predictorDays(i) !== null).sort((a,b) => predictorDays(a)-predictorDays(b))[0].name)}</span></article><article><small>RESTOCKS TO REVIEW</small><b>${restockItems.filter(item => !orderedRestocks.has(item.sku)).length}</b><span>Mark actions as ordered below</span></article></div>
    <div class="predictor-main-grid"><section class="panel predictor-inventory"><div class="panel-heading"><div><h2>Inventory outlook</h2><p>Stock, usage velocity and estimated time to depletion</p></div><label class="table-search">${icon('search')}<input id="predictor-search" placeholder="Search inventory..." aria-label="Search inventory" /></label></div><div class="table-scroll"><table class="data-table predictor-table"><thead><tr><th>ITEM</th><th>STOCK LEVEL</th><th>USAGE RATE</th><th>REORDER POINT</th><th>SHORTAGE ETA</th><th>STATUS</th></tr></thead><tbody>${rows}</tbody></table></div><div class="data-note predictor-table-note">Shortage ETA is an estimate from available stock ÷ average daily usage. ${inventoryForecastMode() ? 'See the selected item for backend forecast details.' : 'Sample data.'}</div></section>
    <section class="panel forecast-panel"><div class="forecast-head"><div><small>ITEM FORECAST</small><h2>${escapeHtml(selected.name)}</h2><p>${selected.sku} · ${escapeHtml(selected.warehouse)}</p></div><select id="forecast-horizon" aria-label="Forecast horizon"><option value="7" ${predictorHorizon === 7 ? 'selected' : ''}>7 days</option><option value="14" ${predictorHorizon === 14 ? 'selected' : ''}>14 days</option><option value="30" ${predictorHorizon === 30 ? 'selected' : ''}>30 days</option></select></div>${predictorLoading ? '<div class="predictor-loading" role="status">Loading forecast…</div>' : predictorForecastError ? `<div class="predictor-error" role="alert">${escapeHtml(predictorForecastError)}<button class="button button-white" data-action="retry-forecast">Retry</button></div>` : predictorChart(selected, predictorHorizon, forecast)}<div class="forecast-insight"><div><small>PROJECTED SHORTAGE</small><b>${escapeHtml(shortage)}</b><span>${stockAtRiskDays === 0 ? 'Stock is already depleted' : stockAtRiskDays === null ? 'Usage data unavailable' : `At current usage · ${stockAtRiskDays} days of stock`}</span></div><div><small>RECOMMENDED RESTOCK</small><b>${forecast?.recommended_reorder_quantity != null ? Number(forecast.recommended_reorder_quantity).toLocaleString() : predictorOrderQty(selected).toLocaleString()} <em>${selected.unit}</em></b><span>Reorder point plus estimated lead-time usage</span></div></div><div class="forecast-explanation"><b>Why this item is flagged</b><p>${escapeHtml(forecast?.explanation || explanation)}</p></div><div class="forecast-footnote">${inventoryForecastMode() ? 'Backend response' : 'Sample forecast · demo rules'}</div></section></div>
    <section class="panel restock-panel"><div class="panel-heading"><div><h2>Restock recommendations</h2><p>Prioritize replenishment based on stock position and estimated lead time</p></div><span class="count-pill">${restockItems.length} items</span></div>${restockRows || '<div class="empty-state">No inventory items are below their reorder points.</div>'}</section>
    <p class="data-note">${escapeHtml(sourceNote)}</p>`;
}

function bindPredictorEvents() {
  document.querySelectorAll('[data-select-sku]').forEach(button => button.addEventListener('click', async () => { predictorSelection = button.dataset.selectSku; const request = refreshPredictorForecast(); render(); await request; render(); }));
  document.querySelector('#predictor-search')?.addEventListener('input', event => { const query = event.target.value.toLowerCase(); document.querySelectorAll('[data-predictor-search]').forEach(row => { row.hidden = !row.dataset.predictorSearch.includes(query); }); });
  document.querySelector('#forecast-horizon')?.addEventListener('change', event => { predictorHorizon = Number(event.target.value); render(); });
  document.querySelectorAll('[data-restock-sku]').forEach(button => button.addEventListener('click', () => { orderedRestocks.add(button.dataset.restockSku); localStorage.setItem('smartsupply-ordered-restocks', JSON.stringify([...orderedRestocks])); render(); showToast('Restock marked as ordered for this browser.'); }));
  document.querySelector('[data-action="retry-forecast"]')?.addEventListener('click', async () => { const request = refreshPredictorForecast(); render(); await request; render(); });
  if (inventoryForecastMode() && document.querySelector('.forecast-panel') && predictorForecast?.sku !== predictorSelection && !predictorLoading && !predictorForecastError) {
    const request = refreshPredictorForecast();
    render();
    request.then(() => { if (location.pathname === '/app/inventory-predictor') render(); });
  }
}
async function refreshPredictorForecast() {
  if (!inventoryForecastMode()) return;
  predictorLoading = true; predictorForecastError = '';
  const sku = predictorSelection;
  try { predictorForecast = { sku, data: await loadInventoryForecast(sku) }; }
  catch (error) { predictorForecastError = error.message || 'Unable to load this forecast.'; }
  finally { predictorLoading = false; }
}

function modulePage(path) {
  if (path === '/app/inventory-predictor') return inventoryPredictorPage();
  if (path === '/app/tracking') return trackingPageHTML();
  if (path === '/app/shipments') return `<div class="page-heading"><div><div class="eyebrow">MOVEMENT & VISIBILITY</div><h1>Shipments</h1><p>Monitor delivery progress, estimated arrivals, and exceptions.</p></div><button class="button button-dark" data-action="export">Export list ↓</button></div><section class="panel full-panel"><div class="panel-toolbar"><div class="filter-tabs"><button class="selected" data-filter="all">All <b>4</b></button><button data-filter="delayed">Delayed <b>1</b></button><button data-filter="in transit">In transit <b>1</b></button><button data-filter="delivered">Delivered <b>1</b></button></div><label class="table-search">${icon('search')}<input id="table-search" placeholder="Search shipments..." /></label></div>${shipmentTable(data.shipments)}</section><p class="data-note">Shipment movement is simulated demo data. No live GPS source is connected.</p>`;
  if (path.startsWith('/app/shipments/')) return shipmentDetail(path.split('/').pop());
  if (path === '/app/inventory') return `<div class="page-heading"><div><div class="eyebrow">STOCK & AVAILABILITY</div><h1>Inventory</h1><p>Available stock is on-hand quantity minus reserved quantity.</p></div><button class="button button-dark" data-action="adjust">＋ Record stock movement</button></div><div class="inventory-summary"><div class="summary-card"><small>PRODUCTS TRACKED</small><b>42 <em>SKUs</em></b></div><div class="summary-card warn-summary"><small>LOW STOCK</small><b>7 <em>below threshold</em></b></div><div class="summary-card critical-summary"><small>OUT OF STOCK</small><b>2 <em>need reorder</em></b></div><div class="summary-card"><small>INCOMING</small><b>1,480 <em>units</em></b></div></div><section class="panel full-panel"><div class="panel-heading"><div><h2>Stock by product</h2><p>Available stock = on-hand − reserved</p></div><label class="table-search">${icon('search')}<input id="table-search" placeholder="Search products or SKU..." /></label></div><div class="table-scroll"><table class="data-table inventory-table"><thead><tr><th>PRODUCT / SKU</th><th>WAREHOUSE</th><th>ON HAND</th><th>RESERVED</th><th>AVAILABLE</th><th>REORDER LEVEL</th><th>STATUS</th></tr></thead><tbody>${data.inventory.map(p => { const available = p.onhand - p.reserved; const status = available === 0 ? ['Out of stock', 'red'] : available < p.threshold ? ['Low stock', 'amber'] : ['Healthy', 'green']; return `<tr data-search="${escapeHtml(`${p.sku} ${p.name} ${p.warehouse}`.toLowerCase())}"><td><a href="/app/inventory/${p.sku}" data-route="/app/inventory/${p.sku}" class="table-id">${p.name}</a><small>${p.sku}</small></td><td>${p.warehouse}</td><td>${p.onhand.toLocaleString()} ${p.unit}</td><td>${p.reserved.toLocaleString()} ${p.unit}</td><td><b>${available.toLocaleString()} ${p.unit}</b></td><td>${p.threshold.toLocaleString()} ${p.unit}</td><td>${badge(status[0], status[1])}</td></tr>`; }).join('')}</tbody></table></div></section><p class="data-note">Stock levels are demo data. Shipment status changes do not adjust inventory; record movements explicitly.</p>`;
  if (path === '/app/suppliers') return `<div class="page-heading"><div><div class="eyebrow">PARTNER RELIABILITY</div><h1>Suppliers</h1><p>Compare completed delivery performance and spot recurring delays.</p></div><button class="button button-white" data-action="export">Export supplier list ↓</button></div><div class="supplier-summary-grid">${data.suppliers.map(s => `<article class="supplier-card"><div class="supplier-card-head"><span class="supplier-avatar large ${s.color}">${s.initials}</span><span class="supplier-rating ${s.rate < 75 ? 'rating-low' : ''}">${s.trend}</span></div><h2>${s.name}</h2><p>${s.deliveries} completed deliveries · 90 days</p><div class="supplier-kpis"><div><b>${s.rate}%</b><small>On-time rate</small></div><div><b>${s.delay}</b><small>Avg. delay</small></div></div><div class="bar-track"><i class="${s.rate < 75 ? 'bar-warn' : ''}" style="width:${s.rate}%"></i></div><a href="/app/suppliers/${encodeURIComponent(s.name)}" data-route="/app/suppliers/${encodeURIComponent(s.name)}">View supplier details →</a></article>`).join('')}</div><section class="panel full-panel supplier-method"><b>How this is calculated</b><p>On-time delivery rate = on-time completed deliveries ÷ total completed deliveries × 100. Incomplete deliveries are excluded from the denominator. Average delay uses completed deliveries only.</p></section>`;
  if (path === '/app/orders') return `<div class="page-heading"><div><div class="eyebrow">PURCHASE & CUSTOMER ORDERS</div><h1>Orders</h1><p>Follow demand from confirmation through delivery.</p></div><button class="button button-dark" data-action="new-order">＋ New order</button></div><section class="panel full-panel"><div class="panel-toolbar"><div class="filter-tabs"><button class="selected">All <b>4</b></button><button>At risk <b>1</b></button><button>In progress <b>1</b></button><button>Delivered <b>1</b></button></div><label class="table-search">${icon('search')}<input id="table-search" placeholder="Search orders..." /></label></div><div class="table-scroll"><table class="data-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>ITEMS</th><th>AMOUNT</th><th>STATUS</th><th>DELIVERY</th></tr></thead><tbody>${data.orders.map(o => `<tr data-search="${escapeHtml(`${o.id} ${o.customer} ${o.items} ${o.status}`.toLowerCase())}"><td><a class="table-id" href="/app/shipments/SHP-2048" data-route="/app/shipments/SHP-2048">${o.id}</a></td><td>${o.customer}</td><td>${o.items}</td><td>${o.amount}</td><td>${badge(o.status, o.tone)}</td><td>${o.date}</td></tr>`).join('')}</tbody></table></div></section>`;
  if (path === '/app/distribution') return `<div class="page-heading"><div><div class="eyebrow">DELIVERY OPERATIONS</div><h1>Distribution</h1><p>Review delivery performance and identify opportunities to reduce delays.</p></div><span class="demo-tag">DEMO ROUTE DATA</span></div><div class="distribution-grid"><section class="panel"><div class="panel-heading"><div><h2>Route performance</h2><p>Planned versus actual transit time · this month</p></div></div><div class="route-list"><div><span class="route-code">SEA → TAC</span><span class="route-line"></span><span>42 mi</span><b>1.2 days</b><small>Planned 1 day</small></div><div><span class="route-code">PDX → SEA</span><span class="route-line"></span><span>174 mi</span><b class="text-red">2.8 days</b><small>Planned 2 days</small></div><div><span class="route-code">SPO → SEA</span><span class="route-line"></span><span>280 mi</span><b>1.9 days</b><small>Planned 2 days</small></div></div></section><section class="panel"><div class="panel-heading"><div><h2>Delivery status</h2><p>Current shipment distribution</p></div></div><div class="distribution-donut"><div><strong>128</strong><small>shipments</small></div></div><div class="donut-legend"><span><i class="blue-dot"></i> In transit <b>86</b></span><span><i class="green-dot"></i> On time <b>34</b></span><span><i class="red-dot"></i> Delayed <b>8</b></span></div></section></div><p class="data-note">Route distances and durations are illustrative demo data, not live traffic or GPS measurements.</p>`;
  if (path === '/app/analytics' || path === '/app/ai-insights') return `<div class="page-heading"><div><div class="eyebrow">${path.endsWith('ai-insights') ? 'TRANSPARENT RECOMMENDATIONS' : 'OPERATIONS PERFORMANCE'}</div><h1>${path.endsWith('ai-insights') ? 'AI insights' : 'Analytics'}</h1><p>${path.endsWith('ai-insights') ? 'Rule-based signals help prioritize the next action.' : 'A clear view of delivery and inventory trends.'}</p></div><span class="demo-tag">RULE-BASED DEMO</span></div><div class="insight-grid"><article class="insight-card urgent"><span>DELAY RISK · RULE-BASED</span><h2>SHP-2048 may miss its delivery window</h2><p>Northstar Paper Co. has a 68% on-time rate across 19 completed deliveries. This shipment is already one day behind its planned arrival.</p><a href="/app/shipments/SHP-2048" data-route="/app/shipments/SHP-2048">Review shipment →</a></article><article class="insight-card"><span>REORDER SIGNAL · RULE-BASED</span><h2>Recycled letter paper is below threshold</h2><p>Available stock is 222 reams (286 on-hand minus 64 reserved), below the 350 ream reorder level.</p><a href="/app/inventory" data-route="/app/inventory">Review inventory →</a></article><article class="insight-card"><span>SUPPLIER PERFORMANCE · HISTORICAL</span><h2>Northstar has the lowest on-time rate</h2><p>68% across completed deliveries in the last 90 days. Incomplete deliveries are excluded from this calculation.</p><a href="/app/suppliers" data-route="/app/suppliers">Compare suppliers →</a></article></div><p class="data-note">These are transparent rules over seeded demo records, not model predictions or live AI output.</p>`;
  if (path === '/app/notifications') return `<div class="page-heading"><div><div class="eyebrow">ALERTS & UPDATES</div><h1>Notifications</h1><p>Recent events that may need your attention.</p></div><button class="button button-white" data-action="mark-read">Mark all as read</button></div><section class="panel notification-list"><a href="/app/shipments/SHP-2048" data-route="/app/shipments/SHP-2048"><span class="exception-icon red-icon">!</span><span><b>Shipment SHP-2048 is delayed</b><small>Northstar Paper Co. · Portland → Seattle</small><em>18 minutes ago</em></span><i class="unread-dot"></i></a><a href="/app/inventory" data-route="/app/inventory"><span class="exception-icon amber-icon">↓</span><span><b>Inventory below reorder threshold</b><small>Recycled letter paper · available stock 222 reams</small><em>1 hour ago</em></span><i class="unread-dot"></i></a><a href="/app/suppliers" data-route="/app/suppliers"><span class="exception-icon violet-icon">↗</span><span><b>Supplier delivery performance updated</b><small>Northstar Paper Co. · on-time rate 68%</small><em>Yesterday</em></span></a></section>`;
  if (path === '/app/profile') { const u = getUser() || { name: 'Demo User', email: 'admin@smartsupply.demo', role: 'Admin' }; return `<div class="page-heading"><div><div class="eyebrow">ACCOUNT SETTINGS</div><h1>My profile</h1><p>Your demo workspace identity and preferences.</p></div></div><section class="panel profile-card"><span class="avatar profile-avatar">${escapeHtml(u.name.split(' ').map(n=>n[0]).join('').slice(0,2))}</span><div><h2>${escapeHtml(u.name)}</h2><p>${escapeHtml(u.email)}</p><span class="demo-tag">${escapeHtml(u.role)}</span></div><button class="button button-white" data-action="signout">Sign out</button></section><p class="data-note">Demo authentication stores only your session identity in this browser tab. It is not production authentication.</p>`; }
  if (path.startsWith('/app/inventory/')) return `<div class="page-heading"><div><div class="eyebrow">PRODUCT STOCK DETAIL</div><h1>${path.split('/').pop()}</h1><p>Inventory detail view · demo records</p></div><button class="button button-white" data-route="/app/inventory">← Back to inventory</button></div><section class="panel full-panel"><div class="empty-state">Product movement history is not seeded yet.</div></section>`;
  if (path.startsWith('/app/suppliers/')) return `<div class="page-heading"><div><div class="eyebrow">SUPPLIER PROFILE</div><h1>${decodeURIComponent(path.split('/').pop())}</h1><p>Supplier details and completed delivery performance.</p></div><button class="button button-white" data-route="/app/suppliers">← Back to suppliers</button></div><section class="panel full-panel"><div class="empty-state">Supplier purchase order history is not seeded yet.</div></section>`;
  return dashboard();
}

function shipmentDetail(id) {
  const s = data.shipments.find(item => item.id === id);
  if (!s) return `<div class="page-heading"><div><div class="eyebrow">SHIPMENT NOT FOUND</div><h1>We couldn't find that shipment.</h1></div><button class="button button-white" data-route="/app/shipments">← Back to shipments</button></div>`;
  const late = s.status === 'Delayed';
  return `<div class="page-heading"><div><div class="eyebrow"><a href="/app/shipments" data-route="/app/shipments">SHIPMENTS</a> / ${s.id}</div><h1>${s.id} ${badge(s.status, s.tone)}</h1><p>Order ${s.order} · ${s.product}</p></div><div class="tracking-detail-actions"><a class="button button-dark" href="/app/tracking?shipment=${s.id}" data-route="/app/tracking?shipment=${s.id}">View live map</a><button class="button button-white" data-action="export">Export details ↓</button></div></div>${late ? `<div class="alert-banner"><span class="alert-symbol">!</span><div><b>This shipment is running behind schedule</b><span>Estimated arrival is 1 day later than planned. Tracking data is simulated for this demo.</span></div></div>` : ''}<div class="detail-grid"><section class="panel detail-route"><div class="panel-heading"><div><h2>Delivery route</h2><p>Simulated tracking · last updated ${s.updated}</p></div>${badge(s.status, s.tone)}</div><div class="route-endpoints"><div><i class="endpoint-dot"></i><small>ORIGIN</small><b>${s.origin}</b><span>${s.supplier}</span></div><div class="route-connector"><i></i><span>DEMO ROUTE</span></div><div><i class="endpoint-dot destination"></i><small>DESTINATION</small><b>${s.destination}</b><span>Customer delivery</span></div></div><div class="eta-box"><span>${icon('clock')} ESTIMATED ARRIVAL</span><b>${s.eta}</b></div></section><section class="panel"><div class="panel-heading"><div><h2>Tracking timeline</h2><p>Shipment events</p></div></div><div class="timeline"><div class="timeline-item done"><i></i><span><b>Order confirmed</b><small>Shipment prepared for dispatch</small><em>Dec 14, 9:30 AM · ${s.origin}</em></span></div><div class="timeline-item done"><i></i><span><b>Dispatched</b><small>Carrier picked up the shipment</small><em>Dec 15, 11:15 AM · ${s.origin}</em></span></div><div class="timeline-item ${late ? 'problem' : 'done'}"><i></i><span><b>${late ? 'Delivery delayed' : 'In transit'}</b><small>${late ? 'Carrier reported a delay on this route' : 'Shipment is moving to its destination'}</small><em>Dec 16, 3:40 PM · Simulated event</em></span></div><div class="timeline-item future"><i></i><span><b>Estimated delivery</b><small>Arrival at customer location</small><em>${s.eta}</em></span></div></div></section><section class="panel detail-facts"><h2>Shipment details</h2><div><span>Supplier</span><b>${s.supplier}</b></div><div><span>Order reference</span><b>${s.order}</b></div><div><span>Planned delivery</span><b>Dec 16, 2026</b></div><div><span>Last updated</span><b>${s.updated}</b></div><div><span>Tracking source</span><b>Seeded demo events</b></div></section></div><p class="data-note">This demo uses simulated tracking events. No live GPS or carrier integration is connected.</p>`;
}

function render() {
  let path = location.pathname.replace(/\/$/, '') || '/';
  if (trackingPageActive && path !== '/app/tracking') { cleanupTrackingPage(); trackingPageActive = false; }
  if (path.startsWith('/app')) {
    if (!getUser()) { history.replaceState({}, '', `/signin?next=${encodeURIComponent(path)}`); path = '/signin'; }
  }
  if ((path === '/signin' || path === '/signup') && getUser()) { history.replaceState({}, '', '/app'); path = '/app'; }
  if (path === '/') root.innerHTML = landing();
  else if (path === '/signin' || path === '/signup') root.innerHTML = authPage(path.slice(1));
  else if (path === '/forgot-password') root.innerHTML = `<main class="auth-shell"><a class="brand auth-brand" href="/" data-route="/"><span class="brand-mark"><span></span><span></span><span></span></span><span>smart<span class="brand-strong">supply</span><small>AI</small></span></a><div class="auth-card"><div class="auth-top"><div class="eyebrow">ACCOUNT RECOVERY</div><h1>Reset your password</h1><p>Email delivery isn't configured in this demo. Sign in with a demo account to continue.</p></div><a class="button button-dark auth-submit" href="/signin" data-route="/signin">Back to sign in →</a></div><a class="auth-back" href="/" data-route="/">← Back to home</a></main>`;
  else if (path.startsWith('/app')) root.innerHTML = appShell(path, modulePage(path));
  else root.innerHTML = `<main class="not-found"><span class="brand-mark"><span></span><span></span><span></span></span><div class="eyebrow">404 · PAGE NOT FOUND</div><h1>This page seems to have gone off route.</h1><p>Let's get you back to a clearer view.</p><a class="button button-dark" href="/" data-route="/">Back to home →</a></main>`;
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-route]').forEach(el => el.addEventListener('click', event => {
    const target = el.getAttribute('data-route'); if (!target) return;
    event.preventDefault();
    if (el.getAttribute('href')?.startsWith('#')) { document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' }); return; }
    go(target);
  }));
  const passwordToggle = document.querySelector('.show-password');
  passwordToggle?.addEventListener('click', () => { const input = passwordToggle.parentElement.querySelector('input'); input.type = input.type === 'password' ? 'text' : 'password'; passwordToggle.textContent = input.type === 'password' ? 'Show' : 'Hide'; passwordToggle.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password'); });
  document.querySelector('#auth-form')?.addEventListener('submit', handleAuth);
  document.querySelectorAll('[data-action="signout"]').forEach(el => el.addEventListener('click', () => { sessionStorage.removeItem('smartsupply-user'); sessionStorage.removeItem('smartsupply-token'); go('/'); }));
  document.querySelector('[data-action="dismiss"]')?.addEventListener('click', e => e.target.closest('.alert-banner').remove());
  document.querySelector('[data-action="menu"]')?.addEventListener('click', () => document.querySelector('.sidebar').classList.toggle('mobile-open'));
  const search = document.querySelector('#table-search');
  search?.addEventListener('input', () => { const query = search.value.toLowerCase(); document.querySelectorAll('tbody tr').forEach(row => { row.hidden = !row.dataset.search?.includes(query); }); });
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => { document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('selected')); button.classList.add('selected'); const filter = button.dataset.filter; document.querySelectorAll('tbody tr').forEach(row => { row.hidden = filter !== 'all' && !row.dataset.search?.includes(filter); }); }));
  document.querySelectorAll('[data-action="export"]').forEach(el => el.addEventListener('click', exportVisibleTable));
  document.querySelector('[data-action="adjust"]')?.addEventListener('click', () => showToast('Stock movement entry is available in this demo soon. Current stock has not changed.'));
  document.querySelector('[data-action="new-order"]')?.addEventListener('click', () => showToast('Order creation is not configured in this demo.'));
  document.querySelector('[data-action="mark-read"]')?.addEventListener('click', () => { document.querySelectorAll('.unread-dot').forEach(dot => dot.remove()); showToast('Notifications marked as read for this view.'); });
  bindPredictorEvents();
  if (location.pathname.replace(/\/$/, '') === '/app/tracking' && getUser()) {
    trackingPageActive = true;
    bindTrackingPage({ onToast: showToast, onRoute: (path) => go(path) });
  }
}

async function handleAuth(event) {
  event.preventDefault();
  const form = event.currentTarget; const error = document.querySelector('#form-error'); error.textContent = '';
  const values = Object.fromEntries(new FormData(form).entries());
  const email = (values.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { error.textContent = 'Enter a valid email address.'; return; }
  if (!values.password) { error.textContent = 'Enter your password.'; return; }
  const signup = location.pathname === '/signup';
  const button = form.querySelector('button[type="submit"]');
  const originalLabel = signup ? 'Create account <span>→</span>' : 'Sign in <span>→</span>';
  if (signup) {
    if (!values.name?.trim()) { error.textContent = 'Enter your full name.'; return; }
    if (values.password.length < 8) { error.textContent = 'Use at least 8 characters for your password.'; return; }
    if (values.password !== values.confirmPassword) { error.textContent = 'Your passwords do not match.'; return; }
  }
  button.disabled = true; button.textContent = 'Please wait…';
  try {
    const apiBase = (window.RUNTIME_CONFIG?.apiBaseUrl || 'http://127.0.0.1:8000').replace(/\/$/, '');
    const response = await fetch(`${apiBase}/api/auth/${signup ? 'signup' : 'signin'}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(signup
        ? { name: values.name.trim(), email, password: values.password, role: values.role || 'Customer' }
        : { email, password: values.password }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.detail || 'The account service could not complete your request.');
    if (signup) {
      error.textContent = 'Account created successfully. You can now sign in with your new account.';
      form.reset();
      button.disabled = false; button.innerHTML = originalLabel;
      return;
    }
    sessionStorage.setItem('smartsupply-user', JSON.stringify(result.user));
    sessionStorage.setItem('smartsupply-token', result.access_token);
    const next = new URLSearchParams(location.search).get('next'); go(next?.startsWith('/app') ? next : '/app');
  } catch (err) {
    error.textContent = err instanceof TypeError
      ? 'Could not reach the account service. Make sure the backend is running at http://127.0.0.1:8000.'
      : err.message;
    button.disabled = false; button.innerHTML = originalLabel;
  }
}

function exportVisibleTable(event) {
  const table = document.querySelector('.data-table');
  if (!table) { showToast('There is no table to export on this page.'); return; }
  const rows = [...table.querySelectorAll('tr')].filter(row => !row.hidden).map(row => [...row.querySelectorAll('th,td')].map(cell => `"${cell.innerText.replaceAll('"', '""').replaceAll('\n', ' ')}"`).join(',')).join('\n');
  const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([rows], { type: 'text/csv' })); link.download = `${location.pathname.split('/').pop() || 'supply-chain'}.csv`; link.click(); URL.revokeObjectURL(link.href); showToast('CSV export downloaded.');
}
function showToast(message) { const old = document.querySelector('.toast'); old?.remove(); const toast = document.createElement('div'); toast.className = 'toast'; toast.textContent = message; document.body.append(toast); window.setTimeout(() => toast.remove(), 3200); }

window.addEventListener('popstate', render);
render();
