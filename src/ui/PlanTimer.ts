import Phaser from 'phaser';
import {
  GAME_W,
  TIMER_COLOR,
  TIMER_DEPTH,
  TIMER_FONT,
  TIMER_MARGIN_TOP,
  TIMER_SIZE,
  TIMER_STROKE,
  TIMER_WARN_AT_S,
  TIMER_WARN_COLOR,
} from '../config';
import { getVisibleArea } from '../utils/viewport';
import { createNineSlicePanel } from './HandUi';

export class PlanTimer {
  private readonly container: Phaser.GameObjects.Container;
  private readonly text: Phaser.GameObjects.Text;
  private event: Phaser.Time.TimerEvent | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    const bg = createNineSlicePanel(scene, 0, 0, 154, 72, 'ui_panel_sm');
    const icon = scene.add.image(-38, 0, 'ui_icone_relogio').setDisplaySize(44, 44);

    this.text = scene.add
      .text(22, 0, '', {
        fontFamily: TIMER_FONT,
        fontSize: TIMER_SIZE,
        color: TIMER_COLOR,
        stroke: TIMER_STROKE,
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2);

    this.container = scene.add
      .container(GAME_W / 2, 0, [bg, icon, this.text])
      .setDepth(TIMER_DEPTH)
      .setVisible(false);

    this.layout();

    scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
    });
  }

  get running(): boolean {
    return this.event !== null;
  }

  getElapsedMs(durationMs: number): number {
    if (!this.event) return durationMs;
    return Math.max(0, Math.round(durationMs - this.event.getRemaining()));
  }

  start(durationMs: number, onExpire: () => void): void {
    this.cancel();
    this.show(Math.ceil(durationMs / 1000));

    this.event = this.scene.time.delayedCall(durationMs, () => {
      this.event = null;
      this.show(0);
      onExpire();
    });
  }

  stop(): void {
    this.cancel();
    this.container.setVisible(false);
  }

  layout(): void {
    const { top } = getVisibleArea(this.scene);
    // Posicionado à direita dos botões Play/Pause (área livre acima do herói, sem cobrir o editor)
    this.container.setPosition(236, top + TIMER_MARGIN_TOP + 38);
  }

  private cancel(): void {
    this.event?.remove();
    this.event = null;
  }

  private show(seconds: number): void {
    this.text
      .setText(`${seconds}s`)
      .setColor(seconds <= TIMER_WARN_AT_S ? TIMER_WARN_COLOR : TIMER_COLOR);
    this.container.setVisible(true);
  }

  private update(): void {
    if (!this.event) return;

    const seconds = Math.max(0, Math.ceil(this.event.getRemainingSeconds()));
    if (this.text.text !== `${seconds}s`) this.show(seconds);
  }
}
