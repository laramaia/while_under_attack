import Phaser from 'phaser';
import { DEATH_DEPTH, GAME_FONT, GAME_H, GAME_W } from '../config';
import { getVisibleArea } from '../utils/viewport';
import { createHandTitle, createNineSlicePanel, createStoneButton } from './HandUi';
import { clearProgress } from '../model/progress';

const PANEL_W = 560;
const PANEL_H = 380;

/**
 * Janela de Vitória exibida ao concluir todas as fases do jogo.
 */
export class VictoryPopup {
  private readonly veu: Phaser.GameObjects.Rectangle;
  private readonly container: Phaser.GameObjects.Container;
  private onRestart: (() => void) | null = null;
  private onMenu: (() => void) | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    this.veu = scene.add
      .rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x1a1410, 0.72)
      .setInteractive()
      .setDepth(DEATH_DEPTH - 1);

    const panel = createNineSlicePanel(scene, 0, 0, PANEL_W, PANEL_H, 'ui_panel_lt');
    const title = createHandTitle(scene, 0, -104, 'Vitória!', {
      fontSize: '72px',
      color: '#266b43',
      stroke: '#193d28',
      strokeThickness: 2.5,
      underlineWidth: 320,
      underlineGap: 42,
      underlineColor: 0x928579,
      seed: 31,
    });

    const badgeBg = scene.add.image(0, -18, 'ui_circulo_verde').setDisplaySize(58, 58);
    const badgeCheck = scene.add.image(0, -18, 'ui_check_verde').setDisplaySize(34, 31);

    const subtitle = scene.add
      .text(0, 36, 'Você concluiu todas as fases da aventura!', {
        fontFamily: GAME_FONT,
        fontSize: '26px',
        color: '#2b2019',
        align: 'center',
      })
      .setOrigin(0.5)
      .setResolution(2);

    const btnAgain = createStoneButton(
      scene,
      -124,
      116,
      224,
      66,
      'Jogar de novo',
      'red',
      () => {
        const cb = this.onRestart;
        this.hide();
        clearProgress();
        cb?.();
      },
      '26px',
    );

    const btnMenu = createStoneButton(
      scene,
      124,
      116,
      224,
      66,
      'Menu',
      'gray',
      () => {
        const cb = this.onMenu;
        this.hide();
        cb?.();
      },
      '26px',
    );

    this.container = scene.add
      .container(GAME_W / 2, GAME_H / 2, [
        panel,
        title,
        badgeBg,
        badgeCheck,
        subtitle,
        btnAgain.container,
        btnMenu.container,
      ])
      .setDepth(DEATH_DEPTH);

    this.hide();
    this.layout();
  }

  show(onRestart: () => void, onMenu: () => void): void {
    this.onRestart = onRestart;
    this.onMenu = onMenu;
    this.layout();
    this.veu.setVisible(true);
    this.container.setVisible(true);
  }

  hide(): void {
    this.onRestart = null;
    this.onMenu = null;
    this.veu.setVisible(false);
    this.container.setVisible(false);
  }

  layout(): void {
    const { width, height } = getVisibleArea(this.scene);
    this.veu.setPosition(GAME_W / 2, GAME_H / 2).setSize(width, height);
    this.container.setPosition(GAME_W / 2, GAME_H / 2);
  }
}
