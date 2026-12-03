import Phaser from 'phaser';
import { GAME_FONT } from '../config';

/**
 * Componentes de UI desenhados à mão para cenas Phaser usando os assets de
 * /ui-novo/ em 9-slice, preservando contornos sem distorção nos cantos.
 */

export function createNineSlicePanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  key: 'ui_panel_lt' | 'ui_panel_rt' | 'ui_panel_sm' = 'ui_panel_lt',
): Phaser.GameObjects.NineSlice {
  const isSmall = key === 'ui_panel_sm';
  const scale = isSmall ? 0.5 : 0.4;
  const slice = isSmall ? 34 : 50;

  return scene.add
    .nineslice(x, y, key, undefined, width / scale, height / scale, slice, slice, slice, slice)
    .setScale(scale)
    .setOrigin(0.5);
}

/**
 * Título grande em texto puro (Good Dog Plain) com leve sombra/contorno e um
 * sublinhado desenhado à mão na mesma linguagem visual dos handLines (bege escuro).
 */
export function createHandTitle(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  opts: {
    fontSize?: string;
    color?: string;
    stroke?: string;
    strokeThickness?: number;
    underlineWidth?: number;
    underlineGap?: number;
    underlineColor?: number;
    seed?: number;
  } = {},
): Phaser.GameObjects.Container {
  const fontSize = opts.fontSize ?? '72px';
  const color = opts.color ?? '#8c3b36';
  const stroke = opts.stroke ?? '#3d1d1a';
  const strokeThickness = opts.strokeThickness ?? 2.5;
  const underlineColor = opts.underlineColor ?? 0x928579;
  const underlineGap = opts.underlineGap ?? 44;

  const text = scene.add
    .text(0, 0, label, {
      fontFamily: GAME_FONT,
      fontSize,
      color,
      stroke,
      strokeThickness,
      align: 'center',
    })
    .setOrigin(0.5)
    .setResolution(2)
    .setShadow(0, 2, 'rgba(43, 32, 25, 0.25)', 3, false, true);

  const lineW = opts.underlineWidth ?? Math.max(240, Math.min(440, text.width + 52));
  const half = lineW / 2;
  const seed = opts.seed ?? 17;

  // Linha reta desenhada à mão (5 segmentos com deslocamento perpendicular sutil ±1.1px)
  const g = scene.add.graphics();
  g.lineStyle(3.2, underlineColor, 0.92);
  const segs = 5;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const px = -half + lineW * t;
    const wave = i === 0 || i === segs ? 0 : Math.sin(seed + i * 2.15) * 1.15;
    pts.push({ x: px, y: underlineGap + wave });
  }
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i].x, pts[i].y);
  }
  g.strokePath();

  // Segunda passada fininha levemente deslocada para reforçar o traço de caneta
  g.lineStyle(1.4, underlineColor, 0.45);
  g.beginPath();
  g.moveTo(pts[0].x + 6, pts[0].y + 1.2);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i].x - (i === pts.length - 1 ? 6 : 0), pts[i].y + 1.0);
  }
  g.strokePath();

  return scene.add.container(x, y, [text, g]);
}

export type StoneVariant = 'red' | 'gray';

export interface StoneButton {
  container: Phaser.GameObjects.Container;
  setLabel: (text: string) => void;
  setEnabled: (enabled: boolean) => void;
}

/**
 * Botão de pedra 3D com base `_vazio` em 9-slice + texto real em Good Dog Plain
 * centralizado na face superior (acima do degrau 3D inferior).
 */
export function createStoneButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  variant: StoneVariant,
  onClick: () => void,
  fontSize = '28px',
): StoneButton {
  const isGray = variant === 'gray';
  const key = isGray ? 'ui_btn_continuar_vazio' : 'ui_btn_jogar_vazio';
  const scale = 0.42;

  const left = isGray ? 70 : 72;
  const right = isGray ? 135 : 72;
  const top = isGray ? 46 : 38;
  const bottom = isGray ? 64 : 70;

  const bg = scene.add
    .nineslice(0, 0, key, undefined, width / scale, height / scale, left, right, top, bottom)
    .setScale(scale)
    .setOrigin(0.5);

  const text = scene.add
    .text(0, -5, label, {
      fontFamily: GAME_FONT,
      fontSize,
      color: isGray ? '#e4dad1' : '#fde3cb',
      stroke: '#2c1c17',
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setResolution(2);

  const container = scene.add.container(x, y, [bg, text]);
  container.setSize(width, height);
  container.setInteractive({ useHandCursor: true });

  let enabled = true;
  const baseY = y;

  container.on('pointerover', () => {
    if (!enabled) return;
    container.setY(baseY - 2);
    bg.setTint(0xfff4ea);
  });

  container.on('pointerout', () => {
    container.setY(baseY);
    if (enabled) bg.clearTint();
  });

  container.on('pointerdown', () => {
    if (!enabled) return;
    container.setY(baseY + 2);
    bg.setTint(0xd8c8be);
  });

  container.on('pointerup', () => {
    if (!enabled) return;
    container.setY(baseY - 1);
    bg.clearTint();
    onClick();
  });

  return {
    container,
    setLabel(next: string) {
      text.setText(next);
    },
    setEnabled(next: boolean) {
      enabled = next;
      container.setAlpha(next ? 1 : 0.6);
      if (next) {
        bg.clearTint();
      } else {
        bg.setTint(0x9a9591);
      }
    },
  };
}
