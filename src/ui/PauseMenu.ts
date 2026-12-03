import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { createHandTitle, createNineSlicePanel, createStoneButton } from './HandUi';

const DEPTH = 2000;
const DIM_ALPHA = 0.6;
const PANEL_W = 480;
const PANEL_H = 360;

interface PauseActions {
  onContinue: () => void;
  onExit: () => void;
}

export class PauseMenu {
  private readonly backdrop: Phaser.GameObjects.Rectangle;
  private readonly container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, actions: PauseActions) {
    const cx = GAME_W / 2;
    const cy = GAME_H / 2;

    this.backdrop = scene.add
      .rectangle(cx, cy, GAME_W * 3, GAME_H * 3, 0x1a1410, DIM_ALPHA)
      .setInteractive()
      .setDepth(DEPTH - 1);

    const panel = createNineSlicePanel(scene, 0, 0, PANEL_W, PANEL_H, 'ui_panel_rt');
    const title = createHandTitle(scene, 0, -96, 'Pausado', {
      fontSize: '68px',
      color: '#4a392e',
      stroke: '#2b2019',
      strokeThickness: 2,
      underlineWidth: 280,
      underlineGap: 42,
      underlineColor: 0x928579,
      seed: 23,
    });

    const resume = createStoneButton(
      scene,
      0,
      14,
      260,
      66,
      'Continuar',
      'red',
      actions.onContinue,
      '28px',
    );

    const exit = createStoneButton(
      scene,
      0,
      98,
      260,
      66,
      'Sair para o menu',
      'gray',
      actions.onExit,
      '26px',
    );

    this.container = scene.add
      .container(cx, cy, [panel, title, resume.container, exit.container])
      .setDepth(DEPTH);

    this.hide();
  }

  show(): void {
    this.backdrop.setVisible(true);
    this.container.setVisible(true);
  }

  hide(): void {
    this.backdrop.setVisible(false);
    this.container.setVisible(false);
  }
}
