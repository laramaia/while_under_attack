// Visão do professor (objetivo O4 do Documento de Visão).
// Só o perfil professor chega aqui: a API recusa qualquer outro (RN-005).

import {
  api, exigirSessao, montarTopo, mostrarProcedencia, mostrarErro,
  carregarRotulosDeBloco, carregarAssetsGraficos, assetsGraficos,
  aplicarTemaSalvo, prepararGraficos, aoTrocarTema, desenhar, semDados,
  eixos, BARRA, EMPILHADA, cor, num, vazio, formatarData, nomeDeBloco, formatarTituloFase,
  kpi, iconeComposto, ligarAbas, limiares, carregando,
  temaEscuro, comTabela, tabela, lerFiltros, query,
} from './app.js';
import { attachHandLines, initHandDividers, refreshAllHandLines } from './handLines.js';

aplicarTemaSalvo();
exigirSessao('professor');
montarTopo('professor.html');

let base = null;
let recorte = null;

async function carregarBase() {
  const [resumo, funil, jogadores, heatmap, blocos, destaques, conceitos] =
    await Promise.all([
      api('/professor/resumo'),
      api('/professor/funil'),
      api('/professor/jogadores'),
      api('/professor/heatmap'),
      api('/professor/blocos-problematicos'),
      api('/professor/destaques'),
      api('/conceitos'),
    ]);
  base = { resumo, funil, jogadores, heatmap, blocos, destaques, conceitos };
}

async function carregarRecorte() {
  const filtros = lerFiltros();
  const [atividade, aprendizado] = await Promise.all([
    api(`/professor/atividade${query(filtros)}`),
    api(`/professor/vitoria-por-tentativa${query({ conceito: filtros.conceito })}`),
  ]);
  recorte = { atividade, aprendizado };
}

// ---------------------------------------------------------------------------
// Linhas dinâmicas feitas à mão nos painéis
// ---------------------------------------------------------------------------

function iniciarLinhas() {
  initHandDividers();
  attachHandLines(document.querySelector('#c-funil'), { mode: 'chart-h', preset: 'left-top', seed: 'prof-funil' });
  attachHandLines(document.querySelector('#c-atividade'), { mode: 'chart-h', preset: 'left-bottom', seed: 'prof-atividade' });
  attachHandLines(document.querySelector('#c-dificuldade'), { mode: 'chart-h', preset: 'left-top', seed: 'prof-dificuldade' });
  attachHandLines(document.querySelector('#c-aprendizado'), { mode: 'chart-h', preset: 'left-top', seed: 'prof-aprendizado' });
  attachHandLines(document.querySelector('#c-conceito'), { mode: 'chart-h', preset: 'left-bottom', seed: 'prof-conceito' });
  attachHandLines(document.querySelector('#c-blocos'), { mode: 'list', itemSelector: 'tbody tr', seed: 'prof-blocos' });
  attachHandLines(document.querySelector('#c-ranking'), { mode: 'list', itemSelector: 'tbody tr', seed: 'prof-ranking' });
}

// ---------------------------------------------------------------------------
// Filtros
// ---------------------------------------------------------------------------

function montarFiltros() {
  const sel = document.querySelector('#f-conceito');
  sel.innerHTML = '<option value="">Todos</option>' + base.conceitos
    .map((c) => `<option value="${c.conceito_id}">${c.nome}</option>`).join('');

  for (const id of ['#f-periodo', '#f-conceito']) {
    document.querySelector(id).addEventListener('change', async () => {
      await carregarRecorte();
      graficoAtividade();
      graficoAprendizado();
      atualizarAvisoFiltro();
    });
  }
  atualizarAvisoFiltro();
}

function atualizarAvisoFiltro() {
  const el = document.querySelector('#aviso-filtro');
  if (!el) return;
  const periodo = document.querySelector('#f-periodo')?.value || 'tudo';
  const conceitoSel = document.querySelector('#f-conceito');
  const conceitoTxt = conceitoSel?.selectedOptions?.[0]?.textContent || 'Todos';
  if (periodo === 'tudo' && !conceitoSel?.value) {
    el.textContent = '';
  } else {
    const pTxt = periodo === 'tudo' ? 'todo o período' : `últimos ${periodo} dias`;
    el.textContent = `Recorte: ${pTxt}${conceitoSel?.value ? ` · ${conceitoTxt}` : ''}`;
  }
}

// ---------------------------------------------------------------------------
// Números (5 cards de estatística com ícones novos / compostos) e Destaques
// ---------------------------------------------------------------------------

function numeros() {
  const r = base.resumo;
  const travados = base.funil.reduce((s, f) => s + (f.travados || 0), 0);
  const possiveis = (r.jogadores || 0) * (r.fases || 0);
  const efic = r.eficiencia_media === null ? null : Number(r.eficiencia_media);

  document.querySelector('#kpis').innerHTML = [
    kpi({
      rotulo: 'Jogaram',
      cardIndex: 1,
      composto: { base: 'azul', glifo: 'pessoas' },
      tom: 'acao',
      valor: `${num(r.jogadores_ativos)} de ${num(r.jogadores)}`,
      apoio: r.jogadores_ativos === r.jogadores
        ? 'toda a turma começou'
        : `${num(r.jogadores - r.jogadores_ativos)} ainda não abriram o jogo`,
    }),
    kpi({
      rotulo: 'Fases vencidas',
      cardIndex: 2,
      imagem: 'ui-novo/icones/icone_bandeira_vermelho.png',
      tom: 'acento',
      valor: num(r.fases_concluidas),
      apoio: possiveis ? `de ${num(possiveis)} possíveis` : '',
    }),
    kpi({
      rotulo: 'Apertaram Play',
      cardIndex: 3,
      imagem: 'ui-novo/icones/icone_somatorio_roxo.png',
      tom: 'condicional',
      valor: num(r.tentativas),
      apoio: `em ${num(r.sessoes_com_tentativa ?? r.sessoes)} partidas`,
    }),
    kpi({
      rotulo: 'Travados',
      cardIndex: 4,
      composto: { base: 'amarelo', glifo: 'escudo' },
      tom: travados > 0 ? 'critico' : 'bom',
      valor: num(travados),
      apoio: travados > 0 ? 'chegaram e não saíram da fase' : 'ninguém empacou',
    }),
    kpi({
      rotulo: 'Código enxuto',
      cardIndex: 5,
      imagem: 'ui-novo/icones/icone_raio_verde.png',
      tom: efic === null ? 'acento' : efic >= limiares.eficiencia ? 'bom' : 'atencao',
      valor: num(r.eficiencia_media, 2),
      apoio: '1,00 é do tamanho da solução ideal',
    }),
  ].join('');
}

const NOME_NIVEL = { critico: 'Crítico', atencao: 'Atenção', info: 'Nota' };
const ICONE_DESTAQUE = {
  critico: () => iconeComposto('vermelho', 'critico', 'sm'),
  atencao: () => iconeComposto('amarelo', 'atencao', 'sm'),
  info:    () => iconeComposto('azul', 'info', 'sm'),
};

function destaques() {
  const alvo = document.querySelector('#destaques');

  if (!base.destaques.length) {
    alvo.innerHTML = `<div class="estado-ok">
      ${iconeComposto('verde', 'check')}
      <span>Nenhum ponto de atenção nos dados atuais.</span>
    </div>`;
    return;
  }

  alvo.innerHTML = base.destaques.map((d) => {
    const ic = (ICONE_DESTAQUE[d.nivel] || ICONE_DESTAQUE.info)();
    return `
    <div class="destaque ${d.nivel}">
      <img src="ui-novo/indicadores/barra_vertical_verde.png" class="barra-indicador" alt="" aria-hidden="true">
      <span class="icone" aria-hidden="true">${ic}</span>
      <span class="corpo"><strong>${formatarTituloFase(d.titulo)}</strong><span>${formatarTituloFase(d.texto)}</span></span>
      <span class="nivel">${NOME_NIVEL[d.nivel] || 'Nota'}</span>
    </div>`;
  }).join('');
}

// ---------------------------------------------------------------------------
// Gráficos (com barras 3-slice ilustradas e marcadores de legenda)
// ---------------------------------------------------------------------------

function graficoFunil() {
  const f = base.funil;
  const cor1 = cor('--serie-1');
  const cor2 = cor('--serie-2');
  const p1 = assetsGraficos.pecas.azulEscura;
  const p2 = assetsGraficos.pecas.laranja;

  desenhar('g-funil', {
    type: 'bar',
    data: {
      labels: f.map((x) => formatarTituloFase(x.titulo)),
      datasets: [
        {
          label: 'Concluíram',
          data: f.map((x) => x.jogadores_que_concluiram),
          backgroundColor: p1 ? 'rgba(0,0,0,0)' : cor1,
          hoverBackgroundColor: p1 ? 'rgba(0,0,0,0)' : cor1,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: cor1,
          pecasBarra: p1,
          empilhado: true,
          pointStyle: assetsGraficos.marcadorAzulEscuroA || 'circle',
          ...EMPILHADA,
        },
        {
          label: 'Chegaram e travaram',
          data: f.map((x) => x.travados || null),
          backgroundColor: p2 ? 'rgba(0,0,0,0)' : cor2,
          hoverBackgroundColor: p2 ? 'rgba(0,0,0,0)' : cor2,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: cor2,
          pecasBarra: p2,
          empilhado: true,
          pointStyle: assetsGraficos.marcadorLaranja || 'circle',
          ...EMPILHADA,
        },
      ],
    },
    options: {
      layout: { padding: { top: 4, right: 10, left: 2, bottom: 0 } },
      plugins: {
        legend: { display: true, position: 'bottom' },
        tooltip: {
          callbacks: {
            labelColor: (ctx) => ({
              borderColor: '#4a403b',
              backgroundColor: ctx.dataset.corLegenda || cor1,
              borderWidth: 1,
              borderRadius: 3,
            }),
            afterBody: (ctx) => {
              const x = f[ctx[0].dataIndex];
              return [`${x.jogadores_que_chegaram} chegaram à fase`,
                      `Conceito: ${x.conceito_nome}`];
            },
          },
        },
      },
      scales: {
        ...eixos({ tituloValor: 'jogadores' }),
        x: { ...eixos().x, stacked: true },
        y: { ...eixos({ tituloValor: 'jogadores' }).y, stacked: true },
      },
    },
  });
}

function graficoAtividade() {
  const a = recorte.atividade;

  if (semDados('g-atividade', a.length ? null
      : 'Nenhuma tentativa no período escolhido.')) {
    comTabela('c-atividade', (alvo) => tabela(alvo, ['Dia'], []));
    return;
  }

  const rotulos = a.map((d) => formatarData(d.data));
  const series = [
    ['Vitórias', 'vitorias', '--serie-1', assetsGraficos.pecas.azulEscura, assetsGraficos.marcadorAzulEscuroA],
    ['Derrotas', 'derrotas', '--serie-2', assetsGraficos.pecas.laranja, assetsGraficos.marcadorLaranja],
    ['Interrompidas', 'interrompidas', '--serie-3', assetsGraficos.pecas.azulClara, assetsGraficos.marcadorAzulClaro],
  ];

  desenhar('g-atividade', {
    type: 'bar',
    data: {
      labels: rotulos,
      datasets: series.map(([rotulo, chave, token, pecasBarra, marcador]) => {
        const c = cor(token);
        return {
          label: rotulo,
          data: a.map((d) => d[chave] || null),
          backgroundColor: pecasBarra ? 'rgba(0,0,0,0)' : c,
          hoverBackgroundColor: pecasBarra ? 'rgba(0,0,0,0)' : c,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: c,
          pecasBarra,
          empilhado: true,
          pointStyle: marcador || 'circle',
          ...EMPILHADA,
        };
      }),
    },
    options: {
      layout: { padding: { top: 4, right: 10, left: 2, bottom: 0 } },
      plugins: {
        legend: { display: true, position: 'bottom' },
        tooltip: {
          callbacks: {
            labelColor: (ctx) => ({
              borderColor: '#4a403b',
              backgroundColor: ctx.dataset.corLegenda || cor('--serie-1'),
              borderWidth: 1,
              borderRadius: 3,
            }),
            afterBody: (ctx) => [`${a[ctx[0].dataIndex].jogadores_ativos} jogadores ativos`],
          },
        },
      },
      scales: {
        ...eixos({ tituloValor: 'tentativas' }),
        x: { ...eixos().x, stacked: true },
        y: { ...eixos({ tituloValor: 'tentativas' }).y, stacked: true },
      },
    },
  });

  comTabela('c-atividade', (alvo) => tabela(
    alvo,
    ['Dia', 'Vitórias', 'Derrotas', 'Interrompidas', 'Jogadores ativos'],
    a.map((d) => [formatarData(d.data), d.vitorias, d.derrotas,
                  d.interrompidas, d.jogadores_ativos]),
  ));
}

function graficoDificuldade() {
  const f = base.funil.filter((x) => x.mediana_tentativas_ate_vencer !== null);
  if (semDados('g-dificuldade', f.length ? null : 'Nenhuma fase concluída ainda.')) return;

  const cor1 = cor('--serie-1');
  const p1 = assetsGraficos.pecas.azulEscura;

  desenhar('g-dificuldade', {
    type: 'bar',
    data: {
      labels: f.map((x) => formatarTituloFase(x.titulo)),
      datasets: [{
        label: 'Mediana de tentativas',
        data: f.map((x) => Number(x.mediana_tentativas_ate_vencer)),
        backgroundColor: p1 ? 'rgba(0,0,0,0)' : cor1,
        hoverBackgroundColor: p1 ? 'rgba(0,0,0,0)' : cor1,
        borderColor: 'rgba(0,0,0,0)',
        corLegenda: cor1,
        pecasBarra: p1,
        ...BARRA,
      }],
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            labelColor: () => ({
              borderColor: '#4a403b',
              backgroundColor: cor1,
              borderWidth: 1,
              borderRadius: 3,
            }),
            afterBody: (ctx) => {
              const x = f[ctx[0].dataIndex];
              return [
                formatarTituloFase(x.titulo),
                `Eficiência média ${vazio(x.eficiencia_media)}`,
                `${x.derrotas_programa_curto} derrotas por programa curto`,
                `${x.derrotas_parou_em_bloco} derrotas paradas num bloco`,
              ];
            },
          },
        },
      },
      scales: eixos({ tituloValor: 'tentativas (mediana)', inteiro: false }),
    },
  });
}

function graficoAprendizado() {
  const a = recorte.aprendizado;
  if (semDados('g-aprendizado', a.length ? null : 'Sem tentativas no recorte.')) return;

  desenhar('g-aprendizado', {
    type: 'line',
    data: {
      labels: a.map((d) => `${d.numero_tentativa}ª`),
      datasets: [{
        label: 'Taxa de vitória',
        data: a.map((d) => Number(d.taxa_vitoria)),
        borderColor: cor('--serie-1'),
        backgroundColor: cor('--serie-1'),
        borderWidth: 3,
        pointStyle: assetsGraficos.marcadorAzulEscuroA || 'circle',
        pointRadius: 6,
        pointHoverRadius: 8,
        tension: 0.25,
      }],
    },
    options: {
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `${num(ctx.raw, 1)}% venceram`,
            afterBody: (ctx) => {
              const d = a[ctx[0].dataIndex];
              return [`${d.vitorias} de ${d.tentativas} tentativas`];
            },
          },
        },
      },
      scales: {
        ...eixos({ tituloValor: '% de vitórias', inteiro: false }),
        y: { ...eixos({ tituloValor: '% de vitórias', inteiro: false }).y, max: 100 },
      },
    },
  });
}

function graficoConceito() {
  const f = base.funil.filter((x) => x.bloco_conceito && x.com_conceito_avaliavel > 0);
  if (semDados('g-conceito', f.length ? null
      : 'Ainda não há vitórias em fases cujo conceito tenha um bloco.')) return;

  const cor1 = cor('--serie-1');
  const cor2 = cor('--serie-2');
  const p1 = assetsGraficos.pecas.azulEscura;
  const p2 = assetsGraficos.pecas.laranja;

  desenhar('g-conceito', {
    type: 'bar',
    data: {
      labels: f.map((x) => `${formatarTituloFase(x.titulo)}${x.papel === 'reforco' ? ' (reforço)' : ''}`
                           + ` · ${nomeDeBloco(x.bloco_conceito)}`),
      datasets: [
        {
          label: 'Usaram o bloco',
          data: f.map((x) => x.aplicaram_conceito),
          backgroundColor: p1 ? 'rgba(0,0,0,0)' : cor1,
          hoverBackgroundColor: p1 ? 'rgba(0,0,0,0)' : cor1,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: cor1,
          pecasBarra: p1,
          empilhado: true,
          pointStyle: assetsGraficos.marcadorAzulEscuroA || 'circle',
          ...EMPILHADA,
        },
        {
          label: 'Contornaram',
          data: f.map((x) => (x.com_conceito_avaliavel - x.aplicaram_conceito) || null),
          backgroundColor: p2 ? 'rgba(0,0,0,0)' : cor2,
          hoverBackgroundColor: p2 ? 'rgba(0,0,0,0)' : cor2,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: cor2,
          pecasBarra: p2,
          empilhado: true,
          pointStyle: assetsGraficos.marcadorLaranja || 'circle',
          ...EMPILHADA,
        },
      ],
    },
    options: {
      plugins: {
        legend: { display: true, position: 'bottom' },
        tooltip: {
          callbacks: {
            labelColor: (ctx) => ({
              borderColor: '#4a403b',
              backgroundColor: ctx.dataset.corLegenda || cor1,
              borderWidth: 1,
              borderRadius: 3,
            }),
            afterBody: (ctx) => {
              const x = f[ctx[0].dataIndex];
              const pct = Math.round(100 * x.aplicaram_conceito / x.com_conceito_avaliavel);
              return [`${pct}% aplicaram ${x.conceito_nome.toLowerCase()}`];
            },
          },
        },
      },
      scales: {
        ...eixos({ tituloValor: 'jogadores que venceram' }),
        x: { ...eixos().x, stacked: true },
        y: { ...eixos({ tituloValor: 'jogadores que venceram' }).y, stacked: true },
      },
    },
  });
}

// ---------------------------------------------------------------------------
// Heatmap em pedras (botao_jogar_vazio.png com hue-rotate de 5 tons de azul)
// ---------------------------------------------------------------------------

const RAMPA = ['rampa-1', 'rampa-2', 'rampa-3', 'rampa-4', 'rampa-5'];
const FAIXAS = [1, 2, 3, 5];

function passoDaRampa(tentativas) {
  const indice = FAIXAS.findIndex((limite) => tentativas <= limite);
  return indice === -1 ? RAMPA.length - 1 : indice;
}

function tintaDoPasso(passo) {
  return passo >= 2 ? 'tinta-clara' : 'tinta-escura';
}

function heatmap() {
  const fases = [...new Map(base.heatmap.map((c) => [c.fase_id, c]))]
    .sort((a, b) => a[1].ordem - b[1].ordem)
    .map(([id, c]) => ({ id, ordem: c.ordem, titulo: formatarTituloFase(c.titulo || id) }));
  const nomes = [...new Set(base.heatmap.map((c) => c.nome_exibicao))];

  const corpo = nomes.map((nome) => {
    const celulas = fases.map(({ id: fase, titulo }) => {
      const c = base.heatmap.find((x) => x.nome_exibicao === nome && x.fase_id === fase);

      if (!c || c.tentativas_ate_vencer === null) {
        const chegou = c && c.total_tentativas;
        return `<td class="celula"><span class="pedra-celula rampa-0 ${temaEscuro() ? 'tinta-clara' : 'tinta-escura'}"
                 title="${nome} · ${titulo}: ${chegou ? `${c.total_tentativas} tentativas, sem vencer` : 'não chegou'}"
                 >${chegou ? '·' : ''}</span></td>`;
      }

      const passo = passoDaRampa(c.tentativas_ate_vencer);
      return `<td class="celula"><span class="pedra-celula ${RAMPA[passo]} ${tintaDoPasso(passo)}"
               title="${nome} · ${titulo}: ${c.tentativas_ate_vencer} tentativas até vencer, eficiência ${vazio(c.eficiencia_codigo)}"
               >${c.tentativas_ate_vencer}</span></td>`;
    }).join('');

    return `<tr><th class="nome">${nome}</th>${celulas}</tr>`;
  }).join('');

  document.querySelector('#heatmap').innerHTML = `<table>
    <thead><tr><th></th>${fases.map((f) =>
      `<th class="num" title="${f.titulo}">${f.ordem}</th>`).join('')}</tr></thead>
    <tbody>${corpo}</tbody></table>`;

  const rotulos = ['1', '2', '3', '4–5', '6+'];
  document.querySelector('#legenda-rampa').innerHTML =
    '<span>Tentativas até vencer:</span>' +
    RAMPA.map((cls, i) => `<i class="pedra-mini ${cls}" aria-hidden="true"></i><span>${rotulos[i]}</span>`).join('') +
    '<i class="pedra-mini rampa-0" aria-hidden="true"></i><span>não concluída</span>';
}

// ---------------------------------------------------------------------------
// Tabelas
// ---------------------------------------------------------------------------

function tabelaJogadores() {
  const linhas = base.jogadores.map((j) => `<tr>
      <td>${j.nome_exibicao}</td>
      <td class="num">${j.fases_concluidas}</td>
      <td class="num">${vazio(j.fase_mais_longe)}</td>
      <td class="num">${j.tentativas}</td>
      <td class="num">${vazio(j.media_tentativas_ate_vencer)}</td>
      <td class="num">${j.eficiencia_media === null ? '—' : num(j.eficiencia_media, 2)}</td>
      <td class="num">${formatarData(j.ultima_atividade)}</td>
    </tr>`).join('');

  document.querySelector('#t-jogadores').innerHTML = `
    <thead><tr>
      <th>Jogador</th>
      <th class="num" title="Fases concluídas">Vencidas</th>
      <th class="num" title="Fase mais longe que alcançou">Chegou até</th>
      <th class="num">Tentativas</th>
      <th class="num" title="Média de tentativas até vencer">Média</th>
      <th class="num">Eficiência</th>
      <th class="num" title="Última atividade">Última</th>
    </tr></thead><tbody>${linhas}</tbody>`;
}

function tabelaBlocos() {
  const titulo = document.querySelector('#h-blocos');
  if (titulo && !titulo.querySelector('.icon-badge')) {
    titulo.innerHTML = `${iconeComposto('roxo', 'blocos', 'sm')} <span>Em que bloco a turma empaca</span>`;
  }

  const alvo = document.querySelector('#t-blocos');

  // A consulta so traz derrota em que a EV-05 disse qual bloco estava
  // executando. Enquanto o jogo nao mandar esse campo nas derrotas, a resposta
  // honesta e dizer que o dado nao chegou -- e nao repetir "(programa acabou
  // antes)" em cinco linhas como se fosse um achado sobre a turma.
  if (!base.blocos.length) {
    alvo.innerHTML = '';
    const cartao = alvo.closest('.cartao');
    let aviso = cartao.querySelector('.vazio-blocos');
    if (!aviso) {
      aviso = document.createElement('p');
      aviso.className = 'vazio vazio-blocos';
      alvo.after(aviso);
    }
    aviso.textContent = 'Nenhuma derrota registrou em que bloco a execução parou. '
      + 'O jogo só envia esse campo quando a execução para num bloco, e isso '
      + 'ainda não chegou ao banco.';
    return;
  }

  const aviso = document.querySelector('.vazio-blocos');
  if (aviso) aviso.remove();

  const linhas = base.blocos.map((b) => `<tr>
      <td>${formatarTituloFase(b.titulo || b.fase_id)}</td>
      <td>${nomeDeBloco(b.bloco)}</td>
      <td class="num">${b.derrotas}</td>
    </tr>`).join('');

  alvo.innerHTML = `
    <thead><tr><th>Fase</th><th>Bloco</th><th class="num">Derrotas</th></tr></thead>
    <tbody>${linhas}</tbody>`;
}

function desenharTudo() {
  graficoFunil();
  graficoAtividade();
  graficoDificuldade();
  graficoAprendizado();
  graficoConceito();
  heatmap();
  refreshAllHandLines();
}

carregando(true);
try {
  await Promise.all([
    carregarBase(),
    carregarRecorte(),
    carregarRotulosDeBloco(),
    carregarAssetsGraficos(),
  ]);
  if (document.fonts?.ready) await document.fonts.ready;
  prepararGraficos();
  iniciarLinhas();
  montarFiltros();
  numeros();
  destaques();
  desenharTudo();
  tabelaJogadores();
  tabelaBlocos();
  aoTrocarTema(desenharTudo);
  ligarAbas();
  mostrarProcedencia();
} catch (erro) {
  mostrarErro(`Não foi possível carregar os dados: ${erro.message}`);
} finally {
  carregando(false);
}
