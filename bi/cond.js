/* ════════════════════════════════════════════════════════════════════════
   BeyonData · BI — CONDITIONAL FORMATTING (fx) · bi/cond.js
   Optional module. tool.html only ASKS it (window.BDCond?.…); without this file,
   with the report switch off, or on a visual without `cond` / `zones`, every
   visual is drawn exactly as before.

   What it does
   · fx on format properties: cell background / text / bold / italic / dim /
     icon / data bar (tables, matrices, totals) and item colour / label colour
     (bar, line, area, combo, pie, donut).
   · Background zones in the plot area of bar / line / area / combo charts
     (between the axes), fixed or decided by a SQL condition.
   · Three styles: Colour scale · Rules (SQL condition, or a simple browser rule
     on totals) · Field value (a column of the visual's own SQL).

   JSON (per visual)
     v.cond  = { "<slot>": { on, style:"scale"|"rules"|"field", ... } }
       slot  = "*.<prop>" | "v:<field>.<prop>" | "ax:<label>.<prop>"     (cells)
               "tot:grandRow|grandCol|sub.<prop>"                          (totals)
               "hdr:col.<prop>"   matrix column header: painted when any detail cell of
                                  that column hits the rule (rules only; props bg fg bold italic)
               "color" | "series:<name>.color" | "label"                  (charts)
       prop  = bg | fg | bold | italic | dim | icon | bar
       scale : { stops:[{at:"min"|"max"|{num}|{pct}|{param}, set}], per:"all"|"row"|"col", basedOn? }
       rules : { rules:[{when:"<SQL condition>" | {op,value|ref}, set}], else, basedOn? }
       field : { field:"<column>" }
     v.zones = [ { on, axis:"x"|"y", from, to, when:"<SQL>", color, opacity, label } ]
     DASH.condOff = true  → the whole report draws without fx (rules stay saved).

   Safety: no user code is ever run (no eval / new Function / user regex). SQL
   conditions are only added as CASE WHEN columns around the visual's own query,
   checked for ; -- /* and unbalanced quotes / brackets, and run read-only
   through bi_run_sql like any visual SQL. Colours are theme tokens or #hex;
   icons come from a closed list or are one emoji; every text is escaped.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const SYM = (typeof Symbol === 'function') ? Symbol.for('bdcond.flags') : '__bdcond';
  const PFX = '_bdc_';
  const CELL_PROPS = ['bg', 'fg', 'bold', 'italic', 'dim', 'icon', 'bar'];
  const COLOR_PROPS = { bg: 1, fg: 1, bar: 1, color: 1, label: 1 };
  const TOGGLE_PROPS = { bold: 1, italic: 1, dim: 1 };

  // ── theme words → tokens (all 11 themes define these) ───────────────────
  const WORDS = {
    good: '--k-good', warn: '--k-warn', bad: '--k-bad', accent: '--k-accent', muted: '--k-mut', mut: '--k-mut',
    pos: '--k-pos', positive: '--k-pos', neg: '--k-neg', negative: '--k-neg',
    'good-soft': '--k-good-soft', 'warn-soft': '--k-warn-soft', 'bad-soft': '--k-bad-soft', 'accent-soft': '--k-accent-soft',
    'good fill': '--k-good-soft', 'warn fill': '--k-warn-soft', 'bad fill': '--k-bad-soft',
    'heat-from': '--k-heat-from', 'heat-mid': '--k-heat-mid', 'heat-to': '--k-heat-to'
  };
  for (let i = 1; i <= 8; i++) WORDS['series-' + i] = '--k-series-' + i;
  const TOKENS = ['--k-heat-from', '--k-heat-mid', '--k-heat-to', '--k-good', '--k-warn', '--k-bad', '--k-good-soft', '--k-warn-soft', '--k-bad-soft',
    '--k-pos', '--k-neg', '--k-accent', '--k-accent-soft', '--k-mut', '--k-series-1', '--k-series-2', '--k-series-3', '--k-series-4',
    '--k-series-5', '--k-series-6', '--k-series-7', '--k-series-8'];
  const FALLBACK = { '--k-good': '#56B14E', '--k-warn': '#E0A800', '--k-bad': '#A0453D', '--k-good-soft': '#E9F5EA', '--k-warn-soft': '#FCF3DA',
    '--k-bad-soft': '#FBECEA', '--k-pos': '#56B14E', '--k-neg': '#A0453D', '--k-accent': '#3D65A8', '--k-accent-soft': '#E8EEF8', '--k-mut': '#8a8f98',
    '--k-heat-from': '#DBE7F7', '--k-heat-mid': '#E0A800', '--k-heat-to': '#1E3A5F' };
  const ICONS = { up: '▲', down: '▼', right: '►', dot: '●', check: '✔', cross: '✖', star: '★', warn: '⚠', flag: '⚑' };
  const ICON_OK = new Set(Object.values(ICONS));
  const ICON_SETS = {
    arrows: { label: '▲ ► ▼', items: [{ icon: '▲', color: 'pos' }, { icon: '►', color: 'muted' }, { icon: '▼', color: 'neg' }] },
    traffic: { label: '● ● ●', items: [{ icon: '●', color: 'good' }, { icon: '●', color: 'warn' }, { icon: '●', color: 'bad' }] },
    checks: { label: '✔ ✖', items: [{ icon: '✔', color: 'good' }, { icon: '✖', color: 'bad' }] },
    stars: { label: '★', items: [{ icon: '★', color: 'warn' }] },
    flags: { label: '⚑ ⚠', items: [{ icon: '⚑', color: 'accent' }, { icon: '⚠', color: 'warn' }] }
  };

  const H = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const dashOk = () => !(typeof DASH !== 'undefined' && DASH && DASH.condOff === true);
  const hasCond = v => !!(v && ((isObj(v.cond) && Object.keys(v.cond).length) || (Array.isArray(v.zones) && v.zones.length)));
  const enabled = v => hasCond(v) && dashOk();

  // ── colours ─────────────────────────────────────────────────────────────
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  function cssVar(v, name) {
    try { if (typeof chTok === 'function') { const x = chTok(v, name, ''); if (x) return x; } } catch (e) {}
    try { const x = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); if (x) return x; } catch (e) {}
    return FALLBACK[name] || '';
  }
  function tokenOf(set) {
    if (typeof set !== 'string') return null; const s = set.trim();
    if (/^--k-[a-z0-9-]+$/i.test(s)) return s;
    const w = WORDS[s.toLowerCase()]; return w || null;
  }
  function colorOf(v, set) {
    if (set == null || set === '') return null; const s = String(set).trim();
    if (HEX.test(s)) return s;
    const t = tokenOf(s); if (t) { const c = cssVar(v, t); return c || null; }
    return null;
  }
  function rgb(c) {
    if (!c) return null; c = String(c).trim();
    if (HEX.test(c)) { let h = c.slice(1); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    const m = c.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i); if (m) return [+m[1], +m[2], +m[3]];
    return null;
  }
  const toHex = a => '#' + a.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  function mix(a, b, t) { const A = rgb(a), B = rgb(b); if (!A || !B) return t < 0.5 ? a : b; return toHex(A.map((x, i) => x + (B[i] - x) * t)); }
  function contrastText(bg) { const c = rgb(bg); if (!c) return null; const L = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]); return L < 150 ? '#ffffff' : '#14171C'; }

  // ── SQL conditions: checked, then wrapped as CASE WHEN columns ─────────
  function sqlProblem(expr) {
    const s = String(expr == null ? '' : expr);
    if (!s.trim()) return 'empty condition';
    if (s.length > 2000) return 'condition longer than 2000 characters';
    if (/;/.test(s.replace(/'([^']|'')*'/g, "''"))) return 'a condition cannot contain ;';
    if (/--|\/\*|\*\//.test(s.replace(/'([^']|'')*'/g, "''"))) return 'comments (-- or /* */) are not allowed';
    let depth = 0, inQ = false, inD = false;
    for (let i = 0; i < s.length; i++) { const c = s[i];
      if (inQ) { if (c === "'") { if (s[i + 1] === "'") i++; else inQ = false; } continue; }
      if (inD) { if (c === '"') inD = false; continue; }
      if (c === "'") inQ = true; else if (c === '"') inD = true; else if (c === '(') depth++; else if (c === ')') { depth--; if (depth < 0) return 'unbalanced brackets'; } }
    if (inQ || inD) return 'unclosed quote'; if (depth) return 'unbalanced brackets';
    if (/\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|copy|execute|call|do)\b/i.test(s.replace(/'([^']|'')*'/g, "''").replace(/"[^"]*"/g, '""'))) return 'only read expressions are allowed';
    return null;
  }
  function slotKeys(v) { return isObj(v.cond) ? Object.keys(v.cond).sort() : []; }
  // every SQL text in the visual's fx, in a fixed order → _bdc_1, _bdc_2 …
  function sqlList(v) {
    const out = []; if (!enabled(v)) return out;
    slotKeys(v).forEach(k => { const E = v.cond[k]; if (!isObj(E) || E.on === false || E.style !== 'rules') return;
      (E.rules || []).forEach((r, i) => { if (r && typeof r.when === 'string' && !sqlProblem(r.when)) out.push({ id: k + '#' + i, expr: r.when }); }); });
    (v.zones || []).forEach((z, i) => { if (isObj(z) && z.on !== false && typeof z.when === 'string' && z.when.trim() && !sqlProblem(z.when)) out.push({ id: 'zone#' + i, expr: z.when }); });
    return out;
  }
  function colName(v, id) { const L = sqlList(v); const i = L.findIndex(x => x.id === id); return i < 0 ? null : PFX + (i + 1); }
  function wrap(sql, v) {
    if (!v || !sql) return sql; const L = sqlList(v); if (!L.length) return sql;
    const cols = L.map((x, i) => `, CASE WHEN (${x.expr}) THEN 1 ELSE 0 END AS ${PFX}${i + 1}`).join('\n');
    return `SELECT ${PFX}q.*\n${cols}\nFROM (SELECT ${PFX}i.*, row_number() OVER () AS ${PFX}rn FROM (\n${sql}\n) ${PFX}i) ${PFX}q\nORDER BY ${PFX}q.${PFX}rn`;
  }
  // rows back from the database: move the helper columns out of sight (non-enumerable)
  function strip(rows) {
    if (!Array.isArray(rows) || !rows.length) return rows; const r0 = rows[0];
    if (!r0 || typeof r0 !== 'object') return rows;
    const ks = Object.keys(r0).filter(k => k.startsWith(PFX)); if (!ks.length) return rows;
    rows.forEach(r => { if (!r || typeof r !== 'object') return; const f = {};
      ks.forEach(k => { if (k !== PFX + 'rn') f[k] = r[k]; delete r[k]; });
      try { Object.defineProperty(r, SYM, { value: f, enumerable: false, configurable: true, writable: true }); } catch (e) {} });
    return rows;
  }
  const flags = r => (r && r[SYM]) || null;
  const HEAD = `FROM (SELECT ${PFX}i.*, row_number() OVER () AS ${PFX}rn FROM (\n`, TAIL = `\n) ${PFX}i) ${PFX}q\nORDER BY ${PFX}q.${PFX}rn`;
  const isWrapped = sql => typeof sql === 'string' && sql.startsWith(`SELECT ${PFX}q.*`) && sql.endsWith(TAIL) && sql.indexOf(HEAD) > 0;
  function unwrap(sql) { if (!isWrapped(sql)) return sql; const i = sql.indexOf(HEAD) + HEAD.length; return sql.slice(i, sql.length - TAIL.length); }
  let lastError = null; function noteError(e) { lastError = { at: Date.now(), message: (e && e.message) || String(e) }; try { console.warn('fx: condition failed, visual drawn without fx ·', lastError.message); } catch (_) {} }

  // ── parameters and numbers ─────────────────────────────────────────────
  function paramVal(tok) {
    try { const P = (typeof DASH !== 'undefined' && DASH && DASH.params) || []; const p = P.find(x => x && x.token === tok); if (p) { const n = +p.value; return isNaN(n) ? p.value : n; } } catch (e) {}
    return null;
  }
  const num = x => (x == null || x === '' || typeof x === 'boolean') ? null : (typeof x === 'number' ? x : (isNaN(+x) ? null : +x));
  function quantile(sorted, p) { if (!sorted.length) return null; const i = (sorted.length - 1) * Math.max(0, Math.min(1, p)); const lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }

  // ── evaluation context per render ───────────────────────────────────────
  // u = { rows: detail rows, rowKey(r)->label, colKey(r)->label, fieldOf(scope)->field }
  function ctx(v, u) {
    if (!enabled(v) || !isObj(v.cond)) return null;
    const C = v.cond; const keys = slotKeys(v).filter(k => isObj(C[k]) && C[k].on !== false); if (!keys.length) return null;
    const rows = (u && u.rows) || []; const rowKey = (u && u.rowKey) || (() => ''); const colKey = (u && u.colKey) || (() => '');
    const statMemo = new Map();
    const stats = (key, E, field, scope, group) => {
      const mk = key + '|' + field + '|' + group; if (statMemo.has(mk)) return statMemo.get(mk);
      const per = E.per || 'all'; const vals = [];
      rows.forEach(r => {
        if (scope && scope.type === 'ax' && String(rowKey(r)) !== scope.label && String(colKey(r)) !== scope.label) return;
        const g = per === 'row' ? String(rowKey(r)) : per === 'col' ? String(colKey(r)) : '';
        if (g !== group) return; const x = num(r[field]); if (x != null) vals.push(x); });
      vals.sort((a, b) => a - b);
      const s = vals.length ? { mn: vals[0], mx: vals[vals.length - 1], avg: vals.reduce((a, b) => a + b, 0) / vals.length, sorted: vals } : null;
      statMemo.set(mk, s); return s;
    };
    function stopVal(at, st) {
      if (at === 'min') return st ? st.mn : null; if (at === 'max') return st ? st.mx : null; if (at === 'avg') return st ? st.avg : null;
      if (isObj(at)) { if ('num' in at) return num(at.num); if ('pct' in at) return st ? quantile(st.sorted, num(at.pct) / 100) : null;
        if ('param' in at) return num(paramVal(String(at.param))); }
      return num(at);
    }
    function browserRule(w, x, row, st) {
      if (!isObj(w)) return false; const val = (w.field && row) ? num(row[w.field]) : x; if (val == null) return false;
      let ref = null;
      if ('value' in w && !Array.isArray(w.value)) ref = num(w.value);
      if (isObj(w.ref)) { if ('param' in w.ref) ref = num(paramVal(String(w.ref.param))); else if ('stat' in w.ref && st) ref = st[w.ref.stat === 'avg' ? 'avg' : w.ref.stat === 'min' ? 'mn' : 'mx']; else if ('field' in w.ref && row) ref = num(row[w.ref.field]); }
      else if (typeof w.ref === 'string' && row) ref = num(row[w.ref]);
      switch (w.op) {
        case 'lt': return ref != null && val < ref; case 'lte': return ref != null && val <= ref;
        case 'gt': return ref != null && val > ref; case 'gte': return ref != null && val >= ref;
        case 'eq': return ref != null && val === ref; case 'ne': return ref != null && val !== ref;
        case 'between': { const a = Array.isArray(w.value) ? w.value.map(num) : []; return a.length === 2 && a[0] != null && a[1] != null && val >= Math.min(a[0], a[1]) && val <= Math.max(a[0], a[1]); }
        case 'blank': return val == null; default: return false; }
    }
    // result of one fx entry for one mark (raw "set" value, or a colour for scales)
    function evalEntry(key, E, m) {
      const field = E.basedOn || m.field; const x = (E.basedOn && m.row) ? num(m.row[E.basedOn]) : num(m.value);
      if (E.style === 'field') { if (!m.row || !E.field) return null; const w = m.row[E.field]; return (w == null || w === '') ? null : w; }
      if (E.style === 'scale') {
        if (x == null || m.isTot) return null; const per = E.per || 'all';
        const group = per === 'row' ? String(m.rowKey == null ? '' : m.rowKey) : per === 'col' ? String(m.colKey == null ? '' : m.colKey) : '';
        const st = stats(key, E, field, m.scope, group);
        const S = (E.stops || []).map(s => ({ at: stopVal(s.at, st), c: colorOf(v, s.set) })).filter(s => s.at != null && s.c);
        if (!S.length) return null; S.sort((a, b) => a.at - b.at);
        if (x <= S[0].at) return { color: S[0].c }; if (x >= S[S.length - 1].at) return { color: S[S.length - 1].c };
        for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1]; if (x >= a.at && x <= b.at) return { color: mix(a.c, b.c, (x - a.at) / ((b.at - a.at) || 1)) }; }
        return null;
      }
      if (E.style === 'rules') {
        const fl = flags(m.row); let st = null;
        for (let i = 0; i < (E.rules || []).length; i++) { const r = E.rules[i]; if (!r) continue; let hit = false;
          if (typeof r.when === 'string') { if (fl) { const cn = colName(v, key + '#' + i); hit = !!(cn && +fl[cn] === 1); } }
          else if (isObj(r.when)) { if (!st && isObj(r.when.ref) && 'stat' in r.when.ref) st = stats(key, E, field, m.scope, ''); hit = browserRule(r.when, x, m.row, st); }
          if (hit) return r.set == null ? null : r.set; }
        return E.else == null ? null : E.else;
      }
      return null;
    }
    // which entries apply to a cell, least specific first (later wins)
    function cellKeys(m, prop) {
      const ks = [];
      if (m.isTot) { const k = 'tot:' + (m.totKind || 'grandRow') + '.' + prop; if (C[k] && C[k].on !== false) ks.push(k); return ks; }
      const cand = ['*.' + prop];
      if (m.field != null) cand.push('v:' + m.field + '.' + prop);
      if (m.colLabel != null) cand.push('ax:' + m.colLabel + '.' + prop);
      if (m.rowLabel != null) cand.push('ax:' + m.rowLabel + '.' + prop);
      cand.forEach(k => { if (keys.includes(k)) ks.push(k); }); return ks;
    }
    function scopeOf(k) { if (k.startsWith('ax:')) return { type: 'ax', label: k.slice(3, k.lastIndexOf('.')) }; return null; }
    function cell(m) {
      let style = '', prefix = '', bar = null, bg = null, fgSet = false;
      CELL_PROPS.forEach(p => {
        let res = null; cellKeys(m, p).forEach(k => { const r = evalEntry(k, C[k], Object.assign({}, m, { scope: scopeOf(k) })); if (r != null) res = r; });
        if (res == null) return;
        if (COLOR_PROPS[p]) { const c = isObj(res) ? res.color : colorOf(v, res); if (!c) return;
          if (p === 'bg') bg = c; else if (p === 'fg') { style += `color:${c};`; fgSet = true; } else if (p === 'bar') bar = c; return; }
        if (TOGGLE_PROPS[p]) { const on = res === true || res === 1 || res === '1' || String(res).toLowerCase() === 'on' || String(res).toLowerCase() === 'true';
          if (!on) return; if (p === 'bold') style += 'font-weight:700;'; else if (p === 'italic') style += 'font-style:italic;'; else if (p === 'dim') style += 'opacity:.42;'; return; }
        if (p === 'icon') { const ic = iconOf(v, res); if (ic) prefix = ic; }
      });
      if (bg) { style = `background:${bg};` + (fgSet ? '' : `color:${contrastText(bg) || 'inherit'};`) + style; }
      if (!style && !prefix && !bar) return null;
      return { style, prefix, bar };
    }
    // charts: colour of one item (bar, point, slice)
    function item(m, prop) {
      let res = null; const tryK = k => { if (keys.includes(k)) { const r = evalEntry(k, C[k], m); if (r != null) res = r; } };
      tryK(prop); if (m.series != null) tryK('series:' + m.series + '.' + prop);
      if (res == null) return null; return isObj(res) ? res.color : colorOf(v, res);
    }
    // matrix column header: the first rule hit by any detail row of that column wins (rules only)
    const headMemo = new Map();
    function colHead(label) {
      if (label == null || !keys.some(k => k.startsWith('hdr:col.'))) return null; const L = String(label);
      if (headMemo.has(L)) return headMemo.get(L);
      const inCol = rows.filter(r => String(colKey(r)) === L); let style = '', bg = null, fgSet = false;
      ['bg', 'fg', 'bold', 'italic'].forEach(p => { const k = 'hdr:col.' + p; if (!keys.includes(k) || C[k].style !== 'rules') return;
        let res = null; for (const r of inCol) { const x = evalEntry(k, C[k], { row: r, value: null, field: null, isTot: false, scope: null }); if (x != null) { res = x; break; } }
        if (res == null) return;
        if (p === 'bg' || p === 'fg') { const c = colorOf(v, res); if (!c) return; if (p === 'bg') bg = c; else { style += `color:${c};`; fgSet = true; } return; }
        const on = res === true || res === 1 || res === '1' || String(res).toLowerCase() === 'on' || String(res).toLowerCase() === 'true';
        if (on) style += p === 'bold' ? 'font-weight:700;' : 'font-style:italic;'; });
      if (bg) style = `background:${bg};` + (fgSet ? '' : `color:${contrastText(bg) || 'inherit'};`) + style;
      const out = style || null; headMemo.set(L, out); return out;
    }
    return { cell, item, colHead, has: p => keys.some(k => k === p || k.endsWith('.' + p)), keys };
  }
  function iconOf(v, res) {
    let icon = null, color = null;
    if (isObj(res)) { icon = res.icon; color = res.color; }
    else if (typeof res === 'string') { const i = res.indexOf('|'); if (i > 0) { icon = res.slice(0, i); color = res.slice(i + 1); } else icon = res; }
    if (!icon) return null; icon = String(icon).trim(); if (ICONS[icon]) icon = ICONS[icon];
    const emoji = /^\p{Extended_Pictographic}(️)?(‍\p{Extended_Pictographic}(️)?)*$/u;
    if (!ICON_OK.has(icon) && !emoji.test(icon)) return null;
    const c = color ? colorOf(v, color) : null;
    return `<span class="bdc-ic" style="margin-right:4px${c ? ';color:' + c : ''}">${H(icon)}</span>`;
  }

  // ── tables / matrices: one call per renderer ────────────────────────────
  // table: rows = detail rows; columns are fields. matrix: legacy row/col/v or fields.
  function tableCtx(v, rows, firstCol) { return ctx(v, { rows: rows || [], rowKey: r => r[firstCol], colKey: () => '' }); }
  function pivotCtx(v, det, RF, CF) { return ctx(v, { rows: det || [], rowKey: r => RF && RF.length ? r[RF[0]] : '', colKey: r => CF && CF.length ? r[CF[0]] : '' }); }
  function hiddenCols(v) { const s = new Set(); if (!enabled(v) || !isObj(v.cond)) return s; Object.values(v.cond).forEach(E => { if (isObj(E) && E.on !== false && E.style === 'field' && E.field) s.add(E.field); }); return s; }

  // ── charts ─────────────────────────────────────────────────────────────
  // series built by renderChart; rows = SQL rows; info = {cats, XC, YC, SC, hasSeries, horiz, baseLine}
  function chart(v, rows, series, info) {
    if (!enabled(v)) return; const X = info.XC || 'k', Y = info.YC || 'v', S = info.SC || 'series';
    const cats = info.cats || [];
    const byKey = new Map(); (rows || []).forEach(r => { const k = (info.hasSeries ? String(r[S]) : '') + '\u0001' + String(r[X]); if (!byKey.has(k)) byKey.set(k, r); });
    const K = ctx(v, { rows: rows || [], rowKey: r => r[X], colKey: r => info.hasSeries ? r[S] : '' });
    if (K) {
      series.forEach((s, si) => {
        if (!s || !Array.isArray(s.data) || s.silent) return; const nm = info.hasSeries ? String(s.name) : null; const isLine = s.type === 'line';
        const pcs = []; let any = false;
        s.data = s.data.map((d, i) => {
          const isO = isObj(d); const val = isO ? d.value : d; const cat = cats[i]; const row = byKey.get((info.hasSeries ? nm : '') + '\u0001' + String(cat)) || null;
          const m = { value: val, row, field: Y, series: nm, rowKey: cat, colKey: nm || '' };
          const c = item(K, m, 'color'), lc = item(K, m, 'label');
          if (isLine) pcs.push(c);
          if (!c && !lc) return d; any = true;
          const o = isO ? Object.assign({}, d) : { value: d };
          if (c) o.itemStyle = Object.assign({}, o.itemStyle || {}, { color: c });
          if (lc) o.label = Object.assign({}, o.label || {}, { color: lc });
          return o; });
        if (isLine && any && pcs.some(Boolean)) {
          const base = (s.lineStyle && typeof s.lineStyle.color === 'string') ? s.lineStyle.color : ((s.itemStyle && typeof s.itemStyle.color === 'string') ? s.itemStyle.color : cssVar(v, '--k-series-1'));
          s.__bdcPieces = pcs.map((c, i) => ({ gte: i - 0.5, lt: i + 0.5, color: c || base }));
          if (s.lineStyle && typeof s.lineStyle.color === 'string') { s.lineStyle = Object.assign({}, s.lineStyle); delete s.lineStyle.color; }   // a fixed line colour would hide the segments
        } });
      const vm = []; series.forEach((s, si) => { if (s.__bdcPieces) { vm.push({ show: false, type: 'piecewise', dimension: 0, seriesIndex: si, pieces: s.__bdcPieces }); delete s.__bdcPieces; } });
      if (vm.length) info.visualMap = vm;
    }
    zones(v, rows, series, info);
  }
  function item(K, m, prop) { try { return K.item(m, prop); } catch (e) { return null; } }
  function zoneVal(x, series) {
    if (x == null || x === '') return null; if (typeof x === 'number') return x;
    const s = String(x).trim(); if (/^\$\w+$/.test(s)) return num(paramVal(s));
    if (s === 'avg' || s === 'min' || s === 'max') { const vals = []; series.forEach(se => { if (se && Array.isArray(se.data) && !se.silent) se.data.forEach(d => { const n = num(isObj(d) ? d.value : d); if (n != null) vals.push(n); }); });
      if (!vals.length) return null; return s === 'avg' ? vals.reduce((a, b) => a + b, 0) / vals.length : s === 'min' ? Math.min(...vals) : Math.max(...vals); }
    return num(s);
  }
  function zones(v, rows, series, info) {
    const Z = Array.isArray(v.zones) ? v.zones.filter(z => isObj(z) && z.on !== false) : []; if (!Z.length || !series.length) return;
    const host = series.find(s => s && !s.silent) || series[0]; if (!host) return;
    const cats = info.cats || []; const X = info.XC || 'k'; const catAx = info.horiz ? 'yAxis' : 'xAxis', valAx = info.horiz ? 'xAxis' : 'yAxis';
    const data = []; let openEnds = false; const catIdx = [];   // catIdx: zones on categories, widened to whole bands after the draw
    Z.forEach((z, zi) => {
      const col = colorOf(v, z.color || 'muted') || '#8a8f98'; const op = z.opacity != null ? Math.max(0, Math.min(1, +z.opacity)) : 0.12;
      const style = { color: col, opacity: op }; const label = z.label ? { show: true, position: info.horiz ? 'insideRight' : 'insideTop', color: col, fontSize: 10, fontWeight: 700, formatter: String(z.label) } : { show: false };
      if ((z.axis || 'x') === 'y') { let a = zoneVal(z.from, series), b = zoneVal(z.to, series); if (a == null && b == null) return;
        if (a != null && b != null && a > b) { const t = a; a = b; b = t; }
        const p1 = {}, p2 = {}; p1[valAx] = a == null ? 'min' : a; p2[valAx] = b == null ? 'max' : b;
        if (a == null || b == null) openEnds = true;   // an open end reaches the edge of the plot: fixed after the first draw (post)
        p1.itemStyle = style; p1.label = label; data.push([p1, p2]); return; }
      let runs = [];
      if (typeof z.when === 'string' && z.when.trim()) {
        const cn = colName(v, 'zone#' + zi); if (!cn) return; const on = new Set();
        (rows || []).forEach(r => { const f = flags(r); if (f && +f[cn] === 1) on.add(String(r[X])); });
        let cur = null; cats.forEach(c => { if (on.has(String(c))) { if (!cur) cur = { a: c, b: c }; else cur.b = c; } else if (cur) { runs.push(cur); cur = null; } }); if (cur) runs.push(cur);
      } else {
        const ia = z.from == null || z.from === '' ? 0 : cats.map(String).indexOf(String(z.from)); const ib = z.to == null || z.to === '' ? cats.length - 1 : cats.map(String).indexOf(String(z.to));
        if (ia < 0 || ib < 0) return; runs.push({ a: cats[Math.min(ia, ib)], b: cats[Math.max(ia, ib)] });
      }
      runs.forEach(rn => { const p1 = {}, p2 = {}; p1[catAx] = rn.a; p2[catAx] = rn.b; p1.itemStyle = style; p1.label = label; catIdx.push(data.length); data.push([p1, p2]); });
    });
    if (!data.length) return;
    const prev = host.markArea && Array.isArray(host.markArea.data) ? host.markArea.data : [];
    const all = prev.concat(data), catSet = new Set(catIdx.map(k => k + prev.length));
    host.markArea = Object.assign({}, host.markArea || {}, { silent: true, z: 0, data: all });
    if (!openEnds && !catSet.size) return;
    const hostIdx = series.indexOf(host), axName = info.horiz ? 'xAxis' : 'yAxis';
    // After the draw: 'min' / 'max' become the real value-axis extent, and a zone on categories covers whole bands
    // (half a band before its first category to half a band after its last one, clipped to the plot), so one month is visible too.
    const fix = ch => { try {
      const opt = ch.getOption(), hs = opt && opt.series && opt.series[hostIdx];
      if (!hs || !hs.markArea || !Array.isArray(hs.markArea.data) || hs.markArea.data.length !== all.length) { if (ch.__bdcZoneFin) { ch.off('finished', ch.__bdcZoneFin); ch.__bdcZoneFin = null; } return; }
      let nd = all;
      if (openEnds) { const cmp = ch.getModel().getComponent(axName, 0); const ext = cmp && cmp.axis && cmp.axis.scale.getExtent();
        if (ext) nd = nd.map(pair => pair.map(p => { const q = Object.assign({}, p); if (q[valAx] === 'min') q[valAx] = ext[0]; if (q[valAx] === 'max') q[valAx] = ext[1]; return q; })); }
      if (catSet.size) {
        const g = ch.getModel().getComponent('grid', 0), rect = g && g.coordinateSystem && g.coordinateSystem.getRect();
        const ac = ch.getModel().getComponent(catAx, 0), ax = ac && ac.axis;
        if (rect && ax) { const bw = ax.getBandWidth() || 0, f = {}; f[catAx + 'Index'] = 0;
          nd = nd.map((pair, k) => { if (!catSet.has(k)) return pair;
            const pa = ch.convertToPixel(f, pair[0][catAx]), pb = ch.convertToPixel(f, pair[1][catAx]);
            if (typeof pa !== 'number' || typeof pb !== 'number' || isNaN(pa) || isNaN(pb)) return pair;
            const p1 = Object.assign({}, pair[0]); delete p1[catAx];
            if (!info.horiz) { p1.x = Math.max(rect.x, Math.min(pa, pb) - bw / 2); p1.y = rect.y;
              return [p1, { x: Math.min(rect.x + rect.width, Math.max(pa, pb) + bw / 2), y: rect.y + rect.height }]; }
            p1.y = Math.max(rect.y, Math.min(pa, pb) - bw / 2); p1.x = rect.x;
            return [p1, { y: Math.min(rect.y + rect.height, Math.max(pa, pb) + bw / 2), x: rect.x + rect.width }]; }); } }
      const key = JSON.stringify(nd.map(pair => pair.map(o => [o.x, o.y, o.xAxis, o.yAxis])));
      if (ch.__bdcZoneKey === key) return; ch.__bdcZoneKey = key;
      ch.setOption({ series: series.map((s, k) => k === hostIdx ? { markArea: { data: nd } } : {}) });
    } catch (e) {} };
    info.post = ch => { ch.__bdcZoneKey = null; if (ch.__bdcZoneFin) { ch.off('finished', ch.__bdcZoneFin); ch.__bdcZoneFin = null; }
      fix(ch); if (catSet.size) { ch.__bdcZoneFin = () => fix(ch); ch.on('finished', ch.__bdcZoneFin); } };   // 'finished' runs again after a resize or a merged ECharts option
  }
  function pie(v, rows, data, XC, YC) {
    if (!enabled(v)) return; const K = ctx(v, { rows: rows || [], rowKey: r => r[XC], colKey: () => '' }); if (!K) return;
    data.forEach((d, i) => { const row = rows[i]; const m = { value: d.value, row, field: YC, rowKey: d.name, colKey: '' };
      const c = item(K, m, 'color'), lc = item(K, m, 'label');
      if (c) d.itemStyle = Object.assign({}, d.itemStyle || {}, { color: c }); if (lc) d.label = Object.assign({}, d.label || {}, { color: lc }); });
  }

  // ── a sentence for any fx (hover text / summary list) ───────────────────
  function sentence(key, E) {
    if (!isObj(E)) return ''; const where = slotLabel(key);
    if (E.style === 'scale') { const st = (E.stops || []).map(s => `${stopTxt(s.at)} → ${setTxt(s.set)}`).join(' · '); return `${where}: colour scale (${st})${E.per && E.per !== 'all' ? ', per ' + E.per : ''}.`; }
    if (E.style === 'field') return `${where}: value taken from the SQL column ${E.field || '?'}.`;
    if (E.style === 'rules') { const rs = (E.rules || []).map(r => `if ${typeof r.when === 'string' ? r.when : browserTxt(r.when)} → ${setTxt(r.set)}`).join('; ');
      return `${where}: ${rs || 'no rules'}${E.else != null ? '; else → ' + setTxt(E.else) : ''}.`; }
    return where;
  }
  function stopTxt(at) { if (isObj(at)) { if ('num' in at) return String(at.num); if ('pct' in at) return 'P' + at.pct; if ('param' in at) return at.param; } return String(at); }
  function setTxt(s) { if (s === true) return 'on'; if (s === false) return 'off'; if (isObj(s)) return (s.icon || '') + (s.color ? ' ' + s.color : ''); return String(s == null ? 'fixed' : s).replace(/\|/, ' ').replace(/--k-/g, ''); }
  function browserTxt(w) { if (!isObj(w)) return '?'; const ops = { lt: '<', lte: '≤', gt: '>', gte: '≥', eq: '=', ne: '≠', between: 'between', blank: 'is empty' };
    const ref = isObj(w.ref) ? (w.ref.param || (w.ref.stat ? w.ref.stat + ' of group' : w.ref.field)) : (w.ref || (Array.isArray(w.value) ? w.value.join(' and ') : w.value));
    return `${w.field || 'value'} ${ops[w.op] || w.op} ${ref == null ? '' : ref}`; }
  const PROP_LABEL = { bg: 'background', fg: 'text colour', bold: 'bold', italic: 'italic', dim: 'dim', icon: 'icon', bar: 'data bar', color: 'colour', label: 'label colour' };
  function slotLabel(key) {
    const dot = key.lastIndexOf('.'); const sc = dot < 0 ? key : key.slice(0, dot), p = dot < 0 ? key : key.slice(dot + 1);
    const pl = PROP_LABEL[p] || p;
    if (key === 'color') return 'Bar / point colour'; if (key === 'label') return 'Data label colour';
    if (sc === '*') return 'All values · ' + pl; if (sc.startsWith('v:')) return sc.slice(2) + ' · ' + pl; if (sc.startsWith('ax:')) return sc.slice(3) + ' · ' + pl;
    if (sc.startsWith('tot:')) return ({ grandRow: 'Grand total row', grandCol: 'Grand total column', sub: 'Subtotals' }[sc.slice(4)] || sc) + ' · ' + pl;
    if (sc.startsWith('series:')) return 'Series ' + sc.slice(7) + ' · ' + pl;
    return key;
  }

  const api = { version: '1.0.0', SYM, PFX, enabled, hasCond, wrap, strip, flags, isWrapped, unwrap, noteError, get lastError() { return lastError; }, sqlProblem, sqlList, colName, ctx, tableCtx, pivotCtx, hiddenCols,
    chart, pie, colorOf, tokenOf, contrastText, mix, iconOf, sentence, slotLabel, TOKENS, WORDS, ICON_SETS, ICONS, H };
  window.BDCond = api;
})();

/* ════════════════════════════════════════════════════════════════════════
   fx EDITOR (only used inside the visual editor). Adds:
   · a "Conditional formatting (fx)" section at the top of Formato: report switch,
     list of the visual's fx, "+ Add fx" picker, and Background zones for charts;
   · small fx buttons next to the existing controls (heat, bar, ▲▼, colour);
   · the fx panel (style · based on · stops / rules / field · Check · OK).
   Every change is written to the visual being edited and repaints the preview;
   Cancel in the panel restores the previous fx, Cancelar in the editor restores all.
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const B = window.BDCond; if (!B) return;
  const H = B.H; const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const CHART_TYPES = { bar: 1, line: 1, area: 1, combo: 1, pie: 1, donut: 1 };
  const ZONE_TYPES = { bar: 1, line: 1, area: 1, combo: 1 };
  const CELL_TYPES = { table: 1, matrix: 1 };
  const PROPS = [['bg', 'Background', 'colour'], ['fg', 'Text colour', 'colour'], ['bold', 'Bold', 'toggle'], ['italic', 'Italic', 'toggle'], ['dim', 'Dim (faded)', 'toggle'], ['icon', 'Icon', 'icon'], ['bar', 'Data bar colour', 'colour']];
  const kindOf = key => { const p = key.slice(key.lastIndexOf('.') + 1); if (key === 'color' || key === 'label' || /\.color$/.test(key)) return 'colour'; const f = PROPS.find(x => x[0] === p); return f ? f[2] : 'colour'; };
  const qi = name => /^[a-z_][a-z0-9_]*$/.test(name) ? name : '"' + String(name).replace(/"/g, '""') + '"';
  const cur = () => (typeof CP === 'function' && typeof _editIdx !== 'undefined') ? CP().visuals[_editIdx] : null;
  let _pvT = null; const preview = () => { clearTimeout(_pvT); _pvT = setTimeout(() => { try { fsPreview(); } catch (e) {} }, 120); };
  const css = `
  .bdc-fx{font:italic 700 11.5px Georgia,serif;border:1px solid var(--border,#d6dde4);background:#fff;color:#5E6672;border-radius:6px;padding:2px 6px;cursor:pointer;line-height:1.2;flex:0 0 auto}
  .bdc-fx.on{background:#1E3A5F;color:#fff;border-color:#1E3A5F}
  .bdc-list{display:flex;flex-direction:column;gap:5px;margin:6px 0}
  .bdc-item{display:flex;align-items:center;gap:8px;border:1px solid var(--border,#d6dde4);border-radius:8px;padding:6px 8px;font-size:12px;background:#fff}
  .bdc-item .t{flex:1;min-width:0}
  .bdc-ov{position:fixed;top:0;right:0;bottom:0;width:min(600px,96vw);z-index:2147483000;background:#fff;box-shadow:-10px 0 34px rgba(16,40,50,.22);display:flex;flex-direction:column;font-size:13px;color:#14171C}
  .bdc-ov .bdc-hd{background:#1E3A5F;color:#fff;padding:12px 16px;display:flex;align-items:center;gap:10px}
  .bdc-ov .body{flex:1;overflow:auto;padding:14px 16px;display:flex;flex-direction:column;gap:12px}
  .bdc-ov .bdc-ft{border-top:1px solid #e2e7ea;padding:10px 16px;display:flex;gap:8px;justify-content:flex-end;align-items:center}
  .bdc-lab{font-size:11px;font-weight:700;color:#6b7480;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px;display:block}
  .bdc-styles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .bdc-st{border:1px solid #c9d1dc;border-radius:10px;background:#fff;padding:8px 10px;text-align:left;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:2px}
  .bdc-st.on{border:2px solid #3D65A8;background:#EEF3FB}
  .bdc-st small{color:#6b7480;font-size:11px}
  .bdc-rule{border:1px solid #dce2ea;border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px}
  .bdc-sql{width:100%;min-height:40px;font:12.5px ui-monospace,Menlo,Consolas,monospace;background:#0F1B2D;color:#DCE7F7;border:1px solid #9DB4CF;border-radius:8px;padding:7px 9px;box-sizing:border-box;resize:vertical}
  .bdc-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .bdc-err{color:#b4322a;font-size:12px}
  .bdc-ok{background:#F1F9F1;border:1px solid #B7DDB9;border-radius:8px;padding:8px 10px;font-size:12.5px}
  .bdc-say{background:#EEF3FB;border-radius:8px;padding:8px 10px;font-size:12.5px;color:#1E3A5F}
  .bdc-sw{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid rgba(0,0,0,.15);vertical-align:-2px}
  .bdc-ov select,.bdc-ov input[type=text],.bdc-ov input[type=number]{font:inherit;font-size:12.5px;border:1px solid #c9d1dc;border-radius:6px;padding:4px 6px;background:#fff;max-width:100%}
  .bdc-ov button.b{font:inherit;font-size:12.5px;border:1px solid #c9d1dc;background:#fff;border-radius:7px;padding:5px 10px;cursor:pointer}
  .bdc-ov button.p{background:#1E3A5F;color:#fff;border-color:#1E3A5F;font-weight:600}
  .bdc-zone{border:1px solid var(--border,#d6dde4);border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;gap:5px;background:#fff;font-size:12px}
  .bdc-zone select,.bdc-zone input{font:inherit;font-size:12px}
  #bdc-sec select,#bdc-sec input[type=text],#bdc-sec input[type=number]{width:auto !important;max-width:100%}
  #bdc-sec .bdc-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}`;
  function ensureCss() { if (document.getElementById('bdc-css')) return; const s = document.createElement('style'); s.id = 'bdc-css'; s.textContent = css; document.head.appendChild(s); }

  // ── what the visual returns (columns, labels, series) ────────────────────
  async function info(v) {
    const out = { cols: [], rows: [], labelsR: [], labelsC: [], series: [], cats: [], fields: [] };
    try { const sql = applyRF(applyWhere(effSQL(v), null, v), v); const rows = await q(sql); out.rows = rows; out.cols = rows.length ? Object.keys(rows[0]) : []; } catch (e) { out.error = e.message; }
    try { const ms = (typeof MX_STATE !== 'undefined' && MX_STATE[v.id]) || {}; out.labelsR = ms.rowLabels || []; out.labelsC = ms.colLabels || []; } catch (e) {}
    if (v.type === 'matrix') { try { const c = pvCfg(pvFromLegacy(v)); out.fields = c.VALS.map(x => x.field); out.RF = c.RF; out.CF = c.CF;
      if (!out.labelsR.length && out.rows.length && c.RF.length) out.labelsR = [...new Set(out.rows.map(r => String(r[c.RF[0]])))];
      if (!out.labelsC.length && out.rows.length && c.CF.length) out.labelsC = [...new Set(out.rows.map(r => String(r[c.CF[0]])))]; } catch (e) {} }
    if (v.type === 'table') out.fields = out.cols.filter(c => c !== '_rowkind');
    if (CHART_TYPES[v.type]) { const X = v.x2 || 'k', S = v.series || 'series'; out.cats = [...new Set(out.rows.map(r => String(r[X])))]; if (out.rows.length && S in out.rows[0]) out.series = [...new Set(out.rows.map(r => String(r[S])))]; }
    return out;
  }
  // every place an fx can sit, for the "+ Add fx" picker
  function slotList(v, I) {
    const L = [];
    if (CELL_TYPES[v.type]) {
      const scopes = [['*', 'All values']];
      (I.fields || []).forEach(f => scopes.push(['v:' + f, (v.type === 'table' ? 'Column ' : 'Value ') + f]));
      if (v.type === 'matrix') { (I.labelsR || []).forEach(l => scopes.push(['ax:' + l, 'Row ' + l])); (I.labelsC || []).forEach(l => scopes.push(['ax:' + l, 'Column ' + l])); }
      scopes.push(['tot:grandRow', 'Grand total row']); if (v.type === 'matrix') { scopes.push(['tot:grandCol', 'Grand total column']); scopes.push(['tot:sub', 'Subtotals']); }
      return { scopes, props: PROPS.map(p => [p[0], p[1]]) };
    }
    if (CHART_TYPES[v.type]) {
      const scopes = [['', v.type === 'pie' || v.type === 'donut' ? 'All slices' : 'All bars / points']]; (I.series || []).forEach(s => scopes.push(['series:' + s, 'Series ' + s]));
      return { scopes, props: [['color', 'Colour'], ['label', 'Data label colour']] };
    }
    return null;
  }
  const keyOf = (scope, prop) => CHART_TYPES[cur() && cur().type] ? (scope ? scope + '.' + prop : prop) : scope + '.' + prop;

  // ── colour / value choosers ──────────────────────────────────────────────
  function colourChooser(v, val, allowKeep, onChange) {
    const wrap = document.createElement('span'); wrap.className = 'bdc-row'; wrap.style.gap = '4px';
    const sw = document.createElement('span'); sw.className = 'bdc-sw';
    const sel = document.createElement('select');
    const isHex = typeof val === 'string' && /^#/.test(val);
    let html = allowKeep ? `<option value="__keep"${val == null ? ' selected' : ''}>keep the fixed colour</option>` : '';
    html += '<optgroup label="Theme colours · follow the theme">' + B.TOKENS.map(t => `<option value="${t}"${val === t || B.tokenOf(val) === t ? ' selected' : ''}>${t.replace('--k-', '')}</option>`).join('') + '</optgroup>';
    html += `<optgroup label="Your own colour · fixed"><option value="__hex"${isHex ? ' selected' : ''}>custom colour…</option></optgroup>`;
    sel.innerHTML = html;
    const pick = document.createElement('input'); pick.type = 'color'; pick.value = isHex && val.length === 7 ? val : '#1E3A5F'; pick.style.cssText = 'width:30px;height:24px;padding:0;border:1px solid #c9d1dc;border-radius:5px;display:' + (isHex ? '' : 'none');
    const paint = () => { const x = sel.value === '__hex' ? pick.value : sel.value === '__keep' ? null : sel.value; sw.style.background = x ? (B.colorOf(v, x) || '#fff') : 'repeating-linear-gradient(45deg,#fff,#fff 3px,#e5e8ec 3px,#e5e8ec 6px)'; return x; };
    sel.onchange = () => { pick.style.display = sel.value === '__hex' ? '' : 'none'; onChange(paint()); };
    pick.oninput = () => onChange(paint());
    paint(); wrap.append(sw, sel, pick); return wrap;
  }
  function iconChooser(v, val, allowKeep, onChange) {
    const wrap = document.createElement('span'); wrap.className = 'bdc-row'; wrap.style.gap = '4px';
    let icon = null, color = null; if (typeof val === 'string') { const i = val.indexOf('|'); icon = i > 0 ? val.slice(0, i) : val; color = i > 0 ? val.slice(i + 1) : null; } else if (isObj(val)) { icon = val.icon; color = val.color; }
    const sel = document.createElement('select'); const list = ['▲', '▼', '►', '●', '✔', '✖', '★', '⚠', '⚑'];
    sel.innerHTML = (allowKeep ? `<option value="__none"${!icon ? ' selected' : ''}>no icon</option>` : '') + list.map(x => `<option${icon === x ? ' selected' : ''}>${x}</option>`).join('') + `<option value="__emoji"${icon && !list.includes(icon) ? ' selected' : ''}>emoji…</option>`;
    const em = document.createElement('input'); em.type = 'text'; em.maxLength = 8; em.placeholder = '🔥'; em.style.width = '46px'; em.value = icon && !list.includes(icon) ? icon : ''; em.style.display = icon && !list.includes(icon) ? '' : 'none';
    let col = color; const cc = colourChooser(v, color ? (B.tokenOf(color) || color) : '--k-accent', false, c => { col = c; emit(); });
    const emit = () => { const ic = sel.value === '__none' ? null : sel.value === '__emoji' ? em.value.trim() : sel.value; onChange(ic ? ic + (col ? '|' + col : '') : null); };
    sel.onchange = () => { em.style.display = sel.value === '__emoji' ? '' : 'none'; emit(); }; em.oninput = emit;
    wrap.append(sel, em, cc); return wrap;
  }
  function toggleChooser(val, allowKeep, onChange) {
    const sel = document.createElement('select'); sel.innerHTML = (allowKeep ? `<option value="__keep"${val == null ? ' selected' : ''}>leave as it is</option>` : '') + `<option value="on"${val === true ? ' selected' : ''}>on</option><option value="off"${val === false ? ' selected' : ''}>off</option>`;
    sel.onchange = () => onChange(sel.value === '__keep' ? null : sel.value === 'on'); return sel;
  }
  function valueChooser(v, kind, val, allowKeep, onChange) { return kind === 'icon' ? iconChooser(v, val, allowKeep, onChange) : kind === 'toggle' ? toggleChooser(val, allowKeep, onChange) : colourChooser(v, val, allowKeep, onChange); }

  // ── the fx panel ─────────────────────────────────────────────────────────
  function defaults(kind) {
    if (kind === 'colour') return { on: true, style: 'scale', per: 'all', stops: [{ at: 'min', set: '--k-heat-from' }, { at: 'max', set: '--k-heat-to' }] };
    if (kind === 'icon') return { on: true, style: 'rules', rules: [{ when: 'v >= 0', set: '▲|--k-pos' }], else: '▼|--k-neg' };
    return { on: true, style: 'rules', rules: [{ when: 'v < 0', set: true }], else: null };
  }
  async function open(key) {
    const v = cur(); if (!v) return; ensureCss(); close();
    v.cond = isObj(v.cond) ? v.cond : {}; const existed = isObj(v.cond[key]); const before = existed ? JSON.parse(JSON.stringify(v.cond[key])) : null;
    const kind = kindOf(key); const E = existed ? v.cond[key] : (v.cond[key] = defaults(kind)); E.on = E.on !== false;
    const I = await info(v);
    const ov = document.createElement('div'); ov.className = 'bdc-ov'; ov.id = 'bdc-ov';
    ov.innerHTML = `<div class="bdc-hd"><b style="font:italic 700 16px Georgia,serif">fx</b><b style="flex:1">${H(B.slotLabel(key))}</b><span style="font-size:12px;opacity:.85">conditional formatting</span></div><div class="body"></div><div class="bdc-ft"><button class="b" data-a="rm" style="margin-right:auto">Remove fx</button><button class="b" data-a="cancel">Cancel</button><button class="b p" data-a="ok">OK</button></div>`;
    document.body.appendChild(ov);
    const body = ov.querySelector('.body');
    const changed = () => { v.cond[key] = E; draw(); preview(); };
    ov.querySelector('[data-a=ok]').onclick = () => { close(); refresh(); };
    ov.querySelector('[data-a=cancel]').onclick = () => { if (before) v.cond[key] = before; else delete v.cond[key]; if (!Object.keys(v.cond).length) delete v.cond; close(); refresh(); preview(); };
    ov.querySelector('[data-a=rm]').onclick = () => { delete v.cond[key]; if (!Object.keys(v.cond).length) delete v.cond; close(); refresh(); preview(); };
    const numCols = I.cols.filter(c => I.rows.some(r => typeof r[c] === 'number'));
    function draw() {
      body.innerHTML = '';
      // 1 · style
      const st = document.createElement('div'); st.innerHTML = `<span class="bdc-lab">Format style · what kind of formatting</span>`;
      const grid = document.createElement('div'); grid.className = 'bdc-styles';
      const opts = kind === 'colour' ? [['scale', '▤ Colour scale', 'low → high colours'], ['rules', 'if  Rules', 'SQL condition → colour'], ['field', '{ } Field value', 'colour from a SQL column']]
        : kind === 'icon' ? [['rules', '●●● Icon rules', 'condition → icon'], ['field', '{ } Field value', 'icon from a SQL column']]
        : [['rules', 'if  Rules', 'SQL condition → on / off'], ['field', '{ } Field value', 'on/off from a SQL column']];
      opts.forEach(([id, l, h]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bdc-st' + (E.style === id ? ' on' : ''); b.innerHTML = `<b>${H(l)}</b><small>${H(h)}</small>`;
        b.onclick = () => { if (E.style === id) return; E.style = id; if (id === 'scale' && !E.stops) E.stops = defaults('colour').stops; if (id === 'rules' && !E.rules) { E.rules = [{ when: 'v < 0', set: kind === 'colour' ? '--k-bad' : kind === 'icon' ? '▼|--k-neg' : true }]; } if (id === 'field' && !E.field) E.field = I.cols.find(c => /^_/.test(c)) || ''; changed(); };
        grid.appendChild(b); });
      st.appendChild(grid); body.appendChild(st);
      if (kind === 'icon' && E.style === 'rules') { const ps = document.createElement('div'); ps.className = 'bdc-row'; ps.innerHTML = '<span class="bdc-lab" style="margin:0">Icon sets</span>';
        Object.entries(B.ICON_SETS).forEach(([k, s]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = s.label; b.onclick = () => {
          const col = I.cols.includes('v') ? 'v' : qi(numCols[0] || 'v'); const it = s.items;
          if (it.length === 3) { E.rules = [{ when: `${col} >= 0.85`, set: it[0].icon + '|' + it[0].color }, { when: `${col} >= 0.70`, set: it[1].icon + '|' + it[1].color }]; E.else = it[2].icon + '|' + it[2].color; }
          else if (it.length === 2) { E.rules = [{ when: `${col} >= 0`, set: it[0].icon + '|' + it[0].color }]; E.else = it[1].icon + '|' + it[1].color; }
          else { E.rules = [{ when: `rank() over (order by ${col} desc) <= 3`, set: it[0].icon + '|' + it[0].color }]; E.else = null; }
          changed(); }; ps.appendChild(b); }); body.appendChild(ps); }
      // 2 · options
      const op = document.createElement('div'); op.className = 'bdc-row';
      if (E.style === 'scale') {
        op.innerHTML = `<label>Based on <select data-k="basedOn"><option value="">this value</option>${numCols.map(c => `<option${E.basedOn === c ? ' selected' : ''}>${H(c)}</option>`).join('')}</select></label>
          <label>Calculate per <select data-k="per"><option value="all"${(E.per || 'all') === 'all' ? ' selected' : ''}>whole visual</option><option value="row"${E.per === 'row' ? ' selected' : ''}>each row</option><option value="col"${E.per === 'col' ? ' selected' : ''}>each column / series</option></select></label>`;
        op.querySelectorAll('select').forEach(s => s.onchange = () => { const k = s.dataset.k; if (s.value) E[k] = s.value; else delete E[k]; changed(); });
      }
      body.appendChild(op);
      // 3 · content
      if (E.style === 'scale') body.appendChild(scaleUI(v, E, changed));
      if (E.style === 'rules') body.appendChild(rulesUI(v, E, kind, I, numCols, changed));
      if (E.style === 'field') { const f = document.createElement('div'); f.innerHTML = `<span class="bdc-lab">Column of the SQL with the ${kind === 'icon' ? 'icon' : kind === 'toggle' ? 'on/off value' : 'colour'}</span>`;
        const s = document.createElement('select'); s.innerHTML = '<option value="">choose…</option>' + I.cols.map(c => `<option${E.field === c ? ' selected' : ''}>${H(c)}</option>`).join(''); s.onchange = () => { E.field = s.value; changed(); };
        f.appendChild(s); f.insertAdjacentHTML('beforeend', `<div style="font-size:12px;color:#5E6672;margin-top:6px;line-height:1.5">Each row returns a ${kind === 'icon' ? 'icon (▲ ▼ ● ✔ ★, one emoji, optional <code>|good</code> colour)' : kind === 'toggle' ? 'true / false' : 'theme word (good, warn, bad, accent, muted, good-soft…) or a #hex'}. Unknown values keep the fixed format. In a table, this column is hidden automatically. Example in Datos:<br><code>, case when v &gt;= 0.85 then 'good' else 'bad' end as _cf</code></div>`); body.appendChild(f); }
      // 4 · scope (cells)
      if (key.indexOf('.') > 0 && !key.startsWith('tot:') && !key.startsWith('series:')) { const sc = document.createElement('div'); sc.style.cssText = 'font-size:12px;color:#5E6672'; sc.textContent = 'Applies to detail cells. Totals have their own fx (Grand total row / column, Subtotals).'; body.appendChild(sc); }
      if (key.startsWith('tot:') && E.style !== 'rules') { const n = document.createElement('div'); n.className = 'bdc-err'; n.textContent = 'Totals the tool calculates are not in the SQL: use Rules with the simple form (browser) here. Totals written by your SQL (_rowkind) also accept SQL rules.'; body.appendChild(n); }
      body.insertAdjacentHTML('beforeend', `<div class="bdc-say"><b>Reads as:</b> ${H(B.sentence(key, E))}</div>`);
    }
    draw();
  }
  function scaleUI(v, E, changed) {
    const box = document.createElement('div'); box.innerHTML = '<span class="bdc-lab">Stops · where on the scale, and which colour</span>';
    (E.stops || []).forEach((s, i) => {
      const row = document.createElement('div'); row.className = 'bdc-row'; row.style.marginBottom = '6px';
      const kindAt = isObj(s.at) ? Object.keys(s.at)[0] : s.at;
      const at = document.createElement('select'); at.innerHTML = [['min', 'lowest value'], ['max', 'highest value'], ['num', 'number'], ['pct', 'percentile'], ['param', 'parameter']].map(([k, l]) => `<option value="${k}"${kindAt === k ? ' selected' : ''}>${l}</option>`).join('');
      const inp = document.createElement('input'); inp.type = 'text'; inp.style.width = '80px'; inp.value = isObj(s.at) ? s.at[kindAt] : ''; inp.style.display = isObj(s.at) ? '' : 'none'; inp.placeholder = kindAt === 'param' ? '$TARGET' : kindAt === 'pct' ? '50' : '0.75';
      const upd = () => { const k = at.value; s.at = (k === 'min' || k === 'max') ? k : { [k]: k === 'param' ? inp.value.trim() : inp.value.trim() === '' ? 0 : +inp.value.replace(',', '.') }; inp.style.display = (k === 'min' || k === 'max') ? 'none' : ''; changed(); };
      at.onchange = upd; inp.onchange = upd;
      const cc = colourChooser(v, s.set, false, c => { s.set = c; changed(); });
      const del = document.createElement('button'); del.type = 'button'; del.className = 'b'; del.textContent = '✕'; del.title = 'Remove stop'; del.onclick = () => { E.stops.splice(i, 1); changed(); };
      row.append(at, inp, cc); if ((E.stops || []).length > 2) row.append(del); box.appendChild(row); });
    const add = document.createElement('button'); add.type = 'button'; add.className = 'b'; add.textContent = '＋ Middle stop'; add.onclick = () => { E.stops.splice(1, 0, { at: { pct: 50 }, set: '--k-heat-mid' }); changed(); };
    box.appendChild(add); return box;
  }
  function rulesUI(v, E, kind, I, numCols, changed) {
    const box = document.createElement('div'); box.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    box.innerHTML = '<span class="bdc-lab">Rules · the first one that is true wins · write the condition in SQL, like a WHERE</span>';
    const tot = (cur() && false);
    (E.rules || []).forEach((r, i) => {
      const card = document.createElement('div'); card.className = 'bdc-rule';
      const isB = isObj(r.when);
      card.innerHTML = `<div class="bdc-row" style="justify-content:space-between;font-size:12px;color:#5E6672"><b>Rule ${i + 1}</b><span class="bdc-row" style="gap:4px"></span></div>`;
      const tools = card.querySelector('span');
      [['↑', () => { if (i) { const t = E.rules[i - 1]; E.rules[i - 1] = r; E.rules[i] = t; changed(); } }], ['↓', () => { if (i < E.rules.length - 1) { const t = E.rules[i + 1]; E.rules[i + 1] = r; E.rules[i] = t; changed(); } }], ['⧉', () => { E.rules.splice(i + 1, 0, JSON.parse(JSON.stringify(r))); changed(); }], ['✕', () => { E.rules.splice(i, 1); changed(); }]]
        .forEach(([t, f]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.style.padding = '2px 7px'; b.textContent = t; b.onclick = f; tools.appendChild(b); });
      const line = document.createElement('div'); line.className = 'bdc-row'; line.style.alignItems = 'flex-start';
      line.innerHTML = '<b style="padding-top:8px">if</b>';
      if (isB) { const w = r.when; const s = document.createElement('div'); s.className = 'bdc-row'; s.style.flex = '1';
        s.innerHTML = `<select data-k="op">${[['lt', '<'], ['lte', '≤'], ['gt', '>'], ['gte', '≥'], ['eq', '='], ['ne', '≠']].map(([k, l]) => `<option value="${k}"${w.op === k ? ' selected' : ''}>value ${l}</option>`).join('')}</select><input data-k="value" type="text" style="width:90px" value="${H(w.value != null ? w.value : (isObj(w.ref) && w.ref.param) || '')}" placeholder="number or $PARAM">
          <span style="font-size:11.5px;color:#5E6672">(checked in the browser on the total's own value)</span>`;
        const so = s.querySelector('[data-k=op]'), sv = s.querySelector('[data-k=value]');
        const upd = () => { w.op = so.value; const t = sv.value.trim(); if (/^\$\w+$/.test(t)) { delete w.value; w.ref = { param: t }; } else { delete w.ref; w.value = t === '' ? 0 : +t.replace(',', '.'); } v.cond = v.cond; changed(); };
        so.onchange = upd; sv.onchange = upd; line.appendChild(s); }
      else { const ta = document.createElement('textarea'); ta.className = 'bdc-sql'; ta.spellcheck = false; ta.value = r.when || ''; ta.setAttribute('aria-label', 'SQL condition');
        const err = document.createElement('div'); err.className = 'bdc-err'; const p0 = B.sqlProblem(r.when); err.textContent = p0 ? '⚠ ' + p0 : '';
        ta.oninput = () => { const p = B.sqlProblem(ta.value); err.textContent = p ? '⚠ ' + p : ''; };
        ta.onchange = () => { r.when = ta.value; changed(); };
        const col = document.createElement('div'); col.style.cssText = 'flex:1;display:flex;flex-direction:column;gap:3px'; col.append(ta, err); line.appendChild(col); }
      card.appendChild(line);
      const then = document.createElement('div'); then.className = 'bdc-row'; then.innerHTML = '<b>then</b>';
      then.appendChild(valueChooser(v, kind, r.set, false, x => { r.set = x; changed(); })); card.appendChild(then);
      box.appendChild(card); });
    const el = document.createElement('div'); el.className = 'bdc-row'; el.innerHTML = '<b>else</b>';
    el.appendChild(valueChooser(v, kind, E.else, true, x => { E.else = x; changed(); })); box.appendChild(el);
    const acts = document.createElement('div'); acts.className = 'bdc-row';
    const add = document.createElement('button'); add.type = 'button'; add.className = 'b'; add.textContent = '＋ Add rule';
    add.onclick = () => { (E.rules = E.rules || []).push({ when: '', set: kind === 'colour' ? '--k-bad' : kind === 'icon' ? '●|--k-bad' : true }); changed(); };
    const addB = document.createElement('button'); addB.type = 'button'; addB.className = 'b'; addB.textContent = '＋ Simple rule (totals)'; addB.title = 'Checked in the browser on the cell value: for totals the tool calculates';
    addB.onclick = () => { (E.rules = E.rules || []).push({ when: { op: 'gt', value: 0 }, set: kind === 'colour' ? '--k-good-soft' : kind === 'icon' ? '▲|--k-pos' : true }); changed(); };
    const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'b'; fb.textContent = 'Build with the form…';
    const chk = document.createElement('button'); chk.type = 'button'; chk.className = 'b'; chk.textContent = '▶ Check';
    acts.append(add, addB, fb, chk); box.appendChild(acts);
    const formBox = document.createElement('div'); formBox.style.display = 'none'; box.appendChild(formBox);
    const out = document.createElement('div'); box.appendChild(out);
    fb.onclick = () => { formBox.style.display = formBox.style.display === 'none' ? '' : 'none'; if (!formBox.innerHTML) formBox.appendChild(formUI(v, E, I, numCols, changed)); };
    chk.onclick = async () => { out.innerHTML = '<div class="bdc-say">Running the query…</div>';
      try { const sql = applyRF(applyWhere(effSQL(v), null, v), v); const rows = await _qraw(subParams(sql)); B.strip(rows); const L = B.sqlList(v); const key = Object.keys(v.cond || {}).find(k => v.cond[k] === E);
        const parts = (E.rules || []).map((r, i) => { if (typeof r.when !== 'string') return `Rule ${i + 1}: browser rule`; const p = B.sqlProblem(r.when); if (p) return `Rule ${i + 1}: ⚠ ${p}`;
          const cn = B.colName(v, key + '#' + i); const n = cn ? rows.filter(x => { const f = B.flags(x); return f && +f[cn] === 1; }).length : 0; return `Rule ${i + 1}: true in ${n} of ${rows.length} rows`; });
        out.innerHTML = `<div class="bdc-ok">✓ The query ran (one query, as the visual sends it). ${H(parts.join(' · '))}${L.length ? '' : ''}</div>`; }
      catch (e) { out.innerHTML = `<div class="bdc-err">✖ The query failed: ${H(e.message)}. The visual is drawn without this rule until it is fixed.</div>`; } };
    return box;
  }
  function formUI(v, E, I, numCols, changed) {
    const f = document.createElement('div'); f.style.cssText = 'border:1px dashed #3D65A8;border-radius:10px;padding:10px;background:#F6F9FE;display:flex;flex-direction:column;gap:8px';
    const params = ((typeof DASH !== 'undefined' && DASH && DASH.params) || []).map(p => p.token);
    const per = v.type === 'matrix' ? (I.RF && I.RF[0]) : null;
    f.innerHTML = `<span class="bdc-lab">Form helper · writes the SQL for you</span>
      <div class="bdc-row"><select data-k="col">${(I.cols.length ? I.cols : ['v']).filter(c => !/^_bdc_/.test(c)).map(c => `<option value="${H(c)}"${c === 'v' ? ' selected' : ''}>${H(c)}</option>`).join('')}</select>
      <select data-k="op"><option>&lt;</option><option>&lt;=</option><option>&gt;</option><option selected>&gt;=</option><option>=</option><option>&lt;&gt;</option></select>
      <select data-k="ref"><option value="num">a number</option><option value="col">another column</option><option value="param">a parameter</option><option value="avg">the average</option><option value="top">top N (rank)</option><option value="bottom">bottom N (rank)</option></select>
      <input data-k="val" type="text" style="width:100px" value="0"><select data-k="col2" style="display:none">${I.cols.map(c => `<option>${H(c)}</option>`).join('')}</select><select data-k="par" style="display:none">${params.map(p => `<option>${H(p)}</option>`).join('')}</select></div>
      ${per ? `<label style="font-size:12px"><input type="checkbox" data-k="per" checked> average / rank inside each ${H(per)} (partition by ${H(per)})</label>` : ''}
      <div class="bdc-row"><span>Writes:</span><code data-k="out" style="background:#0F1B2D;color:#DCE7F7;border-radius:6px;padding:4px 8px;font-size:12px"></code><button type="button" class="b" data-k="use">Use it as a new rule</button></div>`;
    const g = k => f.querySelector(`[data-k=${k}]`);
    const sql = () => { const c = qi(g('col').value), op = g('op').value, rf = g('ref').value; const part = g('per') && g('per').checked ? `partition by ${qi(per)}` : '';
      g('val').style.display = (rf === 'num' || rf === 'top' || rf === 'bottom') ? '' : 'none'; g('col2').style.display = rf === 'col' ? '' : 'none'; g('par').style.display = rf === 'param' ? '' : 'none';
      if (rf === 'num') return `${c} ${op} ${(+String(g('val').value).replace(',', '.')) || 0}`;
      if (rf === 'col') return `${c} ${op} ${qi(g('col2').value)}`;
      if (rf === 'param') return `${c} ${op} ${g('par').value || '$CY'}`;
      if (rf === 'avg') return `${c} ${op} avg(${c}) over (${part})`;
      const n = parseInt(g('val').value, 10) || 3; return `rank() over (${part ? part + ' ' : ''}order by ${c} ${rf === 'top' ? 'desc' : 'asc'}) <= ${n}`; };
    const upd = () => { g('out').textContent = sql(); }; f.oninput = upd; f.onchange = upd; upd();
    g('use').onclick = () => { (E.rules = E.rules || []).push({ when: sql(), set: kindOf(Object.keys(v.cond).find(k => v.cond[k] === E) || '') === 'colour' ? '--k-bad' : true }); changed(); };
    return f;
  }
  function close() { const o = document.getElementById('bdc-ov'); if (o) o.remove(); }

  // ── the section at the top of Formato + inline fx buttons ───────────────
  let _root = null, _mo = null;
  async function refresh() { const v = cur(); if (!v || !_root) return; const sec = _root.querySelector('#bdc-sec'); if (sec) await fillSection(sec, v); inline(_root, v); }
  async function fillSection(sec, v) {
    const C = isObj(v.cond) ? v.cond : {}; const keys = Object.keys(C).sort();
    const off = typeof DASH !== 'undefined' && DASH && DASH.condOff === true;
    const body = sec.querySelector('.bdc-body'); body.innerHTML = '';
    body.insertAdjacentHTML('beforeend', `<div style="margin:2px 0 6px;font-size:12px;display:flex;gap:6px;align-items:flex-start;text-transform:none;letter-spacing:0"><input type="checkbox" data-bdc="switch" ${off ? '' : 'checked'} style="margin-top:2px"><span><b>Conditional formatting on in this report</b> <span style="color:#6b7480">· off = every visual drawn without fx; the rules stay saved</span></span></div>`);
    body.querySelector('[data-bdc=switch]').onchange = e => { if (typeof DASH !== 'undefined' && DASH) { if (e.target.checked) delete DASH.condOff; else DASH.condOff = true; } preview(); };
    const list = document.createElement('div'); list.className = 'bdc-list';
    if (!keys.length) list.innerHTML = '<div style="font-size:12px;color:#6b7480">No fx on this visual yet. Use the fx buttons next to the colours below, or add one here.</div>';
    keys.forEach(k => { const E = C[k]; const it = document.createElement('div'); it.className = 'bdc-item';
      it.innerHTML = `<input type="checkbox" ${E && E.on !== false ? 'checked' : ''} title="on / off"><span class="t">${H(B.sentence(k, E))}</span><button type="button" class="bdc-fx on" title="Open">fx</button><button type="button" class="bdc-fx" title="Remove">✕</button>`;
      const [cb] = it.querySelectorAll('input'); const [ed, rm] = it.querySelectorAll('button');
      cb.onchange = () => { E.on = cb.checked; preview(); }; ed.onclick = () => open(k); rm.onclick = () => { delete C[k]; if (!Object.keys(C).length) delete v.cond; refresh(); preview(); };
      list.appendChild(it); });
    body.appendChild(list);
    const I = await info(v); const S = slotList(v, I);
    if (S) { const add = document.createElement('div'); add.className = 'bdc-row'; add.style.cssText = 'gap:6px;display:flex;flex-wrap:wrap;align-items:center';
      add.innerHTML = `<span style="font-size:12px;font-weight:600">＋ Add fx on</span><select data-k="scope" style="width:auto;flex:1 1 140px">${S.scopes.map(([k, l]) => `<option value="${H(k)}">${H(l)}</option>`).join('')}</select><select data-k="prop" style="width:auto;flex:1 1 120px">${S.props.map(([k, l]) => `<option value="${k}">${H(l)}</option>`).join('')}</select><button type="button" class="bdc-fx on">fx</button>`;
      add.querySelector('button').onclick = () => { const sc = add.querySelector('[data-k=scope]').value, p = add.querySelector('[data-k=prop]').value; const key = CHART_TYPES[v.type] ? (sc ? sc + '.' + p : p) : sc + '.' + p; open(key); };
      body.appendChild(add); }
    if (ZONE_TYPES[v.type]) body.appendChild(zonesUI(v, I));
  }
  function zonesUI(v, I) {
    const box = document.createElement('div'); box.style.cssText = 'margin-top:10px;display:flex;flex-direction:column;gap:6px';
    box.innerHTML = `<span style="font-size:12.5px;font-weight:700;color:var(--teal-d,#3D65A8)">Background zones · painted behind the ${v.horizontal ? 'bars, between the axes' : 'bars / lines, between the axes'}</span>`;
    const Z = Array.isArray(v.zones) ? v.zones : [];
    Z.forEach((z, i) => {
      const r = document.createElement('div'); r.className = 'bdc-zone';
      const mode = (z.axis || 'x') === 'y' ? 'y' : (typeof z.when === 'string' ? 'when' : 'range');
      const catOpts = sel => '<option value="">(first)</option>' + I.cats.map(c => `<option${String(sel) === c ? ' selected' : ''}>${H(c)}</option>`).join('');
      r.innerHTML = `<div class="bdc-row"><input type="checkbox" data-k="on" ${z.on !== false ? 'checked' : ''} title="on / off"><select data-k="mode"><option value="range"${mode === 'range' ? ' selected' : ''}>Categories: from – to</option><option value="when"${mode === 'when' ? ' selected' : ''}>Categories: where (SQL)</option><option value="y"${mode === 'y' ? ' selected' : ''}>Values: band between two values</option></select>
        <input data-k="label" type="text" placeholder="label (optional)" value="${H(z.label || '')}" style="width:130px"><span style="margin-left:auto"></span><button type="button" class="bdc-fx" data-k="del" title="Remove zone">✕</button></div>
        <div class="bdc-row" data-k="args"></div><div class="bdc-row" data-k="look"><span>colour</span></div>`;
      const args = r.querySelector('[data-k=args]');
      if (mode === 'range') args.innerHTML = `from <select data-k="from">${catOpts(z.from)}</select> to <select data-k="to">${catOpts(z.to).replace('(first)', '(last)')}</select>`;
      else if (mode === 'when') args.innerHTML = `<textarea class="bdc-sql" data-k="when" style="min-height:34px;flex:1" placeholder="ord > 7">${H(z.when || '')}</textarea><div class="bdc-err" data-k="err" style="width:100%"></div>`;
      else args.innerHTML = `from <input data-k="from" type="text" style="width:90px" value="${H(z.from == null ? '' : z.from)}" placeholder="0.75 · $P · avg"> to <input data-k="to" type="text" style="width:90px" value="${H(z.to == null ? '' : z.to)}" placeholder="(top)"> <span style="color:#6b7480">empty = edge of the plot</span>`;
      const look = r.querySelector('[data-k=look]');
      look.appendChild(colourChooser(v, z.color || '--k-mut', false, c => { z.color = c; preview(); }));
      look.insertAdjacentHTML('beforeend', `<span>opacity</span><input data-k="op" type="number" min="0" max="1" step="0.02" value="${z.opacity != null ? z.opacity : 0.12}" style="width:64px">`);
      const g = k => r.querySelector(`[data-k=${k}]`);
      g('on').onchange = e => { z.on = e.target.checked; preview(); };
      g('del').onclick = () => { Z.splice(i, 1); if (!Z.length) delete v.zones; refresh(); preview(); };
      g('label').onchange = e => { if (e.target.value.trim()) z.label = e.target.value.trim(); else delete z.label; preview(); };
      g('op').onchange = e => { z.opacity = Math.max(0, Math.min(1, +e.target.value || 0)); preview(); };
      g('mode').onchange = e => { const m = e.target.value; delete z.when; delete z.from; delete z.to; z.axis = m === 'y' ? 'y' : 'x'; if (m === 'when') z.when = ''; refresh(); preview(); };
      if (mode === 'when') { const ta = g('when'); const err = g('err'); const chk = () => { const p = ta.value.trim() ? B.sqlProblem(ta.value) : null; err.textContent = p ? '⚠ ' + p : ''; }; chk(); ta.oninput = chk; ta.onchange = () => { z.when = ta.value; preview(); }; }
      else { const fr = g('from'), to = g('to'); const rd = x => { const t = String(x).trim(); return t === '' ? null : (/^\$\w+$/.test(t) || /^(avg|min|max)$/.test(t)) ? t : (isNaN(+t.replace(',', '.')) ? t : +t.replace(',', '.')); };
        fr.onchange = () => { const x = rd(fr.value); if (x == null) delete z.from; else z.from = x; preview(); }; to.onchange = () => { const x = rd(to.value); if (x == null) delete z.to; else z.to = x; preview(); }; }
      box.appendChild(r); });
    const add = document.createElement('button'); add.type = 'button'; add.className = 'sm'; add.textContent = '＋ Add background zone';
    add.onclick = () => { v.zones = Array.isArray(v.zones) ? v.zones : []; v.zones.push({ on: true, axis: 'x', from: I.cats[Math.max(0, I.cats.length - 3)] || '', to: '', color: '--k-mut', opacity: 0.12 }); refresh(); preview(); };
    box.appendChild(add); return box;
  }
  function fxBtn(key, title) { const v = cur(); const b = document.createElement('button'); b.type = 'button'; b.className = 'bdc-fx' + (v && isObj(v.cond) && isObj(v.cond[key]) ? ' on' : ''); b.textContent = 'fx'; b.title = title || ('Conditional formatting · ' + B.slotLabel(key)); b.dataset.bdcKey = key; b.onclick = e => { e.preventDefault(); e.stopPropagation(); open(key); }; return b; }
  function after(el, key, title) { if (!el) return; const host = el.closest('label') || el; if (host.nextElementSibling && host.nextElementSibling.dataset && host.nextElementSibling.dataset.bdcKey === key) { host.nextElementSibling.classList.toggle('on', !!(cur() && isObj(cur().cond) && isObj(cur().cond[key]))); return; } host.after(fxBtn(key, title)); }
  function inline(root, v) {
    if (!root) return;
    if (v.type === 'matrix') {
      root.querySelectorAll('#axgrid .axrow').forEach(r => { const l = r.getAttribute('data-ax'); if (l == null) return;
        after(r.querySelector('.ax-heat') && (r.querySelector('.ax-heatc') || r.querySelector('.ax-heat')), 'ax:' + l + '.bg', 'fx · ' + l + ' background (heat)'); after(r.querySelector('.ax-bar'), 'ax:' + l + '.bar', 'fx · ' + l + ' data bar colour'); after(r.querySelector('.ax-arrow'), 'ax:' + l + '.icon', 'fx · ' + l + ' icon'); });
      const gh = root.querySelector('#e_heatc') || root.querySelector('#e_heat'); after(gh, '*.bg', 'fx · background of all values');
    }
    if (v.type === 'table') root.querySelectorAll('#colgrid .colrow').forEach(r => { const n = (r.querySelector('.cr-name') || {}).value; if (!n) return;
      after(r.querySelector('.cr-heatc') || r.querySelector('.cr-heat'), 'v:' + n + '.bg', 'fx · ' + n + ' background (heat)'); after(r.querySelector('.cr-bar'), 'v:' + n + '.bar', 'fx · ' + n + ' data bar colour'); after(r.querySelector('.cr-arrow'), 'v:' + n + '.icon', 'fx · ' + n + ' icon'); });
    if (CHART_TYPES[v.type]) { const c = root.querySelector('#e_color'); if (c) after(c.closest('.cfield') || c, 'color', 'fx · colour of each bar / point / slice'); const d = root.querySelector('#e_dlcolor'); if (d) after(d.closest('.cfield') || d, 'label', 'fx · data label colour'); }
  }
  function decorate(root, v) {
    try {
      if (!root || !v) return; ensureCss(); _root = root;
      if (!(CELL_TYPES[v.type] || CHART_TYPES[v.type])) return;
      const pane = root.querySelector('.fspane[data-pane="formato"]'); if (!pane) return;
      let sec = pane.querySelector('#bdc-sec');
      if (!sec) { sec = document.createElement('div'); sec.className = 'sec'; sec.id = 'bdc-sec';
        sec.innerHTML = `<div class="sech">Conditional formatting (fx)</div><div class="bdc-body"></div>`; pane.prepend(sec); }
      fillSection(sec, v); inline(root, v);
      if (_mo) _mo.disconnect(); let t = null;
      _mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!document.getElementById('bdc-sec')) { close(); return; } const vv = cur(); if (vv && _root && document.contains(_root)) inline(_root, vv); }, 60); });
      _mo.observe(root, { childList: true, subtree: true });
    } catch (e) { try { console.warn('fx editor', e); } catch (_) {} }
  }
  window.BDCondEd = { decorate, open, close };
})();
