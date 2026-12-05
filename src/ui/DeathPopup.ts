import Phaser from 'phaser';
import {
  DEATH_BUTTON_LABEL,
  DEATH_BUTTON_SIZE,
  DEATH_DEPTH,
  DEATH_FADE_MS,
  DEATH_FONT,
  DEATH_PANEL_H,
  DEATH_PANEL_W,
  DEATH_SUBTITLE,
  DEATH_SUBTITLE_COLOR,
  DEATH_SUBTITLE_SIZE,
  DEATH_TITLE,
  DEATH_TITLE_COLOR,
  DEATH_TITLE_SIZE,
  DEATH_VEU_ALPHA,
  DEATH_VEU_COLOR,
  GAME_H,
  GAME_W,
} from '../config';
import { getVisibleArea } from '../utils/viewport';
import { createHandTitle, createNineSlicePanel, createStoneButton } from './HandUi';

/**
 * Janela de "Você perdeu" / "Tentar novamente" usando painel 9-slice,
 * título grande com sublinhado desenhado à mão e botões de pedra 3D simétricos.
 */
export class DeathPopup {
  private readonly container: Phaser.GameObjects.Container;
  private readonly veu: Phaser.GameObjects.Rectangle;
  private aoReiniciar: (() => void) | null = null;
  private aoSair: (() => void) | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    this.veu = scene.add
      .rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, DEATH_VEU_COLOR, DEATH_VEU_ALPHA)
      .setInteractive();

    const painel = createNineSlicePanel(scene, 0, 0, DEATH_PANEL_W, DEATH_PANEL_H, 'ui_panel_lt');

    // Título grande em ~1/3 da altura do painel + sublinhado feito à mão
    const titulo = createHandTitle(scene, 0, -76, DEATH_TITLE, {
      fontSize: DEATH_TITLE_SIZE,
      color: DEATH_TITLE_COLOR,
      stroke: '#4a1c19',
      strokeThickness: 3,
      underlineWidth: 360,
      underlineGap: 44,
      underlineColor: 0x928579,
      seed: 11,
    });

    const subtitulo = scene.add
      .text(0, 12, DEATH_SUBTITLE, {
        fontFamily: DEATH_FONT,
        fontSize: DEATH_SUBTITLE_SIZE,
        color: DEATH_SUBTITLE_COLOR,
        align: 'center',
      })
      .setOrigin(0.5)
      .setResolution(2);

    // Dois botões de mesma largura, centralizados e com espaçamento igual
    const btnW = 224;
    const btnH = 66;
    const btnY = 104;
    const gapHalf = 124;

    const btnTentar = createStoneButton(
      scene,
      -gapHalf,
      btnY,
      btnW,
      btnH,
      DEATH_BUTTON_LABEL,
      'red',
      () => this.confirmar(),
      DEATH_BUTTON_SIZE,
    );

    const btnMenu = createStoneButton(
      scene,
      gapHalf,
      btnY,
      btnW,
      btnH,
      'Menu',
      'gray',
      () => this.voltarMenu(),
      DEATH_BUTTON_SIZE,
    );

    this.container = scene.add
      .container(GAME_W / 2, GAME_H / 2, [
        painel,
        titulo,
        subtitulo,
        btnTentar.container,
        btnMenu.container,
      ])
      .setDepth(DEATH_DEPTH);

    this.veu.setDepth(DEATH_DEPTH - 1);

    this.esconder();
    this.layout();

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.veu.removeAllListeners();
    });
  }

  get visivel(): boolean {
    return this.container.visible;
  }

  show(aoReiniciar: () => void, aoSair?: () => void): void {
    this.aoReiniciar = aoReiniciar;
    this.aoSair = aoSair ?? null;
    this.layout();

    this.veu.setAlpha(0).setVisible(true);
    this.container.setAlpha(0).setVisible(true);

    this.scene.tweens.add({
      targets: this.container,
      alpha: { from: 0, to: 1 },
      duration: DEATH_FADE_MS,
    });
    this.scene.tweens.add({
      targets: this.veu,
      alpha: { from: 0, to: DEATH_VEU_ALPHA },
      duration: DEATH_FADE_MS,
    });
  }

  hide(): void {
    this.aoReiniciar = null;
    this.aoSair = null;
    this.esconder();
  }

  layout(): void {
    const { width, height } = getVisibleArea(this.scene);
    this.veu.setPosition(GAME_W / 2, GAME_H / 2).setSize(width, height);
    this.container.setPosition(GAME_W / 2, GAME_H / 2);
  }

  private confirmar(): void {
    const callback = this.aoReiniciar;
    if (!callback) return;
    this.aoReiniciar = null;
    this.aoSair = null;
    this.esconder();
    callback();
  }

  private voltarMenu(): void {
    const callback = this.aoSair;
    this.aoReiniciar = null;
    this.aoSair = null;
    this.esconder();
    if (callback) {
      callback();
    } else {
      this.scene.scene.start('StartScene');
    }
  }

  private esconder(): void {
    this.container.setVisible(false);
    this.veu.setVisible(false);
  }
}
