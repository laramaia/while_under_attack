import Phaser from 'phaser';
import {
  ENEMY_MAX_HP,
  HERO_MAX_HP,
  HOVER_SCALE,
  ENEMY_DAMAGE,
  GROUND_Y_BASE,
} from '../config';
import { Level } from '../model/level';
import { Enemy } from './characters/Enemy';
import { Hero } from './characters/Hero';

const ATTACK_RANGE = 300;

export class GameArea extends Phaser.GameObjects.Container {
  private actors: Phaser.GameObjects.Container;
  private heroEntity: Hero;
  private enemyEntity: Enemy;
  private pauseBtn!: Phaser.GameObjects.Image;
  private pauseEnabled = false;

  heroHp = HERO_MAX_HP;
  enemyHp = ENEMY_MAX_HP;
  private isHeroDefending = false;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);

    this.actors = scene.add.container(0, 0);
    this.add(this.actors);

    this.heroEntity = new Hero(scene, this.actors);
    this.enemyEntity = new Enemy(scene, this.actors, ENEMY_MAX_HP);

    this.createButton('button_play', 80, 52, 56, 'play');

    this.pauseBtn = this.createButton('button_pause', 134, 52, 56, 'pause', () => this.pauseEnabled);
    this.pauseBtn.setAlpha(0.4);

    scene.add.existing(this);
  }

  get allEnemiesDefeated(): boolean {
    return this.enemyEntity.isAllDefeated(this.enemyHp);
  }

  configureEncounters(level: Level): void {
    if (level.advanceDistance !== undefined) {
      this.heroEntity.setAdvanceDistance(level.advanceDistance);
    } else {
      this.heroEntity.resetAdvanceDistance();
    }
    this.enemyHp = this.enemyEntity.configure(level);
  }

  heroAttack(): void {
    this.heroEntity.attack();
  }

  heroDefend(): void {
    this.isHeroDefending = true;
    this.heroEntity.defend();
  }

  heroLowerShield(): void {
    this.isHeroDefending = false;
    this.heroEntity.lowerShield();
  }

  heroAdvance(): Promise<void> {
    return this.heroEntity.advance();
  }

  isEnemyInRange(): boolean {
    const current = this.enemyEntity.activeSprite;
    if (!current || !current.visible || this.enemyHp <= 0) return false;
    const distance = Math.abs(current.x - this.heroEntity.x);
    return distance <= ATTACK_RANGE;
  }

  resetHp(maxHp: number = ENEMY_MAX_HP): void {
    this.heroHp = HERO_MAX_HP;
    this.isHeroDefending = false;
    this.enemyHp = this.enemyEntity.getInitialHp(maxHp);
  }

  resetPositions(): void {
    this.heroEntity.resetPosition();
    this.enemyEntity.resetPositions();
  }

  damageEnemy(amount: number): void {
    const before = this.enemyHp;
    this.enemyHp = Math.max(0, this.enemyHp - amount);
    if (before > 0 && this.enemyHp === 0) {
      this.enemyEntity.startDefeatSequence((nextHp) => {
        this.enemyHp = nextHp;
      });
    }
  }

  async enemyCounterAttack(damage: number = ENEMY_DAMAGE): Promise<void> {
    await this.enemyEntity.lunge();
    this.damageHero(damage);
  }

  async waitNextEnemyReady(): Promise<void> {
    await this.enemyEntity.waitNextReady();
  }

  async waitEnemyDeath(): Promise<void> {
    await this.enemyEntity.waitDeath();
  }

  async waitHeroDeath(): Promise<void> {
    await this.heroEntity.waitDeath();
  }

  private createButton(
    key: string,
    x: number,
    y: number,
    height: number,
    eventName: string,
    canPress: () => boolean = () => true,
  ): Phaser.GameObjects.Image {
    const btn = this.scene.add.image(x, y, key).setOrigin(0.5);
    const baseScale = height / btn.height;
    btn.setScale(baseScale);
    btn.setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => {
      if (canPress()) btn.setScale(baseScale * HOVER_SCALE);
    });
    btn.on('pointerout', () => btn.setScale(baseScale));
    btn.on('pointerdown', () => {
      if (canPress()) this.emit(eventName);
    });

    this.add(btn);
    return btn;
  }

  setPauseEnabled(enabled: boolean): void {
    this.pauseEnabled = enabled;
    this.pauseBtn.setAlpha(enabled ? 1 : 0.4);
  }

  setGroundY(y: number): void {
    this.actors.setY(y - GROUND_Y_BASE);
  }

  enemyApproach(stopX?: number, phase: 1 | 2 = 1): Promise<void> {
    return this.enemyEntity.approach(stopX, phase);
  }

  async enemyAttacksUntilHeroDies(): Promise<void> {
    while (this.heroHp > 0) {
      await this.enemyEntity.lunge();
      this.damageHero(ENEMY_DAMAGE);
    }
  }

  damageHero(amount: number): void {
    if (this.isHeroDefending) {
      return;
    }

    const before = this.heroHp;
    this.heroHp = Math.max(0, this.heroHp - amount);
    if (before > 0 && this.heroHp === 0) {
      this.heroEntity.startDeathSequence();
    }
  }
}