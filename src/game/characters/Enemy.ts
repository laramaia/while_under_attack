import Phaser from 'phaser';
import {
  ATTACK_DAMAGE,
  ENEMY_DEATH_DELAY_MS,
  ENEMY_FADE_MS,
  ENEMY_START_X,
  ENEMY_STOP_X,
  ENEMY_STOP_X_F02,
  ENEMY_WALK_MS,
  GROUND_Y_BASE
} from '../../config';
import { EnemyEncounter, Level } from '../../model/level';

const ENEMY_X = 1000;
const ENEMY_Y = GROUND_Y_BASE;
const ENEMY_IDLE = 'enemy_idle';

export class Enemy {
  private sprites: Phaser.GameObjects.Sprite[] = [];
  private encounters: EnemyEncounter[] = [];
  private currentEncounterIndex = 0;
  private dyingPromise: Promise<void> | null = null;
  private nextEnemyPromise: Promise<void> | null = null;
  private fallbackHp: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly container: Phaser.GameObjects.Container,
    initialHp: number,
  ) {
    this.fallbackHp = initialHp;
  }

  get activeSprite(): Phaser.GameObjects.Sprite | undefined {
    return this.sprites[this.currentEncounterIndex];
  }

  get firstOrActiveSprite(): Phaser.GameObjects.Sprite | undefined {
    return this.activeSprite ?? this.sprites[0];
  }

  get hasNextEncounter(): boolean {
    return this.currentEncounterIndex + 1 < this.encounters.length;
  }

  isAllDefeated(currentEnemyHp: number): boolean {
    if (this.encounters.length === 0) {
      return currentEnemyHp <= 0;
    }
    const isLastEncounter = this.currentEncounterIndex >= this.encounters.length - 1;
    return isLastEncounter && currentEnemyHp <= 0;
  }

  configure(level: Level): number {
    this.dyingPromise = null;
    this.nextEnemyPromise = null;
    this.currentEncounterIndex = 0;

    if (level.enemies && level.enemies.length > 0) {
      this.encounters = level.enemies;
    } else {
      this.encounters = [
        {
          enemy: level.enemy,
          hits: level.enemyHits,
          startX: ENEMY_START_X,
          stopX: level.enemyStopX ?? ENEMY_STOP_X,
          advanceOnSpawn: true,
        },
      ];
    }

    this.rebuildSprites();
    const firstHp = (this.encounters[0]?.hits ?? level.enemyHits) * ATTACK_DAMAGE;
    this.fallbackHp = firstHp;
    return firstHp;
  }

  getInitialHp(defaultMaxHp: number): number {
    const firstEncounter = this.encounters[0];
    return firstEncounter ? firstEncounter.hits * ATTACK_DAMAGE : defaultMaxHp || this.fallbackHp;
  }

  resetPositions(): void {
    this.currentEncounterIndex = 0;
    this.dyingPromise = null;
    this.nextEnemyPromise = null;

    if (this.sprites.length === 0) {
      const fallback = this.scene.add
        .sprite(ENEMY_X, ENEMY_Y, ENEMY_IDLE)
        .setOrigin(0.5, 1)
        .setScale(0.28);
      this.container.add(fallback);
      this.sprites.push(fallback);
    }

    this.sprites.forEach((sprite, idx) => {
      this.scene.tweens.killTweensOf(sprite);
      const encounter = this.encounters[idx];
      const initialX =
        encounter?.startX ?? encounter?.stopX ?? (idx === 0 ? ENEMY_X : ENEMY_X + idx * 140);
      sprite.setX(initialX);
      sprite.setAlpha(1);
      sprite.setVisible(true);
      sprite.stop();
      sprite.setTexture(ENEMY_IDLE);
    });
  }

  approach(stopX?: number, phase: 1 | 2 = 1): Promise<void> {
    const firstEncounter = this.encounters[0];
    const targetX = stopX ?? firstEncounter?.stopX ?? (phase === 2 ? ENEMY_STOP_X_F02 : ENEMY_STOP_X);
    const firstSprite = this.sprites[0];

    if (!firstSprite) return Promise.resolve();

    const startX = firstEncounter?.startX ?? ENEMY_START_X;
    this.scene.tweens.killTweensOf(firstSprite);
    firstSprite.stop();
    firstSprite.setX(startX);
    firstSprite.setAlpha(1);
    firstSprite.setVisible(true);
    firstSprite.setTexture(ENEMY_IDLE);
    firstSprite.play({ key: 'cursed_knight_move', repeat: -1 });

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: firstSprite,
        x: targetX,
        duration: ENEMY_WALK_MS,
        onComplete: () => {
          firstSprite.stop();
          firstSprite.setTexture(ENEMY_IDLE);
          resolve();
        },
      });
    });
  }

  startDefeatSequence(onNextEncounterHp: (nextHp: number) => void): void {
    this.dyingPromise = this.handleDefeated(onNextEncounterHp).finally(() => {
      this.dyingPromise = null;
    });
  }

  async waitNextReady(): Promise<void> {
    if (this.dyingPromise) {
      await this.dyingPromise;
    }
    if (this.nextEnemyPromise) {
      await this.nextEnemyPromise;
    }
  }

  async waitDeath(): Promise<void> {
    await this.dyingPromise;
    this.dyingPromise = null;
  }

  lunge(): Promise<void> {
    const target = this.firstOrActiveSprite;
    if (!target) return Promise.resolve();

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: target,
        x: target.x - 60,
        duration: 150,
        yoyo: true,
        onComplete: () => resolve(),
      });
    });
  }

  private rebuildSprites(): void {
    for (const sprite of this.sprites) {
      this.scene.tweens.killTweensOf(sprite);
      sprite.destroy();
    }
    this.sprites = [];

    this.encounters.forEach((encounter, idx) => {
      const initialX =
        encounter.startX ?? encounter.stopX ?? (idx === 0 ? ENEMY_X : ENEMY_X + idx * 140);
      const sprite = this.scene.add
        .sprite(initialX, ENEMY_Y, ENEMY_IDLE)
        .setOrigin(0.5, 1)
        .setScale(0.28)
        .setAlpha(1)
        .setVisible(true);

      this.container.add(sprite);
      this.sprites.push(sprite);
    });
  }

  private async handleDefeated(onNextEncounterHp: (nextHp: number) => void): Promise<void> {
    const defeatedSprite = this.activeSprite;
    if (defeatedSprite) {
      await this.die(defeatedSprite);
    }

    const nextIndex = this.currentEncounterIndex + 1;
    if (nextIndex < this.encounters.length) {
      this.nextEnemyPromise = this.activateNextEncounter(nextIndex, onNextEncounterHp);
      await this.nextEnemyPromise;
      this.nextEnemyPromise = null;
    }
  }

  private activateNextEncounter(
    index: number,
    onNextEncounterHp: (nextHp: number) => void,
  ): Promise<void> {
    this.currentEncounterIndex = index;
    const encounter = this.encounters[index];
    onNextEncounterHp(encounter.hits * ATTACK_DAMAGE);

    const sprite = this.activeSprite;
    if (!sprite) return Promise.resolve();

    const targetX = encounter.stopX ?? sprite.x;
    this.scene.tweens.killTweensOf(sprite);
    sprite.stop();
    sprite.setAlpha(1);
    sprite.setVisible(true);
    sprite.setTexture(ENEMY_IDLE);

    if (encounter.advanceOnSpawn === false || Math.abs(sprite.x - targetX) < 1) {
      sprite.setX(targetX);
      return Promise.resolve();
    }

    sprite.play({ key: 'cursed_knight_move', repeat: -1 });

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: sprite,
        x: targetX,
        duration: ENEMY_WALK_MS,
        onComplete: () => {
          sprite.stop();
          sprite.setTexture(ENEMY_IDLE);
          resolve();
        },
      });
    });
  }

  private die(target: Phaser.GameObjects.Sprite): Promise<void> {
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: target,
        alpha: 0,
        delay: ENEMY_DEATH_DELAY_MS,
        duration: ENEMY_FADE_MS,
        onComplete: () => {
          target.setVisible(false);
          resolve();
        },
      });
    });
  }
}