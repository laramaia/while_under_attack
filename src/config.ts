// Jogo
export const GAME_W = 1280;
export const GAME_H = 720;

// Fonte global do jogo (Good Dog Plain com suporte a acentos do português)
export const GAME_FONT = "'Good Dog Plain', 'Comic Sans MS', system-ui, sans-serif";

// Geral
export const HOVER_SCALE = 1.06;

// Telemetria
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8001';
export const GAME_VERSION = '0.3.0';
export const CATALOG_VERSION = '2026.11.2-rascunho';
export const SCHEMA_VERSION = 1;

// Escala da arte dos painéis
export const PANEL_SCALE = GAME_H / 768;
const s = (px: number) => px * PANEL_SCALE;

// ========================================
// Editor Panel
// ========================================

// Layout
export const PALETTE_IMG_W = s(544);
export const WORKSPACE_IMG_W = s(598);
export const SEAM_X = s(446);
export const PANEL_W = SEAM_X + WORKSPACE_IMG_W;
export const PANEL_EDGE_X = s(98);
export const PANEL_PEEK_W = 60;
export const VISIBLE_TAB_WIDTH = 158;

// Animação
export const PANEL_SLIDE_MS = 350;
export const PANEL_SLIDE_EASE = 'Cubic.easeInOut';

// Arte
export const PALETTE_ART_EXTRA_H = 37;
export const ART_BLEED = 1;

// Setas de abrir/fechar
export const ARROW_SCALE = 0.08;
export const ARROW_GAP = 70;
export const ARROW_X_OFFSET = 40;
export const ARROW_Y_RATIO = 0.831;

// ========================================
// Palette
// ========================================

// Aba lateral
export const PLATE_X = 1;
export const PLATE_Y = -10;
export const PLATE_W = 130;
export const PLATE_H = 500;

// Tabs
export const TAB_ICON_SIZE = 40;
export const TAB_X_OFFSET = -14;
export const TAB_GAP = 28;
export const TAB_PAD_Y = 70;
export const TAB_LABEL_GAP = 4;
export const TAB_LABEL_H = 16;
export const TAB_ITEM_H = TAB_ICON_SIZE + TAB_LABEL_GAP + TAB_LABEL_H;
export const TAB_LABEL_FONT = GAME_FONT;
export const TAB_LABEL_SIZE = '15px';
export const TAB_LABEL_COLOR = '#2b2019';
export const TAB_SELECTED_SCALE = 1.12;
export const TAB_IDLE_ALPHA = 0.6;
export const TAB_LABEL_IDLE_ALPHA = 0.7;

// Lista de blocos
export const PALETTE_CONTENT_X = s(140);
export const PALETTE_CONTENT_W = s(320);
export const BLOCK_W = 250;
export const BLOCK_LIST_Y = 114;
export const BLOCK_GAP = 10;

// ========================================
// Workspace
// ========================================

// Layout
export const WORKSPACE_CONTENT_X = SEAM_X + s(105);
export const WORKSPACE_CONTENT_W = PANEL_W - WORKSPACE_CONTENT_X - s(20);
export const WORKSPACE_DROP_MIN_Y = 70;

// Encaixe de blocos
export const BLOCK_SNAP_DISTANCE = 50;
export const BLOCK_VERTICAL_GAP = -22;

// C-block
export const CBLOCK_INNER_OFFSET_X = 24;
export const CBLOCK_INNER_OFFSET_Y = 45;
export const CBLOCK_INNER_BOTTOM_MARGIN = 20;
export const CBLOCK_INNER_BASE_HEIGHT = 20;
export const CBLOCK_HEIGHT_ADJUSTMENT = 35;
export const CBLOCK_HEADER_HEIGHT = 42;

// Título
export const WORKSPACE_TITLE_X = 40;
export const WORKSPACE_TITLE_Y = 36;
export const WORKSPACE_TITLE_SIZE = '38px';
export const WORKSPACE_TITLE_COLOR = '#4a403b';
export const WORKSPACE_TITLE_FONT = GAME_FONT;

// Botão de reiniciar
export const RESTART_H = 64;
export const RESTART_GAP = 26;

// ========================================
// Combate
// ========================================

export const HERO_MAX_HP = 100;
export const ENEMY_MAX_HP = 100;
export const ATTACK_DAMAGE = 100;
export const ENEMY_DAMAGE = 50;
export const ENEMY_WALK_MS = 4000;
export const ENEMY_START_X = GAME_W + 150;
export const ENEMY_STOP_X = 520;
export const ENEMY_STOP_X_F02 = 680;
export const GROUND_Y_BASE = 700;
export const GROUND_FOOT_MARGIN = 20;

// Timer
export const TIMER_FONT = GAME_FONT;
export const TIMER_SIZE = '54px';
export const TIMER_COLOR = '#2b2019';
export const TIMER_WARN_COLOR = '#b7423c';
export const TIMER_STROKE = '#fde3cb';
export const TIMER_WARN_AT_S = 5;
export const TIMER_MARGIN_TOP = 14;
export const TIMER_DEPTH = 600;

// Morte do inimigo
export const ENEMY_DEATH_DELAY_MS = 500;
export const ENEMY_FADE_MS = 600;

// Morte do herói
export const HERO_DEATH_DELAY_MS = ENEMY_DEATH_DELAY_MS;
export const HERO_FADE_MS = ENEMY_FADE_MS;

// Tela de morte
export const DEATH_DEPTH = 900;
export const DEATH_VEU_COLOR = 0x1a1410;
export const DEATH_VEU_ALPHA = 0.72;
export const DEATH_PANEL_W = 560;
export const DEATH_PANEL_H = 360;
export const DEATH_PANEL_COLOR = 0xd7c8c0;
export const DEATH_PANEL_RADIUS = 18;
export const DEATH_BORDER_COLOR = 0x4a403b;
export const DEATH_BORDER_W = 4;
export const DEATH_TITLE = 'Você perdeu';
export const DEATH_TITLE_SIZE = '74px';
export const DEATH_TITLE_COLOR = '#d94b43';
export const DEATH_SUBTITLE = 'O inimigo derrubou o guerreiro.';
export const DEATH_SUBTITLE_SIZE = '27px';
export const DEATH_SUBTITLE_COLOR = '#2b2019';
export const DEATH_FONT = GAME_FONT;
export const DEATH_BUTTON_LABEL = 'Tentar novamente';
export const DEATH_BUTTON_SIZE = '26px';
export const DEATH_BUTTON_COLOR = '#fde3cb';
export const DEATH_BUTTON_BG = '#b7544b';
export const DEATH_FADE_MS = 220;
