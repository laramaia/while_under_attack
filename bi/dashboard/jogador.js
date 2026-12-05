// Visão do jogador (objetivo O3 do Documento de Visão) e consulta "Por jogador" do professor.
// Nenhum indicador é calculado aqui: tudo vem pronto da camada gold.

import {
  api, exigirSessao, montarTopo, mostrarProcedencia, mostrarErro,
  carregarRotulosDeBloco, carregarAssetsGraficos, assetsGraficos,
  aplicarTemaSalvo, prepararGraficos, aoTrocarTema, desenhar,
  eixos, BARRA, BARRA_H, EMPILHADA, cor, num, vazio, formatarData, duracao,
  nomeDeBloco, formatarTituloFase, CAUSAS, semDados, comTabela, tabela, kpi, iconeComposto,
  ligarAbas, limiares, carregando,
} from './app.js';
import { attachHandLines, initHandDividers, refreshAllHandLines } from './handLines.js';

aplicarTemaSalvo();
const atual = exigirSessao();

// Para o professor, a tela mostra o progresso de um jogador selecionado.
const headerEl = document.querySelector('header.faixa');
if (atual.perfil === 'professor' && headerEl) {
  headerEl.dataset.titulo = 'Por Jogador';
  document.title = 'Por jogador · while under_attack';
}
montarTopo('jogador.html');

let dados = null;
let alvoId = atual.jogador_id;

function iniciarLinhas() {
  initHandDividers();
  attachHandLines(document.querySelector('#c-tentativas'), { mode: 'chart-h', preset: 'left-top', seed: 'jog-tentativas' });
  attachHandLines(document.querySelector('#c-eficiencia'), { mode: 'chart-h', preset: 'left-bottom', seed: 'jog-eficiencia' });
  attachHandLines(document.querySelector('#c-travou'), { mode: 'chart-v', seed: 'jog-travou' });
  attachHandLines(document.querySelector('#c-tab-fases'), { mode: 'list', itemSelector: 'tbody tr', seed: 'jog-tab-fases' });
  attachHandLines(document.querySelector('#c-tab-conceitos'), { mode: 'list', itemSelector: 'tbody tr', seed: 'jog-tab-conceitos' });
}

/** Seletor de jogador, só para o perfil professor. */
async function montarEscolha() {
  if (atual.perfil !== 'professor') return;

  const jogadores = await api('/professor/jogadores');
  if (!jogadores.length) return;

  alvoId = jogadores[0].jogador_id;

  const campo = document.querySelector('#escolha-jogador');
  const divJog = document.querySelector('#div-jogador');
  campo.hidden = false;
  if (divJog) divJog.hidden = false;

  campo.innerHTML =
    '<h2>Jogador</h2>' +
    '<label for="sel-jogador">Selecionar aluno</label>' +
    `<select class="field-select" id="sel-jogador">${jogadores.map((j) =>
      `<option value="${j.jogador_id}">${j.nome_exibicao}</option>`).join('')}</select>`;

  campo.querySelector('#sel-jogador').addEventListener('change', async (evento) => {
    alvoId = Number(evento.target.value);
    carregando(true);
    try {
      await carregar();
      numeros();
      desenharTudo();
      tabelaFases();
      tabelaConceitos();
      refreshAllHandLines();
    } catch (err) {
      mostrarErro(`Não foi possível carregar este jogador: ${err.message}`);
    } finally {
      carregando(false);
    }
  });
}

async function carregar() {
  const id = alvoId;
  const [resumo, progresso, travou, conceitos] = await Promise.all([
    api(`/jogador/${id}/resumo`),
    api(`/jogador/${id}/progresso`),
    api(`/jogador/${id}/onde-travou`),
    api(`/jogador/${id}/conceitos`),
  ]);
  dados = { resumo, progresso, travou, conceitos };
}

function numeros() {
  const r = dados.resumo;
  const venceu = r.fases_concluidas >= r.fases_no_catalogo;
  const efic = r.eficiencia_media === null ? null : Number(r.eficiencia_media);

  document.querySelector('#kpis').innerHTML = [
    kpi({
      rotulo: 'Fases vencidas',
      cardIndex: 1,
      imagem: 'ui-novo/icones/icone_bandeira_vermelho.png',
      tom: venceu ? 'bom' : 'acento',
      valor: `${num(r.fases_concluidas)} de ${num(r.fases_no_catalogo)}`,
      apoio: venceu ? 'terminou todas as fases' : 'faltam ' +
        num(r.fases_no_catalogo - r.fases_concluidas),
    }),
    kpi({
      rotulo: 'Erros antes de acertar',
      cardIndex: 2,
      imagem: 'ui-novo/icones/icone_lapis_azul.png',
      tom: 'acao',
      valor: num(r.media_tentativas_ate_vencer, 1),
      apoio: 'em média, por fase vencida',
    }),
    kpi({
      rotulo: 'Código enxuto',
      cardIndex: 3,
      imagem: 'ui-novo/icones/icone_raio_verde.png',
      tom: efic === null ? 'acento' : efic >= limiares.eficiencia ? 'bom' : 'atencao',
      valor: num(r.eficiencia_media, 2),
      apoio: '1,00 é do tamanho da solução ideal',
    }),
    kpi({
      rotulo: 'Apertou Play',
      cardIndex: 4,
      imagem: 'ui-novo/icones/icone_somatorio_roxo.png',
      tom: 'condicional',
      valor: num(r.total_tentativas),
      apoio: `${num(r.interrompidas)} interrompidas`,
    }),
    kpi({
      rotulo: 'Montando programas',
      cardIndex: 5,
      imagem: 'ui-novo/icones/icone_relogio_amarelo.png',
      tom: 'evento',
      valor: duracao(r.segundos_montando),
      apoio: `somando as ${num(r.total_tentativas_ate_vencer ?? 0)} tentativas até vencer`,
    }),
  ].join('');
}

function graficoTentativas() {
  const fases = dados.progresso.filter((f) => f.concluida);

  if (semDados('g-tentativas', fases.length ? null
      : 'Nenhuma fase concluída ainda. Vença uma fase para ver este gráfico.')) return;

  const corVoce = cor('--serie-1');
  const corMediana = cor('--serie-1-clara');
  const pVoce = assetsGraficos.pecas.azulEscura;
  const pMediana = assetsGraficos.pecas.azulClara;

  desenhar('g-tentativas', {
    type: 'bar',
    data: {
      labels: fases.map((f) => formatarTituloFase(f.titulo)),
      datasets: [
        {
          label: atual.perfil === 'professor' ? 'Jogador' : 'Você',
          data: fases.map((f) => f.tentativas_ate_vencer),
          backgroundColor: pVoce ? 'rgba(0,0,0,0)' : corVoce,
          hoverBackgroundColor: pVoce ? 'rgba(0,0,0,0)' : corVoce,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: corVoce,
          pecasBarra: pVoce,
          pointStyle: assetsGraficos.marcadorAzulEscuroA || 'circle',
          ...BARRA,
        },
        {
          label: 'Mediana da turma',
          data: fases.map((f) => (f.mediana_turma === null ? null : Number(f.mediana_turma))),
          backgroundColor: pMediana ? 'rgba(0,0,0,0)' : corMediana,
          hoverBackgroundColor: pMediana ? 'rgba(0,0,0,0)' : corMediana,
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: corMediana,
          pecasBarra: pMediana,
          pointStyle: assetsGraficos.marcadorAzulClaro || 'circle',
          ...BARRA,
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
              backgroundColor: ctx.dataset.corLegenda || corVoce,
              borderWidth: 1,
              borderRadius: 3,
            }),
            afterBody: (ctx) => {
              const f = fases[ctx[0].dataIndex];
              const partes = [`Conceito: ${f.conceito}`];
              if (f.interrompidas_ate_vencer)
                partes.push(`${f.interrompidas_ate_vencer} interrompidas (não contam)`);
              partes.push(`${f.total_tentativas} tentativas no total`);
              return partes;
            },
          },
        },
      },
      interaction: { mode: 'index', intersect: false },
      scales: eixos({ tituloValor: 'tentativas' }),
    },
  });

  comTabela('c-tentativas', (alvo) => tabela(
    alvo,
    ['Fase', atual.perfil === 'professor' ? 'Jogador' : 'Você', 'Mediana da turma', 'Interrompidas', 'Eficiência'],
    fases.map((f) => [
      formatarTituloFase(f.titulo),
      f.tentativas_ate_vencer,
      vazio(f.mediana_turma),
      f.interrompidas_ate_vencer ?? 0,
      f.eficiencia_codigo === null ? '—' : num(f.eficiencia_codigo, 2),
    ]),
  ));
}

function conceitosAplicados() {
  const fases = dados.progresso.filter((f) => f.bloco_conceito && f.concluida);
  const alvo = document.querySelector('#conceitos-aplicados');

  if (!fases.length) {
    alvo.innerHTML = '<p class="vazio">Aparece depois que vencer uma fase '
                   + 'cujo conceito tenha um bloco.</p>';
    return;
  }

  alvo.innerHTML = '<div class="destaques">' + fases.map((f) => {
    const usou = f.aplicou_conceito;
    const icone = usou
      ? '<img src="ui-novo/indicadores/check_verde.png" class="icone-check" alt="" aria-hidden="true">'
      : iconeComposto('amarelo', 'atencao', 'sm');
    return `<div class="destaque ${usou ? 'ok' : 'atencao'}">
      <img src="ui-novo/indicadores/barra_vertical_verde.png" class="barra-indicador" alt="" aria-hidden="true">
      <span class="icone" aria-hidden="true">${icone}</span>
      <span class="corpo">
        <strong>${formatarTituloFase(f.titulo)}${f.papel === 'reforco' ? ' · reforço' : ''} · ${nomeDeBloco(f.bloco_conceito)}</strong>
        <span>${usou
          ? `Venceu “${formatarTituloFase(f.titulo)}” usando o bloco. ${f.conceito} aplicado.`
          : `Venceu “${formatarTituloFase(f.titulo)}” sem usar o bloco. Vale voltar e tentar `
            + `resolver com ${nomeDeBloco(f.bloco_conceito).toLowerCase()}.`}</span>
      </span>
      <span class="nivel">${usou ? 'Aplicado' : 'Contornado'}</span>
    </div>`;
  }).join('') + '</div>';
}

function graficoEficiencia() {
  const fases = dados.progresso.filter((f) => f.eficiencia_codigo !== null);

  if (semDados('g-eficiencia', fases.length ? null
      : 'A eficiência aparece depois da primeira vitória numa fase.')) return;

  const maior = Math.max(1, ...fases.map((f) => Number(f.eficiencia_codigo)));
  const corSerie = cor('--serie-1');
  const pBarra = assetsGraficos.pecas.azulEscura;
  const esc = eixos({ inteiro: false });

  desenhar('g-eficiencia', {
    type: 'bar',
    data: {
      labels: fases.map((f) => formatarTituloFase(f.titulo)),
      datasets: [{
        label: 'Eficiência',
        data: fases.map((f) => Number(f.eficiencia_codigo)),
        backgroundColor: pBarra ? 'rgba(0,0,0,0)' : corSerie,
        hoverBackgroundColor: pBarra ? 'rgba(0,0,0,0)' : corSerie,
        borderColor: 'rgba(0,0,0,0)',
        corLegenda: corSerie,
        pecasBarra: pBarra,
        ...BARRA,
      }],
    },
    options: {
      layout: { padding: { top: 8, right: 10, left: 2, bottom: 2 } },
      plugins: {
        legend: { display: false },
        linhaReferencia: { valor: 1, rotulo: 'referência' },
        tooltip: {
          callbacks: {
            labelColor: () => ({
              borderColor: '#4a403b',
              backgroundColor: corSerie,
              borderWidth: 1,
              borderRadius: 3,
            }),
            label: (ctx) => `Eficiência ${num(ctx.raw, 2)}`,
            afterBody: (ctx) => {
              const f = fases[ctx[0].dataIndex];
              return [`${f.qtd_blocos_primeira_vitoria} blocos no programa`,
                      `${f.tamanho_referencia} blocos na referência`];
            },
          },
        },
      },
      scales: {
        ...esc,
        y: { ...esc.y, max: Math.ceil(maior * 10) / 10 },
      },
    },
  });
}

function graficoTravou() {
  if (semDados('g-travou', dados.travou.length ? null
      : 'Nenhuma derrota registrada.')) return;

  // RN-008 tem DUAS causas de derrota, e elas sao excludentes: ou o programa
  // chegou ao fim com o inimigo vivo, ou a execucao parou num bloco. Antes
  // elas vinham empilhadas dentro de uma categoria que era o bloco -- e como
  // o bloco nunca vem preenchido numa derrota, a unica categoria possivel era
  // "(programa acabou antes)", com "Parou num bloco" empilhado dentro dela.
  // Agora cada barra e um caso, dito por extenso, e o nome do bloco so
  // aparece quando a EV-05 de fato mandou qual era.
  const rotulo = (d) => {
    if (d.causa_derrota === 'programa_curto') return 'O programa acabou antes';
    if (d.bloco) return `Parou em “${nomeDeBloco(d.bloco)}”`;
    return 'Parou num bloco (qual, o jogo ainda não informa)';
  };

  const linhas = [...dados.travou].sort((a, b) => b.derrotas - a.derrotas);
  const corCurto = cor('--serie-2');
  const corBloco = cor('--serie-1');
  const pAzul = assetsGraficos.pecas.azulEscura;
  const pLaranja = assetsGraficos.pecas.laranja;
  const esc = eixos({ valorEm: 'x', tituloValor: 'derrotas' });

  // uma serie so: a cor distingue a causa, e a barra nao se divide em nada
  const pecaDe = (d) => (d.causa_derrota === 'programa_curto' ? pLaranja : pAzul);
  const corDe = (d) => (d.causa_derrota === 'programa_curto' ? corCurto : corBloco);
  const temPecas = linhas.every((d) => pecaDe(d));

  desenhar('g-travou', {
    type: 'bar',
    data: {
      labels: linhas.map(rotulo),
      datasets: [
        {
          label: 'Derrotas',
          data: linhas.map((d) => d.derrotas),
          backgroundColor: temPecas ? 'rgba(0,0,0,0)' : linhas.map(corDe),
          hoverBackgroundColor: temPecas ? 'rgba(0,0,0,0)' : linhas.map(corDe),
          borderColor: 'rgba(0,0,0,0)',
          corLegenda: corCurto,
          pecasBarra: null,
          pecasPorBarra: linhas.map(pecaDe),
          ...BARRA_H,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      layout: { padding: { top: 4, right: 12, left: 2, bottom: 0 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            labelColor: (ctx) => ({
              borderColor: '#4a403b',
              backgroundColor: corDe(linhas[ctx.dataIndex]),
              borderWidth: 1,
              borderRadius: 3,
            }),
          },
        },
      },
      scales: {
        x: { ...esc.x },
        y: { ...esc.y },
      },
    },
  });
}

function tabelaFases() {
  const linhas = dados.progresso.map((f) => {
    const marca = f.concluida
      ? '<span class="marca ok"><img src="ui-novo/indicadores/check_verde.png" class="mini-check" alt="">concluída</span>'
      : f.total_tentativas
        ? '<span class="marca pendente">em andamento</span>'
        : '<span class="marca fora">não jogada</span>';

    return `<tr>
      <td>${formatarTituloFase(f.titulo)}</td>
      <td>${f.conceito}</td>
      <td>${marca}</td>
      <td class="num">${vazio(f.tentativas_ate_vencer)}</td>
      <td class="num">${vazio(f.interrompidas_ate_vencer)}</td>
      <td class="num">${f.eficiencia_codigo === null ? '—' : num(f.eficiencia_codigo, 2)}</td>
      <td class="num">${f.aplicou_conceito === null ? '—'
        : f.aplicou_conceito ? 'sim' : 'não'}</td>
      <td class="num">${vazio(f.total_tentativas)}</td>
      <td class="num">${formatarData(f.ultima_tentativa_em)}</td>
    </tr>`;
  }).join('');

  document.querySelector('#t-fases').innerHTML = `
    <thead><tr>
      <th>Fase</th><th>Conceito</th><th>Situação</th>
      <th class="num">Até vencer</th><th class="num">Interrompidas</th>
      <th class="num">Eficiência</th><th class="num">Usou o bloco</th>
      <th class="num">Tentativas</th><th class="num">Última</th>
    </tr></thead><tbody>${linhas}</tbody>`;
}

function tabelaConceitos() {
  const linhas = dados.conceitos.map((c) => `<tr>
      <td class="num">${c.ordem}</td>
      <td>${c.nome}</td>
      <td class="num">${c.fases_concluidas} de ${c.fases}</td>
      <td class="num">${vazio(c.media_tentativas)}</td>
      <td class="num">${c.eficiencia_media === null ? '—' : num(c.eficiencia_media, 2)}</td>
    </tr>`).join('');

  document.querySelector('#t-conceitos').innerHTML = `
    <thead><tr>
      <th class="num">#</th><th>Conceito</th><th class="num">Fases concluídas</th>
      <th class="num">Tentativas, em média</th><th class="num">Eficiência</th>
    </tr></thead><tbody>${linhas}</tbody>`;
}

function desenharTudo() {
  graficoTentativas();
  conceitosAplicados();
  graficoEficiencia();
  graficoTravou();
  refreshAllHandLines();
}

carregando(true);
try {
  await Promise.all([
    carregarRotulosDeBloco(),
    carregarAssetsGraficos(),
  ]);
  await montarEscolha();
  await carregar();
  if (document.fonts?.ready) await document.fonts.ready;
  prepararGraficos();
  iniciarLinhas();
  numeros();
  desenharTudo();
  tabelaFases();
  tabelaConceitos();
  aoTrocarTema(desenharTudo);
  ligarAbas();
  mostrarProcedencia();
} catch (erro) {
  mostrarErro(`Não foi possível carregar os dados: ${erro.message}`);
} finally {
  carregando(false);
}
