/**
 * A mesa: abre, fecha, arrasta e empilha janelas, mantém o endereço em
 * sincronia, move os arquivos e cuida do Dock, da busca e do relógio.
 * Tudo funciona sem este script como links normais.
 */

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

const store = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* navegação privada */
    }
  },
};

const desk = $('[data-desk]')!;
const area = $('[data-area]')!;
const appName = $('[data-app-name]')!;
const defaultApp = appName.textContent ?? '';
const defaultTitle = document.title.includes('|') ? 'Erick Haendel | CTO na FindUP' : document.title;
const compact = matchMedia('(max-width: 719px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const wins = new Map($$('[data-win]').map((w) => [w.dataset.win!, w]));
const minimized = new Set<string>();
let z = 20;
let cascade = 0;

/* ---------- Endereços ---------- */

const urlFor = (id: string) => {
  if (id.startsWith('p-')) return `/portfolio/${id.slice(2)}/`;
  if (id === 'projetos') return '/portfolio/';
  return `/#${id}`;
};

const idFromLocation = () => {
  const m = location.pathname.match(/^\/portfolio\/([^/]+)\/?$/);
  if (m && wins.has(`p-${m[1]}`)) return `p-${m[1]}`;
  if (/^\/portfolio\/?$/.test(location.pathname)) return 'projetos';
  const hash = location.hash.slice(1);
  return hash && wins.has(hash) ? hash : null;
};

const visible = () =>
  [...wins.values()].filter((w) => !w.hidden).sort((a, b) => +b.style.zIndex - +a.style.zIndex);

function syncChrome() {
  const top = visible()[0];
  appName.textContent = top?.dataset.app ?? defaultApp;
  document.title = top ? `${top.dataset.title} | Erick Haendel` : defaultTitle;
  for (const w of wins.values()) w.classList.toggle('is-focused', w === top);
  for (const item of $$('[data-dock-for]')) {
    const id = item.dataset.dockFor!;
    item.classList.toggle('is-running', !wins.get(id)?.hidden || minimized.has(id));
  }
}

function pushUrl(url: string) {
  if (location.pathname + location.hash === url) return;
  history.pushState(null, '', url);
}

/* ---------- Janelas ---------- */

function place(w: HTMLElement, at?: { left: string; top: string }) {
  if (compact.matches) return;
  if (at) {
    w.style.left = at.left;
    w.style.top = at.top;
    w.dataset.placed = '1';
    return;
  }
  if (w.dataset.placed) return;
  const box = area.getBoundingClientRect();
  const ww = w.offsetWidth;
  const wh = w.offsetHeight;
  const step = 26 * cascade;
  cascade = (cascade + 1) % 5;
  const x = Math.max(12, (box.width - ww) / 2 + step);
  const y = Math.max(12, (box.height - wh) / 2 - 36 + step);
  w.style.left = `${Math.round(x)}px`;
  w.style.top = `${Math.round(y)}px`;
  w.dataset.placed = '1';
}

function focus(w: HTMLElement) {
  w.style.zIndex = String(++z);
  syncChrome();
}

function open(id: string, opts: { push?: boolean; from?: HTMLElement } = {}) {
  const w = wins.get(id);
  if (!w) return false;
  const wasHidden = w.hidden;
  minimized.delete(id);
  w.hidden = false;
  if (opts.from && wasHidden) {
    place(w, { left: opts.from.style.left, top: opts.from.style.top });
  } else {
    place(w);
  }
  if (wasHidden) {
    w.classList.remove('is-opening');
    void w.offsetWidth;
    w.classList.add('is-opening');
  }
  focus(w);
  if (opts.push !== false) {
    pushUrl(urlFor(id));
    dismissToast();
  }
  return true;
}

function close(id: string, opts: { push?: boolean } = {}) {
  const w = wins.get(id);
  if (!w || w.hidden) return;
  w.hidden = true;
  w.classList.remove('is-max');
  minimized.delete(id);
  syncChrome();
  if (opts.push !== false) {
    const top = visible()[0];
    pushUrl(top ? urlFor(top.dataset.win!) : '/');
  }
}

function minimize(id: string) {
  const w = wins.get(id);
  if (!w) return;
  const target = $(`[data-dock-for="${id}"]`) ?? $('[data-dock]');
  const done = () => {
    w.hidden = true;
    minimized.add(id);
    syncChrome();
    const top = visible()[0];
    pushUrl(top ? urlFor(top.dataset.win!) : '/');
  };
  if (reduced.matches || !target || compact.matches) return done();
  const from = w.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  w.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.06)`, opacity: 0.2 },
    ],
    { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' },
  ).onfinish = done;
}

/* ---------- Cliques ---------- */

document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const mouse = e as MouseEvent;
  if (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.button > 0) return;

  const closeBtn = t.closest<HTMLElement>('[data-close]');
  if (closeBtn) {
    e.preventDefault();
    close(closeBtn.closest<HTMLElement>('[data-win]')!.dataset.win!);
    return;
  }
  const minBtn = t.closest<HTMLElement>('[data-min]');
  if (minBtn) {
    minimize(minBtn.closest<HTMLElement>('[data-win]')!.dataset.win!);
    return;
  }
  const maxBtn = t.closest<HTMLElement>('[data-max]');
  if (maxBtn) {
    maxBtn.closest<HTMLElement>('[data-win]')!.classList.toggle('is-max');
    return;
  }

  const opener = t.closest<HTMLElement>('[data-open]');
  if (opener?.dataset.open && wins.has(opener.dataset.open)) {
    if (opener.closest('.file') && suppressClick) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    closeSpotlight();
    const id = opener.dataset.open;
    const current = opener.closest<HTMLElement>('[data-win]');
    if (opener.hasAttribute('data-swap') && current && current.dataset.win !== id) {
      // Anterior / próximo: a nova janela toma o lugar da atual.
      const at = current;
      open(id, { push: true, from: at });
      at.hidden = true;
      if (at.classList.contains('is-max')) wins.get(id)!.classList.add('is-max');
      at.classList.remove('is-max');
      syncChrome();
    } else {
      open(id);
    }
    if (opener.dataset.filter) applyFilter(opener.dataset.filter);
    else if (id === 'projetos' && opener.closest('.file, .dock, .menubar')) applyFilter('all');
    selectFile(opener.closest('.file'));
    return;
  }

  if (!t.closest('.file')) selectFile(null);
});

// Clicar numa janela traz ela para a frente.
area.addEventListener('pointerdown', (e) => {
  const w = (e.target as HTMLElement).closest<HTMLElement>('[data-win]');
  if (w && !w.classList.contains('is-focused')) {
    focus(w);
    pushUrl(urlFor(w.dataset.win!));
  }
});

// Duplo clique na barra de título amplia.
area.addEventListener('dblclick', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('a, button, input')) return;
  const bar = t.closest('[data-drag]');
  if (bar) bar.closest('[data-win]')!.classList.toggle('is-max');
});

/* ---------- Arrastar janelas ---------- */

area.addEventListener('pointerdown', (e) => {
  const t = e.target as HTMLElement;
  const bar = t.closest<HTMLElement>('[data-drag]');
  if (!bar || t.closest('a, button, input, output') || compact.matches || e.button !== 0) return;
  const w = bar.closest<HTMLElement>('[data-win]')!;
  if (w.classList.contains('is-max')) return;
  e.preventDefault();
  const box = area.getBoundingClientRect();
  const startX = e.clientX - w.offsetLeft;
  const startY = e.clientY - w.offsetTop;
  bar.setPointerCapture(e.pointerId);
  w.classList.add('is-dragging');
  const move = (ev: PointerEvent) => {
    const x = Math.min(Math.max(ev.clientX - startX, 80 - w.offsetWidth), box.width - 80);
    const y = Math.min(Math.max(ev.clientY - startY, 0), box.height - 48);
    w.style.left = `${x}px`;
    w.style.top = `${y}px`;
  };
  const up = () => {
    w.classList.remove('is-dragging');
    bar.removeEventListener('pointermove', move);
    bar.removeEventListener('pointerup', up);
    bar.removeEventListener('pointercancel', up);
  };
  bar.addEventListener('pointermove', move);
  bar.addEventListener('pointerup', up);
  bar.addEventListener('pointercancel', up);
});

/* ---------- Arquivos na mesa ---------- */

const filesBox = $('[data-files]')!;
let suppressClick = false;

function selectFile(file: Element | null) {
  for (const f of $$('.file.is-selected')) if (f !== file) f.classList.remove('is-selected');
  file?.classList.add('is-selected');
}

const POS_KEY = 'desk:positions:v1';
try {
  const saved = JSON.parse(store.get(POS_KEY) ?? '{}') as Record<string, [number, number]>;
  for (const slot of $$('[data-file]')) {
    const p = saved[slot.dataset.file!];
    if (p) {
      slot.style.left = `${p[0]}%`;
      slot.style.top = `${p[1]}%`;
    }
  }
} catch {
  /* posições corrompidas: ficam as padrão */
}

filesBox.addEventListener('pointerdown', (e) => {
  const slot = (e.target as HTMLElement).closest<HTMLElement>('[data-file]');
  if (!slot || compact.matches || e.button !== 0) return;
  const box = filesBox.getBoundingClientRect();
  const sx = e.clientX;
  const sy = e.clientY;
  const left0 = (parseFloat(slot.style.left) / 100) * box.width;
  const top0 = (parseFloat(slot.style.top) / 100) * box.height;
  let dragging = false;
  suppressClick = false;
  selectFile(slot.querySelector('.file'));

  const move = (ev: PointerEvent) => {
    const dx = ev.clientX - sx;
    const dy = ev.clientY - sy;
    if (!dragging && Math.hypot(dx, dy) < 5) return;
    if (!dragging) {
      dragging = true;
      slot.setPointerCapture(e.pointerId);
      slot.classList.add('is-dragging');
    }
    const x = Math.min(Math.max(left0 + dx, 40), box.width - 40);
    const y = Math.min(Math.max(top0 + dy, 0), box.height - 90);
    slot.style.left = `${((x / box.width) * 100).toFixed(2)}%`;
    slot.style.top = `${((y / box.height) * 100).toFixed(2)}%`;
  };
  const up = () => {
    slot.removeEventListener('pointermove', move);
    slot.removeEventListener('pointerup', up);
    slot.removeEventListener('pointercancel', up);
    if (!dragging) return;
    slot.classList.remove('is-dragging');
    suppressClick = true;
    setTimeout(() => (suppressClick = false), 0);
    const all: Record<string, [number, number]> = {};
    for (const s of $$('[data-file]')) all[s.dataset.file!] = [parseFloat(s.style.left), parseFloat(s.style.top)];
    store.set(POS_KEY, JSON.stringify(all));
  };
  slot.addEventListener('pointermove', move);
  slot.addEventListener('pointerup', up);
  slot.addEventListener('pointercancel', up);
});

/* ---------- Finder ---------- */

function applyFilter(filter: string) {
  const finder = wins.get('projetos');
  if (!finder) return;
  let shown = 0;
  for (const li of $$('[data-kind]', finder)) {
    const ok =
      filter === 'all' || (filter === 'live' ? li.hasAttribute('data-live') : li.dataset.kind === filter);
    li.hidden = !ok;
    if (ok) shown++;
  }
  let label = 'Todos';
  for (const b of $$('[data-filter-btn]', finder)) {
    const on = b.dataset.filterBtn === filter;
    b.classList.toggle('is-active', on);
    if (on) label = b.querySelector('span')?.textContent ?? label;
  }
  $('[data-filter-label]', finder)!.textContent = label;
  const sub = $('.win__title span', finder);
  if (sub) sub.textContent = `${shown} ${shown === 1 ? 'item' : 'itens'}`;
}

for (const b of $$('[data-filter-btn]')) b.addEventListener('click', () => applyFilter(b.dataset.filterBtn!));

/* ---------- Notas ---------- */

for (const b of $$('[data-note-btn]')) {
  b.addEventListener('click', () => {
    for (const other of $$('[data-note-btn]')) other.classList.toggle('is-active', other === b);
    for (const note of $$('[data-note]')) note.hidden = note.dataset.note !== b.dataset.noteBtn;
  });
}

/* ---------- Leitor (CV) ---------- */

const cvScroll = $('[data-cv-scroll]');
const paper = $('[data-paper]');
let zoom = 100;

for (const a of $$<HTMLAnchorElement>('[data-cv-jump]')) {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const target = $(a.hash);
    if (target && cvScroll) {
      cvScroll.scrollTo({ top: target.offsetTop * (zoom / 100) - 24, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
  });
}

if (cvScroll) {
  const jumps = $$<HTMLAnchorElement>('[data-cv-jump]');
  const sections = jumps.map((a) => $(a.hash)!);
  cvScroll.addEventListener(
    'scroll',
    () => {
      const y = cvScroll.scrollTop / (zoom / 100) + 80;
      let current = 0;
      sections.forEach((s, i) => {
        if (s.offsetTop <= y) current = i;
      });
      jumps.forEach((a, i) => a.classList.toggle('is-active', i === current));
    },
    { passive: true },
  );
  jumps[0]?.classList.add('is-active');
}

for (const b of $$('[data-zoom]')) {
  b.addEventListener('click', () => {
    zoom = Math.min(150, Math.max(60, zoom + Number(b.dataset.zoom) * 10));
    paper?.style.setProperty('--zoom', String(zoom / 100));
    $('[data-zoom-label]')!.textContent = `${zoom}%`;
  });
}

$('[data-sidebar-toggle]')?.addEventListener('click', () => {
  wins.get('cv')?.classList.toggle('is-bare');
});

$('[data-print]')?.addEventListener('click', () => window.print());

for (const b of $$('[data-copy]')) {
  b.addEventListener('click', async () => {
    const label = $('[data-copy-label]', b);
    const before = label?.textContent;
    try {
      await navigator.clipboard.writeText(b.dataset.copy!);
      if (label) label.textContent = 'Copiado';
    } catch {
      if (label) label.textContent = b.dataset.copy!;
    }
    setTimeout(() => label && before && (label.textContent = before), 1600);
  });
}

/* ---------- Dock: ampliação ---------- */

const dockEl = $('[data-dock]')!;
const dockItems = $$('.dock__item', dockEl);
const fine = matchMedia('(hover: hover) and (pointer: fine)');

// Centro de cada ícone em repouso, relativo ao centro do Dock. A ampliação
// é calculada sobre essas posições, para o alargamento não realimentar a conta.
let restCenters: number[] | null = null;
function measureRest() {
  const width = dockEl.offsetWidth;
  restCenters = dockItems.map((i) => (i.offsetParent ? i.offsetLeft + i.offsetWidth / 2 - width / 2 : NaN));
}
dockEl.addEventListener('pointerenter', () => {
  if (!dockItems.some((i) => i.style.getPropertyValue('--s'))) measureRest();
});
window.addEventListener('resize', () => (restCenters = null));

dockEl.addEventListener('pointermove', (e) => {
  if (!fine.matches || reduced.matches) return;
  if (!restCenters) measureRest();
  const box = dockEl.getBoundingClientRect();
  const center = box.left + box.width / 2;
  dockItems.forEach((item, i) => {
    const c = restCenters![i];
    if (Number.isNaN(c)) return;
    const d = Math.abs(e.clientX - (center + c));
    const s = 1 + 0.5 * Math.max(0, 1 - d / 140) ** 2;
    item.style.setProperty('--s', s.toFixed(3));
  });
});
dockEl.addEventListener('pointerleave', () => {
  for (const item of dockItems) item.style.removeProperty('--s');
});

/* ---------- Busca (⌘K) ---------- */

const spot = $('[data-spot]')!;
const spotInput = $<HTMLInputElement>('[data-spot-input]')!;
const spotItems = $$('.spot__item', spot);
let spotIndex = 0;

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function filterSpot() {
  const q = normalize(spotInput.value.trim());
  let n = 0;
  for (const item of spotItems) {
    const ok = !q || normalize(item.dataset.words ?? '').includes(q);
    item.parentElement!.hidden = !ok;
    if (ok) n++;
  }
  $('[data-spot-empty]', spot)!.hidden = n > 0;
  spotIndex = 0;
  highlightSpot();
}

function shownSpot() {
  return spotItems.filter((i) => !i.parentElement!.hidden);
}

function highlightSpot() {
  const list = shownSpot();
  spotItems.forEach((i) => i.classList.remove('is-active'));
  const cur = list[spotIndex];
  cur?.classList.add('is-active');
  cur?.scrollIntoView({ block: 'nearest' });
}

function openSpotlight() {
  spot.hidden = false;
  spotInput.value = '';
  filterSpot();
  spotInput.focus();
}

function closeSpotlight() {
  spot.hidden = true;
}

$('[data-spotlight]')?.addEventListener('click', openSpotlight);
spot.addEventListener('click', (e) => {
  if (e.target === spot) closeSpotlight();
});
spotInput.addEventListener('input', filterSpot);
spotInput.addEventListener('keydown', (e) => {
  const list = shownSpot();
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    spotIndex = Math.min(list.length - 1, spotIndex + 1);
    highlightSpot();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    spotIndex = Math.max(0, spotIndex - 1);
    highlightSpot();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    list[spotIndex]?.click();
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (spot.hidden) openSpotlight();
    else closeSpotlight();
    return;
  }
  if (e.key === 'Escape') {
    if (!spot.hidden) return closeSpotlight();
    const top = visible()[0];
    if (top) close(top.dataset.win!);
  }
});

/* ---------- Relógio ---------- */

const clock = $<HTMLTimeElement>('[data-clock]');
const fmtDay = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtTime = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
function tick() {
  if (!clock) return;
  const now = new Date();
  const day = fmtDay.format(now).replace(/\./g, '').replace(',', '');
  clock.textContent = `${day.charAt(0).toUpperCase()}${day.slice(1)}  ${fmtTime.format(now)}`;
  clock.dateTime = now.toISOString();
}
tick();
setInterval(tick, 15_000);

/* ---------- Aviso de boas-vindas ---------- */

const toast = $('[data-toast]');
function dismissToast() {
  if (!toast?.isConnected) return;
  store.set('desk:hello', '1');
  toast.classList.add('is-leaving');
  setTimeout(() => toast.remove(), 300);
}
if (store.get('desk:hello') || idFromLocation()) toast?.remove();
$('[data-toast-close]')?.addEventListener('click', dismissToast);

/* ---------- Início e histórico ---------- */

window.addEventListener('popstate', () => {
  const id = idFromLocation();
  if (id) {
    open(id, { push: false });
  } else {
    for (const w of visible()) close(w.dataset.win!, { push: false });
  }
});

desk.classList.add('is-ready');
const initial = idFromLocation();
for (const w of visible()) {
  w.classList.add('is-static');
  place(w);
  focus(w);
}
if (initial && wins.get(initial)?.hidden) open(initial, { push: false });
syncChrome();
