'use strict';
(() => {
  // ── icons & tiny helpers ─────────────────────────────────────────────────
  const ICON = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    topic: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.8-3.2 3.2-5 6-5s5.2 1.8 6 5"/><path d="M16 4.6a3 3 0 0 1 0 5.8M18 14.4c1.6.7 2.6 2.2 3 4.6"/>',
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3z"/>',
    bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15L6 16zM10 20.5a2 2 0 0 0 4 0"/>',
    audit: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
    send: '<path d="M4 12l16-8-6 16-2-7-8-1z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>',
    person: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1-3.8 3.8-6 7-6s6 2.2 7 6"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    logs: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  };
  const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = v => (v === null || v === undefined) ? '' : String(v).replace(/[&<>"']/g, c => ESC[c]);
  const nm = v => esc(v).replace(/([._:\-])/g, '$1<wbr>');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const NF = new Intl.NumberFormat('en-US');
  const fmt = n => (n === null || n === undefined || n < 0) ? '–' : NF.format(n);
  const range = n => Array.from({ length: Math.max(0, n) }, (_, i) => i);
  const trunc = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n) + '…' : s; };
  const pad = n => String(n).padStart(2, '0');
  const MASK = '********';
  function compact(n) {
    if (n === null || n === undefined || n < 0) return '–';
    if (n < 1000) return NF.format(Math.round(n * 100) / 100);
    const u = ['K', 'M', 'B', 'T']; let i = -1;
    while (n >= 1000 && i < 3) { n /= 1000; i++; }
    return (n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + u[i];
  }
  function bytes(b) {
    if (b === null || b === undefined || b < 0) return '–';
    const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']; let i = 0;
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
    return (i ? b.toFixed(b >= 100 ? 0 : 1) : b) + ' ' + u[i];
  }
  const rate = r => !r ? '0' : r >= 100 ? NF.format(Math.round(r)) : r.toFixed(r >= 10 ? 1 : 2);
  function dt(ts, ms) {
    if (!ts || ts < 0) return '–';
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` + (ms ? '.' + String(d.getMilliseconds()).padStart(3, '0') : '');
  }
  function dur(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm ' + (s % 60) + 's';
    if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm';
    return Math.floor(s / 86400) + 'd ' + Math.floor((s % 86400) / 3600) + 'h';
  }
  function ago(ts) {
    if (!ts) return 'never';
    const s = Math.max(0, (Date.now() - S.skew - ts) / 1000);
    if (s < 5) return 'just now';
    if (s < 60) return Math.floor(s) + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }
  const qs = o => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');
  const loading = t => `<div class="empty">${esc(t || 'Loading…')}</div>`;
  const emptyBox = (title, sub) => `<div class="empty"><b>${esc(title)}</b>${esc(sub || '')}</div>`;
  const safe = fn => { try { fn(); } catch (e) { console.error(e); } };
  const put = (el, html) => { if (el && el._html !== html) { el.innerHTML = html; el._html = html; return true; } return false; };

  function hl(json) {
    const re = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(json))) {
      out += esc(json.slice(last, m.index));
      const t = m[0];
      let c = 'jn';
      if (t[0] === '"') c = /:$/.test(t) ? 'jk' : 'js';
      else if (t === 'true' || t === 'false') c = 'jb';
      else if (t === 'null') c = 'jz';
      out += `<span class="${c}">${esc(t)}</span>`;
      last = re.lastIndex;
    }
    return out + esc(json.slice(last));
  }
  function pretty(text) {
    if (text === null || text === undefined) return '<span class="jz">null</span>';
    try { return hl(JSON.stringify(JSON.parse(text), null, 2)); } catch (e) { return esc(text); }
  }
  async function copy(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const t = h('<textarea style="position:fixed;opacity:0"></textarea>');
        t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
      }
      toast('Copied to clipboard', 'ok');
    } catch (e) { toast('Copy failed: ' + e.message, 'err'); }
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ── state ────────────────────────────────────────────────────────────────
  const S = {
    me: null, snap: null, latest: null, lastAt: 0, skew: 0, paused: false, es: null, started: false,
    page: null, view: null, dr: null, modal: null, modalClose: null,
    sort: { topics: { key: 'name', dir: 1 }, groups: { key: 'lag', dir: -1 }, connectors: { key: 'name', dir: 1 }, brokers: { key: 'id', dir: 1 } },
    f: { tpq: '', tpf: 'all', tpi: false, gq: '', gf: 'all', cq: '', cf: 'all', aq: '', auq: '', aua: '', aur: '' },
    sel: new Set(),
  };
  const RANK = { VIEWER: 0, OPERATOR: 1, ADMIN: 2 };
  const can = r => !!(S.me && S.me.role && RANK[S.me.role] >= RANK[r]);
  const T = name => S.snap && (S.snap.topics || []).find(t => t.name === name);
  const G = id => S.snap && (S.snap.groups || []).find(g => g.id === id);
  const C = name => S.snap && (S.snap.connectors || []).find(c => c.name === name);
  const B = id => S.snap && (S.snap.brokers || []).find(b => String(b.id) === String(id));

  // ── API ──────────────────────────────────────────────────────────────────
  const rel = path => path.replace(/^\/+/, '');
  const absUrl = path => new URL(rel(path), location.href).href;

  async function api(method, url, body) {
    const opt = { method, headers: { 'X-Monitor': '1' }, credentials: 'same-origin' };
    if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    const res = await fetch(rel(url), opt);
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = { error: text }; }
    if (res.status === 401 && url !== '/api/login') { showLogin(); throw new Error((data && data.error) || 'Please sign in'); }
    if (!res.ok) throw new Error((data && data.error) || ('HTTP ' + res.status));
    return data;
  }

  // ── toasts & modals ──────────────────────────────────────────────────────
  function toast(msg, type) {
    const box = $('#toasts') || document.body;
    const t = h(`<div class="toast ${type || ''}" role="status">${esc(msg)}</div>`);
    box.appendChild(t);
    setTimeout(() => t.remove(), type === 'err' ? 8000 : 4000);
  }
  function closeModal() {
    if (!S.modal) return;
    S.modal.remove(); S.modal = null;
    const cb = S.modalClose; S.modalClose = null;
    if (cb) cb();
  }
  function modalErr(m, msg) {
    let e = $('.modal-b > .err', m);
    if (!e) { e = h('<div class="err" role="alert"></div>'); $('.modal-b', m).appendChild(e); }
    e.textContent = msg || '';
  }
  function openModal({ title, body, wide, buttons, onClose, onMount }) {
    closeModal();
    const m = h(`<div class="modal-back"><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-h"><h3>${esc(title)}</h3><span class="spacer" style="flex:1"></span><button class="ghost icon" data-x aria-label="Close">${ic('x')}</button></div>
      <div class="modal-b">${body}</div><div class="modal-f"></div></div></div>`);
    const foot = $('.modal-f', m);
    (buttons || [{ label: 'Close', close: true }]).forEach(b => {
      const btn = h(`<button class="${b.cls || ''}" ${b.id ? `id="${b.id}"` : ''}>${b.icon ? ic(b.icon) : ''}${esc(b.label)}</button>`);
      btn.addEventListener('click', async () => {
        if (b.close) { closeModal(); return; }
        btn.disabled = true; modalErr(m, '');
        try {
          const r = await b.run(m);
          if (r !== false && S.modal === m) closeModal();
        } catch (e) { modalErr(m, e.message); } finally { btn.disabled = false; }
      });
      foot.appendChild(btn);
    });
    $('[data-x]', m).addEventListener('click', closeModal);
    m.addEventListener('mousedown', e => { if (e.target === m) closeModal(); });
    document.body.appendChild(m);
    S.modal = m; S.modalClose = onClose || null;
    if (onMount) onMount(m);
    const first = $('.modal-b input:not([type=checkbox]):not([readonly]), .modal-b select, .modal-b textarea', m);
    if (first) first.focus();
    return m;
  }
  function confirmBox({ title, message, confirmLabel, danger, typeText }) {
    return new Promise(resolve => {
      let ok = false;
      const body = `<div>${message}</div>` + (typeText ? `<label class="field"><span>Type <code>${esc(typeText)}</code> to confirm</span><input data-type autocomplete="off" spellcheck="false"></label>` : '');
      const m = openModal({
        title, body,
        buttons: [{ label: 'Cancel', close: true }, { label: confirmLabel || 'Confirm', cls: danger ? 'danger' : 'primary', id: 'cf-ok', run: mm => { ok = true; resolve(typeText ? $('[data-type]', mm).value : true); } }],
        onClose: () => { if (!ok) resolve(false); },
      });
      if (typeText) {
        const inp = $('[data-type]', m), btn = $('#cf-ok', m);
        btn.disabled = true;
        inp.addEventListener('input', () => { btn.disabled = inp.value !== typeText; });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !btn.disabled) btn.click(); });
      }
    });
  }

  // ── charts ───────────────────────────────────────────────────────────────
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function chart(el, opts) {
    const c = { data: [], geom: null };
    el.innerHTML = `<svg role="img" aria-label="${esc(opts.label || 'chart')}"></svg><div class="tt hidden"></div><div class="chart-empty">Collecting data…</div>`;
    const svg = $('svg', el), tt = $('.tt', el), empty = $('.chart-empty', el);
    const f = opts.fmt || compact;
    c.set = d => { c.data = (d || []).filter(p => p && p.length === 2); c.draw(); };
    c.push = p => {
      const last = c.data[c.data.length - 1];
      if (last && p[0] <= last[0]) return;
      c.data.push(p);
      if (c.data.length > 1500) c.data.shift();
      c.draw();
    };
    c.draw = () => {
      const W = el.clientWidth || 600, H = el.clientHeight || 210;
      const m = { l: 52, r: 14, t: 12, b: 24 };
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const d = c.data;
      if (d.length < 2) { svg.innerHTML = ''; empty.classList.remove('hidden'); c.geom = null; return; }
      empty.classList.add('hidden');
      const t0 = d[0][0], t1 = d[d.length - 1][0];
      let vmax = 0;
      for (const p of d) if (p[1] > vmax) vmax = p[1];
      const step = vmax > 0 ? niceStep(vmax / 4) : 1;
      const ymax = Math.max(step, Math.ceil(vmax / step) * step);
      const x = t => m.l + (t - t0) / Math.max(1, t1 - t0) * (W - m.l - m.r);
      const y = v => H - m.b - (v / ymax) * (H - m.t - m.b);
      let g = '<g class="grid">';
      let ax = '<g class="axis">';
      for (let v = 0; v <= ymax + step / 2; v += step) {
        if (v > 0) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`;
        ax += `<text x="${m.l - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(compact(v))}</text>`;
      }
      const span = t1 - t0, n = Math.min(5, Math.max(2, Math.floor((W - m.l) / 110)));
      for (let i = 0; i <= n; i++) {
        const t = t0 + span * i / n, dd = new Date(t);
        const lab = span > 86400000 ? `${pad(dd.getMonth() + 1)}-${pad(dd.getDate())} ${pad(dd.getHours())}:${pad(dd.getMinutes())}` : `${pad(dd.getHours())}:${pad(dd.getMinutes())}` + (span < 600000 ? ':' + pad(dd.getSeconds()) : '');
        ax += `<text x="${x(t).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${lab}</text>`;
      }
      g += '</g>'; ax += '</g>';
      const pts = d.map(p => x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1));
      const line = 'M' + pts.join('L');
      const area = line + `L${x(t1).toFixed(1)},${y(0).toFixed(1)}L${x(t0).toFixed(1)},${y(0).toFixed(1)}Z`;
      svg.innerHTML = `${g}<line class="base" x1="${m.l}" x2="${W - m.r}" y1="${y(0)}" y2="${y(0)}"/>${ax}<path class="area" d="${area}"/><path class="line" d="${line}"/>` +
        `<line class="xh hidden" y1="${m.t}" y2="${H - m.b}"/><circle class="dot hidden" r="4.5"/>`;
      c.geom = { x, y, m, W, H };
    };
    const hide = () => { tt.classList.add('hidden'); $$('.xh,.dot', svg).forEach(n => n.classList.add('hidden')); };
    el.addEventListener('mousemove', e => {
      if (!c.geom) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) * (c.geom.W / r.width);
      const d = c.data;
      let lo = 0, hi = d.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (c.geom.x(d[mid][0]) < px) lo = mid; else hi = mid; }
      const p = Math.abs(c.geom.x(d[lo][0]) - px) < Math.abs(c.geom.x(d[hi][0]) - px) ? d[lo] : d[hi];
      const cx = c.geom.x(p[0]), cy = c.geom.y(p[1]);
      const xh = $('.xh', svg), dot = $('.dot', svg);
      xh.setAttribute('x1', cx); xh.setAttribute('x2', cx); xh.classList.remove('hidden');
      dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.classList.remove('hidden');
      tt.innerHTML = `<b>${esc(f(p[1]))} ${esc(opts.unit || '')}</b><span class="muted">${esc(dt(p[0]))}</span>`;
      tt.classList.remove('hidden');
      const sx = cx * (r.width / c.geom.W);
      tt.style.left = Math.min(r.width - 70, Math.max(70, sx)) + 'px';
      tt.style.top = Math.max(40, cy * (r.height / c.geom.H)) + 'px';
    });
    el.addEventListener('mouseleave', hide);
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => c.draw()); ro.observe(el); c.ro = ro; }
    return c;
  }
  function spark(vals, crit) {
    const W = 76, H = 22;
    if (!vals || vals.length < 2) return `<svg class="spark" width="${W}" height="${H}" aria-hidden="true"></svg>`;
    let max = 0;
    for (const v of vals) if (v > max) max = v;
    if (max <= 0) max = 1;
    const pts = vals.map((v, i) => (i / (vals.length - 1) * W).toFixed(1) + ',' + (H - 1.5 - v / max * (H - 4)).toFixed(1)).join(' ');
    return `<svg class="spark${crit ? ' crit' : ''}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polygon class="a" points="0,${H} ${pts} ${W},${H}"/><polyline class="l" points="${pts}"/></svg>`;
  }

  // ── tables ───────────────────────────────────────────────────────────────
  function sortRows(rows, key, cols) {
    const st = S.sort[key];
    if (!st) return rows;
    const col = cols.find(c => c.key === st.key);
    if (!col) return rows;
    const get = col.sortVal || (r => r[col.key]);
    return rows.slice().sort((a, b) => {
      const x = get(a), y = get(b);
      if (typeof x === 'string' || typeof y === 'string') return st.dir * String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true });
      return st.dir * ((x ?? -Infinity) - (y ?? -Infinity));
    });
  }
  function table(key, cols, rows, rowAttr, emptyHtml, cls) {
    if (!rows.length) return emptyHtml || emptyBox('Nothing to show');
    const st = S.sort[key] || {};
    const head = cols.map(c => {
      if (c.chk) return `<th class="chk">${c.label}</th>`;
      const sortable = key && c.sort !== false && c.key;
      const arr = st.key === c.key ? `<span class="arr">${st.dir > 0 ? '▲' : '▼'}</span>` : '';
      return `<th class="${c.num ? 'num ' : ''}${sortable ? 'sortable' : ''}" ${sortable ? `data-act="sort" data-key="${esc(c.key)}" data-sort="${esc(key)}"` : ''}>${esc(c.label)}${arr}</th>`;
    }).join('');
    const body = rows.map(r => {
      const a = rowAttr ? rowAttr(r) : {};
      const cells = cols.map(c => c.chk ? `<td class="chk">${c.cell(r)}</td>` : `<td class="${c.num ? 'num ' : ''}${c.cls || ''}">${c.render ? c.render(r) : esc(r[c.key])}</td>`).join('');
      return `<tr class="${a.act ? 'row ' : ''}${a.cls || ''}" ${a.act ? `data-act="${a.act}"` : ''} ${a.attrs || ''}>${cells}</tr>`;
    }).join('');
    return `<table class="tbl ${cls || ''}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }
  function stateChip(s) {
    const v = String(s || 'UNKNOWN');
    const u = v.toUpperCase();
    const cls = ['RUNNING', 'STABLE', 'UP'].includes(u) ? 'ok'
      : ['FAILED', 'DEAD', 'DOWN'].includes(u) ? 'crit'
        : ['PAUSED', 'STOPPED', 'PREPARINGREBALANCE', 'COMPLETINGREBALANCE', 'PREPARING_REBALANCE', 'COMPLETING_REBALANCE', 'DEGRADED'].includes(u) ? 'warn'
          : ['UNASSIGNED', 'RESTARTING'].includes(u) ? 'info' : '';
    return `<span class="chip ${cls}">${esc(v.replace(/_/g, ' '))}</span>`;
  }
  const topicHealth = t => t.offline > 0 ? '<span class="chip crit">Offline</span>' : t.under > 0 ? '<span class="chip warn">Under-replicated</span>' : '<span class="chip ok">Healthy</span>';
  const shortClass = c => c ? c.substring(c.lastIndexOf('.') + 1) : '–';

  // ── app shell ────────────────────────────────────────────────────────────
  const PAGES = [
    { id: 'overview', label: 'Overview', icon: 'grid' },
    { id: 'topics', label: 'Topics', icon: 'topic' },
    { id: 'groups', label: 'Consumer groups', icon: 'users' },
    { id: 'connectors', label: 'Connectors', icon: 'plug' },
    { id: 'brokers', label: 'Brokers', icon: 'server' },
    { id: 'logs', label: 'Logs', icon: 'logs', logs: true },
    { sec: 'Governance' },
    { id: 'alerts', label: 'Alerts', icon: 'bell' },
    { id: 'acls', label: 'ACLs', icon: 'shield' },
    { id: 'audit', label: 'Audit log', icon: 'audit', role: 'ADMIN' },
    { id: 'users', label: 'Users', icon: 'person', users: true },
    { id: 'settings', label: 'Settings', icon: 'gear' },
  ];
  const canLogs = () => can((S.me && S.me.logsRole) || 'VIEWER');
  const allowed = p => (!p.role || can(p.role)) && (!p.users || !!(S.me && S.me.manageUsers)) && (!p.logs || canLogs());

  function buildShell() {
    const me = S.me;
    const user = me.authEnabled
      ? `<span class="user"><span class="avatar">${esc((me.user || '?').charAt(0).toUpperCase())}</span><span class="who">${esc(me.user)}<small>${esc(me.role)}</small></span>${me.canChangePassword ? `<button class="ghost icon sm" data-act="my-password" title="Change password" aria-label="Change password">${ic('key')}</button>` : ''}<button class="ghost icon sm" data-act="logout" title="Sign out" aria-label="Sign out">${ic('logout')}</button></span>`
      : `<span class="user"><span class="who" style="padding:0 8px">${esc(me.role)}<small>SIGN-IN DISABLED</small></span></span>`;
    $('#app').innerHTML = `
    <div class="shell">
      <aside class="side" id="side">
        <div class="brand"><img src="favicon.svg" alt=""><div><b>Kafka Monitor</b><span title="${esc(me.cluster)}">${esc(me.cluster)}</span></div></div>
        <nav class="nav" id="nav" aria-label="Main"></nav>
        <div class="side-foot">Kafka Monitor ${esc(me.version)}</div>
      </aside>
      <div class="main">
        <header class="top">
          <button class="ghost icon menu-btn" data-act="menu" aria-label="Menu">${ic('menu')}</button>
          <h1 id="pg-title">Overview</h1>
          <div class="top-right">
            <span class="live" id="live" title="Live updates"><i></i><span>Connecting…</span></span>
            <button class="ghost icon" data-act="pause" id="pause-btn" title="Pause live updates" aria-label="Pause live updates">${ic('pause')}</button>
            <button class="ghost icon" data-act="theme" id="theme-btn" title="Theme" aria-label="Change theme"></button>
            ${user}
          </div>
        </header>
        <div id="banners"></div>
        <section class="page" id="page"></section>
      </div>
    </div>
    <div class="scrim" id="scrim" data-act="dr-close"></div>
    <aside class="drawer" id="drawer" aria-hidden="true">
      <div class="dr-h"><div class="dr-top" id="dr-top"></div><div class="tabs" id="dr-tabs" role="tablist"></div></div>
      <div class="dr-b" id="dr-b"></div>
    </aside>
    <div class="toasts" id="toasts" aria-live="polite"></div>`;
    $('#nav').innerHTML = PAGES.filter(allowed).map(p => p.sec
      ? `<div class="nav-sec">${esc(p.sec)}</div>`
      : `<a href="#/${p.id}" data-page="${p.id}">${ic(p.icon)}<span>${esc(p.label)}</span><span class="nb hidden" id="nb-${p.id}"></span></a>`).join('');
    applyTheme();
  }

  function route() {
    let id = (location.hash.replace(/^#\/?/, '') || 'overview').split(/[/?]/)[0];
    const p = PAGES.find(x => x.id === id && allowed(x));
    if (!p) id = 'overview';
    if (S.view && S.view.destroy) safe(() => S.view.destroy());
    S.page = id; S.view = VIEWS[id]; S.sel.clear();
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === id));
    const label = PAGES.find(x => x.id === id).label;
    $('#pg-title').textContent = label;
    document.title = label + ' · Kafka Monitor';
    $('#side').classList.remove('open');
    const el = $('#page');
    el.innerHTML = '';
    window.scrollTo(0, 0);
    S.view.mount(el);
  }

  function applyTheme() {
    let mode = 'system';
    try { mode = localStorage.getItem('km-theme') || 'system'; } catch (e) { /* storage unavailable */ }
    if (mode === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', mode);
    const b = $('#theme-btn');
    if (b) { b.innerHTML = ic(mode === 'dark' ? 'moon' : mode === 'light' ? 'sun' : 'auto'); b.title = 'Theme: ' + mode; }
  }
  function setTheme(mode) {
    try { localStorage.setItem('km-theme', mode); } catch (e) { /* storage unavailable */ }
    applyTheme();
    if (S.view && S.view.redraw) S.view.redraw();
  }

  function updateLive() {
    const el = $('#live');
    if (!el) return;
    const poll = (S.snap && S.snap.pollSeconds) || 3;
    const fresh = S.lastAt && Date.now() - S.lastAt < poll * 3000 + 2000;
    el.className = 'live ' + (S.paused ? 'paused' : fresh ? 'on' : 'off');
    $('span', el).textContent = S.paused ? 'Paused' : fresh ? 'Live · ' + (S.snap ? ago(S.snap.serverTime) : '') : (S.lastAt ? 'Reconnecting…' : 'Connecting…');
  }

  function updateChrome() {
    const s = S.snap;
    const banners = [];
    if (s.cluster && s.cluster.up === false) banners.push(`<div class="banner crit" role="alert">${ic('bell')}<div><b>Kafka is unreachable.</b> ${esc(s.cluster.error || '')}</div></div>`);
    if (S.me.readOnly) banners.push(`<div class="banner info">${ic('shield')}<div>Read-only mode: actions that change Kafka or Connect are disabled for everyone.</div></div>`);
    else if (!S.me.authEnabled) banners.push(`<div class="banner info">${ic('shield')}<div>Sign-in is disabled, so every visitor has full ADMIN rights. ${S.me.noUsers ? '<a href="#/users">Create the first ADMIN user</a> to turn sign-in on.' : 'Configure users before sharing this URL.'}</div></div>`);
    const bh = banners.join('');
    if ($('#banners').innerHTML !== bh) $('#banners').innerHTML = bh;
    const t = s.totals || {};
    const lagging = (s.groups || []).filter(g => g.lag > g.threshold).length;
    const al = (s.alerts && s.alerts.counts) || {};
    badge('topics', fmt(t.topics), '');
    badge('groups', lagging ? lagging : (s.groups || []).length, lagging ? 'warn' : '');
    badge('connectors', t.connectorsFailed || t.tasksFailed ? (t.connectorsFailed || 0) + (t.tasksFailed || 0) : t.connectors, t.connectorsFailed || t.tasksFailed ? 'crit' : '');
    badge('brokers', t.brokers, t.brokers < t.brokersExpected ? 'crit' : '');
    badge('alerts', (al.critical || 0) + (al.warning || 0) || '', al.critical ? 'crit' : al.warning ? 'warn' : '');
  }
  function badge(id, v, cls) {
    const el = $('#nb-' + id);
    if (!el) return;
    const show = v !== '' && v !== undefined && v !== null && v !== '–';
    el.classList.toggle('hidden', !show);
    el.className = 'nb ' + (cls || '') + (show ? '' : ' hidden');
    el.textContent = show ? v : '';
  }

  function applySnap(d) {
    S.snap = d;
    S.skew = Date.now() - d.serverTime;
    updateChrome();
    if (S.view && S.view.update) safe(() => S.view.update());
    if (S.dr) {
      safe(renderDrawerMeta);
      if (S.dr.tabUpdate) safe(S.dr.tabUpdate);
    }
    updateLive();
  }

  function connectStream() {
    if (S.es) S.es.close();
    const es = new EventSource(rel('/api/stream'));
    S.es = es;
    es.addEventListener('status', ev => {
      let d;
      try { d = JSON.parse(ev.data); } catch (e) { return; }
      if (d.loading) return;
      S.latest = d; S.lastAt = Date.now();
      if (!S.paused) applySnap(d); else updateLive();
    });
    es.onerror = () => {
      updateLive();
      if (es.readyState === EventSource.CLOSED && S.es === es) {
        setTimeout(async () => {
          try {
            S.me = await api('GET', '/api/me');
            if (S.me.authEnabled && !S.me.user) showLogin(); else connectStream();
          } catch (e) { setTimeout(connectStream, 5000); }
        }, 3000);
      }
    };
  }

  // ── login ────────────────────────────────────────────────────────────────
  function showLogin() {
    if ($('#login')) return;
    if (S.es) { S.es.close(); S.es = null; }
    const cluster = (S.me && S.me.cluster) || 'Kafka';
    const version = (S.me && S.me.version) || '';
    const expired = S.started;
    const lanes = range(5).map(i => `<div class="lg-lane" style="--d:${(i * 0.37 % 1.6).toFixed(2)}s;--s:${(5.5 + (i * 1.3) % 3).toFixed(1)}s"><span>P${i}</span><i></i><i></i><i></i><i></i></div>`).join('');
    const el = h(`<div class="login" id="login">
      <section class="lg-hero" aria-hidden="true">
        <div class="lg-hero-top"><img src="favicon.svg" alt=""><b>Kafka Monitor</b></div>
        <div class="lg-hero-mid">
          <h1>Every topic, group and connector.<br><em>Live.</em></h1>
          <p>One console for brokers, consumer lag, Kafka Connect and alerts, with every change audited.</p>
          <div class="lg-stream">${lanes}</div>
          <ul class="lg-feats">
            <li>${ic('pulse')}<span><b>Real-time dashboard</b>Throughput, lag and partitions refresh every few seconds</span></li>
            <li>${ic('bell')}<span><b>Alerts that matter</b>Broker loss, lag, stalled consumers and failed connectors</span></li>
            <li>${ic('shield')}<span><b>Role-based and audited</b>VIEWER, OPERATOR and ADMIN, with a full audit trail</span></li>
          </ul>
        </div>
        <div class="lg-hero-foot">SplashBI · Kafka Monitor ${esc(version)}</div>
      </section>
      <section class="lg-panel">
        <form autocomplete="on" novalidate>
          <div class="lg-logo"><img src="favicon.svg" alt=""></div>
          <h2>${expired ? 'Session ended' : 'Welcome back'}</h2>
          <p class="lg-sub">${expired ? 'Please sign in again to continue.' : `Sign in to <b>${esc(cluster)}</b>`}</p>
          <div class="lg-health" id="lg-health"><i></i><span>Checking cluster…</span></div>
          <label class="lg-field"><span>Username</span>
            <div class="lg-input">${ic('person')}<input name="username" autocomplete="username" spellcheck="false" autocapitalize="off" required></div></label>
          <label class="lg-field"><span>Password</span>
            <div class="lg-input">${ic('lock')}<input name="password" type="password" autocomplete="current-password" required>
            <button type="button" class="lg-eye" data-eye title="Show password" aria-label="Show password">${ic('eye')}</button></div></label>
          <div class="lg-caps hidden" id="lg-caps">${ic('alert')}Caps Lock is on</div>
          <div class="lg-err hidden" role="alert">${ic('alert')}<span></span></div>
          <button class="lg-submit" type="submit"><span>Sign in</span>${ic('arrow')}</button>
          <p class="lg-note">${ic('lock')}Accounts are managed by your Kafka Monitor administrator.</p>
        </form>
      </section></div>`);
    const boot = $('.boot');
    if (boot) boot.remove();
    document.body.appendChild(el);
    const form = $('form', el);
    const errBox = $('.lg-err', form), btn = $('.lg-submit', form), eye = $('[data-eye]', form);
    let remembered = '';
    try { remembered = localStorage.getItem('km-user') || ''; } catch (e) { /* storage unavailable */ }
    form.username.value = remembered;
    (remembered ? form.password : form.username).focus();
    eye.addEventListener('click', () => {
      const show = form.password.type === 'password';
      form.password.type = show ? 'text' : 'password';
      eye.innerHTML = ic(show ? 'eyeoff' : 'eye');
      eye.title = show ? 'Hide password' : 'Show password';
      eye.setAttribute('aria-label', eye.title);
      form.password.focus();
    });
    const caps = e => { if (e.getModifierState) $('#lg-caps', form).classList.toggle('hidden', !e.getModifierState('CapsLock')); };
    form.password.addEventListener('keydown', caps);
    form.password.addEventListener('keyup', caps);
    form.password.addEventListener('blur', () => $('#lg-caps', form).classList.add('hidden'));
    const showErr = msg => { $('span', errBox).textContent = msg; errBox.classList.remove('hidden'); form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); };
    fetch(rel('/health'), { credentials: 'same-origin' }).then(r => r.json().then(d => ({ ok: r.ok, d }))).then(({ ok, d }) => {
      const hb = $('#lg-health', el);
      if (!hb) return;
      const st = String((d && d.status) || (ok ? 'UP' : 'DOWN')).toUpperCase();
      hb.className = 'lg-health ' + (st === 'UP' ? 'up' : st === 'DOWN' ? 'down' : 'warn');
      $('span', hb).textContent = st === 'UP' ? 'Cluster online' : st === 'DOWN' ? 'Cluster unreachable' : 'Cluster ' + st.toLowerCase();
    }).catch(() => { const hb = $('#lg-health', el); if (hb) hb.classList.add('hidden'); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      errBox.classList.add('hidden');
      const username = form.username.value.trim();
      if (!username) { showErr('Enter your username'); form.username.focus(); return; }
      if (!form.password.value) { showErr('Enter your password'); form.password.focus(); return; }
      btn.disabled = true; btn.classList.add('busy'); $('span', btn).textContent = 'Signing in…';
      try {
        await api('POST', '/api/login', { username, password: form.password.value });
        try { localStorage.setItem('km-user', username); } catch (e2) { /* storage unavailable */ }
        S.me = await api('GET', '/api/me');
        el.classList.add('leaving');
        setTimeout(() => { el.remove(); start(); }, 220);
      } catch (err) {
        showErr(err.message);
        form.password.value = ''; form.password.focus();
      } finally { btn.disabled = false; btn.classList.remove('busy'); $('span', btn).textContent = 'Sign in'; }
    });
  }

  function start() {
    buildShell();
    S.started = true;
    route();
    connectStream();
  }

  // ── global actions ───────────────────────────────────────────────────────
  const A = {
    menu: () => $('#side').classList.toggle('open'),
    pause: () => {
      S.paused = !S.paused;
      $('#pause-btn').innerHTML = ic(S.paused ? 'play' : 'pause');
      $('#pause-btn').title = S.paused ? 'Resume live updates' : 'Pause live updates';
      if (!S.paused && S.latest) applySnap(S.latest);
      updateLive();
    },
    theme: () => {
      let mode = 'system';
      try { mode = localStorage.getItem('km-theme') || 'system'; } catch (e) { /* storage unavailable */ }
      setTheme(mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system');
    },
    logout: async () => { await api('POST', '/api/logout', {}); location.reload(); },
    'my-password': () => changeMyPassword(),
    go: el => { location.hash = '#/' + el.dataset.page; },
    sort: el => {
      const k = el.dataset.sort, key = el.dataset.key;
      const st = S.sort[k];
      S.sort[k] = st && st.key === key ? { key, dir: -st.dir } : { key, dir: el.classList.contains('num') ? -1 : 1 };
      if (S.view && S.view.update) S.view.update();
      if (S.dr && S.dr.rerender) S.dr.rerender();
    },
    'dr-close': () => closeDrawer(),
    'dr-tab': el => { S.dr.tab = el.dataset.tab; renderDrawerTabs(); renderDrawerTab(); },
    'open-topic': el => openDrawer('topic', el.dataset.name),
    'open-group': el => openDrawer('group', el.dataset.id),
    'open-conn': el => openDrawer('connector', el.dataset.name),
    'open-broker': el => openDrawer('broker', el.dataset.id),
    'open-logs': el => { closeDrawer(); location.hash = '#/logs?' + qs({ connector: el.dataset.name }); },
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = A[el.dataset.act];
    if (!fn) return;
    if (el.tagName !== 'INPUT') e.preventDefault();
    Promise.resolve().then(() => fn(el, e)).catch(err => toast(err.message, 'err'));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (S.modal) closeModal();
      else if (S.dr) closeDrawer();
    } else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !S.modal) {
      const inp = $(S.dr ? '#dr-b .search input' : '#page .search input');
      if (inp) { e.preventDefault(); inp.focus(); }
    }
  });
  window.addEventListener('hashchange', () => { if (S.started) route(); });
  setInterval(updateLive, 1000);

  // ── drawer framework ─────────────────────────────────────────────────────
  function openDrawer(kind, id, tab) {
    closeDrawer(true);
    const def = DR[kind];
    const tabs = def.tabs(id);
    S.dr = { kind, id, def, tab: tab && tabs.some(t => t.id === tab) ? tab : tabs[0].id, state: {}, tabUpdate: null, cleanup: null, rerender: null };
    $('#drawer').classList.add('open');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#scrim').classList.add('open');
    renderDrawerMeta();
    renderDrawerTabs();
    renderDrawerTab();
  }
  function closeDrawer(silent) {
    if (!S.dr) return;
    if (S.dr.cleanup) safe(S.dr.cleanup);
    S.dr = null;
    if (silent) return;
    $('#drawer').classList.remove('open');
    $('#drawer').setAttribute('aria-hidden', 'true');
    $('#scrim').classList.remove('open');
  }
  function renderDrawerMeta() {
    const d = S.dr;
    const html = `<div style="min-width:0"><div class="kind">${esc(d.def.kind)}</div><h2>${esc(d.def.title ? d.def.title(d.id) : d.id)}</h2><div class="meta">${d.def.meta(d.id)}</div></div>
      <button class="ghost icon close" data-act="dr-close" aria-label="Close">${ic('x')}</button>`;
    const top = $('#dr-top');
    if (top.innerHTML !== html) top.innerHTML = html;
  }
  function renderDrawerTabs() {
    const d = S.dr;
    $('#dr-tabs').innerHTML = d.def.tabs(d.id).map(t => `<button class="tab ${t.id === d.tab ? 'active' : ''}" role="tab" aria-selected="${t.id === d.tab}" data-act="dr-tab" data-tab="${t.id}">${esc(t.label)}</button>`).join('');
  }
  function renderDrawerTab() {
    const d = S.dr;
    if (d.cleanup) safe(d.cleanup);
    d.cleanup = null; d.tabUpdate = null; d.rerender = null;
    const body = $('#dr-b');
    body.innerHTML = '';
    body.scrollTop = 0;
    d.def.tab[d.tab](body, d);
  }
  function switchTab(tab) {
    if (!S.dr) return;
    S.dr.tab = tab;
    renderDrawerTabs();
    renderDrawerTab();
  }

  // ── Overview ─────────────────────────────────────────────────────────────
  const Overview = {
    mount(el) {
      el.innerHTML = `<div class="kpis" id="ov-kpis"></div>
        <div class="grid2">
          <div class="card"><div class="card-h"><h3>Produce rate</h3><span class="sub">messages per second, non-internal topics</span></div><div class="card-b"><div class="chart" id="ch-rate"></div></div></div>
          <div class="card"><div class="card-h"><h3>Consumer lag</h3><span class="sub">messages behind, all groups</span></div><div class="card-b"><div class="chart" id="ch-lag"></div></div></div>
        </div>
        <div class="grid2">
          <div class="card"><div class="card-h"><h3>Active alerts</h3><div class="act"><button class="sm" data-act="go" data-page="alerts">View all</button></div></div><div class="card-b flush" id="ov-alerts"></div></div>
          <div class="card"><div class="card-h"><h3>Connectors</h3><div class="act"><button class="sm" data-act="go" data-page="connectors">Manage</button></div></div><div class="card-b flush" id="ov-conn"></div></div>
        </div>
        <div class="grid2">
          <div class="card"><div class="card-h"><h3>Busiest topics</h3><span class="sub">current write rate</span></div><div class="card-b flush" id="ov-topics"></div></div>
          <div class="card"><div class="card-h"><h3>Consumer groups by lag</h3></div><div class="card-b flush" id="ov-groups"></div></div>
        </div>`;
      this.rate = chart($('#ch-rate'), { fmt: rate, unit: 'msg/s', label: 'Produce rate over time' });
      this.lag = chart($('#ch-lag'), { fmt: fmt, unit: 'messages', label: 'Total consumer lag over time' });
      api('GET', '/api/history?keys=cluster.rate,cluster.lag&points=360').then(d => {
        if (S.view !== this) return;
        this.rate.set(d['cluster.rate']); this.lag.set(d['cluster.lag']);
      }).catch(() => { });
      this.update();
    },
    destroy() { [this.rate, this.lag].forEach(c => c && c.ro && c.ro.disconnect()); },
    redraw() { this.rate.draw(); this.lag.draw(); },
    update() {
      const s = S.snap;
      if (!s) { $('#ov-kpis').innerHTML = loading('Waiting for the first poll…'); return; }
      const t = s.totals || {};
      const al = (s.alerts && s.alerts.counts) || {};
      const kpi = (label, value, sub, cls, page) => `<div class="card kpi ${cls || ''} ${page ? 'clickable' : ''}" ${page ? `data-act="go" data-page="${page}"` : ''}><div class="l">${esc(label)}</div><div class="v">${value}</div><div class="s">${sub || '&nbsp;'}</div></div>`;
      $('#ov-kpis').innerHTML = [
        kpi('Brokers online', s.cluster.up ? `${fmt(t.brokers)}<span class="faint" style="font-size:16px"> / ${fmt(t.brokersExpected)}</span>` : '0', s.cluster.up ? 'controller ' + esc(s.cluster.controllerId) : 'Kafka unreachable', !s.cluster.up || t.brokers < t.brokersExpected ? 'alarm' : '', 'brokers'),
        kpi('Topics', fmt(t.topics), fmt(t.partitions) + ' partitions', '', 'topics'),
        kpi('Under-replicated', fmt(t.underReplicated), t.offline ? `<span style="color:var(--crit-ink)">${fmt(t.offline)} offline</span>` : 'no offline partitions', t.offline ? 'alarm' : t.underReplicated ? 'warnk' : '', 'topics'),
        kpi('Messages retained', compact(t.messages), t.bytes ? bytes(t.bytes) + ' on disk' : '', ''),
        kpi('Produce rate', rate(t.rate) + '<span class="faint" style="font-size:14px"> msg/s</span>', 'all non-internal topics', ''),
        kpi('Consumer lag', compact(t.lag), (s.groups || []).length + ' groups', '', 'groups'),
        kpi('Connectors', `${fmt(t.connectorsRunning)}<span class="faint" style="font-size:16px"> / ${fmt(t.connectors)}</span>`, t.connectorsFailed || t.tasksFailed ? `<span style="color:var(--crit-ink)">${fmt(t.connectorsFailed)} failed · ${fmt(t.tasksFailed)} tasks failed</span>` : `running · ${fmt(t.workersUp)}/${fmt(t.workers)} workers up`, t.connectorsFailed || t.tasksFailed || t.workersUp < t.workers ? 'alarm' : '', 'connectors'),
        kpi('Active alerts', fmt((al.critical || 0) + (al.warning || 0)), `${fmt(al.critical || 0)} critical · ${fmt(al.warning || 0)} warning`, al.critical ? 'alarm' : al.warning ? 'warnk' : '', 'alerts'),
      ].join('');
      if (s.cluster.up) {
        this.rate.push([s.serverTime, t.rate || 0]);
        this.lag.push([s.serverTime, Math.max(0, t.lag || 0)]);
      }
      const act = (s.alerts && s.alerts.active) || [];
      $('#ov-alerts').innerHTML = act.length ? `<div class="list">${act.slice(0, 6).map(a => `<div class="li"><span class="sev ${esc(a.severity)}"></span><div class="grow"><div class="t">${esc(a.message)}</div><div class="d">${esc(a.category)} · since ${esc(ago(a.since))}</div></div></div>`).join('')}</div>`
        : emptyBox('All clear', 'No active alerts.');
      const cons = (s.connectors || []).slice().sort((a, b) => (b.state === 'FAILED') - (a.state === 'FAILED') || b.failedTasks - a.failedTasks);
      $('#ov-conn').innerHTML = cons.length ? `<div class="list">${cons.slice(0, 6).map(c => `<div class="li row" data-act="open-conn" data-name="${esc(c.name)}"><div class="grow"><div class="t">${esc(c.name)}</div><div class="d">${esc(shortClass(c.class))}</div></div>${taskChips(c)}${stateChip(c.state)}</div>`).join('')}</div>`
        : emptyBox('No connectors', (s.workers || []).length ? '' : 'No Kafka Connect URL configured.');
      const busy = (s.topics || []).filter(x => !x.internal).sort((a, b) => b.rate - a.rate || b.lastWrite - a.lastWrite).slice(0, 7);
      $('#ov-topics').innerHTML = busy.length ? `<div class="list">${busy.map(x => `<div class="li row" data-act="open-topic" data-name="${esc(x.name)}"><div class="grow"><div class="t">${esc(x.name)}</div><div class="d">${fmt(x.messages)} messages · last write ${esc(ago(x.lastWrite))}</div></div>${spark(x.spark)}<span class="num" style="min-width:70px">${rate(x.rate)}/s</span></div>`).join('')}</div>`
        : emptyBox('No topics');
      const lag = (s.groups || []).slice().sort((a, b) => b.lag - a.lag).slice(0, 7);
      $('#ov-groups').innerHTML = lag.length ? `<div class="list">${lag.map(g => `<div class="li row" data-act="open-group" data-id="${esc(g.id)}"><div class="grow"><div class="t">${esc(g.id)}</div><div class="d">${esc(g.state)} · ${g.members} members · ${g.topics.length} topics</div></div>${spark(g.spark, g.lag > g.threshold)}<span class="num" style="min-width:70px;${g.lag > g.threshold ? 'color:var(--crit-ink);font-weight:650' : ''}">${fmt(g.lag)}</span></div>`).join('')}</div>`
        : emptyBox('No consumer groups');
    },
  };
  const taskChips = c => `<span class="tasks">${(c.tasks || []).map(t => `<span class="task ${esc(t.state)}" title="Task ${t.id}: ${esc(t.state)}${t.workerId ? ' on ' + esc(t.workerId) : ''}">${t.id}</span>`).join('')}</span>`;

  // ── Topics ───────────────────────────────────────────────────────────────
  const Topics = {
    mount(el) {
      el.innerHTML = `<div class="toolbar">
          <div class="search">${ic('search')}<input id="tp-q" placeholder="Search topics  ( / )" aria-label="Search topics"></div>
          <select id="tp-f" aria-label="Filter">
            <option value="all">All topics</option><option value="active">Receiving data (last 5 min)</option><option value="idle">Idle</option>
            <option value="urp">Under-replicated or offline</option><option value="empty">Empty</option></select>
          <label class="chk"><input type="checkbox" id="tp-i"> Show internal</label>
          <span class="spacer"></span>
          <span class="muted" id="tp-count"></span>
          ${can('ADMIN') ? `<button class="danger-ghost hidden" id="tp-del">${ic('trash')}<span>Delete selected</span></button><button class="primary" id="tp-new">${ic('plus')} Create topic</button>` : ''}
        </div>
        <div class="card"><div class="tbl-wrap" id="tp-tbl"></div></div>`;
      const qi = $('#tp-q'), fi = $('#tp-f'), ii = $('#tp-i');
      qi.value = S.f.tpq; fi.value = S.f.tpf; ii.checked = S.f.tpi;
      qi.addEventListener('input', () => { S.f.tpq = qi.value; this.update(); });
      fi.addEventListener('change', () => { S.f.tpf = fi.value; this.update(); });
      ii.addEventListener('change', () => { S.f.tpi = ii.checked; this.update(); });
      if (can('ADMIN')) {
        $('#tp-new').addEventListener('click', createTopicModal);
        $('#tp-del').addEventListener('click', () => deleteTopics([...S.sel]));
      }
      this.update();
    },
    rows() {
      const q = S.f.tpq.trim().toLowerCase();
      const cut = Date.now() - S.skew - 300000;
      return (S.snap.topics || []).filter(t => {
        if (!S.f.tpi && t.internal) return false;
        if (q && !t.name.toLowerCase().includes(q)) return false;
        switch (S.f.tpf) {
          case 'active': return t.lastWrite > cut;
          case 'idle': return !(t.lastWrite > cut);
          case 'urp': return t.under > 0 || t.offline > 0;
          case 'empty': return t.messages === 0;
          default: return true;
        }
      });
    },
    update() {
      if (!S.snap) { $('#tp-tbl').innerHTML = loading(); return; }
      const rows = this.rows();
      const names = new Set((S.snap.topics || []).map(t => t.name));
      [...S.sel].forEach(n => { if (!names.has(n)) S.sel.delete(n); });
      const admin = can('ADMIN');
      const visibleSel = rows.filter(r => S.sel.has(r.name)).length;
      const cols = [
        admin && { chk: true, label: `<input type="checkbox" id="tp-all" aria-label="Select all" ${rows.length && visibleSel === rows.length ? 'checked' : ''}>`, cell: t => t.name.startsWith('__') ? '' : `<input type="checkbox" data-act="tp-sel" data-name="${esc(t.name)}" aria-label="Select ${esc(t.name)}" ${S.sel.has(t.name) ? 'checked' : ''}>` },
        { key: 'name', label: 'Topic', cls: 'col-name', render: t => `<span class="name">${nm(t.name)}</span>${t.internal ? ' <span class="badge">internal</span>' : ''}` },
        { key: 'partitions', label: 'Partitions', num: true, render: t => fmt(t.partitions) },
        { key: 'rf', label: 'RF', num: true, render: t => fmt(t.rf) },
        { key: 'messages', label: 'Messages', num: true, render: t => fmt(t.messages) },
        { key: 'bytes', label: 'Size', num: true, render: t => `<span title="All replicas">${bytes(t.bytes)}</span>` },
        { key: 'rate', label: 'Msg/s', num: true, render: t => `<span class="cell-rate">${spark(t.spark)}<span style="min-width:44px">${rate(t.rate)}</span></span>` },
        { key: 'lastWrite', label: 'Last write', num: true, render: t => t.lastWrite ? esc(ago(t.lastWrite)) : '<span class="faint">–</span>' },
        { key: 'health', label: 'Status', sortVal: t => t.offline * 1000 + t.under, render: topicHealth },
        admin && { key: '', label: '', sort: false, cls: 'acts', render: t => t.name.startsWith('__') ? '' : `<button class="ghost icon sm" data-act="tp-del1" data-name="${esc(t.name)}" title="Delete topic" aria-label="Delete ${esc(t.name)}">${ic('trash')}</button>` },
      ].filter(Boolean);
      const changed = put($('#tp-tbl'), table('topics', cols, sortRows(rows, 'topics', cols),
        t => ({ act: 'open-topic', attrs: `data-name="${esc(t.name)}"`, cls: S.sel.has(t.name) ? 'sel' : '' }),
        emptyBox('No topics match', S.f.tpq ? 'Try a different search.' : '')));
      $('#tp-count').textContent = `${rows.length} of ${(S.snap.topics || []).length} topics`;
      const all = $('#tp-all');
      if (all && changed) all.addEventListener('change', () => { rows.forEach(r => { if (r.name.startsWith('__')) return; if (all.checked) S.sel.add(r.name); else S.sel.delete(r.name); }); this.update(); });
      const del = $('#tp-del');
      if (del) { del.classList.toggle('hidden', S.sel.size === 0); $('span', del).textContent = `Delete ${S.sel.size} selected`; }
    },
  };
  A['tp-sel'] = el => { if (el.checked) S.sel.add(el.dataset.name); else S.sel.delete(el.dataset.name); Topics.update(); };
  A['tp-del1'] = el => deleteTopics([el.dataset.name]);

  async function deleteTopics(names) {
    if (!names.length) return;
    const typeText = names.length === 1 ? names[0] : `DELETE ${names.length} TOPICS`;
    const consumers = (S.snap.groups || []).filter(g => g.topics.some(t => names.includes(t)));
    const msg = `<p>This permanently deletes ${names.length === 1 ? 'the topic' : names.length + ' topics'} and <b>all their messages</b>. It cannot be undone.</p>
      <div class="note" style="max-height:140px;overflow:auto">${names.map(n => `<div class="mono">${esc(n)}</div>`).join('')}</div>
      ${consumers.length ? `<div class="note warn">${consumers.length} consumer group(s) still read from ${names.length === 1 ? 'this topic' : 'these topics'}: ${consumers.slice(0, 5).map(g => `<b>${esc(g.id)}</b>`).join(', ')}${consumers.length > 5 ? '…' : ''}. Producers with auto-create enabled may recreate it.</div>` : ''}`;
    const typed = await confirmBox({ title: names.length === 1 ? 'Delete topic' : `Delete ${names.length} topics`, message: msg, confirmLabel: 'Delete permanently', danger: true, typeText });
    if (!typed) return;
    const r = await api('POST', '/api/topic/delete', { names, confirm: typed });
    const failed = Object.entries(r.failed || {});
    if (r.deleted.length) toast(`Deleted ${r.deleted.length} topic(s)`, 'ok');
    failed.forEach(([n, e]) => toast(`${n}: ${e}`, 'err'));
    r.deleted.forEach(n => S.sel.delete(n));
    if (S.dr && S.dr.kind === 'topic' && r.deleted.includes(S.dr.id)) closeDrawer();
    if (S.view && S.view.update) S.view.update();
  }

  function createTopicModal() {
    const maxRf = Math.max(1, (S.snap && S.snap.totals.brokers) || 1);
    openModal({
      title: 'Create topic',
      body: `<label class="field"><span>Name</span><input id="nt-name" placeholder="orders.events" spellcheck="false"><small>Letters, digits, '.', '_' and '-' only</small></label>
        <div class="form-grid">
          <label class="field"><span>Partitions</span><input id="nt-p" type="number" min="1" value="3"></label>
          <label class="field"><span>Replication factor</span><input id="nt-rf" type="number" min="1" max="${maxRf}" value="${Math.min(3, maxRf)}"><small>${maxRf} broker(s) online</small></label>
        </div>
        <div class="form-grid">
          <label class="field"><span>Retention</span><select id="nt-ret"><option value="">Cluster default</option><option value="3600000">1 hour</option><option value="86400000">1 day</option><option value="604800000">7 days</option><option value="2592000000">30 days</option><option value="-1">Forever</option></select></label>
          <label class="field"><span>Cleanup policy</span><select id="nt-cp"><option value="">Cluster default</option><option>delete</option><option>compact</option><option>compact,delete</option></select></label>
          <label class="field"><span>min.insync.replicas</span><input id="nt-isr" type="number" min="1" placeholder="default"></label>
        </div>
        <label class="field"><span>Other configs</span><textarea id="nt-extra" rows="4" placeholder="max.message.bytes=2097152&#10;compression.type=lz4"></textarea><small>One name=value per line</small></label>`,
      buttons: [{ label: 'Cancel', close: true }, {
        label: 'Create topic', cls: 'primary', run: async m => {
          const configs = {};
          if ($('#nt-ret', m).value) configs['retention.ms'] = $('#nt-ret', m).value;
          if ($('#nt-cp', m).value) configs['cleanup.policy'] = $('#nt-cp', m).value;
          if ($('#nt-isr', m).value) configs['min.insync.replicas'] = $('#nt-isr', m).value;
          $('#nt-extra', m).value.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).forEach(l => {
            const i = l.indexOf('=');
            if (i < 1) throw new Error('Invalid config line: ' + l);
            configs[l.slice(0, i).trim()] = l.slice(i + 1).trim();
          });
          const name = $('#nt-name', m).value.trim();
          await api('POST', '/api/topic/create', { name, partitions: +$('#nt-p', m).value, replicationFactor: +$('#nt-rf', m).value, configs });
          toast('Topic ' + name + ' created', 'ok');
          setTimeout(() => openDrawer('topic', name, 'partitions'), 600);
        },
      }],
    });
  }

  // ── Consumer groups ──────────────────────────────────────────────────────
  const Groups = {
    mount(el) {
      el.innerHTML = `<div class="toolbar">
          <div class="search">${ic('search')}<input id="g-q" placeholder="Search groups or topics  ( / )" aria-label="Search groups"></div>
          <select id="g-f" aria-label="Filter"><option value="all">All groups</option><option value="lag">Over lag threshold</option><option value="active">With active members</option><option value="empty">Empty (no members)</option><option value="connect">Kafka Connect sink groups</option></select>
          <span class="spacer"></span><span class="muted" id="g-count"></span>
        </div>
        <div class="card"><div class="tbl-wrap" id="g-tbl"></div></div>`;
      const qi = $('#g-q'), fi = $('#g-f');
      qi.value = S.f.gq; fi.value = S.f.gf;
      qi.addEventListener('input', () => { S.f.gq = qi.value; this.update(); });
      fi.addEventListener('change', () => { S.f.gf = fi.value; this.update(); });
      this.update();
    },
    update() {
      if (!S.snap) { $('#g-tbl').innerHTML = loading(); return; }
      const q = S.f.gq.trim().toLowerCase();
      const rows = (S.snap.groups || []).filter(g => {
        if (q && !g.id.toLowerCase().includes(q) && !g.topics.some(t => t.toLowerCase().includes(q))) return false;
        switch (S.f.gf) {
          case 'lag': return g.lag > g.threshold;
          case 'active': return g.members > 0;
          case 'empty': return g.members === 0;
          case 'connect': return g.id.startsWith('connect-');
          default: return true;
        }
      });
      const cols = [
        { key: 'id', label: 'Group', cls: 'col-name', render: g => `<span class="name">${nm(g.id)}</span>` },
        { key: 'state', label: 'State', render: g => stateChip(g.state) },
        { key: 'members', label: 'Members', num: true },
        { key: 'topics', label: 'Topics', sortVal: g => g.topics.length, render: g => `<span class="muted" title="${esc(g.topics.join(', '))}">${esc(trunc(g.topics.join(', ') || '–', 60))}</span>` },
        { key: 'lag', label: 'Lag', num: true, render: g => `<span class="cell-rate">${spark(g.spark, g.lag > g.threshold)}<span style="min-width:54px;${g.lag > g.threshold ? 'color:var(--crit-ink);font-weight:650' : ''}">${fmt(g.lag)}</span></span>` },
        { key: 'rate', label: 'Commits/s', num: true, render: g => rate(g.rate) },
        { key: 'lastCommitAdvance', label: 'Last progress', num: true, render: g => g.lag === 0 ? '<span class="faint">caught up</span>' : esc(ago(g.lastCommitAdvance)) },
      ];
      put($('#g-tbl'), table('groups', cols, sortRows(rows, 'groups', cols),
        g => ({ act: 'open-group', attrs: `data-id="${esc(g.id)}"` }), emptyBox('No consumer groups match')));
      $('#g-count').textContent = `${rows.length} of ${(S.snap.groups || []).length} groups`;
    },
  };

  // ── Connectors ───────────────────────────────────────────────────────────
  const Connectors = {
    mount(el) {
      el.innerHTML = `<div class="workers" id="c-workers"></div>
        <div class="toolbar">
          <div class="search">${ic('search')}<input id="c-q" placeholder="Search connectors  ( / )" aria-label="Search connectors"></div>
          <select id="c-f" aria-label="Filter"><option value="all">All states</option><option value="RUNNING">Running</option><option value="FAILED">Failed or failed tasks</option><option value="PAUSED">Paused</option><option value="STOPPED">Stopped</option></select>
          <span class="spacer"></span>
          <button id="c-log">Worker loggers</button>
          ${can('OPERATOR') ? `<button id="c-rf">${ic('refresh')} Restart all failed</button>` : ''}
          ${can('ADMIN') ? `<button class="primary" id="c-new">${ic('plus')} New connector</button>` : ''}
        </div>
        <div class="card"><div class="tbl-wrap" id="c-tbl"></div></div>`;
      const qi = $('#c-q'), fi = $('#c-f');
      qi.value = S.f.cq; fi.value = S.f.cf;
      qi.addEventListener('input', () => { S.f.cq = qi.value; this.update(); });
      fi.addEventListener('change', () => { S.f.cf = fi.value; this.update(); });
      $('#c-log').addEventListener('click', loggersModal);
      if ($('#c-new')) $('#c-new').addEventListener('click', () => connectorModal());
      if ($('#c-rf')) $('#c-rf').addEventListener('click', restartAllFailed);
      this.update();
    },
    update() {
      if (!S.snap) { $('#c-tbl').innerHTML = loading(); return; }
      put($('#c-workers'), (S.snap.workers || []).map(w => `<div class="card worker ${w.reachable ? '' : 'down'}"><div class="w-ico">${ic('server')}</div>
        <div style="min-width:0"><div class="ellipsis" style="font-weight:600">${esc(w.url)}</div>
        <div class="faint ellipsis" style="font-size:12px">${w.reachable ? `Connect ${esc(w.version)} · ${fmt(w.connectors)} connectors · ${fmt(w.latencyMs)} ms` : esc(w.error || 'unreachable')}</div></div>
        <span style="margin-left:auto">${stateChip(w.reachable ? 'UP' : 'DOWN')}</span></div>`).join('') || `<div class="note">No Kafka Connect URLs are configured (connect.urls).</div>`);
      const q = S.f.cq.trim().toLowerCase();
      const rows = (S.snap.connectors || []).filter(c => {
        if (q && !c.name.toLowerCase().includes(q) && !String(c.class).toLowerCase().includes(q)) return false;
        if (S.f.cf === 'all') return true;
        if (S.f.cf === 'FAILED') return c.state === 'FAILED' || c.failedTasks > 0;
        return c.state === S.f.cf;
      });
      const op = can('OPERATOR');
      const cols = [
        { key: 'name', label: 'Connector', cls: 'col-name', render: c => `<span class="name">${nm(c.name)}</span>` },
        { key: 'type', label: 'Type', render: c => `<span class="badge ${c.type === 'source' ? 'blue' : 'green'}">${esc(c.type || '?')}</span>` },
        { key: 'class', label: 'Class', render: c => `<span class="muted" title="${esc(c.class)}">${esc(shortClass(c.class))}</span>` },
        { key: 'state', label: 'State', render: c => stateChip(c.state) },
        { key: 'tasks', label: 'Tasks', sortVal: c => c.failedTasks * 1000 + c.tasks.length, render: taskChips },
        { key: 'workerId', label: 'Worker', render: c => `<span class="muted">${esc(c.workerId)}</span>` },
        op && { key: '', label: '', sort: false, cls: 'acts', render: c => `<button class="sm" data-act="c-do" data-do="restart" data-name="${esc(c.name)}">Restart</button>` +
          (c.state === 'PAUSED' || c.state === 'STOPPED' ? `<button class="sm" data-act="c-do" data-do="resume" data-name="${esc(c.name)}">Resume</button>` : `<button class="sm" data-act="c-do" data-do="pause" data-name="${esc(c.name)}">Pause</button>`) },
      ].filter(Boolean);
      put($('#c-tbl'), table('connectors', cols, sortRows(rows, 'connectors', cols),
        c => ({ act: 'open-conn', attrs: `data-name="${esc(c.name)}"` }), emptyBox('No connectors', (S.snap.connectors || []).length ? 'Nothing matches the filter.' : '')));
    },
  };
  const ACTION_TEXT = {
    restart: ['Restart connector', 'Restarts the connector and <b>all</b> of its tasks.'],
    'restart-failed': ['Restart failed tasks', 'Restarts only the connector instance and tasks that are FAILED.'],
    pause: ['Pause connector', 'Tasks stop processing but keep their assignment. Source connectors stop reading; sink lag will grow.'],
    resume: ['Resume connector', 'Resumes a paused or stopped connector.'],
    stop: ['Stop connector', 'Shuts down all tasks and releases their resources, keeping the config. Required before resetting or altering offsets.'],
  };
  async function connectorAction(name, action, task) {
    const [title, text] = action === 'restart-task' ? ['Restart task ' + task, 'Restarts task ' + task + ' of ' + esc(name) + '.'] : ACTION_TEXT[action];
    const ok = await confirmBox({ title, message: `<p>${text}</p><p class="muted">Connector: <b>${esc(name)}</b></p>`, confirmLabel: title.split(' ')[0] });
    if (!ok) return;
    await api('POST', '/api/connect/action', { name, action, task });
    toast(`${title}: request sent for ${name}`, 'ok');
  }
  A['c-do'] = el => connectorAction(el.dataset.name, el.dataset.do, el.dataset.task);
  async function restartAllFailed() {
    const failed = (S.snap.connectors || []).filter(c => c.state === 'FAILED' || c.failedTasks > 0);
    if (!failed.length) { toast('No failed connectors or tasks', 'info'); return; }
    const ok = await confirmBox({ title: 'Restart all failed', message: `<p>Restart failed instances and tasks of ${failed.length} connector(s)?</p><div class="note">${failed.map(c => esc(c.name)).join('<br>')}</div>`, confirmLabel: 'Restart' });
    if (!ok) return;
    for (const c of failed) {
      try { await api('POST', '/api/connect/action', { name: c.name, action: 'restart-failed' }); } catch (e) { toast(c.name + ': ' + e.message, 'err'); }
    }
    toast('Restart requested for ' + failed.length + ' connector(s)', 'ok');
  }

  async function loggersModal() {
    const m = openModal({ title: 'Kafka Connect loggers', wide: true, body: loading() });
    let data;
    try { data = await api('GET', '/api/connect/loggers'); } catch (e) { $('.modal-b', m).innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
    const admin = can('ADMIN');
    const LEVELS = ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL', 'OFF'];
    const render = () => {
      const f = ($('#lg-q', m) && $('#lg-q', m).value.toLowerCase()) || '';
      const rows = Object.entries(data).filter(([k]) => !f || k.toLowerCase().includes(f)).sort((a, b) => a[0] === 'root' ? -1 : b[0] === 'root' ? 1 : a[0].localeCompare(b[0]));
      $('#lg-tbl', m).innerHTML = table(null, [
        { key: 'n', label: 'Logger', render: r => `<span class="mono">${esc(r[0])}</span>` },
        { key: 'l', label: 'Level', render: r => admin ? `<select data-logger="${esc(r[0])}">${LEVELS.map(l => `<option ${l === r[1].level ? 'selected' : ''}>${l}</option>`).join('')}</select>` : esc(r[1].level) },
        { key: 'm', label: 'Last modified', render: r => r[1].last_modified ? esc(dt(r[1].last_modified)) : '<span class="faint">–</span>' },
      ], rows, null, emptyBox('No loggers'), 'compact');
      $$('select[data-logger]', m).forEach(s => s.addEventListener('change', async () => {
        try { await api('POST', '/api/connect/loggers', { logger: s.dataset.logger, level: s.value }); toast(`${s.dataset.logger} set to ${s.value} on all workers`, 'ok'); data[s.dataset.logger].level = s.value; } catch (e) { toast(e.message, 'err'); }
      }));
    };
    $('.modal-b', m).innerHTML = `<div class="toolbar"><div class="search">${ic('search')}<input id="lg-q" placeholder="Filter loggers"></div>
      ${admin ? `<span class="spacer"></span><input id="lg-new" placeholder="com.example.package" spellcheck="false"><select id="lg-lvl">${LEVELS.map(l => `<option ${l === 'DEBUG' ? 'selected' : ''}>${l}</option>`).join('')}</select><button id="lg-set">Set level</button>` : ''}</div>
      <div class="note">Changes apply to all workers (cluster scope, Connect 3.7+) and reset when a worker restarts.</div>
      <div class="tbl-wrap" id="lg-tbl" style="max-height:55vh"></div>`;
    $('#lg-q', m).addEventListener('input', render);
    if (admin) $('#lg-set', m).addEventListener('click', async () => {
      const name = $('#lg-new', m).value.trim();
      if (!name) return;
      try {
        await api('POST', '/api/connect/loggers', { logger: name, level: $('#lg-lvl', m).value });
        data = await api('GET', '/api/connect/loggers'); render(); toast('Logger level updated', 'ok');
      } catch (e) { toast(e.message, 'err'); }
    });
    render();
  }

  // ── key/value config editor (connectors) ─────────────────────────────────
  function kvEditor(host, initial, opts) {
    const ro = !!opts.readOnly;
    const masked = new Set(opts.masked || []);
    host.innerHTML = `<div class="toolbar"><div class="seg"><button class="on" data-m="table">Table</button><button data-m="json">JSON</button></div>
        <div class="search">${ic('search')}<input class="kv-q" placeholder="Filter keys"></div><span class="spacer"></span>
        ${ro ? '' : `<button class="sm kv-add">${ic('plus')} Add property</button>`}</div>
      <div class="kv-table tbl-wrap"></div><textarea class="kv-json hidden" rows="22" spellcheck="false" ${ro ? 'readonly' : ''}></textarea>`;
    let mode = 'table';
    let rows = Object.entries(initial).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ k, v, orig: k }));
    let errors = {};
    const tbl = $('.kv-table', host), ta = $('.kv-json', host), qi = $('.kv-q', host);
    const drawTable = () => {
      const f = qi.value.toLowerCase();
      tbl.innerHTML = `<table class="tbl compact cfg-tbl"><thead><tr><th style="width:36%">Property</th><th>Value</th>${ro ? '' : '<th></th>'}</tr></thead><tbody>${rows.map((r, i) => {
        if (f && !r.k.toLowerCase().includes(f)) return '';
        const changed = !(r.orig in initial) || initial[r.orig] !== r.v || r.orig !== r.k;
        const err = errors[r.k];
        return `<tr data-i="${i}" class="${err ? 'err' : ''} ${changed ? 'changed' : ''}"><td><input class="ck" value="${esc(r.k)}" ${ro || r.k === 'connector.class' && opts.lockClass ? 'readonly' : ''} spellcheck="false" aria-label="Property name"></td>
          <td><input class="cv" value="${esc(r.v)}" ${ro ? 'readonly' : ''} spellcheck="false" ${masked.has(r.orig) && r.v === MASK ? 'title="Secret value hidden. Leave ******** to keep it, or type a new value."' : ''} aria-label="Value">${err ? `<div class="errmsg">${esc(err)}</div>` : ''}</td>
          ${ro ? '' : `<td style="width:36px"><button class="ghost icon sm kv-del" title="Remove" aria-label="Remove">${ic('x')}</button></td>`}</tr>`;
      }).join('')}</tbody></table>`;
      $$('tr[data-i]', tbl).forEach(tr => {
        const r = rows[+tr.dataset.i];
        $('.ck', tr).addEventListener('input', e => { r.k = e.target.value; });
        $('.cv', tr).addEventListener('input', e => { r.v = e.target.value; });
        const del = $('.kv-del', tr);
        if (del) del.addEventListener('click', () => { rows.splice(+tr.dataset.i, 1); drawTable(); });
      });
    };
    const toObj = () => {
      const o = {};
      for (const r of rows) {
        const k = r.k.trim();
        if (!k) continue;
        if (k in o) throw new Error('Duplicate property ' + k);
        o[k] = r.v;
      }
      return o;
    };
    const fromJson = () => {
      let o;
      try { o = JSON.parse(ta.value); } catch (e) { throw new Error('Invalid JSON: ' + e.message); }
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('Config must be a JSON object');
      rows = Object.entries(o).map(([k, v]) => {
        if (v !== null && typeof v === 'object') throw new Error('Value of ' + k + ' must be a string');
        const old = rows.find(r => r.k === k);
        return { k, v: v === null ? '' : String(v), orig: old ? old.orig : k };
      });
    };
    $$('.seg button', host).forEach(b => b.addEventListener('click', () => {
      if (b.dataset.m === mode) return;
      try {
        if (b.dataset.m === 'json') ta.value = JSON.stringify(toObj(), null, 2);
        else { fromJson(); }
      } catch (e) { toast(e.message, 'err'); return; }
      mode = b.dataset.m;
      $$('.seg button', host).forEach(x => x.classList.toggle('on', x === b));
      tbl.classList.toggle('hidden', mode === 'json'); ta.classList.toggle('hidden', mode !== 'json'); qi.parentElement.classList.toggle('hidden', mode === 'json');
      if (mode === 'table') drawTable();
    }));
    qi.addEventListener('input', drawTable);
    const add = $('.kv-add', host);
    if (add) add.addEventListener('click', () => { qi.value = ''; rows.push({ k: '', v: '', orig: '' }); drawTable(); const ins = $$('.ck', tbl); ins[ins.length - 1].focus(); });
    drawTable();
    return {
      get() { if (mode === 'json') fromJson(); return toObj(); },
      setErrors(e) { errors = e || {}; if (mode === 'table') drawTable(); },
      set(key, val) { const r = rows.find(x => x.k === key); if (r) r.v = val; else rows.unshift({ k: key, v: val, orig: '' }); if (mode === 'table') drawTable(); else ta.value = JSON.stringify(toObj(), null, 2); },
    };
  }
  function diffConfig(before, after) {
    const added = [], changed = [], removed = [];
    Object.keys(after).forEach(k => { if (!(k in before)) added.push(k); else if (before[k] !== after[k]) changed.push(k); });
    Object.keys(before).forEach(k => { if (!(k in after)) removed.push(k); });
    return { added, changed, removed, count: added.length + changed.length + removed.length };
  }
  function validationSummary(v) {
    const missing = (v.definitions || []).filter(d => d.required && !(d.name in (v._config || {})) && !d.default);
    if (!v.errorCount) return '<div class="note" style="border-color:var(--good)">' + ic('check') + ' Configuration is valid.</div>';
    return `<div class="note crit"><b>${v.errorCount} validation error(s).</b> ${Object.entries(v.errors).slice(0, 8).map(([k, e]) => `<div><span class="mono">${esc(k)}</span>: ${esc(e)}</div>`).join('')}${missing.length ? `<div style="margin-top:6px">Required: ${missing.map(d => `<span class="mono">${esc(d.name)}</span>`).join(', ')}</div>` : ''}</div>`;
  }

  async function connectorModal() {
    const m = openModal({ title: 'New connector', wide: true, body: loading('Loading connector plugins…'), buttons: [{ label: 'Cancel', close: true }] });
    let plugins;
    try { plugins = await api('GET', '/api/connect/plugins'); } catch (e) { $('.modal-b', m).innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
    plugins = (plugins || []).filter(p => !p.type || p.type === 'source' || p.type === 'sink').sort((a, b) => a.class.localeCompare(b.class));
    if (!plugins.length) { $('.modal-b', m).innerHTML = '<div class="note">No connector plugins are installed on the workers.</div>'; return; }
    closeModal();
    let ed;
    const nm = openModal({
      title: 'New connector', wide: true,
      body: `<div class="form-grid" style="grid-template-columns:2fr 1fr">
          <label class="field"><span>Connector plugin</span><select id="nc-cls">${plugins.map(p => `<option value="${esc(p.class)}">${esc(shortClass(p.class))} · ${esc(p.type || '')} ${esc(p.version || '')}</option>`).join('')}</select></label>
          <label class="field"><span>Name</span><input id="nc-name" placeholder="my-connector" spellcheck="false"></label></div>
        <div id="nc-ed"></div><div id="nc-val"></div>`,
      buttons: [{ label: 'Cancel', close: true }, {
        label: 'Validate', run: async mm => { await validate(mm); return false; },
      }, {
        label: 'Create connector', cls: 'primary', run: async mm => {
          const name = $('#nc-name', mm).value.trim();
          if (!name) throw new Error('Name is required');
          const config = ed.get();
          config['connector.class'] = $('#nc-cls', mm).value;
          await api('POST', '/api/connect/create', { name, config });
          toast('Connector ' + name + ' created', 'ok');
          setTimeout(() => openDrawer('connector', name), 1200);
        },
      }],
    });
    const validate = async mm => {
      const config = ed.get();
      const cls = $('#nc-cls', mm).value;
      const v = await api('POST', '/api/connect/validate', { class: cls, config });
      v._config = config;
      ed.setErrors(v.errors);
      $('#nc-val', mm).innerHTML = validationSummary(v);
      return v;
    };
    const build = () => {
      const p = plugins.find(x => x.class === $('#nc-cls', nm).value) || {};
      const init = { 'connector.class': p.class, 'tasks.max': '1' };
      if (p.type === 'sink') init.topics = '';
      ed = kvEditor($('#nc-ed', nm), init, { lockClass: true });
      $('#nc-val', nm).innerHTML = '<div class="note">Fill in the properties, then press <b>Validate</b> to check them against the plugin before creating.</div>';
    };
    $('#nc-cls', nm).addEventListener('change', build);
    build();
  }

  // ── Brokers ──────────────────────────────────────────────────────────────
  const Brokers = {
    mount(el) {
      el.innerHTML = `<div class="kpis" id="b-kpis"></div><div class="card"><div class="tbl-wrap" id="b-tbl"></div></div>`;
      this.update();
    },
    update() {
      const s = S.snap;
      if (!s) { $('#b-tbl').innerHTML = loading(); return; }
      const t = s.totals || {};
      const bs = s.brokers || [];
      const maxL = Math.max(1, ...bs.map(b => b.leaders));
      $('#b-kpis').innerHTML = `<div class="card kpi ${t.brokers < t.brokersExpected || !s.cluster.up ? 'alarm' : ''}"><div class="l">Brokers online</div><div class="v">${fmt(t.brokers)} / ${fmt(t.brokersExpected)}</div><div class="s">cluster ${esc(s.cluster.id || '–')}</div></div>
        <div class="card kpi"><div class="l">Controller</div><div class="v">${esc(s.cluster.controllerId ?? '–')}</div><div class="s">&nbsp;</div></div>
        <div class="card kpi"><div class="l">Partitions</div><div class="v">${fmt(t.partitions)}</div><div class="s">${fmt(t.underReplicated)} under-replicated</div></div>
        <div class="card kpi"><div class="l">Data on disk</div><div class="v">${bytes(t.bytes)}</div><div class="s">all replicas</div></div>`;
      const cols = [
        { key: 'id', label: 'ID', num: true, render: b => `<b>${b.id}</b>` },
        { key: 'host', label: 'Host', render: b => `<span class="name">${nm(b.host)}:${b.port}</span>${b.controller ? ' <span class="badge blue">controller</span>' : ''}` },
        { key: 'rack', label: 'Rack', render: b => esc(b.rack || '–') },
        { key: 'leaders', label: 'Leader partitions', num: true, render: b => `<span class="cell-rate"><span class="bar" style="width:90px"><i style="width:${(b.leaders / maxL * 100).toFixed(0)}%"></i></span><span style="min-width:40px">${fmt(b.leaders)}</span></span>` },
        { key: 'replicas', label: 'Replicas', num: true, render: b => fmt(b.replicas) },
        { key: 'bytes', label: 'Disk used', num: true, render: b => bytes(b.bytes) },
      ];
      put($('#b-tbl'), table('brokers', cols, sortRows(bs, 'brokers', cols), b => ({ act: 'open-broker', attrs: `data-id="${b.id}"` }), emptyBox('No brokers', s.cluster.up ? '' : 'Kafka is unreachable.')));
    },
  };

  // ── ACLs ─────────────────────────────────────────────────────────────────
  const ACL_OPS = ['ALL', 'READ', 'WRITE', 'CREATE', 'DELETE', 'ALTER', 'DESCRIBE', 'CLUSTER_ACTION', 'DESCRIBE_CONFIGS', 'ALTER_CONFIGS', 'IDEMPOTENT_WRITE'];
  const Acls = {
    mount(el) {
      el.innerHTML = `<div class="toolbar"><div class="search">${ic('search')}<input id="a-q" placeholder="Filter by principal or resource"></div><span class="spacer"></span>
        <button id="a-ref">${ic('refresh')} Refresh</button>${can('ADMIN') ? `<button class="primary" id="a-new">${ic('plus')} Add ACL</button>` : ''}</div>
        <div class="card"><div class="tbl-wrap" id="a-tbl">${loading()}</div></div>`;
      $('#a-q').value = S.f.aq;
      $('#a-q').addEventListener('input', () => { S.f.aq = $('#a-q').value; this.render(); });
      $('#a-ref').addEventListener('click', () => this.load());
      if ($('#a-new')) $('#a-new').addEventListener('click', () => this.add());
      this.load();
    },
    async load() {
      try { this.data = await api('GET', '/api/acls'); } catch (e) { $('#a-tbl').innerHTML = `<div class="empty"><b>Could not load ACLs</b>${esc(e.message)}</div>`; return; }
      this.render();
    },
    render() {
      const d = this.data;
      if (!d) return;
      if (!d.enabled) { $('#a-tbl').innerHTML = emptyBox('ACLs are not enabled', d.message); return; }
      const f = S.f.aq.toLowerCase();
      const rows = d.acls.filter(a => !f || (a.principal + ' ' + a.name + ' ' + a.resourceType).toLowerCase().includes(f));
      const admin = can('ADMIN');
      $('#a-tbl').innerHTML = table(null, [
        { key: 'principal', label: 'Principal', render: a => `<span class="name">${nm(a.principal)}</span>` },
        { key: 'resourceType', label: 'Resource', render: a => `<span class="badge">${esc(a.resourceType)}</span> ${esc(a.name)}` },
        { key: 'patternType', label: 'Pattern' },
        { key: 'operation', label: 'Operation' },
        { key: 'permission', label: 'Permission', render: a => `<span class="badge ${a.permission === 'ALLOW' ? 'green' : 'red'}">${esc(a.permission)}</span>` },
        { key: 'host', label: 'Host' },
        admin && { key: '', label: '', cls: 'acts', render: (a) => `<button class="ghost icon sm" data-act="acl-del" data-i="${d.acls.indexOf(a)}" aria-label="Delete ACL">${ic('trash')}</button>` },
      ].filter(Boolean), rows, null, emptyBox('No ACLs', f ? 'Nothing matches the filter.' : 'The authorizer has no ACL bindings.'));
    },
    add() {
      openModal({
        title: 'Add ACL',
        body: `<div class="form-grid">
          <label class="field"><span>Principal</span><input id="ac-p" placeholder="User:alice"></label>
          <label class="field"><span>Host</span><input id="ac-h" value="*"></label>
          <label class="field"><span>Resource type</span><select id="ac-rt"><option>TOPIC</option><option>GROUP</option><option>CLUSTER</option><option>TRANSACTIONAL_ID</option><option>DELEGATION_TOKEN</option></select></label>
          <label class="field"><span>Resource name</span><input id="ac-n" placeholder="orders or * or kafka-cluster"></label>
          <label class="field"><span>Pattern</span><select id="ac-pt"><option>LITERAL</option><option>PREFIXED</option></select></label>
          <label class="field"><span>Operation</span><select id="ac-op">${ACL_OPS.map(o => `<option>${o}</option>`).join('')}</select></label>
          <label class="field"><span>Permission</span><select id="ac-pm"><option>ALLOW</option><option>DENY</option></select></label></div>`,
        buttons: [{ label: 'Cancel', close: true }, {
          label: 'Add ACL', cls: 'primary', run: async m => {
            await api('POST', '/api/acls/create', { principal: $('#ac-p', m).value, host: $('#ac-h', m).value, resourceType: $('#ac-rt', m).value, name: $('#ac-n', m).value, patternType: $('#ac-pt', m).value, operation: $('#ac-op', m).value, permission: $('#ac-pm', m).value });
            toast('ACL added', 'ok'); this.load();
          },
        }],
      });
    },
  };
  A['acl-del'] = async el => {
    const a = Acls.data.acls[+el.dataset.i];
    const ok = await confirmBox({ title: 'Delete ACL', message: `<p>Remove <b>${esc(a.permission)} ${esc(a.operation)}</b> on ${esc(a.resourceType)} <b>${esc(a.name)}</b> (${esc(a.patternType)}) for <b>${esc(a.principal)}</b> from ${esc(a.host)}?</p>`, confirmLabel: 'Delete', danger: true });
    if (!ok) return;
    await api('POST', '/api/acls/delete', a);
    toast('ACL deleted', 'ok'); Acls.load();
  };

  // ── Alerts ───────────────────────────────────────────────────────────────
  const Alerts = {
    mount(el) {
      el.innerHTML = `<div class="card"><div class="card-h"><h3>Active alerts</h3><span class="sub" id="al-sub"></span></div><div class="card-b flush tbl-wrap" id="al-act"></div></div>
        <div class="card"><div class="card-h"><h3>Recent alert events</h3></div><div class="card-b flush tbl-wrap" id="al-ev" style="max-height:480px"></div></div>
        <div class="card"><div class="card-h"><h3>Alert rules</h3></div><div class="card-b" id="al-rules"></div></div>`;
      this.update();
    },
    update() {
      const s = S.snap;
      if (!s) return;
      const al = s.alerts || {};
      const op = can('OPERATOR');
      $('#al-sub').textContent = `fires after ${al.forPolls} consecutive polls · webhook ${al.webhook ? 'configured' : 'not configured'}`;
      $('#al-act').innerHTML = table(null, [
        { key: 'severity', label: 'Severity', render: a => `<span class="chip ${a.severity === 'critical' ? 'crit' : 'warn'}">${esc(a.severity)}</span>` },
        { key: 'category', label: 'Category' },
        { key: 'message', label: 'Message', render: a => esc(a.message) + (a.silencedUntil ? ` <span class="badge">silenced until ${esc(dt(a.silencedUntil).slice(11, 16))}</span>` : '') },
        { key: 'since', label: 'Since', num: true, render: a => `<span title="${esc(dt(a.since))}">${esc(dur(Date.now() - S.skew - a.since))}</span>` },
        op && { key: '', label: '', cls: 'acts', render: a => a.silencedUntil ? `<button class="sm" data-act="al-sil" data-id="${esc(a.id)}" data-min="0">Unsilence</button>` : `<button class="sm" data-act="al-sil" data-id="${esc(a.id)}" data-min="60">Silence 1h</button><button class="sm" data-act="al-sil" data-id="${esc(a.id)}" data-min="1440">24h</button>` },
      ].filter(Boolean), al.active || [], null, emptyBox('All clear', 'No alert is firing right now.'));
      $('#al-ev').innerHTML = table(null, [
        { key: 'time', label: 'Time', render: e => `<span class="nowrap">${esc(dt(e.time))}</span>` },
        { key: 'status', label: 'Status', render: e => `<span class="chip ${e.status === 'RESOLVED' ? 'ok' : e.severity === 'critical' ? 'crit' : 'warn'}">${esc(e.status)}</span>` },
        { key: 'message', label: 'Message', render: e => esc(e.message) },
        { key: 'durationMs', label: 'Duration', num: true, render: e => e.durationMs ? esc(dur(e.durationMs)) : '' },
      ], al.events || [], null, emptyBox('No events yet', 'Alerts that fire or resolve appear here.'), 'compact');
      $('#al-rules').innerHTML = `<table class="tbl compact"><thead><tr><th>Rule</th><th>Severity</th><th>Condition</th></tr></thead><tbody>
        <tr><td>Kafka unreachable</td><td><span class="chip crit">critical</span></td><td>The admin client cannot describe the cluster</td></tr>
        <tr><td>Broker missing</td><td><span class="chip crit">critical</span></td><td>Fewer brokers online than the highest count seen since start</td></tr>
        <tr><td>Offline partitions</td><td><span class="chip crit">critical</span></td><td>A partition has no leader</td></tr>
        <tr><td>Under-replicated</td><td><span class="chip warn">warning</span></td><td>ISR is smaller than the replica set</td></tr>
        <tr><td>Connector / task failed</td><td><span class="chip crit">critical</span></td><td>Connector or task state is FAILED</td></tr>
        <tr><td>Connect worker down</td><td><span class="chip warn">warning</span></td><td>A configured Connect URL does not answer</td></tr>
        <tr><td>Consumer lag</td><td><span class="chip warn">warning</span></td><td>Group lag above ${fmt(al.lagThreshold)} (alerts.lag.threshold, per group: alerts.lag.group.&lt;id&gt;)</td></tr>
        <tr><td>Consumer stalled</td><td><span class="chip warn">warning</span></td><td>Lag &gt; 0, members connected, no committed progress for 5 minutes</td></tr></tbody></table>`;
    },
  };
  A['al-sil'] = async el => {
    await api('POST', '/api/alerts/silence', { id: el.dataset.id, minutes: +el.dataset.min });
    toast(+el.dataset.min ? 'Alert silenced (webhook muted)' : 'Alert unsilenced', 'ok');
  };

  // ── Audit log ────────────────────────────────────────────────────────────
  const Audit = {
    mount(el) {
      el.innerHTML = `<div class="toolbar"><div class="search">${ic('search')}<input id="au-q" placeholder="Search user, target or message"></div>
        <select id="au-a"><option value="">All actions</option></select><select id="au-r"><option value="">All results</option><option value="ok">Succeeded</option><option value="fail">Failed</option></select>
        <span class="spacer"></span><button id="au-ref">${ic('refresh')} Refresh</button><button id="au-csv">${ic('download')} Export CSV</button></div>
        <div class="card"><div class="tbl-wrap" id="au-tbl">${loading()}</div></div>`;
      $('#au-q').value = S.f.auq; $('#au-r').value = S.f.aur;
      $('#au-q').addEventListener('input', () => { S.f.auq = $('#au-q').value; this.render(); });
      $('#au-a').addEventListener('change', () => { S.f.aua = $('#au-a').value; this.render(); });
      $('#au-r').addEventListener('change', () => { S.f.aur = $('#au-r').value; this.render(); });
      $('#au-ref').addEventListener('click', () => this.load());
      $('#au-csv').addEventListener('click', () => this.csv());
      this.load();
    },
    async load() {
      try { this.data = await api('GET', '/api/audit?limit=2000'); } catch (e) { $('#au-tbl').innerHTML = `<div class="empty"><b>Could not load the audit log</b>${esc(e.message)}</div>`; return; }
      const actions = [...new Set(this.data.map(e => e.action))].sort();
      $('#au-a').innerHTML = '<option value="">All actions</option>' + actions.map(a => `<option ${a === S.f.aua ? 'selected' : ''}>${esc(a)}</option>`).join('');
      this.render();
    },
    rows() {
      const q = S.f.auq.toLowerCase();
      return (this.data || []).filter(e => (!S.f.aua || e.action === S.f.aua) && (!S.f.aur || (S.f.aur === 'ok') === !!e.ok)
        && (!q || [e.user, e.target, e.message, e.ip, e.action].some(x => String(x || '').toLowerCase().includes(q))));
    },
    render() {
      const rows = this.rows();
      $('#au-tbl').innerHTML = table(null, [
        { key: 'time', label: 'Time', render: e => `<span class="nowrap">${esc(dt(Date.parse(e.time)))}</span>` },
        { key: 'user', label: 'User', render: e => `<b>${esc(e.user)}</b> <span class="faint">${esc(e.role)}</span>` },
        { key: 'ip', label: 'IP', render: e => `<span class="mono">${esc(e.ip)}</span>` },
        { key: 'action', label: 'Action', render: e => `<span class="badge">${esc(e.action)}</span>` },
        { key: 'target', label: 'Target', render: e => `<span class="name">${nm(e.target)}</span>` },
        { key: 'ok', label: 'Result', render: e => e.ok ? '<span class="chip ok">ok</span>' : `<span class="chip crit" title="${esc(e.message)}">failed</span>` },
        { key: 'detail', label: 'Details', render: e => `<span class="mono faint" title="${esc(e.message || '')}">${esc(trunc(e.detail ? JSON.stringify(e.detail) : (e.message || ''), 120))}</span>` },
      ], rows, null, emptyBox('No audit entries', 'Every change made through the monitor is recorded here.'), 'compact');
    },
    csv() {
      const cell = v => '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
      const lines = [['time', 'user', 'role', 'ip', 'action', 'target', 'ok', 'message', 'detail'].join(',')]
        .concat(this.rows().map(e => [e.time, e.user, e.role, e.ip, e.action, e.target, e.ok, e.message, e.detail ? JSON.stringify(e.detail) : ''].map(cell).join(',')));
      download('kafka-monitor-audit.csv', lines.join('\r\n'), 'text/csv');
    },
  };

  // ── Logs ─────────────────────────────────────────────────────────────────
  const LOG_MAX_LIVE = 3000;
  const LOG_LEVELS = ['ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE', 'OTHER'];
  const LOG_RANGES = [
    { id: '15m', label: 'Last 15 minutes', ms: 15 * 60e3 },
    { id: '1h', label: 'Last 1 hour', ms: 3600e3 },
    { id: '6h', label: 'Last 6 hours', ms: 6 * 3600e3 },
    { id: '24h', label: 'Last 24 hours', ms: 864e5 },
    { id: '7d', label: 'Last 7 days', ms: 7 * 864e5 },
    { id: 'all', label: 'All (newest data first)', ms: 0 },
  ];
  const lvClass = l => ({ ERROR: 'err', WARN: 'warn', INFO: 'info', DEBUG: 'dbg', TRACE: 'dbg' })[l] || 'none';
  const eqi = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
  function markQ(text, q) {
    const s = String(text || '');
    if (!q) return esc(s);
    const lo = s.toLowerCase(), ql = q.toLowerCase();
    let out = '', i = 0, j;
    while ((j = lo.indexOf(ql, i)) >= 0) { out += esc(s.slice(i, j)) + '<mark>' + esc(s.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
    return out + esc(s.slice(i));
  }
  const LOG_GROUPS = ['Connector logs (Kafka Connect)', 'Broker logs', 'Other logs'];
  const LOG_ALL = ['All Connect workers', 'All brokers'];
  const LOG_KINDS = { 'controller.log': 'controller', 'state-change.log': 'state changes', 'log-cleaner.log': 'log cleaner', 'kafka-request.log': 'requests', 'kafka-authorizer.log': 'authorizer' };
  function logMeta(src) {
    const parts = String(src.name).split('/');
    const file = parts[parts.length - 1];
    const folder = parts.length > 1 ? parts[parts.length - 2] : '';
    const num = (folder.match(/(\d+)$/) || [])[1] || '';
    const gc = /gc/i.test(file);
    if (/^connect/i.test(folder) || /^connect/i.test(file)) {
      if (file === 'connect.log' || (!folder && !gc)) return { group: 0, rank: 0, label: folder ? `Connect worker ${num || folder}` : src.name };
      return { group: 2, rank: 2, label: `Connect worker ${num || folder} · ${gc ? 'GC' : file}` };
    }
    if (/^(broker|server|kafka)/i.test(folder)) {
      if (file === 'server.log') return { group: 1, rank: 0, label: `Broker ${num || folder}` };
      return { group: 2, rank: 1, label: `Broker ${num || folder} · ${gc ? 'GC' : LOG_KINDS[file] || file}` };
    }
    if (/^monitor/i.test(file)) return { group: 2, rank: 0, label: 'Kafka Monitor' };
    return { group: 2, rank: 3, label: src.name };
  }
  const srcLabel = name => logMeta({ name }).label;
  const srcShort = name => srcLabel(name).replace(/^Connect worker /, 'Worker ');
  const pad2 = n => String(n).padStart(2, '0');
  function logClock(ms, off, withDate, withSec) {
    const d = new Date(ms + off);
    const t = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}${withSec ? ':' + pad2(d.getUTCSeconds()) : ''}`;
    return withDate ? `${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${t}` : t;
  }
  function tsShort(ts, withDate) {
    const m = String(ts || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](.*)$/);
    if (!m) return ts || '';
    return withDate ? `${m[2]}-${m[3]} ${m[4]}` : m[4];
  }
  function stepLabel(ms) {
    const s = ms / 1000;
    if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
    if (s < 3600) return `${s / 60} minute${s === 60 ? '' : 's'}`;
    if (s < 86400) return `${s / 3600} hour${s === 3600 ? '' : 's'}`;
    return `${s / 86400} day${s === 86400 ? '' : 's'}`;
  }
  function parseLogQuery(text, st) {
    const free = [];
    const re = /(\w+):("([^"]*)"|\S+)|"([^"]*)"|(\S+)/g;
    let m;
    while ((m = re.exec(text))) {
      if (m[1]) {
        const key = m[1].toLowerCase(), val = m[3] !== undefined ? m[3] : m[2];
        if (key === 'level' || key === 'levels') {
          val.split(',').forEach(v => { const k = v.trim().toUpperCase().replace(/^WARNING$/, 'WARN'); if (LOG_LEVELS.includes(k)) st.levels.add(k); });
          continue;
        }
        if (key === 'connector' || key === 'conn') { st.connector = val; continue; }
        if (key === 'logger' || key === 'class') { st.logger = val; continue; }
        free.push(m[0]);
      } else free.push(m[4] !== undefined ? m[4] : m[5]);
    }
    st.q = free.join(' ').trim();
  }
  const Logs = {
    mount(el) {
      const hp = new URLSearchParams(location.hash.split('?')[1] || '');
      const st = this.st = {
        sources: [], sorted: [], sel: hp.get('src') || S.f.lgs || '', range: hp.get('range') || S.f.lgrg || '1h', zoom: null,
        levels: new Set((hp.get('levels') || '').split(',').filter(l => LOG_LEVELS.includes(l))),
        connector: hp.get('connector') || '', q: hp.get('q') || '', logger: S.f.lgg || '', pattern: '',
        hideRest: S.f.lgr !== false, wrap: !!S.f.lgw, limit: S.f.lgn || '1000',
        data: null, items: [], seq: 0, exp: new Set(), ctx: new Map(), es: null, live: false, received: 0, pending: 0, req: 0,
        multi: false, withDate: false, drag: null,
      };
      el.innerHTML = `<div class="toolbar lx-top" id="lg-bar">
          <select id="lg-src" aria-label="Logs to search" title="Logs to search"></select>
          <select id="lg-range" aria-label="Time range">${LOG_RANGES.map(r => `<option value="${r.id}">${esc(r.label)}</option>`).join('')}</select>
          <div class="search lx-q">${ic('search')}<input id="lg-q" aria-label="Search the logs" placeholder='Search text, or level:error connector:cdc-oracleatp "ORA-"' spellcheck="false"></div>
          <button id="lg-run" class="primary">Search</button>
          <div class="log-actions">
            <button id="lg-live">${ic('play')} Live</button>
            <button id="lg-dl" class="ghost icon" title="Download the entries shown" aria-label="Download the entries shown">${ic('download')}</button>
          </div>
        </div>
        <div class="lx-chips" id="lg-chips"></div>
        <div class="lx-body" id="lg-body">
          <aside class="card lx-fac" id="lg-fac" aria-label="Filters"></aside>
          <section class="card lx-main">
            <div class="lx-hist" id="lg-hist" hidden></div>
            <div class="log-info" id="lg-info"></div>
            <div class="lx-list-wrap"><div class="log-list" id="lg-list">${loading()}</div>
              <button class="lx-new primary sm" id="lg-new" hidden></button></div>
          </section>
        </div>`;
      const q = $('#lg-q', el), list = $('#lg-list', el), fac = $('#lg-fac', el);
      q.value = st.q;
      $('#lg-range', el).value = st.range;
      $('#lg-src', el).addEventListener('change', e => { st.sel = S.f.lgs = e.target.value; this.refresh(); });
      $('#lg-range', el).addEventListener('change', e => { st.range = S.f.lgrg = e.target.value; st.zoom = null; this.refresh(); });
      q.addEventListener('keydown', e => { if (e.key === 'Enter') this.runQuery(); });
      $('#lg-run', el).addEventListener('click', () => this.runQuery());
      $('#lg-live', el).addEventListener('click', () => { if (st.live) { this.stopLive(); this.info(`Live tail stopped · ${fmt(st.items.length)} entries shown`); } else this.startLive(); });
      $('#lg-dl', el).addEventListener('click', () => this.download());
      $('#lg-chips', el).addEventListener('click', e => { const b = e.target.closest('[data-chip]'); if (b) this.dropChip(b.dataset.chip); });
      fac.addEventListener('change', e => { if (e.target.dataset.lgf) this.facetChange(e.target); });
      fac.addEventListener('click', e => { const b = e.target.closest('button[data-lgf]'); if (b) this.facetClick(b); });
      list.addEventListener('click', e => this.listClick(e));
      list.addEventListener('scroll', () => { if (this.atBottom()) this.clearPending(); });
      $('#lg-new', el).addEventListener('click', () => { list.scrollTop = list.scrollHeight; this.clearPending(); });
      this.loadSources();
    },
    destroy() { this.stopLive(); if (this.st) this.st.req++; },
    update() {},
    info(html) { const i = $('#lg-info'); if (i) i.innerHTML = html; },
    runQuery() {
      const q = $('#lg-q');
      parseLogQuery(q.value, this.st);
      q.value = this.st.q;
      this.refresh();
    },
    refresh() {
      if (this.st.live) { this.stopLive(); this.startLive(); } else this.load();
    },
    async loadSources() {
      const st = this.st;
      try { st.sources = await api('GET', '/api/logs/sources'); } catch (e) { $('#lg-list').innerHTML = `<div class="empty"><b>Could not list log files</b>${esc(e.message)}</div>`; return; }
      if (S.page !== 'logs' || this.st !== st) return;
      if (!st.sources.length) {
        ['#lg-bar', '#lg-chips', '#lg-fac'].forEach(s => { $(s).hidden = true; });
        $('#lg-body').classList.add('lx-empty');
        $('#lg-list').innerHTML = `<div class="empty log-setup"><b>No log files found</b>The monitor looks for a <code>logs</code> folder next to its own folder (for example <code>/u01/kafka/kafka-setup/logs</code> when it runs in <code>/u01/kafka/kafka-setup/monitor</code>), or inside it. To use another folder or specific files, add them to <code>kafka-monitor.properties</code> and restart the monitor:
          <pre class="code">${esc('# every *.log file in these folders (and one sub-folder level)\nlogs.dirs=/u01/kafka/kafka-setup/logs\n\n# or one entry per file\nlogs.file.connect-8083=/u01/kafka/kafka-setup/logs/connect1/connect.log')}</pre>
          The monitor reads the files itself, so it must run on the same server as Kafka Connect.</div>`;
        return;
      }
      st.sorted = st.sources.map(s => ({ s, m: logMeta(s) }))
        .filter(x => x.m.group < 2 || x.s.name === st.sel || (x.s.size > 0 && !/gc/i.test(x.s.name.split('/').pop())))
        .sort((a, b) => a.m.group - b.m.group || a.m.rank - b.m.rank || a.m.label.localeCompare(b.m.label, undefined, { numeric: true }));
      const valid = v => (/^g:[01]$/.test(v) && st.sorted.some(x => x.m.group === +v.slice(2))) || st.sorted.some(x => x.s.name === v);
      if (!valid(st.sel)) {
        const conn = st.sorted.filter(x => x.m.group === 0);
        st.sel = conn.length > 1 ? 'g:0' : conn.length ? conn[0].s.name : st.sorted[0].s.name;
      }
      this.fillSources();
      this.refresh();
    },
    fillSources() {
      const st = this.st;
      $('#lg-src').innerHTML = LOG_GROUPS.map((g, i) => {
        const opts = st.sorted.filter(x => x.m.group === i);
        if (!opts.length) return '';
        const all = i < 2 && opts.length > 1 ? `<option value="g:${i}">${esc(LOG_ALL[i])}</option>` : '';
        return `<optgroup label="${esc(g)}">${all}${opts.map(x => `<option value="${esc(x.s.name)}" title="${esc(x.s.path)}">${esc(x.m.label)}${x.s.exists ? '' : ' (missing)'}</option>`).join('')}</optgroup>`;
      }).join('');
      $('#lg-src').value = st.sel;
    },
    selNames() {
      const st = this.st;
      if (/^g:\d$/.test(st.sel)) return st.sorted.filter(x => x.m.group === +st.sel.slice(2) && x.s.exists).map(x => x.s.name);
      return st.sel ? [st.sel] : [];
    },
    params() {
      const st = this.st;
      return { sources: this.selNames().join(','), levels: [...st.levels].join(','), connector: st.connector, q: st.q, logger: st.logger, pattern: st.pattern, hideRest: st.hideRest ? 1 : '' };
    },
    async load() {
      const st = this.st, names = this.selNames();
      if (!names.length) return;
      const my = ++st.req;
      const rng = LOG_RANGES.find(r => r.id === st.range) || LOG_RANGES[1];
      const since = st.zoom ? st.zoom.since : rng.ms ? Date.now() - rng.ms : '';
      const until = st.zoom ? st.zoom.until : '';
      st.multi = names.length > 1;
      st.withDate = st.range === '7d' || st.range === 'all';
      this.renderChips();
      $('#lg-list').innerHTML = loading('Searching the logs…');
      this.info('');
      try {
        const r = await api('GET', '/api/logs?' + qs({ ...this.params(), since, until, limit: st.limit }));
        if (my !== st.req || this.st !== st || S.page !== 'logs') return;
        st.data = r;
        st.exp.clear();
        st.ctx.clear();
        st.items = r.entries.map(e => ({ ...e, _id: ++st.seq }));
        this.renderFacets();
        this.renderHist();
        this.render(true);
        this.renderInfo();
      } catch (e) {
        if (my === st.req && this.st === st) $('#lg-list').innerHTML = `<div class="empty"><b>Could not search the logs</b>${esc(e.message)}</div>`;
      }
      this.sync();
    },
    renderInfo() {
      const st = this.st, r = st.data;
      if (!r) return;
      const rng = st.zoom ? 'selected time' : (LOG_RANGES.find(x => x.id === st.range) || LOG_RANGES[1]).label.toLowerCase();
      const shown = st.items.length, total = r.matched;
      let t = shown < total ? `Showing the newest <b>${fmt(shown)}</b> of <b>${fmt(total)}</b> matching entries` : `<b>${fmt(total)}</b> matching entr${total === 1 ? 'y' : 'ies'}`;
      t += ` · ${esc(rng)} · read ${esc(bytes(r.scanned))} from ${fmt(r.sources.length)} log${r.sources.length === 1 ? '' : 's'}`;
      if (r.capped) t += ' · <span style="color:var(--warn-ink)" title="Raise logs.max.scan.mb in kafka-monitor.properties to read further back">stopped at the read limit, so older entries are not included</span>';
      this.info(t);
    },
    renderChips() {
      const st = this.st, c = [];
      const off = st.data ? st.data.zoneOffsetMs : -new Date().getTimezoneOffset() * 60000;
      if (st.levels.size) c.push(['levels', 'level: ' + [...st.levels].map(l => l === 'OTHER' ? 'no level' : l).join(', ')]);
      if (st.connector) c.push(['connector', 'connector: ' + st.connector]);
      if (st.logger) c.push(['logger', st.logger === 'com.splashbi' ? 'SplashBI classes only' : 'logger: ' + st.logger]);
      if (st.pattern) c.push(['pattern', 'problem: ' + trunc(st.pattern, 60)]);
      if (st.q) c.push(['q', `text: "${trunc(st.q, 40)}"`]);
      if (st.zoom) {
        const long = st.zoom.until - st.zoom.since > 864e5;
        c.push(['zoom', `time: ${logClock(st.zoom.since, off, long, true)} – ${logClock(st.zoom.until, off, long, true)}`]);
      }
      $('#lg-chips').innerHTML = c.map(([k, t]) => `<button class="lx-chip" data-chip="${k}" title="Remove this filter">${esc(t)} <span aria-hidden="true">×</span></button>`).join('')
        + (c.length > 1 ? '<button class="ghost sm" data-chip="all">Clear all</button>' : '');
    },
    dropChip(k) {
      const st = this.st;
      if (k === 'levels' || k === 'all') st.levels.clear();
      if (k === 'connector' || k === 'all') st.connector = '';
      if (k === 'logger' || k === 'all') { st.logger = ''; S.f.lgg = ''; }
      if (k === 'pattern' || k === 'all') st.pattern = '';
      if (k === 'q' || k === 'all') { st.q = ''; $('#lg-q').value = ''; }
      if (k === 'zoom' || k === 'all') st.zoom = null;
      this.refresh();
    },
    renderFacets() {
      const st = this.st, d = st.data || { facets: { levels: {}, connectors: {}, sources: {} }, patterns: [] };
      const f = d.facets;
      const lv = LOG_LEVELS.filter(l => f.levels[l] || st.levels.has(l));
      const conns = Object.entries(f.connectors || {});
      if (st.connector && !conns.some(([k]) => eqi(k, st.connector))) conns.unshift([st.connector, 0]);
      const srcs = Object.entries(f.sources || {});
      const pats = d.patterns || [];
      let h = `<div class="fx"><div class="fx-h">Level</div>${lv.length ? lv.map(l => `<label class="fx-row"><input type="checkbox" data-lgf="level" value="${l}"${st.levels.has(l) ? ' checked' : ''}><span class="fx-lv lv-${lvClass(l)}">${l === 'OTHER' ? 'No level' : l}</span><span class="fx-n">${fmt(f.levels[l] || 0)}</span></label>`).join('') : '<div class="fx-none">No entries</div>'}</div>`;
      if (conns.length) h += `<div class="fx"><div class="fx-h">Connector</div>${conns.slice(0, 12).map(([k, n]) => `<button class="fx-row${eqi(k, st.connector) ? ' on' : ''}" data-lgf="connector" data-v="${esc(k)}" title="${esc(k)}"><span class="fx-t">${esc(k)}</span><span class="fx-n">${fmt(n)}</span></button>`).join('')}</div>`;
      if (st.multi && srcs.length) h += `<div class="fx"><div class="fx-h">Log file</div>${srcs.map(([k, n]) => `<button class="fx-row" data-lgf="source" data-v="${esc(k)}" title="Search only ${esc(srcLabel(k))}"><span class="fx-t">${esc(srcLabel(k))}</span><span class="fx-n">${fmt(n)}</span></button>`).join('')}</div>`;
      if (pats.length || st.pattern) h += `<div class="fx"><div class="fx-h" title="Warnings and errors that repeat. Numbers and quoted values are shown as *.">Repeating problems</div>${pats.map(p => `<button class="fx-row${p.p === st.pattern ? ' on' : ''}" data-lgf="pattern" data-v="${esc(p.p)}" title="${esc(p.p)}"><span class="fx-t"><i class="fx-dot lv-${lvClass(p.level)}"></i>${esc(p.p)}</span><span class="fx-n">${fmt(p.n)}</span></button>`).join('')}</div>`;
      h += `<div class="fx"><div class="fx-h">Options</div>
        <label class="fx-row" title="Hide the access lines Kafka Connect writes for every REST call (GET /connectors…), including the monitor's own polling"><input type="checkbox" data-lgf="hideRest"${st.hideRest ? ' checked' : ''}><span class="fx-t">Hide REST calls</span></label>
        <label class="fx-row" title="Only lines written by com.splashbi classes, for example the Oracle ATP connector"><input type="checkbox" data-lgf="sbi"${st.logger === 'com.splashbi' ? ' checked' : ''}><span class="fx-t">SplashBI classes only</span></label>
        <label class="fx-row"><input type="checkbox" data-lgf="wrap"${st.wrap ? ' checked' : ''}><span class="fx-t">Wrap long lines</span></label>
        <label class="fx-row fx-sel"><span class="fx-t">Show up to</span><select data-lgf="limit" aria-label="Entries to show">${[200, 500, 1000, 2000, 5000].map(n => `<option value="${n}"${String(n) === String(st.limit) ? ' selected' : ''}>${fmt(n)}</option>`).join('')}</select></label></div>`;
      $('#lg-fac').innerHTML = h;
    },
    facetChange(t) {
      const st = this.st;
      switch (t.dataset.lgf) {
        case 'level': if (t.checked) st.levels.add(t.value); else st.levels.delete(t.value); break;
        case 'hideRest': st.hideRest = S.f.lgr = t.checked; break;
        case 'sbi': st.logger = S.f.lgg = t.checked ? 'com.splashbi' : ''; break;
        case 'wrap': st.wrap = S.f.lgw = t.checked; $('#lg-list').classList.toggle('wrap', st.wrap); return;
        case 'limit': st.limit = S.f.lgn = t.value; if (st.live) return; break;
        default: return;
      }
      this.refresh();
    },
    facetClick(b) {
      const st = this.st, v = b.dataset.v;
      if (b.dataset.lgf === 'connector') st.connector = eqi(st.connector, v) ? '' : v;
      else if (b.dataset.lgf === 'pattern') st.pattern = st.pattern === v ? '' : v;
      else if (b.dataset.lgf === 'source') { st.sel = S.f.lgs = v; $('#lg-src').value = v; }
      this.refresh();
    },
    renderHist() {
      const box = $('#lg-hist'), st = this.st, r = st.data;
      if (!box) return;
      const b = (r && r.buckets) || [];
      if (!b.length || st.live) { box.hidden = true; box.innerHTML = ''; return; }
      box.hidden = false;
      const off = r.zoneOffsetMs || 0, step = r.bucketMs;
      let te = 0, tw = 0, to = 0;
      b.forEach(x => { te += x[1]; tw += x[2]; to += x[3]; });
      box.innerHTML = `<div class="lx-legend"><span><i class="sw hb-e"></i>Errors <b>${fmt(te)}</b></span><span><i class="sw hb-w"></i>Warnings <b>${fmt(tw)}</b></span><span><i class="sw hb-o"></i>Other <b>${fmt(to)}</b></span>`
        + `<span class="faint">Each bar is ${esc(stepLabel(step))} · drag across bars to zoom in</span></div><div class="lx-plot"><svg role="img" aria-label="Log entries over time, errors in red and warnings in amber"></svg><div class="tt hidden"></div></div>`;
      const plot = $('.lx-plot', box), svg = $('svg', plot), tt = $('.tt', plot);
      const W = Math.max(300, plot.clientWidth || 800), H = 64, AX = 18, n = b.length, bw = W / n, gap = bw >= 4 ? 1.5 : 0;
      const max = Math.max(1, ...b.map(x => x[1] + x[2] + x[3]));
      const long = b[n - 1][0] - b[0][0] >= 864e5;
      let g = `<rect class="hb-bg" x="0" y="0" width="${W}" height="${H}"/>`;
      b.forEach((x, i) => {
        let y = H;
        const X = (i * bw + gap / 2).toFixed(1), w = Math.max(1, bw - gap).toFixed(1);
        [[x[1], 'e'], [x[2], 'w'], [x[3], 'o']].forEach(([v, k]) => {
          if (!v) return;
          const h = Math.max(1.5, v / max * (H - 4));
          y -= h;
          g += `<rect class="hb-${k}" x="${X}" y="${y.toFixed(1)}" width="${w}" height="${h.toFixed(1)}" rx="${bw > 6 ? 1.5 : 0}"/>`;
        });
      });
      g += `<line class="hb-axis" x1="0" x2="${W}" y1="${H + 0.5}" y2="${H + 0.5}"/>`;
      const ticks = Math.min(6, Math.max(2, Math.floor(W / 130)));
      for (let k = 0; k <= ticks; k++) {
        const i = Math.round(k * (n - 1) / ticks);
        g += `<text class="hb-tick" x="${(i * bw + bw / 2).toFixed(1)}" y="${H + 14}" text-anchor="${k === 0 ? 'start' : k === ticks ? 'end' : 'middle'}">${esc(logClock(b[i][0], off, long, step < 60000))}</text>`;
      }
      g += `<rect class="hb-sel" x="0" y="0" width="0" height="${H}"/>`;
      svg.setAttribute('viewBox', `0 0 ${W} ${H + AX}`);
      svg.setAttribute('height', H + AX);
      svg.innerHTML = g;
      const sel = $('.hb-sel', svg);
      const idx = e => { const rc = svg.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.floor((e.clientX - rc.left) * (W / rc.width) / bw))); };
      const paintSel = (a, z) => { const lo = Math.min(a, z), hi = Math.max(a, z); sel.setAttribute('x', lo * bw); sel.setAttribute('width', (hi - lo + 1) * bw); };
      svg.addEventListener('mousedown', e => { e.preventDefault(); st.drag = idx(e); paintSel(st.drag, st.drag); });
      svg.addEventListener('mousemove', e => {
        const i = idx(e), x = b[i], rc = svg.getBoundingClientRect();
        if (st.drag !== null) paintSel(st.drag, i);
        tt.innerHTML = `<b>${esc(logClock(x[0], off, long, step < 60000))} – ${esc(logClock(x[0] + step, off, long, step < 60000))}</b>`
          + `<span style="color:var(--crit-ink)">${fmt(x[1])} error${x[1] === 1 ? '' : 's'}</span> · <span style="color:var(--warn-ink)">${fmt(x[2])} warning${x[2] === 1 ? '' : 's'}</span> · ${fmt(x[3])} other`;
        tt.classList.remove('hidden');
        const cx = (i + 0.5) * bw * (rc.width / W);
        tt.style.left = Math.min(rc.width - 120, Math.max(120, cx)) + 'px';
        tt.style.top = '0px';
      });
      svg.addEventListener('mouseleave', () => { tt.classList.add('hidden'); if (st.drag !== null) { st.drag = null; sel.setAttribute('width', 0); } });
      svg.addEventListener('mouseup', e => {
        if (st.drag === null) return;
        const a = Math.min(st.drag, idx(e)), z = Math.max(st.drag, idx(e));
        st.drag = null;
        st.zoom = { since: b[a][0], until: b[z][0] + step - 1 };
        this.refresh();
      });
    },
    row(e) {
      const st = this.st, more = e.more ? e.more.length : 0, open = st.exp.has(e._id);
      return `<div class="lg lv-${lvClass(e.level)}${e._new ? ' new' : ''}${open ? ' open' : ''}">`
        + `<div class="lg-h" data-lgx="${e._id}" title="${open ? 'Hide details' : 'Show details'}">`
        + `<span class="lg-ts">${esc(tsShort(e.ts, st.withDate))}</span>`
        + `<span class="lg-lv">${esc(e.level || '')}</span>`
        + (st.multi ? `<span class="lg-sr">${esc(srcShort(e.src))}</span>` : '')
        + `<span class="lg-ctx">${esc(e.ctx || '')}</span>`
        + `<span class="lg-msg">${markQ(e.msg !== undefined ? e.msg : e.line, st.q)}${more ? ` <span class="lg-more">+${fmt(more)} line${more === 1 ? '' : 's'}</span>` : ''}</span>`
        + `</div>${open ? this.detail(e) : ''}</div>`;
    },
    detail(e) {
      const st = this.st, c = st.ctx.get(e._id);
      const f = (k, v) => v ? `<span class="dk">${k}</span><span class="dv">${v}</span>` : '';
      return `<div class="lg-det">`
        + `<div class="lg-fields">${f('Time', esc(e.ts || ''))}${f('Level', esc(e.level || ''))}${f('Log file', `${esc(srcLabel(e.src))} <span class="mono faint">${esc(e.file || '')}</span>`)}`
        + `${f('Connector', e.ctx ? esc(e.ctx) + (e.task ? ' · ' + esc(e.task) : '') : '')}${f('Logger', e.logger ? `<span class="mono">${esc(e.logger)}</span>` : '')}</div>`
        + `<pre class="lg-full">${markQ(e.msg !== undefined ? e.msg : e.line, st.q)}</pre>`
        + (e.more && e.more.length ? `<pre class="lg-body">${markQ(e.more.join('\n') + (e.cut ? '\n… (more lines not shown)' : ''), st.q)}</pre>` : '')
        + `<div class="lg-acts"><button class="sm" data-lgd="ctx" data-id="${e._id}">${c ? 'Hide surrounding lines' : 'Show surrounding lines'}</button>`
        + `<button class="sm" data-lgd="copy" data-id="${e._id}">${ic('copy')} Copy</button>`
        + (e.ctx && !eqi(e.ctx, st.connector) ? `<button class="sm" data-lgd="conn" data-id="${e._id}">Only ${esc(e.ctx)}</button>` : '')
        + `</div>${c ? this.ctxHtml(c) : ''}</div>`;
    },
    ctxHtml(c) {
      if (c === 'loading') return `<div class="lg-ctxbox">${loading('Reading surrounding lines…')}</div>`;
      if (c.error) return `<div class="lg-ctxbox"><div class="empty">${esc(c.error)}</div></div>`;
      const line = (x, me) => `<div class="cx${me ? ' me' : ''} lv-${lvClass(x.level)}"><span class="lg-ts">${esc(tsShort(x.ts, false))}</span><span class="lg-lv">${esc(x.level || '')}</span>`
        + `<span class="cx-m">${esc(x.msg !== undefined ? x.msg : x.line)}${x.more && x.more.length ? ` <span class="lg-more">+${fmt(x.more.length)}</span>` : ''}</span></div>`;
      return `<div class="lg-ctxbox"><div class="cx-h">${fmt(c.before.length)} entries before and ${fmt(c.after.length)} after, unfiltered, from ${esc(c.file)}</div>`
        + c.before.map(x => line(x)).join('') + (c.entry ? line(c.entry, true) : '') + c.after.map(x => line(x)).join('') + '</div>';
    },
    listClick(ev) {
      const st = this.st;
      const act = ev.target.closest('[data-lgd]');
      if (act) { this.detailAction(act.dataset.lgd, +act.dataset.id); return; }
      const hd = ev.target.closest('[data-lgx]');
      if (!hd) return;
      if (String(window.getSelection ? window.getSelection() : '').length) return;
      const id = +hd.dataset.lgx;
      if (st.exp.has(id)) st.exp.delete(id); else st.exp.add(id);
      this.rerow(id);
    },
    rerow(id) {
      const it = this.st.items.find(x => x._id === id), node = $(`#lg-list [data-lgx="${id}"]`);
      if (it && node) node.closest('.lg').outerHTML = this.row(it);
    },
    async detailAction(a, id) {
      const st = this.st, e = st.items.find(x => x._id === id);
      if (!e) return;
      if (a === 'copy') { copy([e.line].concat(e.more || []).join('\n')); return; }
      if (a === 'conn') { st.connector = e.ctx; this.refresh(); return; }
      if (a !== 'ctx') return;
      if (st.ctx.has(id)) { st.ctx.delete(id); this.rerow(id); return; }
      st.ctx.set(id, 'loading');
      this.rerow(id);
      try {
        const r = await api('GET', '/api/logs/context?' + qs({ source: e.src, file: e.file, off: e.off, n: 20 }));
        r.file = e.file;
        if (st.ctx.has(id)) st.ctx.set(id, r);
      } catch (err) {
        if (st.ctx.has(id)) st.ctx.set(id, { error: err.message });
      }
      if (this.st === st) this.rerow(id);
    },
    render(toBottom) {
      const list = $('#lg-list');
      if (!list) return;
      const st = this.st;
      list.classList.toggle('multi', st.multi);
      list.classList.toggle('wrap', st.wrap);
      list.classList.toggle('dated', st.withDate);
      list.innerHTML = st.items.length ? st.items.map(e => this.row(e)).join('')
        : st.live ? emptyBox('Waiting for new log lines…', 'Lines written from now on appear here.')
          : emptyBox('No matching entries', 'Try a longer time range, or remove a filter.');
      if (toBottom) list.scrollTop = list.scrollHeight;
    },
    atBottom() { const l = $('#lg-list'); return !l || l.scrollHeight - l.scrollTop - l.clientHeight < 40; },
    clearPending() { this.st.pending = 0; const b = $('#lg-new'); if (b) b.hidden = true; },
    sync() {
      const b = $('#lg-live');
      if (!b) return;
      b.innerHTML = this.st.live ? `${ic('stop')} Stop` : `${ic('play')} Live`;
      b.classList.toggle('danger', this.st.live);
      b.title = this.st.live ? 'Stop following the logs' : 'Follow new lines as they are written';
    },
    startLive() {
      const st = this.st, names = this.selNames();
      if (!names.length) return;
      st.zoom = null;
      st.live = true;
      st.received = 0;
      st.multi = names.length > 1;
      this.renderChips();
      this.renderHist();
      this.render(true);
      this.sync();
      this.info('Connecting live tail…');
      const es = new EventSource(rel('/api/logs/tail?') + qs(this.params()));
      st.es = es;
      es.addEventListener('ready', () => this.info(`<b style="color:var(--good-ink)">● Live</b> · following ${fmt(names.length)} log${names.length === 1 ? '' : 's'} · new entries appear at the bottom`));
      es.addEventListener('logs', ev => {
        const list = $('#lg-list');
        if (!list || this.st !== st) return;
        const batch = JSON.parse(ev.data).map(e => ({ ...e, _id: ++st.seq, _new: true }));
        const bottom = this.atBottom();
        if (!st.items.length) list.innerHTML = '';
        st.items.push(...batch);
        st.received += batch.length;
        list.insertAdjacentHTML('beforeend', batch.map(e => this.row(e)).join(''));
        batch.forEach(e => { e._new = false; });
        while (st.items.length > LOG_MAX_LIVE) {
          const gone = st.items.shift();
          st.exp.delete(gone._id);
          st.ctx.delete(gone._id);
          if (list.firstElementChild) list.firstElementChild.remove();
        }
        if (bottom) list.scrollTop = list.scrollHeight;
        else {
          st.pending += batch.length;
          const nb = $('#lg-new');
          nb.textContent = `${fmt(st.pending)} new entr${st.pending === 1 ? 'y' : 'ies'} ↓`;
          nb.hidden = false;
        }
        this.info(`<b style="color:var(--good-ink)">● Live</b> · ${fmt(st.received)} new entr${st.received === 1 ? 'y' : 'ies'}${st.items.length >= LOG_MAX_LIVE ? ` (showing the latest ${fmt(LOG_MAX_LIVE)})` : ''}`);
      });
      es.addEventListener('rotated', ev => { let s = ''; try { s = srcLabel(JSON.parse(ev.data).source); } catch (e) { s = 'A log'; } toast(`${s} was rotated; following the new file`, 'info'); });
      const fail = msg => { this.stopLive(); if (msg) toast(msg, 'err'); };
      es.addEventListener('fail', ev => { let m = 'Live tail failed'; try { m = JSON.parse(ev.data).error; } catch (e) { m = 'Live tail failed'; } fail(m); });
      es.addEventListener('end', () => { fail(null); toast('Live log tail stopped after 30 minutes', 'info'); });
      es.onerror = () => { if (es.readyState === EventSource.CLOSED && st.es === es) fail('Live tail disconnected (too many open tails, or the session expired)'); };
    },
    stopLive() {
      const st = this.st;
      if (!st) return;
      if (st.es) { st.es.close(); st.es = null; }
      st.live = false;
      this.clearPending();
      this.sync();
    },
    download() {
      const st = this.st;
      if (!st.items.length) { toast('Nothing loaded to download', 'info'); return; }
      const text = st.items.map(e => [e.line].concat(e.more || []).join('\n')).join('\n') + '\n';
      download(`kafka-logs-${dt(Date.now()).replace(/[ :]/g, '-')}.log`, text, 'text/plain');
    },
  };

  // ── Settings ─────────────────────────────────────────────────────────────
  const Settings = {
    async mount(el) {
      const metricsUrl = new URL(absUrl('/metrics'));
      el.innerHTML = `<div class="grid2">
        <div class="card"><div class="card-h"><h3>Your session</h3></div><div class="card-b"><dl class="kv">
          <dt>User</dt><dd>${esc(S.me.user || 'anonymous')}</dd><dt>Role</dt><dd>${esc(S.me.role)}</dd>
          <dt>Can</dt><dd>${S.me.role === 'ADMIN' ? 'everything: topics, groups, connectors, ACLs, audit log' : S.me.role === 'OPERATOR' ? 'restart / pause / stop connectors, produce messages, reset consumer offsets' : 'view only'}</dd>
          <dt>Version</dt><dd>${esc(S.me.version)}</dd></dl></div></div>
        <div class="card"><div class="card-h"><h3>Appearance</h3></div><div class="card-b"><div class="seg" id="st-theme"><button data-t="system">System</button><button data-t="light">Light</button><button data-t="dark">Dark</button></div></div></div></div>
        <div class="card"><div class="card-h"><h3>Integrations</h3></div><div class="card-b" style="display:flex;flex-direction:column;gap:10px">
          <div><b>Prometheus metrics</b> <span class="muted">— no sign-in required, scrape every 15–30 s</span><pre class="code">${S.me.metrics ? esc(metricsUrl.href) : 'disabled (metrics.enabled=false)'}</pre></div>
          <div><b>Health check</b> <span class="muted">— returns 200 when Kafka is reachable, 503 when it is not (for load balancers and uptime checks)</span><pre class="code">${esc(absUrl('/health'))}</pre></div>
          <div><b>Prometheus scrape job</b><pre class="code">${esc(`- job_name: kafka-monitor\n  metrics_path: ${metricsUrl.pathname}\n  static_configs:\n    - targets: ['${location.host}']`)}</pre></div></div></div>
        <div class="card"><div class="card-h"><h3>Server configuration</h3><span class="sub">read-only · edit kafka-monitor.properties and restart to change</span></div><div class="card-b" id="st-cfg">${loading()}</div></div>`;
      let mode = 'system';
      try { mode = localStorage.getItem('km-theme') || 'system'; } catch (e) { /* storage unavailable */ }
      $$('#st-theme button').forEach(b => {
        b.classList.toggle('on', b.dataset.t === mode);
        b.addEventListener('click', () => { setTheme(b.dataset.t); $$('#st-theme button').forEach(x => x.classList.toggle('on', x === b)); });
      });
      try {
        const c = await api('GET', '/api/settings');
        const val = v => typeof v === 'object' && v !== null ? `<pre class="code" style="max-height:220px">${hl(JSON.stringify(v, null, 2))}</pre>` : esc(String(v));
        $('#st-cfg').innerHTML = `<dl class="kv">${Object.entries(c).map(([k, v]) => `<dt class="mono">${esc(k)}</dt><dd>${val(v)}</dd>`).join('')}</dl>`;
      } catch (e) { $('#st-cfg').innerHTML = `<div class="note crit">${esc(e.message)}</div>`; }
    },
  };

  // ── Users ────────────────────────────────────────────────────────────────
  const ROLE_TEXT = {
    VIEWER: 'Read-only: dashboards, topics, messages, groups, connectors, settings',
    OPERATOR: 'VIEWER + restart / pause / stop connectors, produce messages, reset consumer offsets, silence alerts',
    ADMIN: 'Everything: create / delete topics, groups, connectors, ACLs, the audit log and user management',
  };
  const roleSelect = (id, value, extra) => `<select ${id ? `id="${id}"` : ''} ${extra || ''}>${['VIEWER', 'OPERATOR', 'ADMIN'].map(r => `<option ${r === value ? 'selected' : ''}>${r}</option>`).join('')}</select>`;
  const pwFields = (p, min, current) => (current ? `<label class="field"><span>Current password</span><input id="${p}-cur" type="password" autocomplete="current-password"></label>` : '')
    + `<label class="field"><span>New password</span><input id="${p}-pw" type="password" autocomplete="new-password"></label>`
    + `<label class="field"><span>Repeat new password</span><input id="${p}-pw2" type="password" autocomplete="new-password"></label>`
    + `<div class="faint" style="font-size:12px">At least ${min} characters, and not the same as the username.</div>`;
  function readPw(m, p, min) {
    const a = $(`#${p}-pw`, m).value, b = $(`#${p}-pw2`, m).value;
    if (a.length < min) throw new Error(`Password must be at least ${min} characters`);
    if (a !== b) throw new Error('The two passwords do not match');
    return a;
  }
  function changeMyPassword() {
    openModal({
      title: 'Change your password',
      body: `<div class="form-grid" style="grid-template-columns:1fr">${pwFields('mp', 8, true)}</div>`,
      buttons: [{ label: 'Cancel', close: true }, {
        label: 'Change password', cls: 'primary', run: async m => {
          const password = readPw(m, 'mp', 8);
          await api('POST', '/api/me/password', { current: $('#mp-cur', m).value, password });
          toast('Password changed. Your other sessions were signed out.', 'ok');
        },
      }],
    });
  }

  const Users = {
    q: '',
    mount(el) {
      el.innerHTML = `<div id="us-note"></div>
        <div class="toolbar"><div class="search">${ic('search')}<input id="us-q" placeholder="Filter users"></div><span class="spacer"></span>
        <button id="us-ref">${ic('refresh')} Refresh</button><button class="primary" id="us-new">${ic('plus')} Add user</button></div>
        <div class="card"><div class="tbl-wrap" id="us-tbl">${loading()}</div></div>
        <div class="card"><div class="card-h"><h3>Roles</h3></div><div class="card-b flush"><table class="tbl compact"><thead><tr><th>Role</th><th>Can do</th></tr></thead><tbody>
          ${Object.entries(ROLE_TEXT).map(([r, t]) => `<tr><td><span class="badge ${r === 'ADMIN' ? 'red' : r === 'OPERATOR' ? 'amber' : 'blue'}">${r}</span></td><td>${esc(t)}</td></tr>`).join('')}</tbody></table></div></div>`;
      $('#us-q').value = this.q;
      $('#us-q').addEventListener('input', () => { this.q = $('#us-q').value; this.render(); });
      $('#us-ref').addEventListener('click', () => this.load());
      $('#us-new').addEventListener('click', () => this.add());
      $('#us-tbl').addEventListener('change', e => {
        const s = e.target.closest('select[data-user]');
        if (s) this.setRole(s);
      });
      this.load();
    },
    async load() {
      try { this.data = await api('GET', '/api/users'); } catch (e) { $('#us-tbl').innerHTML = `<div class="empty"><b>Could not load users</b>${esc(e.message)}</div>`; return; }
      this.render();
    },
    user(name) { return this.data.users.find(u => u.name === name); },
    render() {
      const d = this.data;
      if (!d) return;
      const notes = [];
      if (d.authForcedOff) notes.push(`<div class="note warn" style="margin-bottom:12px"><b>auth.enabled=false</b> is set in kafka-monitor.properties, so sign-in stays off even though users exist. Remove that line and restart the monitor to turn sign-in on.</div>`);
      else if (!d.users.length) notes.push(`<div class="note warn" style="margin-bottom:12px"><b>No users yet.</b> Add the first user as an ADMIN. Sign-in turns on as soon as it is saved, and everyone, including you, must then sign in.</div>`);
      notes.push(`<div class="note" style="margin-bottom:12px">Users added here are saved in <code>${esc(d.file)}</code> with hashed passwords and work immediately, without a restart. Users from <code>kafka-monitor.properties</code> are shown with a <span class="badge">properties file</span> tag and can only be changed in that file.</div>`);
      put($('#us-note'), notes.join(''));
      const q = this.q.toLowerCase();
      const rows = d.users.filter(u => !q || (u.name + ' ' + u.role).toLowerCase().includes(q));
      const meName = (d.me || '').toLowerCase();
      $('#us-tbl').innerHTML = table(null, [
        { key: 'name', label: 'User', render: u => `<span class="name">${nm(u.name)}</span>${u.name.toLowerCase() === meName ? ' <span class="badge blue">you</span>' : ''}${u.source === 'config' ? ' <span class="badge" title="Defined in kafka-monitor.properties">properties file</span>' : ''}` },
        { key: 'role', label: 'Role', render: u => u.source === 'config' || u.name.toLowerCase() === meName ? `<span class="badge ${u.role === 'ADMIN' ? 'red' : u.role === 'OPERATOR' ? 'amber' : 'blue'}">${esc(u.role)}</span>` : roleSelect(null, u.role, `data-user="${esc(u.name)}" aria-label="Role of ${esc(u.name)}"`) },
        { key: 'enabled', label: 'Status', render: u => u.enabled ? '<span class="chip ok">Active</span>' : '<span class="chip">Disabled</span>' },
        { key: 'lastLogin', label: 'Last sign-in', render: u => `<span title="${esc(dt(u.lastLogin))}">${esc(u.lastLogin ? ago(u.lastLogin) : 'never')}</span>` },
        { key: 'sessions', label: 'Signed in', num: true, render: u => u.sessions ? `${u.sessions} session${u.sessions > 1 ? 's' : ''}` : '<span class="faint">–</span>' },
        { key: 'createdAt', label: 'Created', render: u => u.source === 'config' ? '<span class="faint">–</span>' : `<span class="nowrap" title="${esc(dt(u.createdAt))}">${esc(dt(u.createdAt).slice(0, 10))}</span> <span class="faint">by ${esc(u.createdBy || '–')}</span>` },
        { key: '', label: '', cls: 'acts', render: u => u.source === 'config' ? '<span class="faint" title="Edit kafka-monitor.properties and restart to change this user">locked</span>'
          : `<button class="sm" data-act="us-pw" data-name="${esc(u.name)}">${ic('key')} Reset password</button>`
          + (u.name.toLowerCase() === meName ? '' : `<button class="sm" data-act="us-en" data-name="${esc(u.name)}">${u.enabled ? 'Disable' : 'Enable'}</button><button class="ghost icon sm" data-act="us-del" data-name="${esc(u.name)}" aria-label="Delete ${esc(u.name)}" title="Delete user">${ic('trash')}</button>`) },
      ], rows, null, emptyBox(d.users.length ? 'No match' : 'No users yet', d.users.length ? 'Nothing matches the filter.' : 'Click Add user to create the first ADMIN.'));
    },
    add() {
      const d = this.data || { users: [], minPassword: 8 };
      const first = !d.users.length;
      openModal({
        title: first ? 'Create the first ADMIN user' : 'Add user',
        body: `<div class="form-grid" style="grid-template-columns:1fr">
          <label class="field"><span>Username</span><input id="nu-n" autocomplete="off" spellcheck="false" maxlength="64" placeholder="e.g. ravi or ops.team"></label>
          <label class="field"><span>Role</span>${first ? '<input value="ADMIN" readonly>' : roleSelect('nu-r', 'VIEWER')}</label>
          <div class="faint" id="nu-rt" style="font-size:12px">${esc(ROLE_TEXT[first ? 'ADMIN' : 'VIEWER'])}</div>
          ${pwFields('nu', d.minPassword || 8)}</div>`,
        onMount: m => { const s = $('#nu-r', m); if (s) s.addEventListener('change', () => { $('#nu-rt', m).textContent = ROLE_TEXT[s.value]; }); },
        buttons: [{ label: 'Cancel', close: true }, {
          label: first ? 'Create and turn on sign-in' : 'Add user', cls: 'primary', run: async m => {
            const username = $('#nu-n', m).value.trim();
            if (!/^[A-Za-z0-9._@-]{1,64}$/.test(username)) throw new Error('Username must be 1-64 characters: letters, digits, dot, dash, underscore or @');
            const password = readPw(m, 'nu', d.minPassword || 8);
            const r = await api('POST', '/api/users/create', { username, role: first ? 'ADMIN' : $('#nu-r', m).value, password });
            if (r && r.signInEnabled) {
              toast(`User ${username} created. Sign-in is now on; sign in as ${username}.`, 'ok');
              setTimeout(() => location.reload(), 1500);
              return;
            }
            toast(`User ${username} added`, 'ok');
            this.load();
          },
        }],
      });
    },
    async setRole(sel) {
      const u = this.user(sel.dataset.user);
      try {
        await api('POST', '/api/users/update', { username: u.name, role: sel.value });
        toast(`${u.name} is now ${sel.value}`, 'ok');
      } catch (e) { toast(e.message, 'err'); }
      this.load();
    },
  };
  A['us-pw'] = el => {
    const u = Users.user(el.dataset.name);
    const min = Users.data.minPassword || 8;
    openModal({
      title: 'Reset password for ' + u.name,
      body: `<div class="form-grid" style="grid-template-columns:1fr">${pwFields('rp', min)}<div class="note">${u.name.toLowerCase() === (Users.data.me || '').toLowerCase() ? 'Your other sessions will be signed out.' : `${esc(u.name)} will be signed out everywhere and must use the new password.`}</div></div>`,
      buttons: [{ label: 'Cancel', close: true }, {
        label: 'Reset password', cls: 'primary', run: async m => {
          await api('POST', '/api/users/password', { username: u.name, password: readPw(m, 'rp', min) });
          toast('Password reset for ' + u.name, 'ok'); Users.load();
        },
      }],
    });
  };
  A['us-en'] = async el => {
    const u = Users.user(el.dataset.name);
    if (u.enabled) {
      const ok = await confirmBox({ title: 'Disable user', message: `<p>Disable <b>${esc(u.name)}</b>? They are signed out immediately and cannot sign in until enabled again. Nothing else is removed.</p>`, confirmLabel: 'Disable', danger: true });
      if (!ok) return;
    }
    await api('POST', '/api/users/update', { username: u.name, enabled: !u.enabled });
    toast(`${u.name} ${u.enabled ? 'disabled' : 'enabled'}`, 'ok'); Users.load();
  };
  A['us-del'] = async el => {
    const u = Users.user(el.dataset.name);
    const typed = await confirmBox({ title: 'Delete user', message: `<p>Permanently delete <b>${esc(u.name)}</b> (${esc(u.role)})? They are signed out immediately. This cannot be undone; use Disable instead if you may need the account again.</p>`, confirmLabel: 'Delete user', danger: true, typeText: u.name });
    if (!typed) return;
    await api('POST', '/api/users/delete', { username: u.name, confirm: typed });
    toast('Deleted ' + u.name, 'ok'); Users.load();
  };

  const VIEWS = { overview: Overview, topics: Topics, groups: Groups, connectors: Connectors, brokers: Brokers, logs: Logs, acls: Acls, alerts: Alerts, audit: Audit, users: Users, settings: Settings };

  // ── drawers: topic ───────────────────────────────────────────────────────
  const OPS = { c: 'INSERT', u: 'UPDATE', d: 'DELETE', r: 'SNAPSHOT' };
  function msgOp(m) {
    if (m._op !== undefined) return m._op;
    m._op = null;
    if (m.valueFormat === 'json' && m.value && m.value.length < 500000) {
      try {
        const j = JSON.parse(m.value);
        const op = j && (j.op || (j.payload && j.payload.op) || j.__op);
        if (op && OPS[op]) m._op = op;
      } catch (e) { /* not JSON */ }
    } else if (m.value === null) m._op = 'tomb';
    return m._op;
  }
  const mkey = m => m.partition + '-' + m.offset;
  function msgHtml(m, open, isNew) {
    const op = msgOp(m);
    const tag = op === 'tomb' ? '<span class="op d">TOMBSTONE</span>' : op ? `<span class="op ${op}">${OPS[op]}</span>` : '';
    return `<div class="msg${isNew ? ' new' : ''}" data-k="${mkey(m)}"><div class="msg-h" data-act="msg-toggle" role="button" aria-expanded="${open}">
      <span class="po">P${m.partition} · ${m.offset}</span><span class="ts">${esc(dt(m.timestamp, true))}</span>
      <span class="pv">${m.key !== null && m.key !== undefined ? `<span class="k">${esc(trunc(m.key, 60))}</span>` : ''}${esc(trunc(m.value === null ? 'null' : m.value, 260))}</span>
      <span class="tags">${tag}${m.headers.length ? `<span class="badge">${m.headers.length} hdr</span>` : ''}${m.valueFormat !== 'json' && m.valueFormat !== 'text' ? `<span class="badge amber">${esc(m.valueFormat)}</span>` : ''}<span class="badge">${bytes(m.size)}</span></span></div>
      ${open ? msgBody(m) : ''}</div>`;
  }
  function msgBody(m) {
    const op = can('OPERATOR') && !S.me.readOnly;
    const textual = f => f === 'json' || f === 'text' || f === 'null';
    return `<div class="msg-b">
      <dl class="kv"><dt>Partition / offset</dt><dd>${m.partition} / ${m.offset}</dd><dt>Timestamp</dt><dd>${esc(dt(m.timestamp, true))} <span class="faint">(${esc(m.timestampType)}, ${m.timestamp})</span></dd>
      <dt>Key</dt><dd class="mono">${m.key === null ? '<span class="jz">null</span>' : esc(m.key)} <span class="faint">${esc(m.keyFormat)}</span></dd>
      <dt>Value</dt><dd>${esc(m.valueFormat)} · ${bytes(m.size)}${m.valueTruncated ? ' · <b>truncated for display</b>' : ''}</dd></dl>
      ${m.headers.length ? `<table class="tbl compact"><thead><tr><th>Header</th><th>Value</th></tr></thead><tbody>${m.headers.map(x => `<tr><td class="mono">${esc(x.key)}</td><td class="mono">${esc(x.value)}</td></tr>`).join('')}</tbody></table>` : ''}
      <pre class="code">${m.valueFormat === 'json' ? pretty(m.value) : esc(m.value === null ? 'null' : m.value)}</pre>
      <div class="toolbar"><button class="sm" data-act="msg-copy" data-k="${mkey(m)}">${ic('copy')} Copy value</button><button class="sm" data-act="msg-copy-all" data-k="${mkey(m)}">${ic('copy')} Copy as JSON</button>
      ${op && textual(m.valueFormat) && textual(m.keyFormat) ? `<button class="sm" data-act="msg-replay" data-k="${mkey(m)}">${ic('send')} Re-send / edit</button>` : ''}</div></div>`;
  }
  const findMsg = k => S.dr && S.dr.state.msg && S.dr.state.msg.items.find(m => mkey(m) === k);
  A['msg-toggle'] = el => {
    const box = el.closest('.msg'), k = box.dataset.k, st = S.dr.state.msg, m = findMsg(k);
    if (!m) return;
    if (st.exp.has(k)) st.exp.delete(k); else st.exp.add(k);
    box.outerHTML = msgHtml(m, st.exp.has(k), false);
  };
  A['msg-copy'] = el => { const m = findMsg(el.dataset.k); if (m) copy(m.value === null ? 'null' : m.valueFormat === 'json' ? JSON.stringify(JSON.parse(m.value), null, 2) : m.value); };
  A['msg-copy-all'] = el => {
    const m = findMsg(el.dataset.k);
    if (!m) return;
    const o = { topic: S.dr.id, partition: m.partition, offset: m.offset, timestamp: m.timestamp, key: m.key, headers: m.headers, value: m.value };
    try { if (m.valueFormat === 'json') o.value = JSON.parse(m.value); } catch (e) { /* keep string */ }
    copy(JSON.stringify(o, null, 2));
  };
  A['msg-replay'] = el => {
    const m = findMsg(el.dataset.k);
    if (!m) return;
    S.dr.state.produce = { key: m.key, value: m.valueFormat === 'json' ? JSON.stringify(JSON.parse(m.value), null, 2) : m.value, headers: m.headers, partition: '' };
    switchTab('produce');
  };

  function tabMessages(el, d) {
    const st = d.state.msg || (d.state.msg = { mode: 'newest', partition: '', offset: '', time: '', limit: '50', q: '', items: [], exp: new Set(), auto: true, loadedEnd: null, live: false, es: null, received: 0 });
    const t = T(d.id);
    const np = t ? t.partitions : 0;
    el.innerHTML = `<div class="toolbar">
        <select id="m-mode" aria-label="Start position"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="offset">From offset</option><option value="timestamp">From date/time</option></select>
        <select id="m-part" aria-label="Partition"><option value="">All partitions</option>${range(np).map(i => `<option value="${i}">Partition ${i}</option>`).join('')}</select>
        <input id="m-off" type="number" min="0" placeholder="Offset" style="width:110px" aria-label="Offset">
        <input id="m-time" type="datetime-local" step="1" aria-label="Start time">
        <select id="m-limit" aria-label="Limit">${[20, 50, 100, 200, 500].map(n => `<option value="${n}">${n} msgs</option>`).join('')}</select>
        <div class="search">${ic('search')}<input id="m-q" placeholder="Find text in key, value, headers" aria-label="Search messages"></div>
        <button class="primary" id="m-load">${ic('refresh')} Load</button>
        <button class="livebtn" id="m-live" title="Stream new messages as they arrive">Live tail</button>
      </div>
      <div class="toolbar"><span class="muted" id="m-info"></span><span class="spacer"></span><span id="m-new"></span>
        <label class="chk" title="Reload the newest messages automatically when the topic receives data"><input type="checkbox" id="m-auto"> Auto-refresh</label>
        <button class="sm ghost" id="m-exp" title="Download the loaded messages as JSON">${ic('download')} Export</button></div>
      <div class="card"><div class="msgs" id="m-list"></div></div>`;
    const mode = $('#m-mode', el), part = $('#m-part', el), off = $('#m-off', el), time = $('#m-time', el), lim = $('#m-limit', el), q = $('#m-q', el), auto = $('#m-auto', el);
    mode.value = st.mode; part.value = st.partition; off.value = st.offset; time.value = st.time; lim.value = st.limit; q.value = st.q; auto.checked = st.auto;
    const sync = () => {
      off.classList.toggle('hidden', st.mode !== 'offset');
      time.classList.toggle('hidden', st.mode !== 'timestamp');
      auto.parentElement.classList.toggle('hidden', st.mode !== 'newest' || st.live);
      $('#m-live', el).classList.toggle('on', st.live);
      $('#m-live', el).textContent = st.live ? 'Stop live' : 'Live tail';
      $('#m-load', el).disabled = st.live;
    };
    const renderList = () => {
      $('#m-list', el).innerHTML = st.items.length ? st.items.map(m => msgHtml(m, st.exp.has(mkey(m)), false)).join('')
        : st.live ? emptyBox('Waiting for new messages…', 'Messages written from now on appear here.') : emptyBox('No messages', 'Nothing matched in the selected range.');
    };
    const info = txt => { $('#m-info', el).innerHTML = txt; };
    const load = async quiet => {
      if (st.live) return;
      if (st.mode === 'offset' && (st.partition === '' || st.offset === '')) { toast('Choose a partition and an offset', 'err'); return; }
      if (st.mode === 'timestamp' && !st.time) { toast('Choose a date/time', 'err'); return; }
      if (!quiet) { $('#m-list', el).innerHTML = loading('Reading messages…'); info(''); }
      const tp = T(d.id);
      const endAtLoad = tp ? tp.end : null;
      try {
        const r = await api('GET', '/api/messages?' + qs({ topic: d.id, mode: st.mode, partition: st.partition, offset: st.mode === 'offset' ? st.offset : '', timestamp: st.mode === 'timestamp' ? new Date(st.time).getTime() : '', limit: st.limit, q: st.q }));
        if (S.dr !== d || d.tab !== 'messages') return;
        const before = new Set(st.items.map(mkey));
        st.items = r.messages;
        st.loadedEnd = endAtLoad;
        $('#m-new', el).innerHTML = '';
        renderList();
        if (quiet) st.items.forEach(m => { if (!before.has(mkey(m))) { const n = $(`.msg[data-k="${mkey(m)}"]`, el); if (n) n.classList.add('new'); } });
        info(`Showing <b>${fmt(r.messages.length)}</b>${st.q ? ` of ${fmt(r.matched)} matches` : ''} · scanned ${fmt(r.scanned)} records${r.incomplete ? ' · <span style="color:var(--warn-ink)">stopped early (timeout), narrow the range</span>' : ''} · ${esc(dt(Date.now()))}`);
      } catch (e) {
        if (!quiet) { $('#m-list', el).innerHTML = `<div class="empty"><b>Could not read messages</b>${esc(e.message)}</div>`; }
      }
    };
    const stopLive = () => {
      if (st.es) { st.es.close(); st.es = null; }
      st.live = false;
    };
    const startLive = () => {
      st.live = true; st.items = []; st.exp.clear(); st.received = 0;
      renderList(); sync();
      info('Connecting live tail…');
      const es = new EventSource(rel('/api/tail?') + qs({ topic: d.id, partition: st.partition, q: st.q }));
      st.es = es;
      es.addEventListener('ready', () => info(`<b style="color:var(--good-ink)">● Live</b> · streaming new messages${st.partition !== '' ? ' from partition ' + esc(st.partition) : ''}${st.q ? ' matching “' + esc(st.q) + '”' : ''}`));
      es.addEventListener('msg', ev => {
        const m = JSON.parse(ev.data);
        st.received++;
        st.items.unshift(m);
        const list = $('#m-list', el);
        if (!list) return;
        if (st.items.length === 1) list.innerHTML = '';
        list.insertAdjacentHTML('afterbegin', msgHtml(m, false, true));
        if (st.items.length > 500) { const gone = st.items.pop(); const n = $(`.msg[data-k="${mkey(gone)}"]`, list); if (n) n.remove(); }
        info(`<b style="color:var(--good-ink)">● Live</b> · ${fmt(st.received)} received${st.items.length >= 500 ? ' (showing latest 500)' : ''}`);
      });
      const fail = msg => { stopLive(); sync(); if (msg) toast(msg, 'err'); };
      es.addEventListener('fail', ev => { let m = 'Live tail failed'; try { m = JSON.parse(ev.data).error; } catch (e) { /* keep default */ } fail(m); });
      es.addEventListener('end', () => { fail(null); toast('Live tail stopped after 30 minutes', 'info'); });
      es.onerror = () => { if (es.readyState === EventSource.CLOSED && st.es === es) fail('Live tail disconnected (too many open tails, or the session expired)'); };
    };
    mode.addEventListener('change', () => { st.mode = mode.value; sync(); if (st.mode === 'newest' || st.mode === 'oldest') load(); });
    part.addEventListener('change', () => { st.partition = part.value; if (st.live) { stopLive(); startLive(); } else if (st.mode !== 'offset') load(); });
    off.addEventListener('input', () => { st.offset = off.value; });
    time.addEventListener('input', () => { st.time = time.value; });
    lim.addEventListener('change', () => { st.limit = lim.value; load(); });
    q.addEventListener('input', () => { st.q = q.value; });
    [q, off, time].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { if (st.live) { stopLive(); startLive(); } else load(); } }));
    auto.addEventListener('change', () => { st.auto = auto.checked; });
    $('#m-load', el).addEventListener('click', () => load());
    $('#m-live', el).addEventListener('click', () => { if (st.live) { stopLive(); sync(); renderList(); info('Live tail stopped'); } else startLive(); });
    $('#m-exp', el).addEventListener('click', () => {
      if (!st.items.length) { toast('Nothing loaded to export', 'info'); return; }
      download(d.id + '-messages.json', JSON.stringify(st.items.map(m => ({ partition: m.partition, offset: m.offset, timestamp: m.timestamp, key: m.key, headers: m.headers, value: m.value })), null, 2), 'application/json');
    });
    d.tabUpdate = () => {
      if (st.live || st.mode !== 'newest' || st.loadedEnd === null) return;
      const tp = T(d.id);
      if (!tp || tp.end <= st.loadedEnd) return;
      const n = tp.end - st.loadedEnd;
      if (st.auto && !st.q) { load(true); return; }
      const box = $('#m-new', el);
      if (box && !box.innerHTML) {
        box.innerHTML = `<button class="pill" id="m-newbtn">${ic('refresh')} ${fmt(n)} new message${n === 1 ? '' : 's'}</button>`;
        $('#m-newbtn', el).addEventListener('click', () => load());
      } else if (box) {
        const b = $('#m-newbtn', el);
        if (b) b.lastChild.textContent = ` ${fmt(n)} new message${n === 1 ? '' : 's'}`;
      }
    };
    d.cleanup = () => { stopLive(); };
    sync();
    if (st.items.length && !st.live) { renderList(); } else load();
  }

  function tabPartitions(el, d) {
    el.innerHTML = loading();
    const render = async () => {
      let det;
      try { det = d.state.detail = await api('GET', '/api/topic?name=' + encodeURIComponent(d.id)); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
      if (S.dr !== d || d.tab !== 'partitions') return;
      const total = det.partitions.reduce((a, p) => a + Math.max(0, p.messages), 0);
      const maxM = Math.max(1, ...det.partitions.map(p => p.messages));
      el.innerHTML = `<div class="kpis">
          <div class="card kpi"><div class="l">Partitions</div><div class="v">${det.partitions.length}</div><div class="s">RF ${det.partitions[0] ? det.partitions[0].replicas.length : '–'}</div></div>
          <div class="card kpi"><div class="l">Messages</div><div class="v">${fmt(total)}</div><div class="s">retained now</div></div>
          <div class="card kpi"><div class="l">Out of sync</div><div class="v">${det.partitions.filter(p => !p.inSync).length}</div><div class="s">${det.partitions.filter(p => !p.preferredLeader).length} not on preferred leader</div></div>
          <div class="card kpi"><div class="l">Topic ID</div><div class="v" style="font-size:13px;word-break:break-all">${esc(det.topicId)}</div><div class="s">&nbsp;</div></div></div>
        <div class="toolbar"><span class="spacer"></span><button class="sm" id="pt-ref">${ic('refresh')} Refresh</button></div>
        <div class="card"><div class="tbl-wrap">${table(null, [
        { key: 'id', label: 'Partition', num: true, render: p => `<b>${p.id}</b>` },
        { key: 'leader', label: 'Leader', num: true, render: p => p.leader < 0 ? '<span class="chip crit">none</span>' : p.leader + (p.preferredLeader ? '' : ' <span class="badge amber" title="Not the preferred leader">!</span>') },
        { key: 'replicas', label: 'Replicas', render: p => esc(p.replicas.join(', ')) },
        { key: 'isr', label: 'In-sync replicas', render: p => esc(p.isr.join(', ')) + (p.inSync ? '' : ' <span class="chip warn">under-replicated</span>') },
        { key: 'earliest', label: 'Earliest', num: true, render: p => fmt(p.earliest) },
        { key: 'latest', label: 'Latest', num: true, render: p => fmt(p.latest) },
        { key: 'messages', label: 'Messages', num: true, render: p => `<span class="cell-rate"><span class="bar" style="width:70px"><i style="width:${(p.messages / maxM * 100).toFixed(0)}%"></i></span><span style="min-width:50px">${fmt(p.messages)}</span></span>` },
      ], det.partitions, null)}</div></div>`;
      $('#pt-ref', el).addEventListener('click', render);
    };
    render();
  }

  function tabConsumers(el, d) {
    const draw = () => {
      const gs = ((S.snap && S.snap.groups) || []).filter(g => g.topics.includes(d.id));
      el.innerHTML = `<div class="card"><div class="tbl-wrap">${table(null, [
        { key: 'id', label: 'Consumer group', render: g => `<span class="name">${nm(g.id)}</span>` },
        { key: 'state', label: 'State', render: g => stateChip(g.state) },
        { key: 'members', label: 'Members', num: true },
        { key: 'lag', label: 'Lag on this topic', num: true, render: g => fmt(g.lagByTopic ? g.lagByTopic[d.id] : -1) },
        { key: 'total', label: 'Total lag', num: true, render: g => fmt(g.lag) },
        { key: 'p', label: 'Last progress', num: true, render: g => g.lag === 0 ? '<span class="faint">caught up</span>' : esc(ago(g.lastCommitAdvance)) },
      ], gs, g => ({ act: 'open-group', attrs: `data-id="${esc(g.id)}"` }), emptyBox('No consumer group has committed offsets for this topic'))}</div></div>`;
    };
    d.tabUpdate = draw;
    draw();
  }

  function configTable(el, d, opts) {
    const st = d.state.cfgView || (d.state.cfgView = { all: false, q: '' });
    const draw = () => {
      const f = st.q.toLowerCase();
      const rows = opts.configs.filter(c => (st.all || !c.isDefault) && (!f || c.name.toLowerCase().includes(f) || String(c.value).toLowerCase().includes(f)));
      $('#cf-tbl', el).innerHTML = table(null, [
        { key: 'name', label: 'Name', render: c => `<span class="mono ${c.isDefault ? '' : 'over'}" title="${esc(c.doc || '')}">${esc(c.name)}</span>` },
        { key: 'value', label: 'Value', render: c => `<span class="mono">${c.value === null ? '<span class="jz">null</span>' : esc(c.value)}</span>` },
        { key: 'source', label: 'Source', render: c => `<span class="badge ${c.isDefault ? '' : 'blue'}">${esc(String(c.source).replace(/_CONFIG$/, '').replace(/_/g, ' ').toLowerCase())}</span>` },
        opts.editable && { key: '', label: '', cls: 'acts', render: c => c.readOnly ? '<span class="faint" title="Read-only">locked</span>' : `<button class="sm" data-act="cfg-edit" data-name="${esc(c.name)}">Edit</button>${c.isDefault ? '' : `<button class="sm" data-act="cfg-reset" data-name="${esc(c.name)}" title="Remove the override and use the default">Reset</button>`}` },
      ].filter(Boolean), rows, null, emptyBox(st.all ? 'No configs match' : 'No overrides', st.all ? '' : 'All values are inherited from the broker defaults. Tick "Show defaults" to see them.'), 'compact');
    };
    el.innerHTML = `<div class="toolbar"><div class="search">${ic('search')}<input id="cf-q" placeholder="Filter configs"></div><label class="chk"><input type="checkbox" id="cf-all"> Show defaults</label>
      <span class="spacer"></span>${opts.editable ? `<button class="primary sm" id="cf-add">${ic('plus')} Add override</button>` : ''}</div>
      <div class="card"><div class="tbl-wrap" id="cf-tbl"></div></div>`;
    $('#cf-q', el).value = st.q; $('#cf-all', el).checked = st.all;
    $('#cf-q', el).addEventListener('input', e => { st.q = e.target.value; draw(); });
    $('#cf-all', el).addEventListener('change', e => { st.all = e.target.checked; draw(); });
    if (opts.editable) $('#cf-add', el).addEventListener('click', () => editTopicConfig(d, null));
    draw();
  }
  function tabTopicConfig(el, d) {
    el.innerHTML = loading();
    const go = async () => {
      try { d.state.detail = await api('GET', '/api/topic?name=' + encodeURIComponent(d.id)); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
      if (S.dr !== d || d.tab !== 'config') return;
      configTable(el, d, { configs: d.state.detail.configs, editable: can('ADMIN') && !S.me.readOnly });
    };
    d.state.reloadConfig = go;
    go();
  }
  function editTopicConfig(d, name) {
    const c = name ? d.state.detail.configs.find(x => x.name === name) : null;
    openModal({
      title: c ? 'Edit ' + c.name : 'Add config override',
      body: (c ? '' : `<label class="field"><span>Config name</span><input id="ec-n" list="ec-list" spellcheck="false"><datalist id="ec-list">${d.state.detail.configs.filter(x => !x.readOnly).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist></label>`) +
        `<label class="field"><span>Value</span><input id="ec-v" value="${c && c.value !== null && !c.sensitive ? esc(c.value) : ''}" spellcheck="false"></label>
        ${c && c.doc ? `<div class="note">${esc(c.doc)}</div>` : ''}<div class="muted" id="ec-doc"></div>`,
      onMount: m => {
        const n = $('#ec-n', m);
        if (n) n.addEventListener('input', () => { const x = d.state.detail.configs.find(y => y.name === n.value); $('#ec-doc', m).textContent = x ? x.doc + ' Current: ' + x.value : ''; });
      },
      buttons: [{ label: 'Cancel', close: true }, {
        label: 'Save', cls: 'primary', run: async m => {
          const key = c ? c.name : $('#ec-n', m).value.trim();
          if (!key) throw new Error('Config name is required');
          await api('POST', '/api/topic/config', { name: d.id, set: { [key]: $('#ec-v', m).value } });
          toast(key + ' updated', 'ok');
          if (d.state.reloadConfig) d.state.reloadConfig();
        },
      }],
    });
  }
  A['cfg-edit'] = el => editTopicConfig(S.dr, el.dataset.name);
  A['cfg-reset'] = async el => {
    const d = S.dr, name = el.dataset.name;
    const ok = await confirmBox({ title: 'Reset ' + name, message: `<p>Remove the override for <b class="mono">${esc(name)}</b> on <b>${esc(d.id)}</b>? The topic will use the broker default again.</p>`, confirmLabel: 'Reset' });
    if (!ok) return;
    await api('POST', '/api/topic/config', { name: d.id, set: {}, delete: [name] });
    toast(name + ' reset to default', 'ok');
    if (d.state.reloadConfig) d.state.reloadConfig();
  };

  function tabProduce(el, d) {
    const pre = d.state.produce || {};
    d.state.produce = null;
    const t = T(d.id), np = t ? t.partitions : 0;
    el.innerHTML = `<div class="card"><div class="card-b" style="display:flex;flex-direction:column;gap:14px">
      ${pre.value !== undefined ? '<div class="note">Pre-filled from the selected message. Edit anything before sending.</div>' : ''}
      <div class="form-grid">
        <label class="field"><span>Partition</span><select id="p-part"><option value="">Any (key hash / sticky)</option>${range(np).map(i => `<option value="${i}">${i}</option>`).join('')}</select></label>
        <label class="field"><span>Key</span><input id="p-key" placeholder="optional" spellcheck="false"></label>
        <label class="field"><span>Copies</span><input id="p-count" type="number" min="1" max="1000" value="1"><small>Send the same record N times</small></label>
      </div>
      <div class="field"><span>Headers</span><div id="p-hdrs" style="display:flex;flex-direction:column;gap:6px"></div><div><button class="sm" id="p-addh">${ic('plus')} Add header</button></div></div>
      <label class="field"><span>Value</span><textarea id="p-val" rows="14" spellcheck="false" placeholder='{"id": 1, "status": "NEW"}'></textarea></label>
      <div class="toolbar"><button class="sm" id="p-fmt">Format JSON</button><button class="sm" id="p-min">Minify</button><label class="chk"><input type="checkbox" id="p-null"> Send null value (tombstone)</label>
        <span class="spacer"></span><button class="primary" id="p-send">${ic('send')} Send</button></div>
      <div id="p-res"></div></div></div>`;
    const addH = (k, v) => {
      const row = h(`<div class="form-row"><input placeholder="header name" data-hk style="flex:1" value="${esc(k || '')}"><input placeholder="value" data-hv style="flex:2" value="${esc(v || '')}"><button class="ghost icon sm" aria-label="Remove header">${ic('x')}</button></div>`);
      $('button', row).addEventListener('click', () => row.remove());
      $('#p-hdrs', el).appendChild(row);
    };
    if (pre.key !== undefined && pre.key !== null) $('#p-key', el).value = pre.key;
    if (pre.value !== undefined && pre.value !== null) $('#p-val', el).value = pre.value;
    (pre.headers || []).forEach(x => addH(x.key, x.value));
    $('#p-addh', el).addEventListener('click', () => addH());
    const val = $('#p-val', el);
    $('#p-fmt', el).addEventListener('click', () => { try { val.value = JSON.stringify(JSON.parse(val.value), null, 2); } catch (e) { toast('Not valid JSON: ' + e.message, 'err'); } });
    $('#p-min', el).addEventListener('click', () => { try { val.value = JSON.stringify(JSON.parse(val.value)); } catch (e) { toast('Not valid JSON: ' + e.message, 'err'); } });
    $('#p-null', el).addEventListener('change', e => { val.disabled = e.target.checked; });
    $('#p-send', el).addEventListener('click', async () => {
      const headers = {};
      $$('#p-hdrs .form-row', el).forEach(r => { const k = $('[data-hk]', r).value.trim(); if (k) headers[k] = $('[data-hv]', r).value; });
      const count = Math.max(1, Math.min(1000, +$('#p-count', el).value || 1));
      const body = { topic: d.id, partition: $('#p-part', el).value, key: $('#p-key', el).value, value: $('#p-null', el).checked ? null : val.value, headers, count };
      if (count > 1 && !(await confirmBox({ title: 'Send ' + count + ' messages', message: `<p>Send ${count} copies of this record to <b>${esc(d.id)}</b>?</p>`, confirmLabel: 'Send' }))) return;
      const btn = $('#p-send', el);
      btn.disabled = true;
      try {
        const r = await api('POST', '/api/produce', body);
        $('#p-res', el).innerHTML = `<div class="note" style="border-color:var(--good)">${ic('check')} Sent ${r.count} message(s). Last one: partition <b>${r.partition}</b>, offset <b>${r.offset}</b>, ${esc(dt(r.timestamp, true))}</div>`;
        toast('Message sent to ' + d.id, 'ok');
      } catch (e) { $('#p-res', el).innerHTML = `<div class="note crit">${esc(e.message)}</div>`; } finally { btn.disabled = false; }
    });
  }

  function tabTopicManage(el, d) {
    const t = T(d.id) || { partitions: 0 };
    const prot = d.id.startsWith('__');
    el.innerHTML = `<div class="card"><div class="card-h"><h3>Partitions</h3><span class="sub">currently ${t.partitions}</span></div><div class="card-b">
        <div class="form-row"><label class="field"><span>New partition count</span><input id="mg-p" type="number" min="${t.partitions + 1}" value="${t.partitions + 1}" style="width:160px"></label><button id="mg-pb">Add partitions</button></div>
        <p class="muted" style="margin:10px 0 0">Partitions can only be added, never removed. Keyed messages will hash to different partitions afterwards, which breaks per-key ordering for existing keys.</p></div></div>
      <div class="card danger-zone"><div class="card-h"><h3>Danger zone</h3></div><div class="card-b">
        <div class="dz-row"><div class="grow"><b>Purge messages</b><span>Delete all records currently in the topic (or one partition). The topic and its config stay. Only works with cleanup.policy=delete.</span></div>
          <select id="mg-pp"><option value="">All partitions</option>${range(t.partitions).map(i => `<option value="${i}">Partition ${i}</option>`).join('')}</select><button class="danger-ghost" id="mg-purge">Purge</button></div>
        <div class="dz-row"><div class="grow"><b>Delete topic</b><span>${prot ? 'Internal Kafka topics cannot be deleted from the monitor.' : 'Permanently delete the topic, its configuration and all its messages.'}</span></div>
          <button class="danger" id="mg-del" ${prot ? 'disabled' : ''}>${ic('trash')} Delete topic</button></div></div></div>`;
    $('#mg-pb', el).addEventListener('click', async () => {
      const n = +$('#mg-p', el).value;
      if (!(n > t.partitions)) { toast('Enter a number greater than ' + t.partitions, 'err'); return; }
      const ok = await confirmBox({ title: 'Add partitions', message: `<p>Increase <b>${esc(d.id)}</b> from ${t.partitions} to <b>${n}</b> partitions? This cannot be reversed.</p>`, confirmLabel: 'Add partitions' });
      if (!ok) return;
      try { await api('POST', '/api/topic/partitions', { name: d.id, count: n }); toast('Partitions added', 'ok'); } catch (e) { toast(e.message, 'err'); }
    });
    $('#mg-purge', el).addEventListener('click', async () => {
      const p = $('#mg-pp', el).value;
      const typed = await confirmBox({ title: 'Purge messages', message: `<p>Delete <b>all messages</b> in ${p === '' ? 'every partition' : 'partition ' + esc(p)} of <b>${esc(d.id)}</b>? Consumers that have not read them yet will skip them. This cannot be undone.</p>`, confirmLabel: 'Purge', danger: true, typeText: d.id });
      if (!typed) return;
      try {
        const r = await api('POST', '/api/topic/purge', { name: d.id, partition: p, confirm: typed });
        const errs = r.partitions.filter(x => x.error);
        if (errs.length) toast('Some partitions failed: ' + errs[0].error, 'err'); else toast('Purged ' + r.partitions.length + ' partition(s)', 'ok');
      } catch (e) { toast(e.message, 'err'); }
    });
    if (!prot) $('#mg-del', el).addEventListener('click', () => deleteTopics([d.id]));
  }

  // ── drawers: group ───────────────────────────────────────────────────────
  async function groupDetail(d, force) {
    if (!force && d.state.g && Date.now() - d.state.gAt < 10000) return d.state.g;
    d.state.g = await api('GET', '/api/group?id=' + encodeURIComponent(d.id));
    d.state.gAt = Date.now();
    return d.state.g;
  }
  function tabGroupOverview(el, d) {
    el.innerHTML = loading();
    const draw = async force => {
      let g;
      try { g = await groupDetail(d, force); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
      if (S.dr !== d || d.tab !== 'overview') return;
      const sg = G(d.id) || {};
      el.innerHTML = `<div class="kpis">
          <div class="card kpi"><div class="l">State</div><div class="v" style="font-size:18px">${stateChip(g.state)}</div><div class="s">${g.simple ? 'simple (assign) consumer' : 'assignor ' + esc(g.assignor || '–')}</div></div>
          <div class="card kpi"><div class="l">Members</div><div class="v">${g.members.length}</div><div class="s">coordinator broker ${g.coordinator}</div></div>
          <div class="card kpi ${sg.lag > sg.threshold ? 'alarm' : ''}"><div class="l">Total lag</div><div class="v">${fmt(sg.lag ?? g.lag)}</div><div class="s">threshold ${fmt(sg.threshold)}</div></div>
          <div class="card kpi"><div class="l">Commit rate</div><div class="v">${rate(sg.rate)}</div><div class="s">offsets/s · last progress ${esc(sg.lag === 0 ? 'caught up' : ago(sg.lastCommitAdvance))}</div></div></div>
        <div class="card"><div class="card-h"><h3>Members</h3><div class="act"><button class="sm" id="go-ref">${ic('refresh')} Refresh</button></div></div><div class="card-b flush tbl-wrap">${table(null, [
        { key: 'clientId', label: 'Client ID', render: m => `<span class="name">${nm(m.clientId)}</span>` },
        { key: 'host', label: 'Host', render: m => `<span class="mono">${esc(m.host)}</span>` },
        { key: 'assignment', label: 'Assigned partitions', render: m => `<span class="mono" style="font-size:12px">${esc(m.assignment.join(', ') || '–')}</span>` },
        { key: 'memberId', label: 'Member ID', render: m => `<span class="mono faint" title="${esc(m.memberId)}">${esc(trunc(m.memberId, 28))}</span>` },
      ], g.members, null, emptyBox('No active members', 'The group is empty: no consumer is connected right now.'), 'compact')}</div></div>`;
      $('#go-ref', el).addEventListener('click', () => draw(true));
    };
    d.tabUpdate = () => { if (Date.now() - (d.state.gAt || 0) > 10000) draw(); };
    draw();
  }
  function tabGroupOffsets(el, d) {
    el.innerHTML = loading();
    const draw = async force => {
      let g;
      try { g = await groupDetail(d, force); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
      if (S.dr !== d || d.tab !== 'offsets') return;
      const sg = G(d.id);
      const live = {};
      if (sg) sg.partitions.forEach(p => { live[p.topic + '-' + p.partition] = p; });
      const rows = g.partitions.map(p => { const l = live[p.topic + '-' + p.partition]; return l ? Object.assign({}, p, { committed: l.committed, latest: l.end, lag: l.lag }) : p; });
      const maxLag = Math.max(1, ...rows.map(r => r.lag));
      el.innerHTML = `<div class="toolbar"><span class="muted">Committed offsets per partition, refreshed live.</span><span class="spacer"></span><button class="sm" id="gf-ref">${ic('refresh')} Refresh</button></div>
        <div class="card"><div class="tbl-wrap">${table(null, [
        { key: 'topic', label: 'Topic', render: p => `<a href="#" data-act="open-topic" data-name="${esc(p.topic)}">${esc(p.topic)}</a>` },
        { key: 'partition', label: 'Partition', num: true },
        { key: 'committed', label: 'Committed', num: true, render: p => p.committed < 0 ? '<span class="faint">none</span>' : fmt(p.committed) },
        { key: 'latest', label: 'Log end', num: true, render: p => fmt(p.latest) },
        { key: 'lag', label: 'Lag', num: true, render: p => `<span class="cell-rate"><span class="bar ${p.lag > 0 ? 'crit' : ''}" style="width:70px"><i style="width:${(Math.max(0, p.lag) / maxLag * 100).toFixed(0)}%"></i></span><span style="min-width:50px">${fmt(p.lag)}</span></span>` },
        { key: 'clientId', label: 'Consumer', render: p => p.clientId ? `<span class="muted">${esc(p.clientId)} @ ${esc(p.host)}</span>` : '<span class="faint">unassigned</span>' },
      ], rows, null, emptyBox('No committed offsets'), 'compact')}</div></div>`;
      $('#gf-ref', el).addEventListener('click', () => draw(true));
    };
    d.tabUpdate = () => draw();
    draw();
  }
  function tabGroupLag(el, d) {
    el.innerHTML = `<div class="card"><div class="card-h"><h3>Lag</h3><span class="sub">messages behind</span></div><div class="card-b"><div class="chart" id="gl-lag"></div></div></div>
      <div class="card"><div class="card-h"><h3>Consumption rate</h3><span class="sub">committed offsets advanced per second</span></div><div class="card-b"><div class="chart" id="gl-rate"></div></div></div>`;
    const lag = chart($('#gl-lag', el), { fmt, unit: 'messages', label: 'Lag over time' });
    const rt = chart($('#gl-rate', el), { fmt: rate, unit: 'msg/s', label: 'Consumption rate over time' });
    api('GET', '/api/history?' + qs({ keys: 'group.lag:' + d.id + ',group.rate:' + d.id, points: 360 })).then(r => {
      lag.set(r['group.lag:' + d.id]); rt.set(r['group.rate:' + d.id]);
    }).catch(() => { });
    d.tabUpdate = () => {
      const g = G(d.id);
      if (!g || !S.snap) return;
      lag.push([S.snap.serverTime, Math.max(0, g.lag)]); rt.push([S.snap.serverTime, g.rate]);
    };
    d.cleanup = () => { [lag, rt].forEach(c => c.ro && c.ro.disconnect()); };
  }
  function tabGroupReset(el, d) {
    const sg = G(d.id) || { topics: [], members: 0 };
    const allTopics = ((S.snap && S.snap.topics) || []).filter(t => !t.internal).map(t => t.name);
    const others = allTopics.filter(t => !sg.topics.includes(t));
    el.innerHTML = `${sg.members > 0 ? `<div class="note warn"><b>The group has ${sg.members} active member(s).</b> Kafka only accepts an offset reset when the group is empty. Stop the consumers${d.id.startsWith('connect-') ? ` (or stop/pause the sink connector <b>${esc(d.id.slice(8))}</b>)` : ''} first. You can still preview.</div>` : ''}
      <div class="card"><div class="card-b" style="display:flex;flex-direction:column;gap:14px">
        <div class="form-grid">
          <label class="field"><span>Topic</span><select id="rs-t">${sg.topics.map(t => `<option>${esc(t)}</option>`).join('')}${others.length ? `<optgroup label="Other topics">${others.map(t => `<option>${esc(t)}</option>`).join('')}</optgroup>` : ''}</select></label>
          <label class="field"><span>Partition</span><select id="rs-p"></select></label>
          <label class="field"><span>Reset to</span><select id="rs-s"><option value="earliest">Earliest offset</option><option value="latest">Latest offset (skip backlog)</option><option value="timestamp">Date/time</option><option value="offset">Specific offset</option><option value="shift">Shift by N</option></select></label>
          <label class="field" id="rs-vf"><span id="rs-vl">Value</span><input id="rs-v"></label>
        </div>
        <div class="toolbar"><button id="rs-prev">Preview</button><button class="primary" id="rs-apply" disabled>Apply reset</button><span class="muted" id="rs-hint">Preview first to see the new offsets.</span></div>
        <div id="rs-out"></div></div></div>`;
    const tSel = $('#rs-t', el), pSel = $('#rs-p', el), sSel = $('#rs-s', el), vIn = $('#rs-v', el);
    const fillParts = () => {
      const t = T(tSel.value);
      pSel.innerHTML = '<option value="">All partitions</option>' + range(t ? t.partitions : 0).map(i => `<option value="${i}">${i}</option>`).join('');
    };
    const syncV = () => {
      const s = sSel.value;
      $('#rs-vf', el).classList.toggle('hidden', s === 'earliest' || s === 'latest');
      vIn.type = s === 'timestamp' ? 'datetime-local' : 'number';
      if (s === 'timestamp') vIn.step = '1';
      $('#rs-vl', el).textContent = s === 'timestamp' ? 'Date/time (your local time)' : s === 'offset' ? 'Offset' : 'Shift by (negative = re-read)';
      vIn.value = '';
      $('#rs-apply', el).disabled = true;
    };
    const body = dryRun => {
      const s = sSel.value;
      let value = vIn.value;
      if (s === 'timestamp') { if (!value) throw new Error('Choose a date/time'); value = String(new Date(value).getTime()); }
      if ((s === 'offset' || s === 'shift') && value === '') throw new Error('Enter a value');
      return { group: d.id, topic: tSel.value, partition: pSel.value, strategy: s, value, dryRun };
    };
    const show = (r, applied) => {
      $('#rs-out', el).innerHTML = `${applied ? `<div class="note" style="border-color:var(--good)">${ic('check')} Offsets updated for ${r.rows.length} partition(s).</div>` : ''}
        <table class="tbl compact"><thead><tr><th class="num">Partition</th><th class="num">Current</th><th class="num">New offset</th><th class="num">Earliest</th><th class="num">Latest</th><th class="num">Lag after</th></tr></thead><tbody>
        ${r.rows.map(x => `<tr><td class="num">${x.partition}</td><td class="num">${x.current < 0 ? 'none' : fmt(x.current)}</td><td class="num"><b>${fmt(x.target)}</b></td><td class="num">${fmt(x.earliest)}</td><td class="num">${fmt(x.latest)}</td><td class="num">${fmt(x.lagAfter)}</td></tr>`).join('')}</tbody></table>`;
    };
    tSel.addEventListener('change', () => { fillParts(); $('#rs-apply', el).disabled = true; });
    [pSel, vIn].forEach(x => x.addEventListener('input', () => { $('#rs-apply', el).disabled = true; }));
    sSel.addEventListener('change', syncV);
    $('#rs-prev', el).addEventListener('click', async () => {
      try {
        const r = await api('POST', '/api/group/reset', body(true));
        show(r, false);
        $('#rs-apply', el).disabled = !can('OPERATOR') || S.me.readOnly;
        $('#rs-hint', el).textContent = r.activeMembers > 0 ? 'Apply will fail while members are connected.' : 'Review the table, then apply.';
      } catch (e) { toast(e.message, 'err'); }
    });
    $('#rs-apply', el).addEventListener('click', async () => {
      let b;
      try { b = body(false); } catch (e) { toast(e.message, 'err'); return; }
      const ok = await confirmBox({ title: 'Reset consumer offsets', message: `<p>Move <b>${esc(d.id)}</b> on <b>${esc(b.topic)}</b>${b.partition !== '' ? ' partition ' + esc(b.partition) : ''} to the offsets shown in the preview? Consumers will re-read or skip messages accordingly.</p>`, confirmLabel: 'Apply reset', danger: true });
      if (!ok) return;
      try { const r = await api('POST', '/api/group/reset', b); show(r, true); toast('Offsets reset', 'ok'); $('#rs-apply', el).disabled = true; } catch (e) { toast(e.message, 'err'); }
    });
    fillParts(); syncV();
    if (!sg.topics.length && !others.length) $('#rs-prev', el).disabled = true;
  }
  function tabGroupManage(el, d) {
    const sg = G(d.id) || { topics: [], members: 0 };
    el.innerHTML = `<div class="card danger-zone"><div class="card-h"><h3>Danger zone</h3></div><div class="card-b">
      <div class="dz-row"><div class="grow"><b>Delete committed offsets for a topic</b><span>The group forgets its position on that topic and starts from auto.offset.reset next time. The group must not be consuming the topic.</span></div>
        <select id="gm-t">${sg.topics.map(t => `<option>${esc(t)}</option>`).join('')}</select><button class="danger-ghost" id="gm-do" ${sg.topics.length ? '' : 'disabled'}>Delete offsets</button></div>
      <div class="dz-row"><div class="grow"><b>Delete consumer group</b><span>${sg.members > 0 ? 'The group has active members; stop them first.' : 'Removes the group and all its committed offsets.'}</span></div>
        <button class="danger" id="gm-del">${ic('trash')} Delete group</button></div></div></div>`;
    $('#gm-do', el).addEventListener('click', async () => {
      const topic = $('#gm-t', el).value;
      const ok = await confirmBox({ title: 'Delete offsets', message: `<p>Delete the committed offsets of <b>${esc(d.id)}</b> for <b>${esc(topic)}</b>?</p>`, confirmLabel: 'Delete offsets', danger: true });
      if (!ok) return;
      try { await api('POST', '/api/group/delete-offsets', { group: d.id, topic }); toast('Offsets deleted', 'ok'); } catch (e) { toast(e.message, 'err'); }
    });
    $('#gm-del', el).addEventListener('click', async () => {
      const typed = await confirmBox({ title: 'Delete consumer group', message: `<p>Delete <b>${esc(d.id)}</b> and all its committed offsets? This cannot be undone.</p>`, confirmLabel: 'Delete group', danger: true, typeText: d.id });
      if (!typed) return;
      try { await api('POST', '/api/group/delete', { group: d.id, confirm: typed }); toast('Group deleted', 'ok'); closeDrawer(); } catch (e) { toast(e.message, 'err'); }
    });
  }

  // ── drawers: connector ───────────────────────────────────────────────────
  function tabConnStatus(el, d) {
    const draw = () => {
      const c = C(d.id);
      if (!c) { el.innerHTML = emptyBox('Connector not found', 'It may have been deleted, or Connect is unreachable.'); return; }
      const op = can('OPERATOR') && !S.me.readOnly;
      const sig = JSON.stringify([c.state, c.workerId, c.trace, c.tasks]);
      if (el.dataset.sig === sig) return;
      el.dataset.sig = sig;
      el.innerHTML = `<div class="card"><div class="card-b"><dl class="kv">
          <dt>State</dt><dd>${stateChip(c.state)}</dd><dt>Type</dt><dd>${esc(c.type)}</dd><dt>Class</dt><dd class="mono">${esc(c.class)}</dd>
          <dt>Worker</dt><dd>${esc(c.workerId)}</dd><dt>Tasks</dt><dd>${c.tasks.length} running of tasks.max ${esc(c.tasksMax || '?')}</dd>
          ${c.topicsConfig ? `<dt>Topics</dt><dd class="mono">${esc(c.topicsConfig)}</dd>` : ''}</dl>
          ${c.trace ? `<div style="margin-top:12px"><b>Connector error</b><pre class="code trace">${esc(c.trace)}</pre></div>` : ''}
          ${op ? `<div class="toolbar" style="margin-top:14px"><button data-act="c-do" data-do="restart" data-name="${esc(c.name)}">${ic('refresh')} Restart all</button>${c.failedTasks || c.state === 'FAILED' ? `<button data-act="c-do" data-do="restart-failed" data-name="${esc(c.name)}">Restart failed</button>` : ''}
            ${c.state === 'PAUSED' || c.state === 'STOPPED' ? `<button data-act="c-do" data-do="resume" data-name="${esc(c.name)}">${ic('play')} Resume</button>` : `<button data-act="c-do" data-do="pause" data-name="${esc(c.name)}">${ic('pause')} Pause</button>`}
            ${c.state !== 'STOPPED' ? `<button data-act="c-do" data-do="stop" data-name="${esc(c.name)}">${ic('stop')} Stop</button>` : ''}</div>` : ''}</div></div>
        <div class="card"><div class="card-h"><h3>Tasks</h3></div><div class="card-b flush">${table(null, [
        { key: 'id', label: 'Task', num: true, render: t => `<b>${t.id}</b>` },
        { key: 'state', label: 'State', render: t => stateChip(t.state) },
        { key: 'workerId', label: 'Worker', render: t => `<span class="muted">${esc(t.workerId)}</span>` },
        op && { key: '', label: '', cls: 'acts', render: t => `<button class="sm" data-act="c-do" data-do="restart-task" data-task="${t.id}" data-name="${esc(c.name)}">Restart task</button>` },
      ].filter(Boolean), c.tasks, null, emptyBox('No tasks', 'The connector has no running tasks.'))}
        ${c.tasks.filter(t => t.trace).map(t => `<div style="padding:0 16px 12px"><b>Task ${t.id} error</b><pre class="code trace">${esc(t.trace)}</pre></div>`).join('')}</div></div>`;
    };
    d.tabUpdate = draw;
    draw();
  }
  function tabConnConfig(el, d) {
    el.innerHTML = loading();
    const admin = can('ADMIN') && !S.me.readOnly;
    const go = async () => {
      let r;
      try { r = await api('GET', '/api/connect/config?name=' + encodeURIComponent(d.id)); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
      if (S.dr !== d || d.tab !== 'config') return;
      el.innerHTML = `${admin ? '' : '<div class="note">View only. ADMIN role is needed to change connector configuration.</div>'}
        ${r.masked.length ? `<div class="note">Secret values (${r.masked.map(esc).join(', ')}) are hidden as ******** and are kept unchanged unless you type a new value.</div>` : ''}
        <div id="cc-ed"></div><div id="cc-val"></div>
        ${admin ? `<div class="toolbar"><span class="spacer"></span><button id="cc-reload">Discard changes</button><button id="cc-validate">Validate</button><button class="primary" id="cc-save">Save configuration</button></div>` : ''}`;
      const ed = kvEditor($('#cc-ed', el), r.config, { readOnly: !admin, masked: r.masked, lockClass: true });
      if (!admin) return;
      $('#cc-reload', el).addEventListener('click', go);
      const validate = async () => {
        const config = ed.get();
        const v = await api('POST', '/api/connect/validate', { class: config['connector.class'], config, existing: d.id });
        v._config = config;
        ed.setErrors(v.errors);
        $('#cc-val', el).innerHTML = validationSummary(v);
        return v;
      };
      $('#cc-validate', el).addEventListener('click', () => validate().catch(e => toast(e.message, 'err')));
      $('#cc-save', el).addEventListener('click', async () => {
        let config;
        try { config = ed.get(); } catch (e) { toast(e.message, 'err'); return; }
        const df = diffConfig(r.config, config);
        if (!df.count) { toast('No changes to save', 'info'); return; }
        let v;
        try { v = await validate(); } catch (e) { toast('Validation failed: ' + e.message, 'err'); return; }
        const list = (label, keys) => keys.length ? `<div><b>${label}</b> ${keys.map(k => `<span class="mono">${esc(k)}</span>`).join(', ')}</div>` : '';
        const ok = await confirmBox({
          title: 'Save connector configuration',
          message: `<p>Apply ${df.count} change(s) to <b>${esc(d.id)}</b>? Kafka Connect restarts the connector and its tasks with the new configuration.</p>
            <div class="note">${list('Added:', df.added)}${list('Changed:', df.changed)}${list('Removed:', df.removed)}</div>
            ${v.errorCount ? `<div class="note crit">Validation reported ${v.errorCount} error(s). Kafka Connect will most likely reject this config.</div>` : ''}`,
          confirmLabel: 'Save and restart', danger: v.errorCount > 0,
        });
        if (!ok) return;
        try { await api('PUT', '/api/connect/config?name=' + encodeURIComponent(d.id), config); toast('Configuration saved', 'ok'); go(); } catch (e) { toast(e.message, 'err'); }
      });
    };
    go();
  }
  function tabConnOffsets(el, d) {
    el.innerHTML = loading();
    const admin = can('ADMIN') && !S.me.readOnly;
    const go = async () => {
      let r;
      try { r = await api('GET', '/api/connect/offsets?name=' + encodeURIComponent(d.id)); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div><div class="note">Reading connector offsets needs Kafka Connect 3.5 or newer.</div>`; return; }
      if (S.dr !== d || d.tab !== 'offsets') return;
      const c = C(d.id);
      const stopped = c && c.state === 'STOPPED';
      el.innerHTML = `<div class="note">${c && c.type === 'sink' ? 'Sink connectors store offsets in their consumer group <b>connect-' + esc(d.id) + '</b>.' : 'Source connectors store their position (for example SCN, timestamp or file position) in the Connect offsets topic.'}
          ${admin ? ` Changing offsets needs the connector to be <b>STOPPED</b>${stopped ? ' (it is).' : ` (it is ${esc(c ? c.state : 'unknown')}; use Stop first).`}` : ''}</div>
        <div class="card"><div class="card-h"><h3>Current offsets</h3><div class="act"><button class="sm" id="co-ref">${ic('refresh')} Refresh</button><button class="sm" id="co-copy">${ic('copy')} Copy</button></div></div>
          <div class="card-b"><pre class="code">${hl(JSON.stringify(r, null, 2))}</pre></div></div>
        ${admin ? `<div class="card"><div class="card-h"><h3>Alter offsets</h3></div><div class="card-b" style="display:flex;flex-direction:column;gap:10px">
            <textarea id="co-ta" rows="12" spellcheck="false"></textarea>
            <div class="toolbar"><button class="primary" id="co-alter" ${stopped ? '' : 'disabled'}>Apply offsets</button><span class="spacer"></span>
              ${c && c.state !== 'STOPPED' ? `<button data-act="c-do" data-do="stop" data-name="${esc(d.id)}">${ic('stop')} Stop connector</button>` : `<button data-act="c-do" data-do="resume" data-name="${esc(d.id)}">${ic('play')} Resume connector</button>`}
              <button class="danger-ghost" id="co-reset" ${stopped ? '' : 'disabled'}>Reset all offsets</button></div></div></div>` : ''}`;
      $('#co-ref', el).addEventListener('click', go);
      $('#co-copy', el).addEventListener('click', () => copy(JSON.stringify(r, null, 2)));
      if (!admin) return;
      $('#co-ta', el).value = JSON.stringify(r, null, 2);
      $('#co-alter', el).addEventListener('click', async () => {
        let body;
        try { body = JSON.parse($('#co-ta', el).value); } catch (e) { toast('Invalid JSON: ' + e.message, 'err'); return; }
        const ok = await confirmBox({ title: 'Alter connector offsets', message: `<p>Write these offsets for <b>${esc(d.id)}</b>? When resumed, the connector continues from them.</p>`, confirmLabel: 'Apply', danger: true });
        if (!ok) return;
        try { const res = await api('POST', '/api/connect/offsets/alter', { name: d.id, offsets: body }); toast((res && res.message) || 'Offsets updated', 'ok'); go(); } catch (e) { toast(e.message, 'err'); }
      });
      $('#co-reset', el).addEventListener('click', async () => {
        const typed = await confirmBox({ title: 'Reset connector offsets', message: `<p>Erase all stored offsets of <b>${esc(d.id)}</b>? A source connector will start again from its initial position (often a full re-read). This cannot be undone.</p>`, confirmLabel: 'Reset offsets', danger: true, typeText: d.id });
        if (!typed) return;
        try { const res = await api('POST', '/api/connect/offsets/reset', { name: d.id, confirm: typed }); toast((res && res.message) || 'Offsets reset', 'ok'); go(); } catch (e) { toast(e.message, 'err'); }
      });
    };
    d.tabUpdate = () => {
      const c = C(d.id), st = c ? c.state : '';
      if (d.state.offState !== undefined && d.state.offState !== st) go();
      d.state.offState = st;
    };
    go();
  }
  function tabConnTopics(el, d) {
    el.innerHTML = loading();
    const go = async () => {
      let r;
      try { r = await api('GET', '/api/connect/topics?name=' + encodeURIComponent(d.id)); } catch (e) { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; return; }
      if (S.dr !== d || d.tab !== 'topics') return;
      const topics = (r[d.id] && r[d.id].topics) || [];
      el.innerHTML = `<div class="note">Topics this connector has produced to or consumed from since it was created or its topic set was last reset.</div>
        <div class="card">${topics.length ? `<div class="list">${topics.map(t => `<div class="li row" data-act="open-topic" data-name="${esc(t)}"><div class="grow"><div class="t">${esc(t)}</div><div class="d">${T(t) ? fmt(T(t).messages) + ' messages · last write ' + esc(ago(T(t).lastWrite)) : 'topic no longer exists'}</div></div>${T(t) ? spark(T(t).spark) : ''}</div>`).join('')}</div>` : emptyBox('No active topics recorded')}</div>
        ${can('ADMIN') && !S.me.readOnly ? `<div class="toolbar"><span class="spacer"></span><button class="danger-ghost" id="ct-reset">Reset active topic set</button></div>` : ''}`;
      const b = $('#ct-reset', el);
      if (b) b.addEventListener('click', async () => {
        const ok = await confirmBox({ title: 'Reset active topics', message: `<p>Clear the recorded active-topic set of <b>${esc(d.id)}</b>? No data is deleted.</p>`, confirmLabel: 'Reset' });
        if (!ok) return;
        try { await api('POST', '/api/connect/topics/reset', { name: d.id }); toast('Active topics reset', 'ok'); go(); } catch (e) { toast(e.message, 'err'); }
      });
    };
    go();
  }
  function tabConnManage(el, d) {
    const row = (act, title, text, cls) => `<div class="dz-row"><div class="grow"><b>${title}</b><span>${text}</span></div><button class="${cls || ''}" data-act="c-do" data-do="${act}" data-name="${esc(d.id)}">${title}</button></div>`;
    el.innerHTML = `<div class="card"><div class="card-h"><h3>Lifecycle</h3></div><div class="card-b">
        ${row('restart', 'Restart', ACTION_TEXT.restart[1])}
        ${row('restart-failed', 'Restart failed', ACTION_TEXT['restart-failed'][1])}
        ${row('pause', 'Pause', ACTION_TEXT.pause[1])}
        ${row('resume', 'Resume', ACTION_TEXT.resume[1])}
        ${row('stop', 'Stop', ACTION_TEXT.stop[1])}</div></div>
      ${can('ADMIN') ? `<div class="card danger-zone"><div class="card-h"><h3>Danger zone</h3></div><div class="card-b">
        <div class="dz-row"><div class="grow"><b>Delete connector</b><span>Stops all tasks and removes the connector and its configuration. Source offsets stay in the offsets topic; sink consumer group offsets stay in Kafka.</span></div>
        <button class="danger" id="cm-del">${ic('trash')} Delete connector</button></div></div></div>` : ''}`;
    const del = $('#cm-del', el);
    if (del) del.addEventListener('click', async () => {
      const typed = await confirmBox({ title: 'Delete connector', message: `<p>Delete <b>${esc(d.id)}</b>? Its tasks stop immediately and the configuration is removed. This cannot be undone.</p>`, confirmLabel: 'Delete connector', danger: true, typeText: d.id });
      if (!typed) return;
      try { await api('POST', '/api/connect/delete', { name: d.id, confirm: typed }); toast('Connector deleted', 'ok'); closeDrawer(); } catch (e) { toast(e.message, 'err'); }
    });
  }

  // ── drawers: broker ──────────────────────────────────────────────────────
  async function brokerDetail(d) {
    if (!d.state.b) d.state.b = await api('GET', '/api/broker?id=' + encodeURIComponent(d.id));
    return d.state.b;
  }
  function tabBrokerConfig(el, d) {
    el.innerHTML = loading();
    brokerDetail(d).then(b => { if (S.dr === d && d.tab === 'config') configTable(el, d, { configs: b.configs, editable: false }); })
      .catch(e => { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; });
  }
  function tabBrokerDisks(el, d) {
    el.innerHTML = loading();
    brokerDetail(d).then(b => {
      if (S.dr !== d || d.tab !== 'disks') return;
      if (b.logDirsError) { el.innerHTML = `<div class="note crit">${esc(b.logDirsError)}</div>`; return; }
      el.innerHTML = b.logDirs.map(ld => {
        const used = ld.totalBytes ? (ld.totalBytes - ld.usableBytes) / ld.totalBytes : null;
        const maxT = Math.max(1, ...ld.topics.map(t => t.bytes));
        return `<div class="card"><div class="card-h"><h3 class="mono">${esc(ld.path)}</h3><span class="sub">${fmt(ld.replicas)} replicas · ${bytes(ld.sizeBytes)} of Kafka data</span></div><div class="card-b">
          ${ld.error ? `<div class="note crit">${esc(ld.error)}</div>` : ''}
          ${used !== null ? `<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><div class="bar ${used > .85 ? 'crit' : ''}" style="flex:1;height:10px"><i style="width:${(used * 100).toFixed(1)}%"></i></div><span class="num">${(used * 100).toFixed(1)}% used · ${bytes(ld.usableBytes)} free of ${bytes(ld.totalBytes)}</span></div>` : ''}
          ${table(null, [
          { key: 'topic', label: 'Topic (largest first)', render: t => `<a href="#" data-act="open-topic" data-name="${esc(t.topic)}">${esc(t.topic)}</a>` },
          { key: 'replicas', label: 'Replicas here', num: true },
          { key: 'bytes', label: 'Size', num: true, render: t => `<span class="cell-rate"><span class="bar" style="width:90px"><i style="width:${(t.bytes / maxT * 100).toFixed(0)}%"></i></span><span style="min-width:70px">${bytes(t.bytes)}</span></span>` },
        ], ld.topics, null, emptyBox('No replicas'), 'compact')}</div></div>`;
      }).join('') || emptyBox('No log directories reported');
    }).catch(e => { el.innerHTML = `<div class="note crit">${esc(e.message)}</div>`; });
  }

  const DR = {
    topic: {
      kind: 'Topic',
      tabs: () => [{ id: 'messages', label: 'Messages' }, { id: 'partitions', label: 'Partitions' }, { id: 'consumers', label: 'Consumers' }, { id: 'config', label: 'Configuration' },
        can('OPERATOR') && !S.me.readOnly && { id: 'produce', label: 'Produce' }, can('ADMIN') && !S.me.readOnly && { id: 'manage', label: 'Manage' }].filter(Boolean),
      meta: id => {
        const t = T(id);
        if (!t) return '<span class="chip crit">not found</span>';
        return `${topicHealth(t)}<span class="badge">${t.partitions} partitions</span><span class="badge">RF ${t.rf}</span><span class="badge">${fmt(t.messages)} msgs</span>${t.bytes !== undefined ? `<span class="badge">${bytes(t.bytes)}</span>` : ''}<span class="badge blue">${rate(t.rate)} msg/s</span>${t.lastWrite ? `<span class="faint" style="font-size:12px">last write ${esc(ago(t.lastWrite))}</span>` : ''}`;
      },
      tab: { messages: tabMessages, partitions: tabPartitions, consumers: tabConsumers, config: tabTopicConfig, produce: tabProduce, manage: tabTopicManage },
    },
    group: {
      kind: 'Consumer group',
      tabs: () => [{ id: 'overview', label: 'Overview' }, { id: 'offsets', label: 'Offsets & lag' }, { id: 'lag', label: 'Lag history' },
        can('OPERATOR') && !S.me.readOnly && { id: 'reset', label: 'Reset offsets' }, can('ADMIN') && !S.me.readOnly && { id: 'manage', label: 'Manage' }].filter(Boolean),
      meta: id => {
        const g = G(id);
        if (!g) return '<span class="chip crit">not found</span>';
        return `${stateChip(g.state)}<span class="badge">${g.members} members</span><span class="badge ${g.lag > g.threshold ? 'red' : ''}">lag ${fmt(g.lag)}</span><span class="badge">${g.topics.length} topics</span>`;
      },
      tab: { overview: tabGroupOverview, offsets: tabGroupOffsets, lag: tabGroupLag, reset: tabGroupReset, manage: tabGroupManage },
    },
    connector: {
      kind: 'Connector',
      tabs: () => [{ id: 'status', label: 'Status' }, { id: 'config', label: 'Configuration' }, { id: 'offsets', label: 'Offsets' }, { id: 'topics', label: 'Topics' },
        can('OPERATOR') && !S.me.readOnly && { id: 'manage', label: 'Manage' }].filter(Boolean),
      meta: id => {
        const c = C(id);
        if (!c) return '<span class="chip crit">not found</span>';
        return `${stateChip(c.state)}<span class="badge ${c.type === 'source' ? 'blue' : 'green'}">${esc(c.type)}</span>${taskChips(c)}<span class="faint" style="font-size:12px">${esc(shortClass(c.class))}</span>`
          + (canLogs() && S.me.logsConfigured ? `<button class="sm" data-act="open-logs" data-name="${esc(id)}">${ic('logs')} Logs</button>` : '');
      },
      tab: { status: tabConnStatus, config: tabConnConfig, offsets: tabConnOffsets, topics: tabConnTopics, manage: tabConnManage },
    },
    broker: {
      kind: 'Broker',
      title: id => { const b = B(id); return b ? `Broker ${id} · ${b.host}:${b.port}` : 'Broker ' + id; },
      tabs: () => [{ id: 'config', label: 'Configuration' }, { id: 'disks', label: 'Log directories' }],
      meta: id => {
        const b = B(id);
        if (!b) return '<span class="chip crit">offline</span>';
        return `<span class="chip ok">online</span>${b.controller ? '<span class="badge blue">controller</span>' : ''}<span class="badge">${fmt(b.leaders)} leaders</span><span class="badge">${fmt(b.replicas)} replicas</span><span class="badge">${bytes(b.bytes)}</span>`;
      },
      tab: { config: tabBrokerConfig, disks: tabBrokerDisks },
    },
  };

  // ── boot ─────────────────────────────────────────────────────────────────
  async function boot() {
    applyTheme();
    try {
      S.me = await api('GET', '/api/me');
    } catch (e) {
      $('#app').innerHTML = `<div class="boot">Cannot reach the Kafka Monitor server: ${esc(e.message)}</div>`;
      return;
    }
    if (S.me.authEnabled && !S.me.user) showLogin(); else start();
  }
  boot();
})();
