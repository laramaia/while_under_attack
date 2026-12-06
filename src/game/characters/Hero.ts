import Phaser from 'phaser';
import { HERO_DEATH_DELAY_MS, HERO_FADE_MS, GROUND_Y_BASE } from '../../config';

const HERO_START_X = 280;
const HERO_Y = GROUND_Y_BASE;
const HERO_IDLE = 'hero_idle';
const DEFAULT_ADVANCE_DISTANCE = 220;

export class Hero {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private advanceDistance = DEFAULT_ADVANCE_DISTANCE;
  private dyingPromise: Promise<void> | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    container: Phaser.GameObjects.Container,
  ) {
    this.sprite = scene.add
      .sprite(HERO_START_X, HERO_Y, HERO_IDLE)
      .setOrigin(0.5, 1)
      .setScale(0.28);

    container.add(this.sprite);
  }

  get x(): number {
    return this.sprite.x;
  }

  setAdvanceDistance(distance: number): void {
    this.advanceDistance = distance;
  }

  resetAdvanceDistance(): void {
    this.advanceDistance = DEFAULT_ADVANCE_DISTANCE;
  }

  resetPosition(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.dyingPromise = null;
    this.sprite.setX(HERO_START_X);
    this.sprite.setAlpha(1);
    this.sprite.setVisible(true);
    this.sprite.stop();
    this.sprite.setTexture(HERO_IDLE);
  }

  attack(): void {
    this.sprite.play('hero_attack');
    this.sprite.once('animationcomplete', () => this.sprite.setTexture(HERO_IDLE));
  }

  defend(): void {
    this.sprite.play('hero_defend');
  }

  lowerShield(): void {
    this.sprite.stop();
    this.sprite.setTexture(HERO_IDLE);
  }

  advance(): Promise<void> {
    this.sprite.play('hero_move');

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this.sprite,
        x: this.sprite.x + this.advanceDistance,
        duration: 400,
        onComplete: () => {
          this.sprite.stop();
          this.sprite.setTexture(HERO_IDLE);
          resolve();
        },
      });
    });
  }

  startDeathSequence(): void {
    if (this.dyingPromise) return;

    this.dyingPromise = this.die().finally(() => {
      this.dyingPromise = null;
    });
  }

  async waitDeath(): Promise<void> {
    if (this.dyingPromise) {
      await this.dyingPromise;
    }
  }

  private die(): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this.sprite,
        alpha: 0,
        delay: HERO_DEATH_DELAY_MS,
        duration: HERO_FADE_MS,
        onComplete: () => {
          this.sprite.setVisible(false);
          resolve();
        },
      });
    });
  }
}