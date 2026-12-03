/**
 * handLines.js — Linhas retas com aparencia de desenhadas a mao (secao 3).
 *
 * Substitui as linhas internas removidas dos paineis PNG: desenha caminhos SVG
 * quase retos (pequeno jitter perpendicular de +/-0.6 a +/-1.3px ao longo de
 * 3 a 6 segmentos, stroke-linecap="round"), com PRNG deterministico baseado em
 * seed fixa (id do elemento + indice) para nunca "piscar" ao redimensionar.
 *
 * Alinha dinamicamente ao conteudo real (ticks do Chart.js, linhas de lista ou
 * tabela, ou proporcoes do desenho original quando vazio) e recalcula via
 * ResizeObserver com debounce.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

// Hash deterministico (xmur3) + PRNG (mulberry32)
function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(seedNum) {
  let a = seedNum >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngFor(seedKey) {
  return mulberry32(hashSeed(String(seedKey))());
}

/**
 * Gera um path SVG suave e quase reto entre (x1, y1) e (x2, y2).
 * Parece traco de caneta feito com regua, nunca ondulado demais.
 */
function handLinePath(x1, y1, x2, y2, rng, { segments = 5, jitter = 1.0 } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return '';

  // Vetor unitario perpendicular
  const nx = -dy / len;
  const ny = dx / len;

  // Pequeno recuo nas pontas (0% a 0.9% do comprimento)
  const trimStart = rng() * 0.009 * len;
  const trimEnd = rng() * 0.009 * len;
  const ux = dx / len;
  const uy = dy / len;

  const sx = x1 + ux * trimStart;
  const sy = y1 + uy * trimStart;
  const ex = x2 - ux * trimEnd;
  const ey = y2 - uy * trimEnd;

  const pts = [{ x: sx, y: sy }];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    // Deslocamento perpendicular sutil (+/- 0.55..1.3px), menor perto das pontas
    const envelope = Math.sin(Math.PI * t);
    const mag = (0.55 + rng() * 0.75) * jitter * (0.55 + 0.45 * envelope);
    const dir = rng() < 0.5 ? -1 : 1;
    const offset = dir * mag;
    pts.push({
      x: sx + (ex - sx) * t + nx * offset,
      y: sy + (ey - sy) * t + ny * offset,
    });
  }
  pts.push({ x: ex, y: ey });

  // Curva quadratica suave passando pelos pontos medios
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) / 2;
    const midY = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function makePathEl(d, { stroke, strokeWidth, opacity }) {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', stroke);
  path.setAttribute('stroke-width', String(strokeWidth));
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('opacity', opacity.toFixed(2));
  return path;
}

function ensureSvg(container) {
  let svg = container.querySelector(':scope > svg.hand-lines-svg');
  if (!svg) {
    svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'hand-lines-svg');
    svg.setAttribute('aria-hidden', 'true');
    container.prepend(svg);
  }
  return svg;
}

function findChartInstance(container, canvasSelector) {
  if (typeof window.Chart === 'undefined') return null;
  const canvas = canvasSelector
    ? container.querySelector(canvasSelector)
    : container.querySelector('canvas');
  if (!canvas || canvas.hidden) return null;
  return window.Chart.getChart(canvas) || null;
}

/**
 * Calcula linhas para um painel de grafico com grade horizontal (eixo Y).
 */
function computeChartHorizontal(container, rect, opts) {
  const chart = opts.getChart?.() ?? findChartInstance(container, opts.canvas);
  const w = rect.width;
  const h = rect.height;
  const lines = [];

  if (chart && chart.chartArea && chart.scales?.y && chart.scales.y.ticks?.length) {
    const cRect = chart.canvas.getBoundingClientRect();
    const ox = cRect.left - rect.left;
    const oy = cRect.top - rect.top;
    const { left, right, top, bottom } = chart.chartArea;
    const yScale = chart.scales.y;
    const x1 = Math.max(16, ox + left);
    const x2 = Math.min(w - 16, ox + right);

    if (x2 - x1 > 24 && bottom - top > 16) {
      const ys = [];
      for (let i = 0; i < yScale.ticks.length; i++) {
        const py = oy + yScale.getPixelForTick(i);
        if (py >= oy + top - 2 && py <= oy + bottom + 2) {
          ys.push(py);
        }
      }
      // Garante a linha de base exatamente em chartArea.bottom
      const baseY = oy + bottom;
      if (!ys.some((v) => Math.abs(v - baseY) < 3)) {
        ys.push(baseY);
      }
      ys.sort((a, b) => a - b);

      ys.forEach((y, idx) => {
        const isBase = idx === ys.length - 1;
        lines.push({
          x1,
          y1: y,
          x2,
          y2: y,
          stroke: isBase ? 'var(--hl-base)' : 'var(--hl-thin)',
          width: isBase ? 2.4 : 1.5,
          jitter: isBase ? 0.85 : 1.0,
        });
      });
      return lines;
    }
  }

  // Fallback nas proporcoes do desenho original (secao 3)
  const isBottom = opts.preset === 'left-bottom';
  const xStartPct = isBottom ? 0.08 : 0.11;
  const xEndPct = 0.96;
  const yStartPct = 0.23;
  const yEndPct = isBottom ? 0.82 : 0.75;
  const count = opts.fallbackCount || 6;

  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 1;
    const y = h * (yStartPct + t * (yEndPct - yStartPct));
    const isBase = i === count - 1;
    lines.push({
      x1: w * xStartPct,
      y1: y,
      x2: w * xEndPct,
      y2: y,
      stroke: isBase ? 'var(--hl-base)' : 'var(--hl-thin)',
      width: isBase ? 2.4 : 1.5,
      jitter: isBase ? 0.85 : 1.0,
    });
  }
  return lines;
}

/**
 * Calcula linhas para um painel de grafico com marcas verticais (eixo X).
 */
function computeChartVertical(container, rect, opts) {
  const chart = opts.getChart?.() ?? findChartInstance(container, opts.canvas);
  const w = rect.width;
  const h = rect.height;
  const lines = [];

  if (chart && chart.chartArea && chart.scales?.x && chart.scales.x.ticks?.length) {
    const cRect = chart.canvas.getBoundingClientRect();
    const ox = cRect.left - rect.left;
    const oy = cRect.top - rect.top;
    const { left, right, top, bottom } = chart.chartArea;
    const xScale = chart.scales.x;
    const y1 = Math.max(24, oy + top);
    const y2 = Math.min(h - 18, oy + bottom);

    if (right - left > 24 && y2 - y1 > 16) {
      const xs = [];
      for (let i = 0; i < xScale.ticks.length; i++) {
        const px = ox + xScale.getPixelForTick(i);
        if (px >= ox + left - 2 && px <= ox + right + 2) {
          xs.push(px);
        }
      }
      xs.sort((a, b) => a - b);
      xs.forEach((x, idx) => {
        const isOrigin = idx === 0;
        lines.push({
          x1: x,
          y1: y1 - (isOrigin ? 2 : 0),
          x2: x,
          y2: y2 + (isOrigin ? 2 : 0),
          stroke: 'var(--hl-vert)',
          width: isOrigin ? 2.3 : 1.6,
          jitter: 0.9,
          varyLength: !isOrigin,
        });
      });
      return lines;
    }
  }

  // Fallback nas proporcoes do desenho original: ~9 marcas de 36% a 90% X, 21% a 58% Y
  const count = opts.fallbackCount || 9;
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0;
    const x = w * (0.36 + t * (0.90 - 0.36));
    const isOrigin = i === 0;
    lines.push({
      x1: x,
      y1: h * (isOrigin ? 0.20 : 0.21),
      x2: x,
      y2: h * (isOrigin ? 0.59 : 0.58),
      stroke: 'var(--hl-vert)',
      width: isOrigin ? 2.3 : 1.6,
      jitter: 0.9,
      varyLength: !isOrigin,
    });
  }
  return lines;
}

/**
 * Calcula divisores horizontais alinhados aos itens reais de uma lista ou tabela.
 */
function computeListLines(container, rect, opts) {
  const selector = opts.itemSelector || 'tbody tr, .destaque';
  const items = [...container.querySelectorAll(selector)].filter(
    (el) => el.offsetParent !== null,
  );
  const w = rect.width;
  const padX = opts.padX ?? 22;
  const lines = [];

  items.forEach((el, idx) => {
    // Nao desenha linha fora da area visivel de scroll
    const r = el.getBoundingClientRect();
    const y = r.bottom - rect.top;
    if (y < 24 || y > rect.height - 14) return;
    const isLast = idx === items.length - 1;
    lines.push({
      x1: Math.max(padX, r.left - rect.left),
      y1: y,
      x2: Math.min(w - padX, r.right - rect.left),
      y2: y,
      stroke: isLast ? 'var(--hl-base)' : 'var(--hl-thin)',
      width: isLast ? 2.0 : 1.4,
      jitter: 0.75,
    });
  });

  return lines;
}

/**
 * Divisor horizontal simples (para cabecalhos, sidebars, modais).
 */
function computeDivider(rect, opts) {
  const y = rect.height / 2;
  const pad = opts.padX ?? 4;
  return [{
    x1: pad,
    y1: y,
    x2: Math.max(pad + 10, rect.width - pad),
    y2: y,
    stroke: opts.strong ? 'var(--hl-base)' : 'var(--hl-thin)',
    width: opts.strong ? 2.2 : 1.6,
    jitter: 0.85,
  }];
}

const instances = new Map();

/**
 * Anexa linhas dinamicas desenhadas a mao a um painel/elemento.
 *
 * @param {HTMLElement} container
 * @param {object} [options]
 * @param {'chart-h'|'chart-v'|'list'|'divider'} [options.mode='chart-h']
 * @param {string} [options.seed]
 * @param {'left-top'|'left-bottom'} [options.preset]
 * @param {string} [options.canvas]
 * @param {string} [options.itemSelector]
 * @param {boolean} [options.strong]
 * @returns {{ refresh: () => void, destroy: () => void }}
 */
export function attachHandLines(container, options = {}) {
  if (!container) return { refresh() {}, destroy() {} };

  // Se ja existir neste container, atualiza opcoes e redesenha
  if (instances.has(container)) {
    const prev = instances.get(container);
    prev.updateOptions(options);
    prev.refresh();
    return prev;
  }

  let opts = { mode: 'chart-h', ...options };
  const seedBase = opts.seed || container.id || container.dataset.handlinesSeed || container.className || 'panel';
  let timer = null;

  const draw = () => {
    if (!container.isConnected) return;
    const rect = container.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 6) return;

    const svg = ensureSvg(container);
    svg.setAttribute('viewBox', `0 0 ${rect.width.toFixed(1)} ${rect.height.toFixed(1)}`);

    let lines = [];
    if (opts.mode === 'chart-h') {
      lines = computeChartHorizontal(container, rect, opts);
    } else if (opts.mode === 'chart-v') {
      lines = computeChartVertical(container, rect, opts);
    } else if (opts.mode === 'list') {
      lines = computeListLines(container, rect, opts);
    } else if (opts.mode === 'divider') {
      lines = computeDivider(rect, opts);
    }

    const frag = document.createDocumentFragment();
    lines.forEach((ln, idx) => {
      const rng = rngFor(`${seedBase}:${opts.mode}:${idx}`);
      let { x1, y1, x2, y2 } = ln;

      // Alturas levemente diferentes entre si nas marcas verticais
      if (ln.varyLength) {
        const span = y2 - y1;
        y1 += (rng() - 0.5) * Math.min(8, span * 0.05);
        y2 += (rng() - 0.5) * Math.min(8, span * 0.05);
      }

      const segs = 3 + Math.floor(rng() * 4); // 3 a 6 segmentos
      const d = handLinePath(x1, y1, x2, y2, rng, {
        segments: segs,
        jitter: ln.jitter ?? 1.0,
      });
      if (!d) return;

      const opacity = 0.84 + rng() * 0.16;
      frag.appendChild(makePathEl(d, {
        stroke: ln.stroke,
        strokeWidth: ln.width,
        opacity,
      }));
    });

    svg.replaceChildren(frag);
  };

  const scheduleDraw = () => {
    clearTimeout(timer);
    timer = setTimeout(draw, 75);
  };

  const ro = new ResizeObserver(scheduleDraw);
  ro.observe(container);

  // Recalcula ao rolar listas/tabelas internas
  const scroller = container.querySelector('.rola');
  const onScroll = () => scheduleDraw();
  if (scroller && opts.mode === 'list') {
    scroller.addEventListener('scroll', onScroll, { passive: true });
  }

  // Primeiro desenho no proximo frame
  requestAnimationFrame(draw);

  const api = {
    refresh() {
      requestAnimationFrame(draw);
    },
    updateOptions(next) {
      opts = { ...opts, ...next };
    },
    destroy() {
      clearTimeout(timer);
      ro.disconnect();
      if (scroller) scroller.removeEventListener('scroll', onScroll);
      container.querySelector(':scope > svg.hand-lines-svg')?.remove();
      instances.delete(container);
    },
  };

  instances.set(container, api);
  return api;
}

/** Recalcula todas as instancias ativas (ex: ao trocar aba ou atualizar graficos). */
export function refreshAllHandLines() {
  instances.forEach((inst) => inst.refresh());
}

/** Inicializa automaticamente todos os divisores `.hand-divider` da pagina. */
export function initHandDividers(root = document) {
  root.querySelectorAll('.hand-divider').forEach((el, idx) => {
    attachHandLines(el, {
      mode: 'divider',
      seed: el.dataset.seed || `divider-${idx}`,
      strong: el.classList.contains('hand-divider--strong'),
    });
  });
}
