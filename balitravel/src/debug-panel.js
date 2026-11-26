// Removable, read-only diagnostics. No side effects without explicit URL opt-in.
if (new URLSearchParams(location.search).get('debug') === '1') {
  (() => {
    const host = document.createElement('aside');
    host.id = 'balitravel-debug';
    host.setAttribute('aria-label', 'Balitravel diagnostics');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; position: fixed; bottom: max(12px, env(safe-area-inset-bottom));
          right: max(12px, env(safe-area-inset-right)); z-index: 2147483647;
          width: min(330px, calc(100vw - 24px)); pointer-events: none; color-scheme: dark; }
        section { pointer-events: auto; background: #132029f5; color: #edf4fa;
          border: 1px solid #758b9b; border-radius: 10px; box-shadow: 0 4px 20px #0005;
          font: 11px/1.5 ui-monospace, Consolas, monospace; overflow: hidden; }
        header { display: flex; align-items: center; gap: 4px; padding: 5px; }
        strong { flex: 1; padding-left: 5px; font-size: 11px; }
        button { font: inherit; min-height: 32px; padding: 4px 7px; cursor: pointer;
          background: #263d4c; color: #fff; border: 1px solid #718a9b; border-radius: 5px; }
        button:focus-visible { outline: 2px solid #aee4ff; outline-offset: 1px; }
        #body { padding: 0 10px 8px; max-height: min(55vh, 440px); overflow: auto;
          overscroll-behavior: contain; }
        p { margin: 0 0 5px; color: #b8d7e8; } dl { margin: 0; }
        dl > div { display: grid; grid-template-columns: 105px 1fr; gap: 6px;
          padding: 2px 0; border-top: 1px solid #ffffff15; }
        dt { color: #b9c9d5; } dd { margin: 0; overflow-wrap: anywhere; }
        [hidden] { display: none !important; }
      </style>
      <section data-lenis-prevent>
        <header><strong>Balitravel · debug</strong>
          <button id="pause" type="button" aria-pressed="false">Pause</button>
          <button id="toggle" type="button" aria-expanded="true" aria-controls="body">Collapse</button>
          <button id="close" type="button" aria-label="Close diagnostics">Close</button>
        </header>
        <div id="body"><p id="status" role="status">Waiting for Balitravel…</p><dl></dl></div>
      </section>`;
    document.documentElement.append(host);
    const abort = new AbortController();
    const status = root.getElementById('status');
    const body = root.getElementById('body');
    const fields = new Map();
    const pathCache = new WeakMap();
    let timer, paused = false, collapsed = false, expired = false;
    const deadline = performance.now() + 10000;
    const number = (value) => Number.isFinite(value) ? value.toFixed(2) : '—';
    const flag = (value) => value == null ? '—' : value ? 'yes' : 'no';
    function write(label, value) {
      if (!fields.has(label)) {
        const row = document.createElement('div');
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = label; row.append(term, description);
        root.querySelector('dl').append(row); fields.set(label, description);
      }
      fields.get(label).textContent = String(value);
    }
    function visibility(el) {
      if (!el?.isConnected) return 'missing';
      for (let node = el; node instanceof Element; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden' ||
            style.visibility === 'collapse' || Number(style.opacity) === 0) return 'hidden';
      }
      return 'visible';
    }
    function pathLength(el) {
      if (!el) return '—';
      const d = el.getAttribute('d') || '';
      let cached = pathCache.get(el);
      if (!cached || cached.d !== d) {
        let length = '—';
        try { length = number(el.getTotalLength()); } catch { /* SVG may not be ready. */ }
        cached = { d, text: `${length} units · ${d.length} chars` }; pathCache.set(el, cached);
      }
      return cached.text;
    }
    write('Build', document.querySelector('meta[name="balitravel-build"]')?.content || 'unknown');
    function sample() {
      const api = window.Balitravel;
      if (!api?.refs) {
        if (performance.now() >= deadline) {
          expired = true; clearInterval(timer);
          status.textContent = 'API unavailable after 10s. Reload to retry.';
        }
        return;
      }
      if (paused || collapsed) return;
      try {
        const { refs, hud, extrusion } = api;
        const state = refs.solid?.state;
        status.textContent = 'Live · 4 Hz · read only';
        write('Scroll', `${number((hud?.progress?.() ?? NaN) * 100)}%`);
        write('Viewport / DPR', `${innerWidth} × ${innerHeight} / ${number(devicePixelRatio)}`);
        write('Province', state?.path?.id || 'none');
        write('Journey', 'Automatic · Bạc Liêu');
        write('Journey progress', `${number((state?.journeyProgress ?? hud?.progress?.() ?? 0) * 100)}%`);
        write('Locked', `solid ${flag(state?.locked)} · HUD ${flag(hud?.isLocked?.())}`);
        write('Lift / scale / bob', [state?.lift, state?.scale, state?.bob].map(number).join(' / '));
        write('Floating', flag(extrusion?.isFloating?.()));
        const capStyle = refs.capUse ? getComputedStyle(refs.capUse) : null;
        write('Cap fill', capStyle ? `${capStyle.fill} · α ${capStyle.fillOpacity}` : '—');
        write('Cap visibility', visibility(refs.capUse));
        const view = refs.svg?.viewBox?.baseVal;
        write('Camera viewBox', view ? [view.x, view.y, view.width, view.height].map(number).join(' ') : '—');
        write('Top path', pathLength(refs.capUse));
        write('Wall path', (refs.wallUses || []).map(pathLength).join(' / ') || '—');
        const tag = refs.labelBg || refs.labelGroup;
        const box = tag?.getBoundingClientRect();
        const shown = Boolean(state?.label && visibility(tag) === 'visible' && box?.width && box?.height);
        const inside = shown && box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
        write('Tag in viewport', shown ? flag(inside) : 'inactive');
        write('Tag bounds (px)', box ? `L ${number(box.left)} T ${number(box.top)} R ${number(box.right)} B ${number(box.bottom)}` : '—');
      } catch {
        status.textContent = 'Measurements unavailable; retrying…';
      }
    }
    function close() {
      clearInterval(timer); abort.abort(); host.remove();
    }
    root.getElementById('close').addEventListener('click', close, { signal: abort.signal });
    root.getElementById('toggle').addEventListener('click', (event) => {
      collapsed = !collapsed; body.hidden = collapsed;
      event.currentTarget.textContent = collapsed ? 'Expand' : 'Collapse';
      event.currentTarget.setAttribute('aria-expanded', String(!collapsed));
      if (!collapsed) sample();
    }, { signal: abort.signal });
    root.getElementById('pause').addEventListener('click', (event) => {
      paused = !paused;
      event.currentTarget.textContent = paused ? 'Resume' : 'Pause';
      event.currentTarget.setAttribute('aria-pressed', String(paused));
      if (paused) { clearInterval(timer); status.textContent = 'Paused · snapshot'; }
      else { sample(); if (!expired) timer = setInterval(sample, 250); }
    }, { signal: abort.signal });
    window.addEventListener('pagehide', close, { signal: abort.signal });
    sample();
    if (!expired) timer = setInterval(sample, 250);
  })();
}
