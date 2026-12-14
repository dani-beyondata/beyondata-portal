/* ════════════════════════════════════════════════════════════════════════
   BeyonData · BI — HTML visual, white box (#187)
   Optional module, like cond.js: if this file is not loaded, the HTML visual
   renders exactly as before (renderTpl in tool.html).

   What it adds (all inside the visual's own JSON: html, sql, script):
   1. Template language (no JavaScript), backward compatible with today's:
        [[col]]  [[col:fmt]]  [[&col]]        value of the current row (first row at top level)
        [[$CY]]  [[$CY:int]]                    a report parameter
        [[@index]] [[@count]] [[@size]]         loop counters (1-based index)
        [[#rows]] … [[/rows]]                   repeat for every row (of the group, inside #each)
        [[#each col]] … [[/each]]               one block per distinct value of col, in order;
                                                inside: [[col]] = that group, [[#rows]] = its rows
        [[#if cond]] … [[else]] … [[/if]]       cond: col | !col | a op b, op = == != > >= < <=,
                                                b = number, 'text', $PARAM, @var or another column
      Blocks nest freely (#each > #rows > #if …).
   2. Script mode: v.script (JavaScript) or v.sandbox:true → the visual is drawn in an
      isolated frame (no access to the tool, the session or the network except the
      allowed CDNs). The rendered html is the body; the script then runs with
        BD.rows  BD.cols  BD.params  BD.tokens  BD.width  BD.height
        BD.fmt(value, 'eur'|'keur'|'pct'|'pct1'|'int'|'num'|…)
        BD.esc(text)
      <script src="https://cdn.jsdelivr.net/…"> and cdnjs work (charts, d3 …).
   JSON keys: v.html (template), v.sql (optional), v.script (optional), v.sandbox (optional).
   ════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const H = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtv = (v, f) => (typeof fmtValue === 'function' ? fmtValue(v, f) : String(v));
  const escv = v => (typeof esc === 'function' ? esc(v) : H(v));

  function params() {
    const out = {};
    try { const D = (typeof DASH !== 'undefined') ? DASH : window.DASH; ((D && D.params) || []).forEach(p => { if (p && p.token) out[p.token] = p.value; }); } catch (e) { }
    return out;
  }

  // ── parser: text + [[…]] tags → tree ────────────────────────────────────
  const TAG = /\[\[([\s\S]*?)\]\]/g;
  function parse(tpl) {
    const root = { t: 'root', kids: [] }; const stack = [root]; let last = 0, m;
    const top = () => stack[stack.length - 1];
    const sink = () => { const n = top(); return n.t === 'if' && n.inAlt ? n.alt : n.kids; };
    const text = s => { if (s) sink().push({ t: 'text', s }); };
    TAG.lastIndex = 0;
    while ((m = TAG.exec(tpl))) {
      text(tpl.slice(last, m.index)); last = TAG.lastIndex;
      const raw = m[0], b = m[1]; let mm;
      if (b === '#rows') { const n = { t: 'rows', kids: [] }; sink().push(n); stack.push(n); continue; }
      if ((mm = /^#each\s+([\w$@]+)\s*$/.exec(b))) { const n = { t: 'each', col: mm[1], kids: [] }; sink().push(n); stack.push(n); continue; }
      if ((mm = /^#if\s+([\s\S]+)$/.exec(b))) { const n = { t: 'if', cond: mm[1].trim(), kids: [], alt: null }; sink().push(n); stack.push(n); continue; }
      if (b === 'else' && top().t === 'if' && !top().alt) { const n = top(); n.alt = []; n.inAlt = true; continue; }
      if (/^\/(rows|each|if)$/.test(b)) {
        const want = b.slice(1); if (stack.length > 1 && top().t === want) { stack.pop(); continue; }
        text(raw); continue;   // unmatched closer: keep as text
      }
      if ((mm = /^(&)?([$@]?\w+)(?::(\w+))?$/.exec(b))) { sink().push({ t: 'val', raw: !!mm[1], name: mm[2], fmt: mm[3] || null }); continue; }
      text(raw);   // anything else stays literal
    }
    text(tpl.slice(last));
    // an unclosed block: re-emit it as written (old behaviour left [[#rows]] text when unclosed)
    while (stack.length > 1) { const n = stack.pop(); const arr = sink(); const i = arr.indexOf(n); arr.splice(i, 1, ...unclosed(n)); }
    return root;
  }
  function unclosed(n) {
    const open = n.t === 'rows' ? '[[#rows]]' : n.t === 'each' ? `[[#each ${n.col}]]` : `[[#if ${n.cond}]]`;
    return [{ t: 'text', s: open }, ...(n.kids || []), ...(n.alt ? [{ t: 'text', s: '[[else]]' }, ...n.alt] : [])];
  }

  // ── evaluation ──────────────────────────────────────────────────────────
  function lookup(name, ctx) {
    if (name[0] === '$') return ctx.P[name];
    if (name[0] === '@') return ctx.loop ? ctx.loop[name.slice(1)] : undefined;
    return ctx.row ? ctx.row[name] : undefined;
  }
  const truthy = x => !(x == null || x === '' || x === false || x === 0 || x === '0' || String(x).toLowerCase() === 'false');
  function operand(tok, ctx) {
    tok = tok.trim();
    if (/^'.*'$/.test(tok) || /^".*"$/.test(tok)) return tok.slice(1, -1);
    if (/^-?\d+(\.\d+)?$/.test(tok)) return +tok;
    if (/^(true|false|null)$/.test(tok)) return tok === 'true' ? true : tok === 'false' ? false : null;
    return lookup(tok, ctx);
  }
  function cond(expr, ctx) {
    const m = /^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/.exec(expr);
    if (!m) { const neg = expr[0] === '!'; const x = lookup(expr.replace(/^!\s*/, ''), ctx); return neg ? !truthy(x) : truthy(x); }
    let a = operand(m[1], ctx), b = operand(m[3], ctx);
    const na = +a, nb = +b; const num = a !== '' && b !== '' && a != null && b != null && isFinite(na) && isFinite(nb);
    if (num) { a = na; b = nb; } else { a = a == null ? '' : String(a); b = b == null ? '' : String(b); }
    switch (m[2]) { case '==': return a === b; case '!=': return a !== b; case '>': return a > b; case '>=': return a >= b; case '<': return a < b; case '<=': return a <= b; }
    return false;
  }
  function groups(rows, col, ctx) {
    const map = new Map();
    rows.forEach(r => { const k = col[0] === '$' ? ctx.P[col] : r[col]; const key = k == null ? '\u0000null' : String(k); if (!map.has(key)) map.set(key, []); map.get(key).push(r); });
    return [...map.values()];
  }
  function run(kids, ctx) {
    let out = '';
    for (const n of kids) {
      if (n.t === 'text') out += n.s;
      else if (n.t === 'val') {
        const val = lookup(n.name, ctx);
        if (val == null || val === '') continue;
        out += n.fmt ? fmtv(val, n.fmt) : n.raw ? String(val) : escv(val);
      } else if (n.t === 'rows') {
        const L = ctx.list || [];
        L.forEach((r, i) => { out += run(n.kids, { P: ctx.P, row: r, list: ctx.list, loop: { index: i + 1, count: L.length, first: i === 0, last: i === L.length - 1, size: L.length } }); });
      } else if (n.t === 'each') {
        const G = groups(ctx.list || [], n.col, ctx);
        G.forEach((g, i) => { out += run(n.kids, { P: ctx.P, row: g[0], list: g, loop: { index: i + 1, count: G.length, first: i === 0, last: i === G.length - 1, size: g.length } }); });
      } else if (n.t === 'if') {
        out += cond(n.cond, ctx) ? run(n.kids, ctx) : (n.alt ? run(n.alt, ctx) : '');
      }
    }
    return out;
  }
  function render(tpl, rows, P) {
    const tree = parse(String(tpl || ''));
    return run(tree.kids, { P: P || params(), row: (rows && rows[0]) || {}, list: rows || [], loop: null });
  }

  // ── script mode: isolated frame ─────────────────────────────────────────
  const TOKENS = ['--k-bg', '--k-ink', '--k-mut', '--k-border', '--k-panel', '--k-rule', '--k-track', '--k-radius', '--k-font',
    '--k-good', '--k-warn', '--k-bad', '--k-accent', '--k-good-soft', '--k-warn-soft', '--k-bad-soft', '--k-accent-soft', '--k-brand', '--k-brand-dark',
    '--k-series-1', '--k-series-2', '--k-series-3', '--k-series-4', '--k-series-5', '--k-series-6', '--k-series-7', '--k-series-8',
    '--k-heat-from', '--k-heat-to', '--k-heat-mid', '--k-pos', '--k-neg', '--k-axis-line', '--k-axis-grid', '--k-axis-label',
    '--k-grid', '--k-zebra', '--k-head-bg', '--k-head-ink', '--k-total-bg', '--k-total-ink', '--k-chip-bg', '--k-chip-ink'];
  function tokens(el) {
    const cs = getComputedStyle(el); const out = {};
    TOKENS.forEach(t => { const x = cs.getPropertyValue(t).trim(); if (x) out[t] = x; });
    try { for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (p.startsWith('--k-') && !(p in out)) { const x = cs.getPropertyValue(p).trim(); if (x) out[p] = x; } } } catch (e) { }
    return out;
  }
  const CSP = "default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net data:; img-src data: https:; connect-src 'none'";
  function fmtSource() {
    // the same number formats as the tool (nf, FMT_PRESETS, formatNumber), copied into the frame
    try {
      return 'const nf=' + (typeof nf === 'function' ? nf.toString() : '(v,d=0)=>Number(v).toFixed(d)') + ';\n' +
        'const FMT_PRESETS=' + JSON.stringify(typeof FMT_PRESETS === 'object' ? FMT_PRESETS : {}) + ';\n' +
        (typeof formatNumber === 'function' ? formatNumber.toString() : 'function formatNumber(v){return String(v)}') + ';\n';
    } catch (e) { return 'function formatNumber(v){return String(v)};const FMT_PRESETS={};'; }
  }
  const safeJSON = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  function frameDoc(v, el, rows, P) {
    const T = tokens(el); const rect = el.getBoundingClientRect();
    const cols = rows && rows[0] ? Object.keys(rows[0]) : [];
    const BD = { rows: rows || [], cols, params: P, tokens: T, width: Math.round(rect.width), height: Math.round(rect.height) };
    const root = Object.entries(T).map(([k, x]) => `${k}:${x}`).join(';');
    const body = render(v.html || '', rows, P);
    const script = String(v.script || '').replace(/<\/script/gi, '<\\/script');
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">` +
      `<style>:root{${root}}html,body{margin:0;height:100%;background:transparent;color:var(--k-ink,#1a1d24);font-family:var(--k-font,system-ui,sans-serif);font-size:13px}*{box-sizing:border-box}</style>` +
      `<script>${fmtSource()}window.BD=${safeJSON(BD)};BD.fmt=function(x,k){if(x==null||x===''||isNaN(x))return '–';return formatNumber(+x,(k&&typeof k==='object')?k:(FMT_PRESETS[k]||FMT_PRESETS.money));};` +
      `BD.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};` +
      `window.onerror=function(m){var d=document.createElement('div');d.style.cssText='color:#b4322a;font:12px system-ui;padding:8px';d.textContent='Script error: '+m;document.body.appendChild(d);};<\/script>` +
      `</head><body>${body}${script ? `<script>${script}<\/script>` : ''}</body></html>`;
  }
  function useFrame(v) { return !!(v && ((v.script && String(v.script).trim()) || v.sandbox === true)); }
  function drawFrame(el, v, rows, P) {
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.setAttribute('title', v.title || 'HTML visual');
    f.style.cssText = 'border:0;width:100%;height:100%;display:block;background:transparent';
    el.innerHTML = ''; el.appendChild(f);
    f.srcdoc = frameDoc(v, el, rows, P);
  }

  // entry point used by renderHTML in tool.html
  function draw(el, v, rows) {
    const P = params();
    if (useFrame(v)) drawFrame(el, v, rows, P);
    else el.innerHTML = render(v.html || '', rows, P);
  }
  // columns the template reads (for the editor's "what SQL do I need")
  const WORDS = new Set(['else', 'rows', 'each', 'if']);
  function contract(tpl) {
    const loop = new Set(), scalar = new Set(); let hasLoop = false;
    const walk = (kids, inLoop) => kids.forEach(n => {
      if (n.t === 'val' && /^\w/.test(n.name) && !WORDS.has(n.name)) (inLoop ? loop : scalar).add(n.name);
      if (n.t === 'rows') { hasLoop = true; walk(n.kids, true); }
      if (n.t === 'each') { hasLoop = true; if (/^\w/.test(n.col)) loop.add(n.col); walk(n.kids, true); }
      if (n.t === 'if') { (n.cond.match(/(?:^|[\s!=<>])([A-Za-z_]\w*)/g) || []).map(x => x.replace(/^[\s!=<>]+/, '')).filter(x => !/^(true|false|null)$/.test(x)).forEach(x => (inLoop ? loop : scalar).add(x)); walk(n.kids, inLoop); walk(n.alt || [], inLoop); }
    });
    walk(parse(String(tpl || '')).kids, false);
    return { hasLoop, loop: [...loop], scalar: [...scalar].filter(x => !loop.has(x)) };
  }

  window.BDHtml = { render, draw, contract, useFrame, frameDoc, version: 1 };
})();
