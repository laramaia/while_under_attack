import { ATTACK_DAMAGE, ENEMY_STOP_X } from '../config';

const DEFAULT_PLAN_TIME_MS = 15000;

export interface Level {
  faseId: string;
  enemy: string;
  enemyHits: number;
  planTimeMs: number;
  blocks: string[];
  enemyStopX?: number;
}

export const LEVELS: Level[] = [
  {
    faseId: 'F01',
    enemy: 'cursed_knight',
    enemyHits: 1,
    planTimeMs: DEFAULT_PLAN_TIME_MS,
    blocks: ['on-flag', 'attack'],
    enemyStopX: ENEMY_STOP_X,
  },
  {
    faseId: 'F02',
    enemy: 'cursed_knight',
    enemyHits: 1,
    planTimeMs: DEFAULT_PLAN_TIME_MS,
    blocks: ['on-flag', 'advance', 'attack'],
    enemyStopX: 700,
  },
  {
    faseId: 'F03',
    enemy: 'cursed_knight',
    enemyHits: 3,
    planTimeMs: DEFAULT_PLAN_TIME_MS,
    blocks: ['on-flag', 'advance', 'attack', 'repeat'],
    enemyStopX: 520,
  },
  {
    faseId: 'F04',
    enemy: 'cursed_knight',
    enemyHits: 3,
    planTimeMs: DEFAULT_PLAN_TIME_MS,
    blocks: ['on-flag', 'advance', 'attack', 'defend', 'repeat'],
    enemyStopX: 520,
  },
  {
    faseId: 'F05',
    enemy: 'cursed_knight',
    enemyHits: 1,
    planTimeMs: DEFAULT_PLAN_TIME_MS,
    blocks: ['on-flag', 'advance', 'attack', 'defend', 'repeat', 'if-else'],
    enemyStopX: 520,
  },
  {
    faseId: 'F06',
    enemy: 'cursed_knight',
    enemyHits: 3,
    planTimeMs: DEFAULT_PLAN_TIME_MS,
    blocks: ['on-flag', 'advance', 'attack', 'defend', 'repeat', 'if-else'],
    enemyStopX: 520,
  },
];

export function getLevel(faseId: string): Level | undefined {
  return LEVELS.find((l) => l.faseId === faseId);
}

export function getNextLevel(faseId: string): Level | undefined {
  const index = LEVELS.findIndex((l) => l.faseId === faseId);
  if (index >= 0 && index < LEVELS.length - 1) {
    return LEVELS[index + 1];
  }
  return undefined;
}

export function enemyHpOf(level: Level): number {
  return level.enemyHits * ATTACK_DAMAGE;
}

/**
 * Como a fase e chamada para quem esta jogando.
 *
 * O `faseId` (`F03`) e identificador interno: ele viaja na telemetria, no
 * catalogo e no BI, e nenhuma dessas tres coisas e vista por um aluno. Foi
 * exatamente por isso que o `F0X` saiu das telas do dashboard. Aqui vale o
 * mesmo: a pessoa sabe que esta na terceira fase de seis, nao que esta na
 * "F03".
 *
 * Os titulos de verdade ("Golpe atras de golpe") moram no catalogo-fases.json,
 * do lado do BI, e o jogo ainda nao le esse arquivo. Enquanto nao ler, a
 * posicao na sequencia ja diz o suficiente e nao depende de nada novo.
 */
export function rotuloDaFase(faseId: string): string {
  const indice = LEVELS.findIndex((l) => l.faseId === faseId);
  if (indice < 0) return faseId;
  return `Fase ${indice + 1} de ${LEVELS.length}`;
}
