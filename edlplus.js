// EDL+ frontend enhancements: theme menu, header layout, animations, creator/verifier credits.
(function () {
  'use strict';

  // verifiers and creators sheet
  const CREDITS_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1krm01yzE5DjcS9quZV2k0jQvWqGJ-Dpl15Tyz6Od5ho/edit?usp=sharing';

  const origFetch = window.fetch.bind(window);

  origFetch('completions.json')
    .then(r => r.json())
    .then(data => {
      const verifiers = {};
      for (const [player, list] of Object.entries(data || {})) {
        if (!Array.isArray(list)) continue;
        for (const c of list) {
          if (!c.includes(' (V)')) continue;
          const level = c.replace(' (V)', '').replace(' (1)', '');
          (verifiers[level] = verifiers[level] || []).push(player);
        }
      }
      document.documentElement.dataset.edlpVerifiers = JSON.stringify(verifiers);
      if (document.body) decorateLists();
    })
    .catch(e => console.warn('[EDL+] Could not load completions.json:', e));

  function videoId(url) {
    const m = String(url || '').match(
      /(?:[?&]v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/|youtube\.com\/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/
    );
    return m ? m[1] : null;
  }

  const MODE_KEY = 'edlplus-theme';
  let themeBtn = null;
  let themeMenu = null;
  const sysQuery = window.matchMedia('(prefers-color-scheme: light)');

  function getMode() {
    return localStorage.getItem(MODE_KEY) || localStorage.getItem('theme') || 'default';
  }
  function resolve(mode) {
    return mode === 'system' ? (sysQuery.matches ? 'light' : 'default') : mode;
  }
  function applyTheme(mode) {
    const theme = resolve(mode);
    if (theme === 'default') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(MODE_KEY, mode);
    localStorage.setItem('theme', theme);
    updateThemeMenu();
  }
  applyTheme(getMode());
  sysQuery.addEventListener('change', () => {
    if (getMode() === 'system') withThemeFade(() => applyTheme('system'));
  });

  const SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="5" stroke="none"/><path d="M12 1.5v2.5M12 20v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M1.5 12H4M20 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M21 14.6A9 9 0 1 1 9.4 3a7.2 7.2 0 0 0 11.6 11.6z"/></svg>';
  const TAG_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path fill-rule="evenodd" d="M2.5 4.5v6.1c0 .55.22 1.08.6 1.47l9.33 9.33a2.08 2.08 0 0 0 2.94 0l6.21-6.21a2.08 2.08 0 0 0 0-2.94L12.25 2.92a2.08 2.08 0 0 0-1.47-.6H4.67c-1.2 0-2.17.97-2.17 2.17zM8 6.25a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5z"/></svg>';
  const THEME_OPTIONS = [['light', 'Light'], ['default', 'Default'], ['dark', 'Dark'], ['system', 'System']];

  function updateThemeMenu() {
    if (!themeBtn) return;
    const mode = getMode();
    themeBtn.innerHTML = resolve(mode) === 'light' ? SUN : MOON;
    themeMenu.querySelectorAll('button').forEach(b => {
      b.classList.toggle('edlp-active', b.dataset.mode === mode);
    });
  }

  function buildThemeMenu() {
    const wrap = document.createElement('div');
    wrap.id = 'edlp-theme';

    themeBtn = document.createElement('button');
    themeBtn.id = 'edlp-theme-btn';
    themeBtn.type = 'button';
    themeBtn.title = 'Theme';
    themeBtn.setAttribute('aria-label', 'Theme');

    themeMenu = document.createElement('div');
    themeMenu.id = 'edlp-theme-menu';
    for (const [mode, label] of THEME_OPTIONS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.mode = mode;
      b.textContent = label;
      b.addEventListener('click', () => {
        withThemeFade(() => applyTheme(mode));
        wrap.classList.remove('open');
      });
      themeMenu.appendChild(b);
    }

    themeBtn.addEventListener('click', e => {
      e.stopPropagation();
      wrap.classList.toggle('open');
    });
    document.addEventListener('click', e => {
      if (!wrap.contains(e.target)) wrap.classList.remove('open');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') wrap.classList.remove('open');
    });

    wrap.append(themeBtn, themeMenu);
    buildHeader(wrap);
    updateThemeMenu();
  }

  function buildHeader(themeWrap) {
    const title = document.querySelector('body > h1');
    const tabs = document.querySelector('body > .tabs');
    if (!title) {
      document.body.prepend(themeWrap);
      return;
    }
    const header = document.createElement('header');
    header.id = 'edlp-header';
    title.before(header);
    title.textContent = title.textContent.replace(/\s*\(v[\d.]+[a-z]*\)\s*$/i, '');
    header.append(title);
    if (tabs) {
      const between = tabs.previousElementSibling;
      if (between && between.tagName === 'HR') between.remove();
      header.append(tabs);
    }

    const actions = document.createElement('div');
    actions.id = 'edlp-header-actions';
    const toggle = document.getElementById('tag-filter-toggle');
    if (toggle) {
      toggle.innerHTML = TAG_ICON;
      toggle.title = 'Filter by tags';
      toggle.setAttribute('aria-label', 'Filter by tags');
      actions.append(toggle);
      const panel = document.getElementById('tag-filter-panel');
      if (panel) {
        const sync = () => toggle.classList.toggle('edlp-on', panel.classList.contains('open'));
        new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['class'] });
        sync();
      }
    }
    actions.append(themeWrap);
    header.append(actions);
  }

  const CREDITS_CACHE_KEY = 'edlplus-credits';
  let credits = null;

  function sheetCsvUrl(link) {
    const m = link.match(/\/spreadsheets\/d\/(e\/)?([A-Za-z0-9_-]+)/);
    if (!m) return null;
    const gid = (link.match(/[#&?]gid=(\d+)/) || [])[1];
    if (m[1]) {
      return 'https://docs.google.com/spreadsheets/d/e/' + m[2] + '/pub?output=csv' + (gid ? '&gid=' + gid : '');
    }
    return 'https://docs.google.com/spreadsheets/d/' + m[2] + '/gviz/tq?tqx=out:csv' + (gid ? '&gid=' + gid : '');
  }

  function parseCsv(text) {
    const rows = [];
    let row = [], field = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') q = false;
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function buildCredits(rows) {
    const header = (rows.shift() || []).map(h => h.trim().toLowerCase());
    const col = re => header.findIndex(h => re.test(h));
    const iName = col(/level|name/);
    const iUrl = col(/url|video|link/);
    const iCreator = col(/creator|creat|made|publisher/);
    const iVerifier = col(/verif/);
    const out = { byId: {}, byName: {} };
    for (const r of rows) {
      const entry = {
        creator: iCreator !== -1 ? (r[iCreator] || '').trim() : '',
        verifier: iVerifier !== -1 ? (r[iVerifier] || '').trim() : '',
      };
      if (!entry.creator && !entry.verifier) continue;
      const id = iUrl !== -1 ? videoId(r[iUrl]) : null;
      if (id) out.byId[id] = entry;
      const name = iName !== -1 ? (r[iName] || '').trim().toLowerCase() : '';
      if (name && !out.byName[name]) out.byName[name] = entry;
    }
    return out;
  }

  function loadCredits() {
    if (!CREDITS_SHEET_URL) return;
    const csvUrl = sheetCsvUrl(CREDITS_SHEET_URL);
    if (!csvUrl) {
      console.warn('[EDL+] CREDITS_SHEET_URL is not a Google Sheets link.');
      return;
    }
    try {
      const cached = JSON.parse(localStorage.getItem(CREDITS_CACHE_KEY) || 'null');
      if (cached && cached.src === csvUrl) credits = cached.data;
    } catch (e) {}

    origFetch(csvUrl, { cache: 'no-store' })
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(text => {
        if (/^\s*</.test(text)) throw new Error('Sheet is not shared publicly');
        credits = buildCredits(parseCsv(text));
        localStorage.setItem(CREDITS_CACHE_KEY, JSON.stringify({ src: csvUrl, data: credits }));
        decorateLists();
      })
      .catch(e => console.warn('[EDL+] Could not load credits sheet:', e));
  }

  function creditsFor(a) {
    if (!credits) return null;
    const id = videoId(a.getAttribute('href'));
    if (id && credits.byId[id]) return credits.byId[id];
    const name = (a.querySelector('.name')?.textContent || '').trim().toLowerCase();
    return credits.byName[name] || null;
  }

  let siteVerifiersRaw = null;
  let siteVerifiers = {};
  function getSiteVerifiers() {
    const raw = document.documentElement.dataset.edlpVerifiers || '';
    if (raw !== siteVerifiersRaw) {
      siteVerifiersRaw = raw;
      try { siteVerifiers = JSON.parse(raw || '{}'); } catch (e) { siteVerifiers = {}; }
    }
    return siteVerifiers;
  }
  const STATS_NAME_BY_VIDEO = {
    RWBEfS4mLbw: 'Abyss of Darkness (Old)',
    RJedeB2wHCA: 'Thinking Space II Legacy',
  };

  function creditLine(creator, verifier) {
    const frag = document.createDocumentFragment();
    const part = (label, value) => {
      const span = document.createElement('span');
      span.append(label + ' ');
      const b = document.createElement('b');
      b.textContent = value;
      span.append(b);
      return span;
    };
    if (creator) frag.append(part('by', creator));
    if (creator && verifier) frag.append(' · ');
    if (verifier) frag.append(part(creator ? 'verified by' : 'Verified by', verifier));
    return frag;
  }

  function decorateLists() {
    const verifiers = getSiteVerifiers();
    const seenNames = new Set();
    document.querySelectorAll('#list > a:not(.edlp-ghost)').forEach(a => {
      const urlEl = a.querySelector('.info .url');
      if (!urlEl) return;
      const name = (a.querySelector('.info .name')?.textContent || '').trim();
      const id = videoId(a.getAttribute('href'));
      const statsName = STATS_NAME_BY_VIDEO[id] || (seenNames.has(name) ? null : name);
      seenNames.add(name);

      const info = creditsFor(a) || {};
      const creator = info.creator || '';
      const verifier = info.verifier || (statsName && verifiers[statsName] ? verifiers[statsName].join(' & ') : '');
      const sig = creator + '|' + verifier;
      if (urlEl.dataset.edlpSig === sig) return;
      if (!('edlpUrl' in urlEl.dataset)) urlEl.dataset.edlpUrl = urlEl.textContent;
      urlEl.dataset.edlpSig = sig;
      if (creator || verifier) {
        urlEl.classList.add('edlp-credits');
        urlEl.replaceChildren(creditLine(creator, verifier));
      } else {
        urlEl.classList.remove('edlp-credits');
        urlEl.textContent = urlEl.dataset.edlpUrl;
      }
    });

    if (!credits) return;
    document.querySelectorAll('#future-list > a:not(.edlp-ghost)').forEach(a => {
      if (a.querySelector('.edlp-credits')) return;
      const info = creditsFor(a);
      const nameEl = a.querySelector('.info .name');
      if (!info || !nameEl || (!info.creator && !info.verifier)) return;
      const line = document.createElement('div');
      line.className = 'edlp-credits edlp-credits-line';
      line.append(creditLine(info.creator, info.verifier));
      nameEl.after(line);
    });
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

  let themeFadeTimer = null;
  function withThemeFade(change) {
    if (reduceMotion.matches) return change();
    if (typeof document.startViewTransition === 'function') {
      try {
        document.startViewTransition(change);
        return;
      } catch (e) {}
    }
    const root = document.documentElement;
    root.classList.add('edlp-theme-fade');
    change();
    clearTimeout(themeFadeTimer);
    themeFadeTimer = setTimeout(() => root.classList.remove('edlp-theme-fade'), 500);
  }

  function setupTagPanelAnimation() {
    const panel = document.getElementById('tag-filter-panel');
    if (!panel) return;
    const wrap = document.createElement('div');
    wrap.id = 'edlp-tag-wrap';
    panel.before(wrap);
    wrap.append(panel);

    let wasOpen = panel.classList.contains('open');
    let token = 0;

    new MutationObserver(() => {
      const open = panel.classList.contains('open');
      if (open === wasOpen) return;
      wasOpen = open;
      if (reduceMotion.matches) return;

      const my = ++token;
      wrap.classList.toggle('edlp-closing', !open);
      const idle = wrap.style.height === '';
      const start = open && idle ? 0 : wrap.getBoundingClientRect().height;
      wrap.style.height = 'auto';
      const end = open ? wrap.getBoundingClientRect().height : 0;

      wrap.style.transition = 'none';
      wrap.style.height = start + 'px';
      wrap.style.opacity = open ? '0' : '1';
      wrap.getBoundingClientRect();
      wrap.style.transition = '';
      wrap.style.height = end + 'px';
      wrap.style.opacity = open ? '1' : '0';

      const done = () => {
        if (my !== token) return;
        wrap.classList.remove('edlp-closing');
        wrap.style.height = '';
        wrap.style.opacity = '';
      };
      wrap.addEventListener('transitionend', function te(e) {
        if (e.target !== wrap || e.propertyName !== 'height') return;
        wrap.removeEventListener('transitionend', te);
        done();
      });
      setTimeout(done, 600);
    }).observe(panel, { attributes: true, attributeFilter: ['class'] });
  }

  const ITEMS = '#list > a:not(.edlp-ghost), #future-list > a:not(.edlp-ghost)';

  function snapshotItems(root) {
    const map = new Map();
    root.querySelectorAll(ITEMS).forEach(a => {
      const r = a.getBoundingClientRect();
      if (r.width) map.set(a.getAttribute('href'), { rect: r, el: a });
    });
    return map;
  }

  function animateItems(root, before, { popDelay = 180, popStagger = 45 } = {}) {
    const vh = window.innerHeight;
    const onScreen = r => r.bottom > -100 && r.top < vh + 100;
    let pops = 0;
    for (const a of root.querySelectorAll(ITEMS)) {
      const r = a.getBoundingClientRect();
      if (!r.width) continue;
      const old = before.get(a.getAttribute('href'));
      if (old) {
        if (!onScreen(old.rect) && !onScreen(r)) continue;
        const dx = old.rect.left - r.left;
        const dy = old.rect.top - r.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
        a.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
          { duration: 650, easing: EASE_OUT }
        );
      } else if (onScreen(r)) {
        a.animate(
          [{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }],
          { duration: 420, delay: popDelay + pops * popStagger, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'backwards' }
        );
        pops++;
      }
    }
  }

  function animateRemoved(before) {
    const vh = window.innerHeight;
    for (const { rect, el } of before.values()) {
      if (el.getBoundingClientRect().width) continue;
      if (rect.bottom < 0 || rect.top > vh) continue;
      const ghost = el.cloneNode(true);
      ghost.classList.add('edlp-ghost');
      ghost.classList.remove('filtered-hidden');
      ghost.removeAttribute('href');
      Object.assign(ghost.style, {
        position: 'fixed',
        left: rect.left + 'px',
        top: rect.top + 'px',
        width: rect.width + 'px',
        height: rect.height + 'px',
        margin: '0',
        pointerEvents: 'none',
        zIndex: '0',
      });
      el.parentElement.appendChild(ghost);
      ghost.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.92)' }],
        { duration: 280, easing: 'ease-in', fill: 'forwards' }
      ).finished.then(() => ghost.remove(), () => ghost.remove());
    }
  }

  function setupFilterAnimation() {
    let before = null;
    document.addEventListener('click', e => {
      if (!e.target.closest('#tag-filter-chips .tag-filter')) return;
      const panel = document.querySelector('.tab-panel.active');
      before = panel ? snapshotItems(panel) : null;
    }, true);
    document.addEventListener('click', e => {
      if (!e.target.closest('#tag-filter-chips .tag-filter') || !before) return;
      const snapshot = before;
      before = null;
      if (reduceMotion.matches) return;
      const panel = document.querySelector('.tab-panel.active');
      if (!panel) return;
      panel.querySelectorAll(ITEMS).forEach(a => a.getAnimations().forEach(an => an.finish()));
      animateRemoved(snapshot);
      animateItems(panel, snapshot, { popDelay: 120, popStagger: 35 });
    });
  }

  function setupTabAnimation() {
    let before = null;
    let fromPanel = null;

    document.addEventListener('click', e => {
      const btn = e.target.closest('.tab-btn[data-tab]');
      if (!btn) return;
      fromPanel = document.querySelector('.tab-panel.active');
      before = fromPanel ? snapshotItems(fromPanel) : new Map();
    }, true);

    document.addEventListener('click', e => {
      const btn = e.target.closest('.tab-btn[data-tab]');
      if (!btn || !before) return;
      const snapshot = before;
      before = null;
      const panel = document.querySelector('.tab-panel.active');
      if (!panel || panel === fromPanel || reduceMotion.matches) return;

      const items = [...panel.querySelectorAll(ITEMS)];
      if (!items.length) {
        panel.animate(
          [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
          { duration: 300, easing: EASE_OUT }
        );
        return;
      }
      items.forEach(a => a.getAnimations().forEach(an => an.finish()));
      animateItems(panel, snapshot);
    });
  }

  const css = `
    .profile-completion-name {
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .verify-badge,
    .fv-badge {
      font-size: 0.65rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      border-radius: 4px;
      padding: 0.15rem 0.45rem;
      white-space: nowrap;
      line-height: 1.3;
    }
    .tags .tag,
    #tag-filter-chips .tag,
    .verify-badge,
    .fv-badge {
      filter: none !important;
      background: rgba(255, 255, 255, 0.10) !important;
      color: #d6d5de !important;
    }
    [data-theme="dark"] .tags .tag,
    [data-theme="dark"] #tag-filter-chips .tag,
    [data-theme="dark"] .verify-badge,
    [data-theme="dark"] .fv-badge {
      background: #1d1c25 !important;
      color: #a6a5b3 !important;
    }
    [data-theme="light"] .tags .tag,
    [data-theme="light"] #tag-filter-chips .tag,
    [data-theme="light"] .verify-badge,
    [data-theme="light"] .fv-badge {
      background: #ececf1 !important;
      color: #4a4955 !important;
    }
    #tag-filter-chips .tag-filter { opacity: 0.75; }
    #tag-filter-chips .tag-filter:hover { opacity: 1; }
    #tag-filter-chips .tag-filter.filter-include,
    #tag-filter-chips .tag-filter.filter-exclude { opacity: 1; }
    #tag-filter-monochrome-label { display: none !important; }

    #edlp-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1.75rem;
    }
    #edlp-header h1 { margin: 0; }
    #edlp-header .tabs { margin: 0; gap: 0.25rem; }
    #edlp-header .tab-btn {
      border-radius: 999px;
      border-bottom: 0;
      padding: 0.45rem 1rem;
    }
    #edlp-header .tab-btn.active { border-bottom: 0; }
    #list > :first-child,
    #future-list > :first-child,
    #stats-list > :first-child { margin-top: 0; }
    #edlp-header-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }
    #edlp-header #tag-filter-toggle {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: #ffffff;
      filter: none;
      transition: background 0.15s ease, color 0.15s ease;
    }
    #edlp-header #tag-filter-toggle:hover { background: rgba(255, 255, 255, 0.08); }
    #edlp-header #tag-filter-toggle.edlp-on {
      background: var(--future-glow);
      color: var(--future-blue);
    }
    [data-theme="light"] #edlp-header #tag-filter-toggle { color: #1c1b22; }
    [data-theme="light"] #edlp-header #tag-filter-toggle:hover { background: rgba(0, 0, 0, 0.06); }
    [data-theme="light"] #edlp-header #tag-filter-toggle.edlp-on {
      background: var(--future-glow);
      color: var(--future-blue);
    }

    [data-theme="light"] {
      --bg: #f3f3f6;
      --color-border: #e2e2e8;
      --future-blue: #2f6fd6;
      --future-blue-dim: #6f9be3;
      --future-glow: rgba(47, 111, 214, 0.10);
    }
    [data-theme="light"] hr {
      border: 0;
      height: 1px;
      background: var(--color-border);
    }
    [data-theme="light"] #list a,
    [data-theme="light"] #future-list a,
    [data-theme="light"] #roulette-list .roulette-container,
    [data-theme="light"] .stats-card {
      box-shadow: 0 1px 2px rgba(20, 20, 40, 0.06), 0 0 0 1px rgba(20, 20, 40, 0.05);
      transition: box-shadow 0.15s ease, filter 0.15s ease;
    }
    [data-theme="light"] #list a:hover,
    [data-theme="light"] #future-list a:hover,
    [data-theme="light"] #roulette-list .roulette-container:hover,
    [data-theme="light"] .stats-card:hover {
      filter: none;
      box-shadow: 0 4px 14px rgba(20, 20, 40, 0.10), 0 0 0 1px rgba(20, 20, 40, 0.07);
    }
    [data-theme="light"] .tab-btn { color: #6b6a75; }
    [data-theme="light"] .tab-btn:hover { color: #1c1b22; background: rgba(0, 0, 0, 0.04); }
    [data-theme="light"] .tab-btn.active { color: var(--future-blue); background: var(--future-glow); }
    [data-theme="light"] #tag-filter-panel {
      background: var(--color-bg);
      border-color: var(--color-border);
    }
    [data-theme="light"] p { color: #5d5c66; }
    [data-theme="light"] #list a .info .url,
    [data-theme="light"] #future-list a .info .url { color: #8a8994; }
    [data-theme="light"] #list a .rank,
    [data-theme="light"] #future-list a .rank,
    [data-theme="light"] .stats-rank,
    [data-theme="light"] .stats-count,
    [data-theme="light"] .stats-points-label,
    [data-theme="light"] .profile-modal-pts,
    [data-theme="light"] .profile-completion-rank { color: #7a7984; }
    [data-theme="light"] .stats-rank.gold   { color: #c9971a; }
    [data-theme="light"] .stats-rank.silver { color: #8a93a6; }
    [data-theme="light"] .stats-rank.bronze { color: #b0652f; }
    [data-theme="light"] .stats-name,
    [data-theme="light"] .profile-modal-name,
    [data-theme="light"] .opinions-modal-name { color: #1c1b22; }
    [data-theme="light"] .profile-overlay,
    [data-theme="light"] .opinions-overlay { background: rgba(30, 30, 45, 0.35); }
    [data-theme="light"] .profile-modal,
    [data-theme="light"] .opinions-modal { box-shadow: 0 20px 50px rgba(20, 20, 40, 0.18); }
    [data-theme="light"] .profile-close:hover,
    [data-theme="light"] .opinions-close:hover { color: #1c1b22; }
    [data-theme="light"] .opinions-btn:hover { filter: none; }
    [data-theme="light"] .progress-bar { background: rgba(0, 0, 0, 0.08); }
    [data-theme="light"] .unverified-item { border-color: rgba(47, 111, 214, 0.25) !important; }

    [data-theme="dark"] hr {
      border: 0;
      height: 2px;
      background: var(--color-bg);
    }

    html.edlp-theme-fade,
    html.edlp-theme-fade *,
    html.edlp-theme-fade *::before,
    html.edlp-theme-fade *::after {
      transition: background-color 0.45s ease, color 0.45s ease, border-color 0.45s ease,
        box-shadow 0.45s ease, fill 0.45s ease, stroke 0.45s ease !important;
    }

    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation-duration: 0.45s;
      animation-timing-function: ease;
    }

    #edlp-tag-wrap {
      overflow: hidden;
      transition: height 0.4s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
    }
    #edlp-tag-wrap.edlp-closing #tag-filter-panel { display: flex; }

    #theme-buttons { display: none !important; }
    #edlp-theme {
      position: relative;
      z-index: 1000;
      font-family: "Inter", sans-serif;
    }
    #edlp-theme-btn {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: transparent;
      border: 0;
      color: #ffffff;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    #edlp-theme-btn:hover,
    #edlp-theme.open #edlp-theme-btn { background: rgba(255, 255, 255, 0.08); }
    [data-theme="light"] #edlp-theme-btn:hover,
    [data-theme="light"] #edlp-theme.open #edlp-theme-btn { background: rgba(0, 0, 0, 0.06); }
    #edlp-theme-menu {
      display: none;
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      min-width: 130px;
      padding: 4px;
      background: var(--color-bg);
      border: 1px solid var(--color-border);
      border-radius: 10px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }
    #edlp-theme.open #edlp-theme-menu { display: block; }
    #edlp-theme-menu button {
      display: block;
      width: 100%;
      text-align: left;
      padding: 7px 10px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: #d6d5de;
      font: inherit;
      font-size: 0.85rem;
      cursor: pointer;
    }
    #edlp-theme-menu button:hover { background: rgba(255, 255, 255, 0.07); }
    #edlp-theme-menu button.edlp-active { font-weight: 700; color: #ffffff; }
    #edlp-theme-menu button.edlp-active::after { content: "✓"; float: right; opacity: 0.7; }
    [data-theme="light"] #edlp-theme-btn { color: #1c1b22; }
    [data-theme="light"] #edlp-theme-menu button { color: #3a3944; }
    [data-theme="light"] #edlp-theme-menu button.edlp-active { color: #1c1b22; }
    [data-theme="light"] #edlp-theme-menu button:hover { background: rgba(0, 0, 0, 0.05); }
    [data-theme="light"] #edlp-theme-menu { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); }

    .edlp-credits {
      font-size: 0.85rem;
      color: #a3a2ae;
    }
    #list a .info .url.edlp-credits { font-style: normal; color: #a3a2ae; margin-top: -0.3rem; }
    .edlp-credits-line { margin: -0.3rem 0 0.45rem; }
    [data-theme="light"] #list a .info .url.edlp-credits { color: #6a6975; }

    body > p { opacity: 0.2; transition: opacity 0.2s ease; }
    body > p:hover { opacity: 0.6; }

    body.edlp-no-filter #edlp-header #tag-filter-toggle,
    body.edlp-no-filter #edlp-tag-wrap { display: none; }
    .edlp-credits b { font-weight: 600; color: #d6d5de; }
    [data-theme="light"] .edlp-credits { color: #6a6975; }
    [data-theme="light"] .edlp-credits b { color: #2b2a33; }
  `;

  function addStyle() {
    const s = document.createElement('style');
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  addStyle();
  loadCredits();

  function onReady() {
    buildThemeMenu();
    setupTagPanelAnimation();
    setupTabAnimation();
    setupFilterAnimation();
    const updateFilterVisibility = () => {
      const active = document.querySelector('.tab-panel.active');
      const hasList = !!active && !!active.querySelector('#list, #future-list');
      document.body.classList.toggle('edlp-no-filter', !hasList);
    };
    document.addEventListener('click', e => {
      if (e.target.closest('.tab-btn[data-tab]')) updateFilterVisibility();
    });
    updateFilterVisibility();
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; decorateLists(); });
    }).observe(document.body, { childList: true, subtree: true });
    decorateLists();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();
})();
