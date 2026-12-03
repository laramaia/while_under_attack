// Peças compartilhadas por todas as telas do dashboard.
// Sem etapa de build (ADR-002): carregado direto pelo navegador.

import { refreshAllHandLines } from './handLines.js';

const CHAVE_SESSAO = 'wua.sessao';
export const FONTE_PRINCIPAL = "'Good Dog Plain', 'Comic Sans MS', system-ui, sans-serif";

// ---------------------------------------------------------------------------
// Sessão e chamadas à API
// ---------------------------------------------------------------------------

export function sessao() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE_SESSAO) || 'null');
  } catch {
    return null;
  }
}

export function guardarSessao(dados) {
  sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(dados));
}

export function sair() {
  sessionStorage.removeItem(CHAVE_SESSAO);
  location.href = 'index.html';
}

export function exigirSessao(perfilNecessario) {
  const atual = sessao();
  if (!atual) {
    location.href = 'index.html';
    throw new Error('sem sessão');
  }
  if (perfilNecessario === 'professor' && atual.perfil !== 'professor') {
    location.href = 'jogador.html';
    throw new Error('perfil sem acesso');
  }
  return atual;
}

export async function api(caminho) {
  const atual = sessao();
  const resposta = await fetch(`/api${caminho}`, {
    headers: atual ? { Authorization: `Bearer ${atual.token}` } : {},
  });

  if (resposta.status === 401) {
    sair();
    throw new Error('sessão expirada');
  }
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => ({}));
    throw new Error(corpo.detail || `erro ${resposta.status}`);
  }
  return resposta.json();
}

// ---------------------------------------------------------------------------
// Cabeçalho, tema e procedência dos dados
// ---------------------------------------------------------------------------

export function montarTopo(paginaAtual) {
  const atual = sessao();
  const topo = document.querySelector('header.faixa') || document.querySelector('header.topo');
  if (!topo || !atual) return;

  // Regra de 2 estados: pagina atual = pedra vermelha (.btn--red), demais = pedra cinza (.btn)
  const abas = atual.perfil === 'professor'
    ? [['professor.html', 'Turma'], ['jogador.html', 'Por jogador']]
    : [['jogador.html', 'Meu progresso']];

  const titulo = topo.dataset.titulo || 'while under_attack';

  topo.innerHTML = `
    <img src="assets/logo.png" alt="while under_attack" class="marca">
    <nav>${abas.map(([href, texto]) =>
      href === paginaAtual
        ? `<a href="${href}" aria-current="page" class="btn btn--sm btn--red">${texto}</a>`
        : `<a href="${href}" class="btn btn--sm">${texto}</a>`,
    ).join('')}</nav>
    <h1>${titulo}</h1>
    <div class="acoes-topo">
      <span class="quem panel panel--sm" title="Conta conectada">${atual.nome_exibicao}</span>
      <button class="btn btn--sm" id="btn-tema" type="button"></button>
      <button class="btn btn--sm" id="btn-sair" type="button">Sair</button>
    </div>
    <img src="assets/${atual.perfil === 'professor' ? 'inimigo' : 'heroi'}.png"
         class="figura" alt="" aria-hidden="true">`;

  const btnTema = topo.querySelector('#btn-tema');
  const atualizarRotuloTema = () => {
    btnTema.textContent = temaEscuro() ? 'Modo claro' : 'Modo escuro';
  };
  atualizarRotuloTema();

  topo.querySelector('#btn-sair').onclick = sair;
  btnTema.onclick = () => {
    alternarTema();
    atualizarRotuloTema();
  };
}

export function alternarTema() {
  const escuroAgora = temaEscuro();
  document.documentElement.dataset.tema = escuroAgora ? 'claro' : 'escuro';
  try { localStorage.setItem('wua.tema', document.documentElement.dataset.tema); } catch {}
  window.dispatchEvent(new Event('tema-mudou'));
}

export function aplicarTemaSalvo() {
  try {
    const salvo = localStorage.getItem('wua.tema');
    if (salvo) document.documentElement.dataset.tema = salvo;
  } catch {}
}

export function temaEscuro() {
  const marcado = document.documentElement.dataset.tema;
  if (marcado) return marcado === 'escuro';
  return false;
}

export const limiares = { eficiencia: 0.7, conceito: 0.7, funil: 0.3 };

export async function mostrarProcedencia() {
  const alvo = document.querySelector('#procedencia');
  if (!alvo) return;

  try {
    const p = await api('/procedencia');
    if (p.limiares) Object.assign(limiares, p.limiares);
    if (p.tem_sintetico) {
      const quanto = p.so_sintetico
        ? 'Todas as tentativas desta tela são sintéticas'
        : `${p.eventos_sinteticos} de ${p.eventos} tentativas são sintéticas`;
      alvo.className = 'aviso sintetico';
      alvo.innerHTML =
        `<span><strong>Dados de desenvolvimento.</strong> ${quanto}, gerados para testar o ` +
        `ETL e o dashboard. Catálogo ${p.catalog_version}.</span>`;
    } else {
      alvo.className = 'aviso';
      alvo.innerHTML =
        `<span>${p.eventos} eventos · catálogo ${p.catalog_version} · último ETL ${formatarData(p.ultimo_etl)}</span>`;
    }
  } catch {
    /* informativa */
  }
}

// ---------------------------------------------------------------------------
// Ícones compostos: círculo base_vazia + SVG branco com contorno escuro
// ---------------------------------------------------------------------------

const CONTORNO_BASE = {
  vermelho: '#7a3330',
  azul: '#355288',
  verde: '#50674d',
  amarelo: '#8a5d1c',
  roxo: '#563b73',
};

const GLIFOS_BRANCOS = {
  pessoas: `
    <circle cx="9.5" cy="8.5" r="3.2" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.9"/>
    <path d="M3.5 19.5c0-3.4 2.7-5.6 6-5.6s6 2.2 6 5.6Z" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.9" stroke-linejoin="round"/>
    <circle cx="16.5" cy="9.5" r="2.4" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.8"/>
    <path d="M15.4 14.2c2.5.3 4.8 1.9 5.1 4.9h-4.1" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  escudo: `
    <path d="M12 3.2 5.2 6.1v5.1c0 4.3 2.9 7.8 6.8 9.6 3.9-1.8 6.8-5.3 6.8-9.6V6.1L12 3.2Z"
          fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="2.0" stroke-linejoin="round"/>
    <path d="M12 8.6v4.4" stroke="CURRENT_STROKE" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="12" cy="15.8" r="1.25" fill="CURRENT_STROKE"/>`,
  critico: `
    <path d="M12 3.8 20.5 19.2a1.4 1.4 0 0 1-1.2 2.1H4.7a1.4 1.4 0 0 1-1.2-2.1L12 3.8Z"
          fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.9" stroke-linejoin="round"/>
    <path d="M12 9.4v4.7" stroke="CURRENT_STROKE" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="12" cy="17.1" r="1.2" fill="CURRENT_STROKE"/>`,
  atencao: `
    <path d="M12 5.6v8.2" stroke="#fffdf8" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M12 5.6v8.2" stroke="CURRENT_STROKE" stroke-width="1.0" stroke-linecap="round" opacity="0.25"/>
    <circle cx="12" cy="17.8" r="2.1" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.5"/>`,
  info: `
    <circle cx="12" cy="6.6" r="2.0" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.5"/>
    <rect x="10.2" y="10.4" width="3.6" height="8.8" rx="1.8" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.6"/>`,
  check: `
    <path d="M5.5 12.6 10 17.1 18.8 7.4" fill="none" stroke="CURRENT_STROKE" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5.5 12.6 10 17.1 18.8 7.4" fill="none" stroke="#fffdf8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  blocos: `
    <rect x="4.2" y="5.2" width="15.6" height="5.8" rx="2.2" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.8"/>
    <rect x="4.2" y="13.0" width="11.6" height="5.8" rx="2.2" fill="#fffdf8" stroke="CURRENT_STROKE" stroke-width="1.8"/>`,
};

export function iconeComposto(corBase, glifo, tamanho = '') {
  const stroke = CONTORNO_BASE[corBase] || '#4a403b';
  const svgBody = (GLIFOS_BRANCOS[glifo] || GLIFOS_BRANCOS.info).replaceAll('CURRENT_STROKE', stroke);
  const mod = tamanho ? ` icon-badge--${tamanho}` : '';
  return `<span class="icon-badge${mod}" aria-hidden="true">
    <img class="icon-badge__base" src="ui-novo/icones/base_vazia/circulo_vazio_${corBase}.png" alt="">
    <svg class="icon-badge__glyph" viewBox="0 0 24 24">${svgBody}</svg>
  </span>`;
}

// ---------------------------------------------------------------------------
// Formatação e KPIs (com glifos —, ·, ª restaurados na fonte corrigida)
// ---------------------------------------------------------------------------

export const vazio = (v) => (v === null || v === undefined || v === '' ? '—' : v);

export function num(v, casas = 0) {
  if (v === null || v === undefined) return '—';
  return Number(v).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function duracao(segundos) {
  if (segundos === null || segundos === undefined) return '—';
  const s = Math.round(Number(segundos));
  if (!Number.isFinite(s)) return '—';
  if (s < 90) return `${s} s`;
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

const TONS = {
  acento:      'var(--acento)',
  evento:      'var(--bloco-evento)',
  acao:        'var(--bloco-acao)',
  repeticao:   'var(--bloco-repeticao)',
  condicional: 'var(--bloco-condicional)',
  bom:         'var(--bom)',
  atencao:     'var(--atencao)',
  critico:     'var(--critico)',
};

export function kpi(k) {
  const tom = TONS[k.tom] || 'var(--acento)';
  const cardIdx = k.cardIndex || 1;
  const classes = ['kpi', 'card', `card--${cardIdx}`, k.classe || ''].filter(Boolean).join(' ');

  const disco = k.composto
    ? `<span class="disco">${iconeComposto(k.composto.base, k.composto.glifo)}</span>`
    : `<span class="disco"><img src="${k.imagem}" alt="" aria-hidden="true"></span>`;

  return `<div class="${classes}" style="--tom:${tom}">
    ${disco}
    <span class="corpo">
      <span class="rotulo">${k.rotulo}</span>
      <span class="valor">${k.valor}</span>
      ${k.apoio ? `<span class="apoio">${k.apoio}</span>` : ''}
    </span>
  </div>`;
}

export function ligarAbas() {
  const barra = document.querySelector('#abas');
  if (!barra) return;

  barra.addEventListener('click', (evento) => {
    const botao = evento.target.closest('.aba');
    if (!botao) return;

    const alvo = botao.dataset.painel;
    barra.querySelectorAll('.aba').forEach((b) =>
      b.setAttribute('aria-selected', String(b.dataset.painel === alvo)));
    document.querySelectorAll('.aba-painel').forEach((p) => {
      p.hidden = p.dataset.painel !== alvo;
    });
    graficos.forEach((g) => g.resize());
    setTimeout(refreshAllHandLines, 80);
  });
}

export function carregando(ligado) {
  document.body.classList.toggle('carregando', ligado);
}

/**
 * Dia e mes de uma data vinda da API.
 *
 * Trata os dois formatos que chegam aqui, que o `new Date()` NAO trata do
 * mesmo jeito:
 *
 *   - timestamp com hora e fuso (`ultima_atividade`, `ultimo_etl`) -- o
 *     navegador converte para o fuso local, que e o que queremos;
 *   - data pura, `YYYY-MM-DD` (a serie diaria de `/professor/atividade`) --
 *     o navegador le como meia-noite UTC e, em UTC-3, isso cai no dia
 *     anterior. Era por isso que o grafico Atividade da turma mostrava
 *     `18/11` para o dia `2026-11-19`, o dia inteiro deslocado.
 *
 * Para a data pura montamos o Date pelos tres numeros, que nasce no fuso
 * local e nao desloca.
 */
export function formatarData(iso) {
  if (!iso) return '—';
  const soData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
  const data = soData
    ? new Date(Number(soData[1]), Number(soData[2]) - 1, Number(soData[3]))
    : new Date(iso);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

const rotulosDeBloco = new Map();

export async function carregarRotulosDeBloco() {
  try {
    const cat = await api('/catalogo');
    for (const b of cat.blocos) rotulosDeBloco.set(b.tipo, b.rotulo);
  } catch {
    /* cai no identificador técnico */
  }
}

export function nomeDeBloco(tipo) {
  if (!tipo) return '—';
  return rotulosDeBloco.get(tipo) || tipo;
}

/** Normaliza acentuação em títulos de fase vindos de cargas antigas do ETL (apenas exibição). */
export function formatarTituloFase(texto) {
  if (!texto) return texto;
  return String(texto)
    .replaceAll('Golpe atras de golpe', 'Golpe atrás de golpe')
    .replaceAll('So quando der', 'Só quando der');
}

export const CAUSAS = {
  programa_curto: 'Programa curto demais',
  parou_em_bloco: 'Parou num bloco',
};

// ---------------------------------------------------------------------------
// Assets ilustrados de Chart.js — montagem em peças (base, meio, topo, inteira)
// de ui-novo/graficos/pecas/ sem vãos nem linhas duplas (Rodada 3, item 3)
// ---------------------------------------------------------------------------

export const assetsGraficos = {
  pecas: {
    azulEscura: null,
    azulClara: null,
    laranja: null,
  },
  marcadorAzulEscuroA: null,
  marcadorAzulClaro: null,
  marcadorAzulEscuroB: null,
  marcadorLaranja: null,
  marcadorVerde: null,
};

function carregarImagem(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function rotacionar90Horario(img) {
  if (!img) return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = document.createElement('canvas');
  c.width = h;
  c.height = w;
  const ctx = c.getContext('2d');
  ctx.translate(c.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, 0, 0);
  return c;
}

function criarMarcadorLegenda(img, tamanho = 14, filtro = '') {
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = tamanho;
  c.height = tamanho;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (filtro) ctx.filter = filtro;
  ctx.drawImage(img, 0, 0, tamanho, tamanho);
  return c;
}

async function carregarPecasConjunto(prefixo, metaCor) {
  const basePath = 'ui-novo/graficos/pecas';
  const [topo, meio, base, inteira] = await Promise.all([
    carregarImagem(`${basePath}/${prefixo}_topo.png`),
    carregarImagem(`${basePath}/${prefixo}_meio.png`),
    carregarImagem(`${basePath}/${prefixo}_base.png`),
    carregarImagem(`${basePath}/${prefixo}_inteira.png`),
  ]);
  if (!topo || !meio || !base) return null;

  const propTopo = metaCor?.proporcao_topo ?? ((topo.naturalHeight || topo.height) / (topo.naturalWidth || topo.width));
  const propBase = metaCor?.proporcao_base ?? ((base.naturalHeight || base.height) / (base.naturalWidth || base.width));

  return {
    topo,
    meio,
    base,
    inteira: inteira || meio,
    propTopo,
    propBase,
  };
}

function paraHorizontal(conjunto) {
  if (!conjunto) return null;
  // Rotação 90° horária: base -> início (esquerda), meio -> corpo horizontal, topo -> fim (direita)
  return {
    inicio: rotacionar90Horario(conjunto.base),
    meio: rotacionar90Horario(conjunto.meio),
    fim: rotacionar90Horario(conjunto.topo),
    inteira: rotacionar90Horario(conjunto.inteira),
    propInicio: conjunto.propBase,
    propFim: conjunto.propTopo,
  };
}

let promessaAssetsGraficos = null;

export function carregarAssetsGraficos() {
  if (promessaAssetsGraficos) return promessaAssetsGraficos;
  promessaAssetsGraficos = (async () => {
    let meta = {};
    try {
      const resp = await fetch('ui-novo/graficos/pecas/pecas.json');
      if (resp.ok) meta = await resp.json();
    } catch {
      /* fallback pelas dimensões das imagens */
    }

    const [
      vAzulEscura,
      vAzulClara,
      vLaranjaVert,
      vLaranjaOrig,
      mAzulA,
      mAzulClaro,
      mAzulB,
      mLaranja,
    ] = await Promise.all([
      carregarPecasConjunto('barra_azul_escura', meta.azul_escura),
      carregarPecasConjunto('barra_azul_clara', meta.azul_clara),
      carregarPecasConjunto('barra_laranja_vertical', meta.laranja_vertical || meta.azul_escura),
      carregarPecasConjunto('barra_laranja', meta.laranja),
      carregarImagem('ui-novo/legendas/marcador_azul_escuro_a.png'),
      carregarImagem('ui-novo/legendas/marcador_azul_claro.png'),
      carregarImagem('ui-novo/legendas/marcador_azul_escuro_b.png'),
      carregarImagem('ui-novo/legendas/marcador_laranja.png'),
    ]);

    assetsGraficos.pecas.azulEscura = vAzulEscura
      ? { vertical: vAzulEscura, horizontal: paraHorizontal(vAzulEscura) }
      : null;
    assetsGraficos.pecas.azulClara = vAzulClara
      ? { vertical: vAzulClara, horizontal: paraHorizontal(vAzulClara) }
      : null;
    // Laranja: usa barra_laranja_vertical_* nos gráficos verticais (mesma largura útil e
    // traço da azul escura, sem degrau) e barra_laranja_* original nos gráficos horizontais
    assetsGraficos.pecas.laranja = (vLaranjaVert || vLaranjaOrig)
      ? {
          vertical: vLaranjaVert || vLaranjaOrig,
          horizontal: paraHorizontal(vLaranjaOrig || vLaranjaVert),
        }
      : null;

    assetsGraficos.marcadorAzulEscuroA = criarMarcadorLegenda(mAzulA, 14);
    assetsGraficos.marcadorAzulClaro = criarMarcadorLegenda(mAzulClaro, 14);
    assetsGraficos.marcadorAzulEscuroB = criarMarcadorLegenda(mAzulB, 14);
    assetsGraficos.marcadorLaranja = criarMarcadorLegenda(mLaranja, 14);
    assetsGraficos.marcadorVerde = criarMarcadorLegenda(mAzulA, 14, 'hue-rotate(-96deg) saturate(0.85)');
    return assetsGraficos;
  })();
  return promessaAssetsGraficos;
}

/**
 * Desenha um segmento vertical usando as peças (base, meio, topo) conforme seu papel.
 * Quando um segmento de topo ou base é menor que a altura natural da ponta, a ponta é
 * desenhada na proporção real (sem achatar o contorno) e a sobra interna é recortada via clip.
 */
function desenharSegmentoVertical(ctx, familia, x, yTop, w, h, papel) {
  if (h < 1 || w < 1 || !familia?.vertical) return;
  const { topo, meio, base, propTopo, propBase } = familia.vertical;
  const topoH = Math.max(1, Math.round(w * propTopo));
  const baseH = Math.max(1, Math.round(w * propBase));

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, yTop, w, h);
  ctx.clip();

  if (papel === 'unico') {
    if (h >= topoH + baseH) {
      ctx.drawImage(topo, x, yTop, w, topoH);
      const midH = h - topoH - baseH;
      if (midH > 0) ctx.drawImage(meio, x, yTop + topoH, w, midH);
      ctx.drawImage(base, x, yTop + h - baseH, w, baseH);
    } else {
      const halfTop = Math.ceil(h / 2);
      const halfBot = h - halfTop;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, yTop, w, halfTop);
      ctx.clip();
      ctx.drawImage(topo, x, yTop, w, topoH);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, yTop + halfTop, w, halfBot);
      ctx.clip();
      ctx.drawImage(base, x, yTop + h - baseH, w, baseH);
      ctx.restore();
    }
  } else if (papel === 'base') {
    const midH = h - baseH;
    if (midH > 0) {
      ctx.drawImage(meio, x, yTop, w, midH);
      ctx.drawImage(base, x, yTop + midH, w, baseH);
    } else {
      // Ancora na base real na proporção natural e recorta apenas a sobra interna superior
      ctx.drawImage(base, x, yTop + h - baseH, w, baseH);
    }
  } else if (papel === 'meio') {
    ctx.drawImage(meio, x, yTop, w, h);
  } else if (papel === 'topo') {
    const midH = h - topoH;
    if (midH > 0) {
      ctx.drawImage(topo, x, yTop, w, topoH);
      ctx.drawImage(meio, x, yTop + topoH, w, midH);
    } else {
      // Ancora no topo real na proporção natural e recorta apenas a sobra interna inferior
      ctx.drawImage(topo, x, yTop, w, topoH);
    }
  }

  ctx.restore();
}

/**
 * Espelho horizontal da montagem em peças: inicio (esquerda), meio (corpo), fim (direita).
 */
function desenharSegmentoHorizontal(ctx, familia, xLeft, y, w, h, papel) {
  if (w < 1 || h < 1 || !familia?.horizontal) return;
  const { inicio, meio, fim, propInicio, propFim } = familia.horizontal;
  const iniW = Math.max(1, Math.round(h * propInicio));
  const fimW = Math.max(1, Math.round(h * propFim));

  ctx.save();
  ctx.beginPath();
  ctx.rect(xLeft, y, w, h);
  ctx.clip();

  if (papel === 'unico') {
    if (w >= iniW + fimW) {
      ctx.drawImage(inicio, xLeft, y, iniW, h);
      const midW = w - iniW - fimW;
      if (midW > 0) ctx.drawImage(meio, xLeft + iniW, y, midW, h);
      ctx.drawImage(fim, xLeft + w - fimW, y, fimW, h);
    } else {
      const halfL = Math.ceil(w / 2);
      const halfR = w - halfL;
      ctx.save();
      ctx.beginPath();
      ctx.rect(xLeft, y, halfL, h);
      ctx.clip();
      ctx.drawImage(inicio, xLeft, y, iniW, h);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(xLeft + halfL, y, halfR, h);
      ctx.clip();
      ctx.drawImage(fim, xLeft + w - fimW, y, fimW, h);
      ctx.restore();
    }
  } else if (papel === 'base') {
    const midW = w - iniW;
    if (midW > 0) {
      ctx.drawImage(inicio, xLeft, y, iniW, h);
      ctx.drawImage(meio, xLeft + iniW, y, midW, h);
    } else {
      ctx.drawImage(inicio, xLeft, y, iniW, h);
    }
  } else if (papel === 'meio') {
    ctx.drawImage(meio, xLeft, y, w, h);
  } else if (papel === 'topo') {
    const midW = w - fimW;
    if (midW > 0) {
      ctx.drawImage(meio, xLeft, y, midW, h);
      ctx.drawImage(fim, xLeft + midW, y, fimW, h);
    } else {
      ctx.drawImage(fim, xLeft + w - fimW, y, fimW, h);
    }
  }

  ctx.restore();
}

/**
 * Aloca tamanhos inteiros acumulados para uma pilha de segmentos positivos,
 * eliminando lacunas de subpixel e mantendo segmentos muito pequenos visíveis
 * colados aos vizinhos sem deslocar a altura total da pilha.
 */
function alocarTamanhosPilha(rawSizes, totalPx, minSeg = 6) {
  const sizes = rawSizes.map((s) => Math.max(0, s));
  let deficit = 0;
  for (let i = 0; i < sizes.length; i++) {
    if (sizes[i] < minSeg) {
      deficit += minSeg - sizes[i];
      sizes[i] = minSeg;
    }
  }
  if (deficit > 0) {
    const folga = sizes.reduce((acc, s) => acc + Math.max(0, s - minSeg - 2), 0);
    if (folga > 0) {
      const tirar = Math.min(deficit, folga);
      for (let i = 0; i < sizes.length; i++) {
        const f = Math.max(0, sizes[i] - minSeg - 2);
        if (f > 0) sizes[i] -= tirar * (f / folga);
      }
    }
  }
  const targetTotal = Math.max(Math.round(totalPx), sizes.length * minSeg);
  const sum = sizes.reduce((a, b) => a + b, 0) || 1;
  const rounded = [];
  let accPrev = 0;
  let accRaw = 0;
  for (let i = 0; i < sizes.length; i++) {
    accRaw += (sizes[i] / sum) * targetTotal;
    const accCurr = i === sizes.length - 1 ? targetTotal : Math.round(accRaw);
    rounded.push(Math.max(minSeg, accCurr - accPrev));
    accPrev = accCurr;
  }
  return rounded;
}

function papelNaPilha(idx, total) {
  if (total === 1) return 'unico';
  if (idx === 0) return 'base';
  if (idx === total - 1) return 'topo';
  return 'meio';
}

export const barrasIlustradasPlugin = {
  id: 'barrasIlustradas',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea } = chart;
    if (!chartArea) return;

    const horizontal = chart.options.indexAxis === 'y';
    const valAxis = horizontal ? 'x' : 'y';
    const isStacked = Boolean(chart.options.scales?.[valAxis]?.stacked);
    const valScale = chart.scales?.[valAxis];

    ctx.save();
    ctx.beginPath();
    ctx.rect(chartArea.left - 2, chartArea.top - 2,
             chartArea.width + 4, chartArea.height + 4);
    ctx.clip();

    if (isStacked && valScale) {
      const nCats = chart.data.labels?.length || 0;
      const basePx = Math.round(valScale.getPixelForValue(0));

      for (let catIdx = 0; catIdx < nCats; catIdx++) {
        const segs = [];
        chart.data.datasets.forEach((ds, dsIdx) => {
          const familia = ds.pecasBarra;
          if (!familia) return;
          const meta = chart.getDatasetMeta(dsIdx);
          if (meta.hidden) return;
          const val = Number(ds.data[catIdx]);
          if (!Number.isFinite(val) || val <= 0) return;
          const bar = meta.data[catIdx];
          if (!bar) return;
          const props = bar.getProps(['x', 'y', 'base', 'width', 'height'], false);
          segs.push({ familia, val, active: bar.active, props });
        });

        if (!segs.length) continue;

        const totalVal = segs.reduce((acc, s) => acc + s.val, 0);
        const endPx = Math.round(valScale.getPixelForValue(totalVal));
        const totalSpan = Math.max(1, Math.abs(endPx - basePx));
        const rawSpans = segs.map((s) => (s.val / totalVal) * totalSpan);
        const spans = alocarTamanhosPilha(rawSpans, totalSpan, 8);

        if (horizontal) {
          const h = Math.round(segs[0].props.height);
          const y = Math.round(segs[0].props.y - h / 2);
          let cursorX = basePx;
          segs.forEach((seg, idx) => {
            const segW = spans[idx];
            const papel = papelNaPilha(idx, segs.length);
            ctx.save();
            if (seg.active) ctx.filter = 'brightness(1.08)';
            desenharSegmentoHorizontal(ctx, seg.familia, cursorX, y, segW, h, papel);
            ctx.restore();
            cursorX += segW;
          });
        } else {
          const w = Math.round(segs[0].props.width);
          const x = Math.round(segs[0].props.x - w / 2);
          let cursorY = basePx;
          segs.forEach((seg, idx) => {
            const segH = spans[idx];
            const topY = cursorY - segH;
            const papel = papelNaPilha(idx, segs.length);
            ctx.save();
            if (seg.active) ctx.filter = 'brightness(1.08)';
            desenharSegmentoVertical(ctx, seg.familia, x, topY, w, segH, papel);
            ctx.restore();
            cursorY = topY;
          });
        }
      }
    } else {
      // Barras simples ou agrupadas (1 segmento por barra -> base + meio + topo)
      chart.data.datasets.forEach((ds, dsIndex) => {
        // `pecasPorBarra` deixa uma serie so pintar cada barra com uma familia
        // diferente. E o que o "Por que voce perdeu" precisa: as duas causas da
        // RN-008 sao excludentes, entao viram barras irmas numa serie unica, e
        // nao duas series empilhadas uma dentro da outra.
        const porBarra = Array.isArray(ds.pecasPorBarra) ? ds.pecasPorBarra : null;
        const familiaPadrao = ds.pecasBarra;
        if (!familiaPadrao && !porBarra) return;
        const meta = chart.getDatasetMeta(dsIndex);
        if (meta.hidden) return;

        meta.data.forEach((bar, i) => {
          const familia = porBarra ? porBarra[i] : familiaPadrao;
          if (!familia) return;
          const valor = Number(ds.data[i]);
          if (!Number.isFinite(valor) || valor <= 0) return;
          const props = bar.getProps(['x', 'y', 'base', 'width', 'height'], false);

          ctx.save();
          if (bar.active) ctx.filter = 'brightness(1.08)';

          if (horizontal) {
            const left = Math.round(Math.min(props.base, props.x));
            const right = Math.round(Math.max(props.base, props.x));
            const w = Math.max(6, right - left);
            const h = Math.round(props.height);
            const y = Math.round(props.y - h / 2);
            desenharSegmentoHorizontal(ctx, familia, left, y, w, h, 'unico');
          } else {
            const top = Math.round(Math.min(props.y, props.base));
            const bottom = Math.round(Math.max(props.y, props.base));
            const h = Math.max(6, bottom - top);
            const w = Math.round(props.width);
            const x = Math.round(props.x - w / 2);
            desenharSegmentoVertical(ctx, familia, x, bottom - h, w, h, 'unico');
          }

          ctx.restore();
        });
      });
    }

    ctx.restore();
  },
};

export const linhaReferenciaPlugin = {
  id: 'linhaReferencia',
  afterDatasetsDraw(gr, _args, opcoes) {
    if (!opcoes?.valor) return;
    const { ctx, chartArea, scales } = gr;
    const y = scales.y.getPixelForValue(opcoes.valor);
    if (y < chartArea.top || y > chartArea.bottom) return;

    ctx.save();
    ctx.strokeStyle = cor('--eixo');
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(chartArea.left, y);
    ctx.lineTo(chartArea.right, y);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = cor('--tinta-2');
    ctx.font = `14px ${FONTE_PRINCIPAL}`;
    ctx.textAlign = 'right';
    ctx.fillText(opcoes.rotulo || '', chartArea.right - 2, y - 5);
    ctx.restore();
  },
};

let pluginsRegistrados = false;
function registrarPluginsChart() {
  if (pluginsRegistrados || typeof window.Chart === 'undefined') return;
  window.Chart.register(barrasIlustradasPlugin, linhaReferenciaPlugin);
  pluginsRegistrados = true;
}

// ---------------------------------------------------------------------------
// Chart.js: padrões e tokens
// ---------------------------------------------------------------------------

export function cor(nome) {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
}

export function prepararGraficos() {
  if (typeof window.Chart === 'undefined') return;
  registrarPluginsChart();

  Chart.defaults.font.family = FONTE_PRINCIPAL;
  Chart.defaults.font.size = 14;
  Chart.defaults.color = cor('--tinta-2');
  Chart.defaults.borderColor = cor('--grade');
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.animation.duration = 280;

  Chart.defaults.plugins.legend.labels.color = cor('--tinta');
  Chart.defaults.plugins.legend.labels.boxWidth = 14;
  Chart.defaults.plugins.legend.labels.boxHeight = 14;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.padding = 14;
  Chart.defaults.plugins.legend.labels.font = { family: FONTE_PRINCIPAL, size: 15 };

  Chart.defaults.plugins.tooltip.backgroundColor = cor('--superficie');
  Chart.defaults.plugins.tooltip.titleColor = cor('--tinta');
  Chart.defaults.plugins.tooltip.bodyColor = cor('--tinta-2');
  Chart.defaults.plugins.tooltip.borderColor = cor('--contorno');
  Chart.defaults.plugins.tooltip.borderWidth = 2;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.displayColors = true;
  Chart.defaults.plugins.tooltip.boxPadding = 4;
  Chart.defaults.plugins.tooltip.titleFont = { family: FONTE_PRINCIPAL, size: 16 };
  Chart.defaults.plugins.tooltip.bodyFont = { family: FONTE_PRINCIPAL, size: 15 };
}

export function eixos({ valorEm = 'y', tituloValor = '', inteiro = true } = {}) {
  const dosValores = {
    beginAtZero: true,
    grid: { display: false, drawTicks: false },
    border: { display: false },
    ticks: {
      precision: inteiro ? 0 : undefined,
      padding: 6,
      color: cor('--tinta-2'),
      font: { family: FONTE_PRINCIPAL, size: 14 },
    },
    title: tituloValor
      ? { display: true, text: tituloValor, color: cor('--tinta-fraca'), font: { family: FONTE_PRINCIPAL, size: 14 } }
      : undefined,
  };
  const dosRotulos = {
    grid: { display: false },
    border: { display: false },
    ticks: {
      padding: 4,
      color: cor('--tinta'),
      font: { family: FONTE_PRINCIPAL, size: 14 },
    },
  };
  return valorEm === 'y'
    ? { y: dosValores, x: dosRotulos }
    : { x: dosValores, y: dosRotulos };
}

export const BARRA = {
  borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 },
  borderSkipped: 'start',
  maxBarThickness: 42,
};

export const BARRA_H = {
  borderRadius: { topRight: 4, bottomRight: 4, topLeft: 0, bottomLeft: 0 },
  borderSkipped: 'start',
  maxBarThickness: 28,
};

export const EMPILHADA = {
  borderWidth: 0,
  borderColor: 'transparent',
  borderRadius: 0,
  borderSkipped: false,
  maxBarThickness: 44,
};

const graficos = new Map();

export function desenhar(idCanvas, config) {
  graficos.get(idCanvas)?.destroy();
  const tela = document.getElementById(idCanvas);
  if (!tela) return null;
  const grafico = new Chart(tela, config);
  graficos.set(idCanvas, grafico);
  requestAnimationFrame(() => refreshAllHandLines());
  return grafico;
}

export function semDados(idCanvas, mensagem) {
  const tela = document.getElementById(idCanvas);
  if (!tela) return false;

  const area = tela.parentElement;
  let aviso = area.querySelector('p.vazio');

  if (!mensagem) {
    aviso?.remove();
    tela.hidden = false;
    return false;
  }

  graficos.get(idCanvas)?.destroy();
  graficos.delete(idCanvas);
  tela.hidden = true;

  if (!aviso) {
    aviso = document.createElement('p');
    aviso.className = 'vazio';
    area.appendChild(aviso);
  }
  aviso.textContent = mensagem;
  requestAnimationFrame(() => refreshAllHandLines());
  return true;
}

export function aoTrocarTema(redesenhar) {
  window.addEventListener('tema-mudou', () => {
    prepararGraficos();
    redesenhar();
    setTimeout(refreshAllHandLines, 50);
  });
}

export function comTabela(idCartao, montarTabela) {
  const cartao = document.getElementById(idCartao);
  if (!cartao) return;

  const botao = cartao.querySelector('button.ver-tabela');
  const alvo = cartao.querySelector('.tabela-apoio');
  if (!botao || !alvo) return;

  // A tabela e a ALTERNATIVA ao grafico, nao um acrescimo. Os paineis tem
  // altura fixa (`html:has(.painel) { overflow: hidden }`), entao abrir a
  // tabela embaixo do canvas nao cria espaco novo: tira o do grafico. Media
  // com a tabela aberta: canvas em 46 px no professor e 65 px no jogador --
  // as barras, a legenda e o eixo somem, e a tabela ainda aparece pela
  // metade. Trocando um pelo outro, os dois cabem inteiros.
  const tela = cartao.querySelector('.tela');

  botao.onclick = () => {
    const mostrando = !alvo.hidden;
    alvo.hidden = mostrando;
    if (tela) tela.hidden = !mostrando;
    botao.textContent = mostrando ? 'Ver tabela' : 'Ocultar tabela';
    botao.setAttribute('aria-expanded', String(!mostrando));
    // 2 estados: quando a tabela esta aberta, o botao fica vermelho (selecionado); fechada, cinza
    botao.classList.toggle('btn--red', !mostrando);
    if (!mostrando) montarTabela(alvo);
    setTimeout(refreshAllHandLines, 80);
  };

  botao.setAttribute('aria-expanded', String(!alvo.hidden));
  if (!alvo.hidden) {
    if (tela) tela.hidden = true;
    montarTabela(alvo);
  }
}

export function tabela(alvo, cabecalhos, linhas) {
  alvo.innerHTML = `<table><thead><tr>${cabecalhos
    .map((c, i) => `<th${i ? ' class="num"' : ''}>${c}</th>`)
    .join('')}</tr></thead><tbody>${linhas
    .map((l) => `<tr>${l
      .map((v, i) => `<td${i ? ' class="num"' : ''}>${v}</td>`)
      .join('')}</tr>`)
    .join('')}</tbody></table>`;
}

export function lerFiltros() {
  const periodo = document.querySelector('#f-periodo')?.value || 'tudo';
  const conceito = document.querySelector('#f-conceito')?.value || '';

  let desde = null;
  if (periodo !== 'tudo') {
    const d = new Date();
    d.setDate(d.getDate() - Number(periodo));
    desde = d.toISOString().slice(0, 10);
  }
  return { desde, conceito: conceito || null };
}

export function query(filtros) {
  const p = new URLSearchParams();
  for (const [chave, valor] of Object.entries(filtros)) {
    if (valor) p.set(chave, valor);
  }
  const texto = p.toString();
  return texto ? `?${texto}` : '';
}

export function mostrarErro(mensagem) {
  const alvo = document.querySelector('#procedencia');
  if (!alvo) return;
  alvo.className = 'aviso erro';
  alvo.textContent = mensagem;
}
