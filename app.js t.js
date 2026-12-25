const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

const ORDER_STATUSES = [
  'Request Submitted',
  'Seller Notified',
  'Seller Accepted',
  'Order Confirmed',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Completed'
];

// Compatible technical alternatives map with spec-by-spec verification
const ALTERNATIVES_DB = {
  '6205': [
    { part: 'Bearing 6205 2RS', confidence: '96% Drop-In Fit', specs: ['✓ Bore: 25mm', '✓ OD: 52mm', '✓ Width: 15mm', '⚠ Seal: 2RS (Rubber) vs ZZ'], reason: 'Same 25×52×15 mm dimensions; rubber-sealed (2RS) vs metal-shielded (ZZ).' },
    { part: 'Bearing 6205 ZZ', confidence: '100% Exact Fit', specs: ['✓ Bore: 25mm', '✓ OD: 52mm', '✓ Width: 15mm', '✓ Shield: ZZ'], reason: 'Exact bore/OD/width (25×52×15 mm) with dual metal shields.' }
  ],
  'servodrive': [
    { part: 'Proximity sensor M12', confidence: '78% Control Bypass', specs: ['✓ Supply: 24V DC', '✓ Output: PNP NO', '⚠ Diagnostic Bypass Only'], reason: 'Compatible 24V DC control-loop sensing module for temporary bypass diagnostics.' }
  ],
  'sensor': [
    { part: 'Proximity sensor M12', confidence: '98% Drop-In Fit', specs: ['✓ Thread: M12', '✓ Voltage: 24V DC', '✓ Range: 4mm'], reason: 'Standard M12 24V DC PNP NO inductive sensor (4mm sensing range).' }
  ],
  'vbelt': [
    { part: 'V belt A42', confidence: '99% Drop-In Fit', specs: ['✓ Section: A', '✓ Pitch: 42"', '✓ Width: 13mm'], reason: 'Standard A-section 42-inch pitch length industrial V-belt.' }
  ],
  'valve': [
    { part: 'Solenoid valve 24V', confidence: '95% Drop-In Fit', specs: ['✓ Coil: 24V DC', '✓ Port: 1/2" BSP', '✓ Type: 2/2 Way'], reason: '24V DC 2/2-way brass solenoid valve, 1/2" BSP port.' }
  ]
};

const seedParts = [
  { id: 1, part: 'Bearing 6205 ZZ', partNo: 'SKF-6205-ZZ', manufacturer: 'SKF', supplier: 'Demo Supplier A', area: 'Hingna MIDC, Nagpur', stock: 12, price: 450, delivery: 60, eta: 35, rating: 4.8, warranty: '12 Months', condition: 'New', emergencyStatus: 'Available for Immediate Response', verified: true, availability: 'In Stock', updatedAt: '10 mins ago' },
  { id: 2, part: 'Bearing 6205 2RS', partNo: 'FAG-6205-2RS', manufacturer: 'FAG', supplier: 'Demo Supplier B', area: 'Butibori MIDC, Nagpur', stock: 8, price: 510, delivery: 90, eta: 55, rating: 4.6, warranty: '12 Months', condition: 'New', emergencyStatus: 'Accepting Emergency Requests', verified: true, availability: 'In Stock', updatedAt: '25 mins ago' },
  { id: 3, part: 'Bearing 6205 ZZ', partNo: 'NSK-6205-ZZ', manufacturer: 'NSK', supplier: 'Demo Supplier C', area: 'MIHAN, Nagpur', stock: 4, price: 480, delivery: 40, eta: 45, rating: 4.5, warranty: '6 Months', condition: 'Refurbished', emergencyStatus: 'Business Hours Only', verified: false, availability: 'Limited Stock', updatedAt: '1 hr ago' },
  { id: 4, part: 'Proximity sensor M12', partNo: 'OMR-E2E-M12', manufacturer: 'Omron', supplier: 'Demo Supplier D', area: 'Hingna MIDC, Nagpur', stock: 6, price: 850, delivery: 50, eta: 30, rating: 4.9, warranty: '18 Months', condition: 'New', emergencyStatus: 'Available for Immediate Response', verified: true, availability: 'In Stock', updatedAt: '5 mins ago' },
  { id: 5, part: 'V belt A42', partNo: 'FEN-A42', manufacturer: 'Fenner', supplier: 'Demo Supplier E', area: 'Butibori MIDC, Nagpur', stock: 10, price: 320, delivery: 75, eta: 60, rating: 4.4, warranty: '6 Months', condition: 'New', emergencyStatus: 'Business Hours Only', verified: true, availability: 'In Stock', updatedAt: '2 hrs ago' },
  { id: 6, part: 'Solenoid valve 24V', partNo: 'SMC-VX21-24V', manufacturer: 'SMC', supplier: 'Demo Supplier A', area: 'Hingna MIDC, Nagpur', stock: 3, price: 1250, delivery: 80, eta: 40, rating: 4.8, warranty: '12 Months', condition: 'New', emergencyStatus: 'Accepting Emergency Requests', verified: true, availability: 'Limited Stock', updatedAt: '15 mins ago' },
  { id: 7, part: 'Servo Drive 400W', partNo: 'MIT-MR-J4-40A', manufacturer: 'Mitsubishi', supplier: 'Demo Supplier B', area: 'Butibori MIDC, Nagpur', stock: 0, price: 18500, delivery: 200, eta: 180, rating: 4.6, warranty: '12 Months', condition: 'New', emergencyStatus: 'Currently Unavailable', verified: true, availability: 'Out of Stock', updatedAt: '3 hrs ago' }
];

const seedFactory = [
  { id: 101, factoryName: 'Apex Precision Works', part: 'Bearing 6205 ZZ', partNo: 'SKF-6205-ZZ', manufacturer: 'SKF', model: '6205-2Z', stock: 6, price: 390, condition: 'Unused Surplus', area: 'Chakan MIDC, Pune', deliveryOption: 'Pickup & Courier', verified: true },
  { id: 102, factoryName: 'Bharat Auto Components', part: 'Proximity sensor M12', partNo: 'OMR-E2E-M12', manufacturer: 'Omron', model: 'E2E-X3D1', stock: 4, price: 720, condition: 'Unused Surplus', area: 'Hingna MIDC, Nagpur', deliveryOption: 'Same-Day Dispatch', verified: true }
];

function load(k, d) {
  try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; }
}

let parts = load('slparts', structuredClone(seedParts));
let factoryListings = load('slfactory', structuredClone(seedFactory));
let orders = load('slorders', []);
let emergencyReqs = load('slemergency', []);
let savedParts = load('slsaved', []);
let alerts = load('slalerts', []);
let notifications = load('slnotifs', ['Welcome to SPARELINK AI Demo Workspace.']);
let currentRole = 'Buyer';

function save() {
  try {
    localStorage.setItem('slparts', JSON.stringify(parts));
    localStorage.setItem('slfactory', JSON.stringify(factoryListings));
    localStorage.setItem('slorders', JSON.stringify(orders));
    localStorage.setItem('slemergency', JSON.stringify(emergencyReqs));
    localStorage.setItem('slsaved', JSON.stringify(savedParts));
    localStorage.setItem('slalerts', JSON.stringify(alerts));
    localStorage.setItem('slnotifs', JSON.stringify(notifications));
  } catch {}
}

let toastTimer;
function notify(t) {
  $('toast').textContent = t;
  notifications.unshift(t);
  notifications = notifications.slice(0, 15);
  save();
  updateNotifPill();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').textContent = ''), 3500);
}

function updateNotifPill() {
  $('notif-pill').textContent = `${notifications.length} Notification${notifications.length === 1 ? '' : 's'}`;
}

function quick(q) {
  $('q').value = q;
  search();
}

function getFilteredParts() {
  const q = $('q').value.trim();
  const n = Number($('qty').value);
  const cond = $('condFilter').value;
  if (!q || !Number.isInteger(n) || n < 1) return { error: 'Enter a part and valid quantity.', hits: [], n };

  const terms = q.split(/\s+/).map(norm).filter(Boolean);
  let hits = parts.filter(p => {
    const hay = norm(`${p.part} ${p.partNo || ''} ${p.manufacturer || ''} ${p.area}`);
    const matchText = terms.every(t => hay.includes(t));
    const matchCond = cond === 'all' || p.condition === cond;
    return matchText && matchCond && p.stock >= n;
  });

  const sortBy = $('sort').value;
  hits.sort((a, b) => {
    if (sortBy === 'price') return a.price - b.price;
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    if (sortBy === 'stock') return b.stock - a.stock;
    return a.eta - b.eta || a.price - b.price;
  });

  return { error: null, hits, n, q };
}

function availabilityBadge(p) {
  if (p.stock === 0 || p.availability === 'Out of Stock') return '<span class="badge out">Out of Stock</span>';
  if (p.stock <= 4 || p.availability === 'Limited Stock') return '<span class="badge limited">Limited Stock</span>';
  return `<span class="badge in-stock">${esc(p.availability || 'In Stock')}</span>`;
}

function findAlternatives(q) {
  const nq = norm(q);
  const alts = [];
  for (const [key, list] of Object.entries(ALTERNATIVES_DB)) {
    if (nq.includes(key) || key.includes(nq)) {
      for (const item of list) {
        const match = parts.find(p => norm(p.part).includes(norm(item.part)) && p.stock > 0);
        if (match) alts.push({ ...match, reason: item.reason, confidence: item.confidence, specs: item.specs || [] });
      }
    }
  }
  return alts;
}

function search() {
  const { error, hits, n, q } = getFilteredParts();
  if (error) {
    $('results').textContent = error;
    $('alternate-box').innerHTML = '';
    return;
  }

  $('matchcount').textContent = `${hits.length} matching in-stock listing(s) · sample inventory`;
  $('results').innerHTML = hits.length
    ? hits.map(p => `
      <article>
        <div class="eyebrow">EXACT MATCH · DEMO</div>
        <h3>${esc(p.part)}</h3>
        <div>
          ${availabilityBadge(p)}
          ${p.verified ? '<span class="badge verified">✓ Verified Supplier</span>' : ''}
          ${p.emergencyStatus === 'Available for Immediate Response' ? '<span class="badge emergency">⚡ Emergency Ready</span>' : ''}
        </div>
        <p>${esc(p.supplier)} • ${esc(p.area)}<br>
        ${p.stock} in stock • ${esc(p.condition || 'New')} • ★ ${p.rating || 4.5}<br>
        <b>₹${p.price} / unit</b> + ₹${p.delivery || 0} delivery · ${p.eta} min<br>
        Total: <b>₹${p.price * n + (p.delivery || 0)}</b> · Updated ${esc(p.updatedAt || 'recently')}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button onclick="requestPart(${p.id},${n})">Request ${n} unit(s)</button>
          <button class="ghost-btn small-btn" onclick="savePart(${p.id})">Save</button>
        </div>
      </article>`).join('')
    : `<p>No in-stock exact matches found for "<b>${esc(q)}</b>". <button class="small-btn ghost-btn" onclick="createAlert('${esc(q)}')">🔔 Alert me when listed</button></p>`;

  // Suggest alternate parts when unavailable
  if (hits.length === 0) {
    const alts = findAlternatives(q);
    $('alternate-box').innerHTML = alts.length
      ? `<div class="alt-banner">
          <div class="eyebrow">COMPATIBLE ALTERNATIVE PARTS SUGGESTED</div>
          <p>Exact part is unavailable, but these <b>verified compatible alternatives</b> are in stock:</p>
          <div class="cards-grid">
            ${alts.map(a => `
              <article>
                <span class="badge alt">${esc(a.confidence || 'COMPATIBLE ALTERNATIVE')}</span>
                <h3>${esc(a.part)}</h3>
                <div class="spec-list">${(a.specs || []).map(s => `<span class="spec-pill">${esc(s)}</span>`).join('')}</div>
                <p>${esc(a.reason)}<br>${esc(a.supplier)} • ${a.stock} in stock • <b>₹${a.price}</b></p>
                <button class="small-btn" onclick="quick('${esc(a.part)}')">Compare Alternative</button>
              </article>`).join('')}
          </div>
        </div>`
      : '';
  } else {
    $('alternate-box').innerHTML = '';
  }

  renderComparison();
}

function renderComparison() {
  const { hits, n } = getFilteredParts();
  const filter = $('cmpFilter').value;
  let list = [...(hits.length ? hits : parts)];

  const downtimeRate = Number($('rate')?.value) || 15000;
  const impactCost = p => Math.round(p.price * n + (p.delivery || 0) + (p.eta / 60) * downtimeRate);

  if (filter === 'stock') list = list.filter(p => p.stock > 0);
  if (filter === 'emergency') list = list.filter(p => p.emergencyStatus !== 'Business Hours Only' && p.emergencyStatus !== 'Currently Unavailable');
  if (filter === 'impact') list.sort((a, b) => impactCost(a) - impactCost(b));
  if (filter === 'price') list.sort((a, b) => (a.price * n + (a.delivery || 0)) - (b.price * n + (b.delivery || 0)));
  if (filter === 'eta') list.sort((a, b) => a.eta - b.eta);
  if (filter === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  if (!list.length) {
    $('price-summary').innerHTML = '';
    $('compare-table').innerHTML = '<p>No suppliers match this comparison filter.</p>';
    return;
  }

  const totals = list.map(p => p.price * n + (p.delivery || 0));
  const minTotal = Math.min(...totals);
  const maxTotal = Math.max(...totals);
  const avgTotal = Math.round(totals.reduce((a, b) => a + b, 0) / totals.length);
  const minEta = Math.min(...list.map(p => p.eta));
  const maxRating = Math.max(...list.map(p => p.rating || 0));

  $('price-summary').innerHTML = `
    <div class="price-box"><span>Lowest Total</span><strong>₹${minTotal}</strong></div>
    <div class="price-box"><span>Highest Total</span><strong>₹${maxTotal}</strong></div>
    <div class="price-box"><span>Average Total</span><strong>₹${avgTotal}</strong></div>
    <div class="price-box"><span>Potential Savings</span><strong>₹${maxTotal - minTotal}</strong></div>
  `;

  $('compare-table').innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Supplier</th>
          <th>Part & Condition</th>
          <th>Unit Price</th>
          <th>Delivery</th>
          <th>Est. Total (${n})</th>
          <th>Downtime Impact</th>
          <th>ETA</th>
          <th>Stock</th>
          <th>Rating</th>
          <th>Emergency Status</th>
          <th>Badges</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(p => {
          const total = p.price * n + (p.delivery || 0);
          const netImpact = impactCost(p);
          const badges = [];
          if (total === minTotal) badges.push('<span class="badge in-stock">Best Price</span>');
          if (p.eta === minEta) badges.push('<span class="badge verified">Fastest Delivery</span>');
          if ((p.rating || 0) === maxRating) badges.push('<span class="badge">Best Rated</span>');
          return `
            <tr>
              <td><b>${esc(p.supplier)}</b><br><small>${esc(p.area)}</small></td>
              <td>${esc(p.part)}<br><small>${esc(p.condition || 'New')} · ${esc(p.warranty || '6M')}</small></td>
              <td>₹${p.price}</td>
              <td>₹${p.delivery || 0}</td>
              <td><b>₹${total}</b></td>
              <td><b>₹${netImpact.toLocaleString('en-IN')}</b></td>
              <td>${p.eta} min</td>
              <td>${p.stock}</td>
              <td>★ ${p.rating || 4.5}</td>
              <td><small>${esc(p.emergencyStatus || 'Business Hours Only')}</small></td>
              <td>${badges.join(' ') || '<span class="badge">Match</span>'}</td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

function renderFactoryMarketplace() {
  $('factory-listings').innerHTML = factoryListings.map(f => `
    <article>
      <div class="eyebrow">FACTORY SURPLUS · ${esc(f.condition)}</div>
      <h3>${esc(f.part)}</h3>
      <div>
        ${f.verified ? '<span class="badge verified">✓ Verified Factory</span>' : ''}
        <span class="badge in-stock">${f.stock} Available</span>
      </div>
      <p><b>${esc(f.factoryName)}</b> • ${esc(f.area)}<br>
      Part #: ${esc(f.partNo)} • ${esc(f.manufacturer)} (${esc(f.model)})<br>
      <b>₹${f.price} / unit</b> • ${esc(f.deliveryOption)}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="small-btn" onclick="requestFactoryPart(${f.id})">Request This Part</button>
        <button class="ghost-btn small-btn" onclick="negotiateFactory(${f.id})">Negotiate Price</button>
        <button class="ghost-btn small-btn" onclick="notify('Message sent to ${esc(f.factoryName)}')">Contact</button>
      </div>
    </article>`).join('');
}

function requestFactoryPart(id) {
  const f = factoryListings.find(x => x.id === id);
  if (!f || f.stock < 1) return;
  f.stock -= 1;
  orders.push({ id: Date.now(), part: `${f.part} (Factory Surplus)`, supplier: f.factoryName, n: 1, status: 0 });
  save();
  renderFactoryMarketplace();
  render();
  renderGatePass(f);
  notify(`Requested surplus part & generated Night-Shift Gate-Pass for ${f.factoryName}`);
}

function renderGatePass(f) {
  const passId = 'SL-GP-' + String(Date.now()).slice(-4);
  $('gate-pass-box').innerHTML = `
    <div class="gate-pass">
      <svg width="72" height="72" viewBox="0 0 24 24" fill="none" aria-label="Gate-Pass QR">
        <rect width="24" height="24" rx="3" fill="#fff"/>
        <path d="M3 3h6v6H3V3zm2 2v2h2V5H5zm10-2h6v6h-6V3zm2 2v2h2V5h-2zM3 15h6v6H3v-6zm2 2v2h2v-2H5zm8-4h2v2h-2v-2zm4 0h4v2h-4v-2zm-4 4h2v4h-2v-4zm4 2h4v2h-4v-2zm-6-8h2v2h-2v-2z" fill="#06251c"/>
      </svg>
      <div>
        <span class="badge in-stock">NIGHT-SHIFT DIGITAL GATE-PASS</span>
        <h3 style="margin:4px 0">${passId} · ${esc(f.factoryName)}</h3>
        <p style="margin:0">Show at Security Gate (${esc(f.area)}) for 15-min pickup of <b>${esc(f.part)}</b> (1 unit · ₹${f.price}).</p>
      </div>
    </div>`;
}

function negotiateFactory(id) {
  const f = factoryListings.find(x => x.id === id);
  if (!f) return;
  const offer = prompt(`Enter your counter-offer price (₹) for ${f.part} (Listed: ₹${f.price}):`, Math.round(f.price * 0.9));
  if (offer && !isNaN(Number(offer)) && Number(offer) > 0) {
    notify(`Counter-offer of ₹${offer} sent to ${f.factoryName}.`);
  }
}

function renderEmergency() {
  const emergencySellers = parts.filter(p => p.stock > 0 && p.emergencyStatus !== 'Business Hours Only');
  $('emergency-sellers').innerHTML = emergencySellers.map(p => `
    <article>
      <span class="badge emergency">${esc(p.emergencyStatus)}</span>
      <h3>${esc(p.part)}</h3>
      <p>${esc(p.supplier)} • ${esc(p.area)}<br>${p.stock} in stock • <b>₹${p.price}</b> • ${p.eta} min</p>
      <button class="emergency-btn small-btn" onclick="requestPart(${p.id}, 1)">⚡ Emergency Order</button>
    </article>`).join('');

  $('emergency-requests-list').innerHTML = emergencyReqs.length
    ? emergencyReqs.map(r => `
      <article>
        <span class="badge emergency">${esc(r.urgency)}</span>
        <span class="badge">${esc(r.status)}</span>
        <h3>${esc(r.partName)} (${esc(r.partNumber)}) × ${r.qty}</h3>
        <p>Machine: ${esc(r.machineModel)} • Location: ${esc(r.location)} • Need within: ${esc(r.deliveryTime)}</p>
      </article>`).join('')
    : '<p>No emergency broadcasts yet.</p>';
}

function requestPart(id, n) {
  const p = parts.find(x => x.id === id);
  if (!p || p.stock < n) return;
  p.stock -= n;
  if (p.stock === 0) p.availability = 'Out of Stock';
  orders.push({ id: Date.now(), part: p.part, supplier: p.supplier, n, status: 0 });
  save();
  search();
  render();
  notify('Demo request created. Track it below.');
  $('tracking').scrollIntoView({ behavior: 'smooth' });
}

function savePart(id) {
  const p = parts.find(x => x.id === id);
  if (!p) return;
  if (!savedParts.some(s => s.id === id)) {
    savedParts.push(p);
    save();
    notify(`Saved ${p.part} to your Buyer Dashboard.`);
    renderDashboard();
  } else {
    notify('Already in Saved Parts.');
  }
}

function createAlert(q) {
  alerts.push({ id: Date.now(), query: q, createdAt: new Date().toLocaleTimeString() });
  save();
  notify(`Surplus alert saved for "${q}". You will be notified when listed.`);
  renderDashboard();
}

function advance(id) {
  const o = orders.find(x => x.id === id);
  if (o && o.status < ORDER_STATUSES.length - 1) {
    o.status++;
    save();
    render();
  }
}

function setRole(role, btn) {
  currentRole = role;
  $('role-badge').textContent = `● DEMO WORKSPACE · ${role.toUpperCase()}`;
  document.querySelectorAll('.role-tabs button').forEach(b => b.classList.remove('active-role'));
  if (btn) btn.classList.add('active-role');
  renderDashboard();
}

function renderDashboard() {
  const box = $('dashboard-content');
  if (currentRole === 'Buyer') {
    box.innerHTML = `
      <div class="cards-grid">
        <article><h3>Saved Parts (${savedParts.length})</h3><p>${savedParts.map(s => esc(s.part)).join(', ') || 'No saved parts yet.'}</p></article>
        <article><h3>Missing Part Alerts (${alerts.length})</h3><p>${alerts.map(a => esc(a.query)).join(', ') || 'No active alerts.'}</p></article>
        <article><h3>Order History (${orders.length})</h3><p>${orders.filter(o => o.status === ORDER_STATUSES.length - 1).length} completed orders.</p></article>
      </div>`;
  } else if (currentRole === 'Supplier') {
    box.innerHTML = `
      <article>
        <h3>Supplier Inventory & Emergency Queue</h3>
        <p>Manage stock levels or respond to ${emergencyReqs.length} emergency request(s).</p>
        ${parts.slice(0, 4).map(p => `<div style="margin:6px 0">${esc(p.part)} — Stock: <b>${p.stock}</b> · ₹${p.price}</div>`).join('')}
      </article>`;
  } else if (currentRole === 'Factory') {
    box.innerHTML = `
      <article>
        <h3>Factory Surplus Listings (${factoryListings.length})</h3>
        ${factoryListings.map(f => `<div style="margin:6px 0">${esc(f.part)} (${f.stock} qty) — ₹${f.price}</div>`).join('')}
      </article>`;
  } else {
    box.innerHTML = `
      <article>
        <h3>Admin Platform Overview</h3>
        <p>Total Inventory Items: <b>${parts.length}</b> • Factory Listings: <b>${factoryListings.length}</b> • Emergency Broadcasts: <b>${emergencyReqs.length}</b></p>
      </article>`;
  }
}

function render() {
  $('metrics').innerHTML = [
    [parts.reduce((a, p) => a + p.stock, 0), 'Units available'],
    [new Set(parts.map(p => p.supplier)).size + factoryListings.length, 'Suppliers & Factories'],
    [orders.filter(o => o.status < ORDER_STATUSES.length - 1).length, 'Open requests'],
    [emergencyReqs.length, 'Emergency broadcasts']
  ].map(([n, l]) => `<div class="metric"><strong>${n}</strong>${l}</div>`).join('');

  $('orders').innerHTML = orders.length
    ? orders.map(o => `
      <article>
        <b>${esc(o.part)}</b> × ${o.n} • ${esc(o.supplier)}
        <div class="steps">
          ${ORDER_STATUSES.map((s, i) => `<span class="${i <= o.status ? 'active' : ''}">${s}</span>`).join('')}
        </div>
        ${o.status < ORDER_STATUSES.length - 1 ? `<button class="small-btn" onclick="advance(${o.id})">Advance to: ${ORDER_STATUSES[o.status + 1]}</button>` : '<span class="badge in-stock">Completed</span>'}
      </article>`).join('')
    : 'No requests yet.';

  renderFactoryMarketplace();
  renderEmergency();
  renderDashboard();
  updateNotifPill();
}

$('f').onsubmit = e => {
  e.preventDefault();
  const p = Object.fromEntries(new FormData(e.target));
  for (const k of ['stock', 'price', 'eta']) p[k] = Number(p[k]);
  p.id = Date.now();
  p.condition = 'New';
  p.rating = 4.5;
  p.delivery = 50;
  p.warranty = '12 Months';
  p.emergencyStatus = 'Accepting Emergency Requests';
  p.verified = true;
  p.availability = p.stock > 0 ? 'In Stock' : 'Out of Stock';
  p.updatedAt = 'Just now';
  parts.push(p);
  save();
  e.target.reset();
  search();
  render();
  notify('Inventory added successfully');
};

$('factory-form').onsubmit = e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  f.stock = Number(f.stock);
  f.price = Number(f.price);
  f.id = Date.now();
  f.verified = true;
  factoryListings.unshift(f);
  save();
  e.target.reset();
  render();
  notify(`Listed ${f.part} in Factory Marketplace!`);
};

$('emergency-form').onsubmit = e => {
  e.preventDefault();
  const r = Object.fromEntries(new FormData(e.target));
  r.id = Date.now();
  r.status = 'Broadcasted to Emergency-Ready Sellers';
  emergencyReqs.unshift(r);
  save();
  e.target.reset();
  render();
  notify('🚨 Emergency request broadcasted to nearby & emergency-ready sellers!');
};

function calc() {
  const r = Number($('rate').value);
  const a = Number($('old').value);
  const b = Number($('newwait').value);
  $('impact').textContent = [r, a, b].some(x => x < 0 || !Number.isFinite(x))
    ? 'Enter valid values.'
    : `Estimated avoided downtime: ${Math.max(0, a - b)} hours • Potential savings: ₹${Math.round(Math.max(0, a - b) * r).toLocaleString('en-IN')} (not measured savings).`;
}

$('sort').onchange = search;
$('qty').onchange = search;
$('condFilter').onchange = search;
for (const id of ['rate', 'old', 'newwait']) $(id).oninput = calc;
$('q').onkeydown = e => { if (e.key === 'Enter') search(); };
$('reset').onclick = () => {
  if (confirm('Reset all local demo inventory and requests?')) {
    parts = structuredClone(seedParts);
    factoryListings = structuredClone(seedFactory);
    orders = [];
    emergencyReqs = [];
    savedParts = [];
    alerts = [];
    notifications = ['Demo workspace reset.'];
    save();
    search();
    render();
  }
};

search();
render();
calc();
