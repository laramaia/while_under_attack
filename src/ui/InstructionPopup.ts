import Phaser from 'phaser';
import { DEATH_DEPTH, DEATH_FADE_MS, GAME_FONT, GAME_H, GAME_W } from '../config';
import { getVisibleArea } from '../utils/viewport';
import { createHandTitle, createNineSlicePanel, createStoneButton } from './HandUi';

const PANEL_W = 560;
const PANEL_H = 320;
const POPUP_DEPTH = DEATH_DEPTH - 10;

export class InstructionPopup {
  private readonly veu: Phaser.GameObjects.Rectangle;
  private readonly container: Phaser.GameObjects.Container;
  private readonly messageText: Phaser.GameObjects.Text;
  private onClose: (() => void) | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    this.veu = scene.add
      .rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x1a1410, 0.58)
      .setInteractive()
      .setDepth(POPUP_DEPTH - 1);

    const panel = createNineSlicePanel(scene, 0, 0, PANEL_W, PANEL_H, 'ui_panel_lt');
    const title = createHandTitle(scene, 0, -98, 'Dica', {
      fontSize: '56px',
      color: '#2b2019',
      stroke: '#e8dccb',
      strokeThickness: 2,
      underlineWidth: 220,
      underlineGap: 34,
      underlineColor: 0x928579,
      seed: 21,
    });

    this.messageText = scene.add
      .text(0, -14, '', {
        fontFamily: GAME_FONT,
        fontSize: '25px',
        color: '#2b2019',
        align: 'center',
        lineSpacing: 6,
        wordWrap: { width: PANEL_W - 84, useAdvancedWrap: true },
      })
      .setOrigin(0.5)
      .setResolution(2);

    const btnOk = createStoneButton(
      scene,
      0,
      98,
      210,
      62,
      'Entendi',
      'red',
      () => this.fechar(),
      '25px',
    );

    this.container = scene.add
      .container(GAME_W / 2, GAME_H / 2, [panel, title, this.messageText, btnOk.container])
      .setDepth(POPUP_DEPTH);

    this.hide();
    this.layout();

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.veu.removeAllListeners();
    });
  }

  get visivel(): boolean {
    return this.container.visible;
  }

  showAsync(mensagem: string): Promise<void> {
    this.hide();
    this.messageText.setText(mensagem);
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
      alpha: { from: 0, to: 0.58 },
      duration: DEATH_FADE_MS,
    });

    return new Promise<void>((resolve) => {
      this.onClose = resolve;
    });
  }

  hide(): void {
    const resolve = this.onClose;
    this.onClose = null;
    this.veu.setVisible(false);
    this.container.setVisible(false);
    resolve?.();
  }

  layout(): void {
    const { width, height } = getVisibleArea(this.scene);
    this.veu.setPosition(GAME_W / 2, GAME_H / 2).setSize(width, height);
    this.container.setPosition(GAME_W / 2, GAME_H / 2);
  }

  private fechar(): void {
    this.hide();
  }
}