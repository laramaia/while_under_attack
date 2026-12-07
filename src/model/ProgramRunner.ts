import Phaser from 'phaser';
import { ATTACK_DAMAGE } from '../config';
import { BlockInstance } from '../editor/BlockInstance';
import { GameArea } from '../game/GameArea';

export interface FimDeExecucao {
  interrompida: boolean;
  programaConcluido: boolean;
  blocoEmExecucao: BlockInstance | null;
}

class Abort {
  constructor(readonly interrompida: boolean) {}
}

const WAIT_STEP_MS = 50;

export class ProgramRunner extends Phaser.Events.EventEmitter {
  private isRunning = false;
  private stopRequested = false;
  private paused = false;
  private current: BlockInstance | null = null;
  private counterDamage = 0;
  private pendingCounterAttack = false;

  constructor(private gameArea: GameArea) {
    super();
  }

  setCounterDamage(damage: number): void {
    this.counterDamage = damage;
  }

  get running(): boolean {
    return this.isRunning;
  }

  canRun(roots: BlockInstance[]): boolean {
    return roots.some((b) => b.template.id === 'on-flag');
  }

  stop(): void {
    if (this.isRunning) this.stopRequested = true;
  }

  pause(): void {
    if (this.isRunning) this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  async run(roots: BlockInstance[]): Promise<void> {
    if (this.isRunning || !this.canRun(roots)) return;

    this.isRunning = true;
    this.stopRequested = false;
    this.paused = false;
    this.current = null;
    this.pendingCounterAttack = false;

    let interrompida = false;
    let concluido = true;

    try {
      for (const start of roots.filter((b) => b.template.id === 'on-flag')) {
        await this.executeChain(start.nextBlock);
      }
      // Se sobrou contra-ataque pendente no fim
      await this.resolvePendingCounter();
    } catch (e) {
      if (!(e instanceof Abort)) {
        this.isRunning = false;
        this.paused = false;
        throw e;
      }
      interrompida = e.interrompida;
      concluido = false;
    }

    this.isRunning = false;
    this.paused = false;
    const fim: FimDeExecucao = {
      interrompida,
      programaConcluido: concluido,
      blocoEmExecucao: concluido ? null : this.current,
    };
    this.emit('finished', fim);
  }

  private async executeChain(block: BlockInstance | null): Promise<void> {
    let current = block;

    while (current) {
      await this.waitIfPaused();
      this.checkAbort();
      this.current = current;
      await this.executeSingleBlock(current);
      current = current.nextBlock;
    }
  }

  private checkAbort(): void {
    if (this.stopRequested) throw new Abort(true);
    if (this.gameArea.allEnemiesDefeated || this.gameArea.heroHp <= 0) throw new Abort(false);
  }

  private async resolvePendingCounter(): Promise<void> {
    if (this.pendingCounterAttack && this.counterDamage > 0 && this.gameArea.enemyHp > 0) {
      this.pendingCounterAttack = false;
      await this.wait(300);
      await this.gameArea.enemyCounterAttack(this.counterDamage);
    }
  }

  private async executeSingleBlock(block: BlockInstance): Promise<void> {
    switch (block.template.id) {
      case 'attack':
        await this.resolvePendingCounter();

        this.gameArea.heroAttack();
        if (this.gameArea.isEnemyInRange()) {
          this.gameArea.damageEnemy(ATTACK_DAMAGE);
          await this.gameArea.waitNextEnemyReady();
          await this.wait(400);

          if (this.counterDamage > 0 && this.gameArea.enemyHp > 0) {
            this.pendingCounterAttack = true;
          }
        } else {
          await this.wait(800);
        }
        break;

      case 'defend':
        this.gameArea.heroDefend();
        if (this.pendingCounterAttack) {
          this.pendingCounterAttack = false;
          await this.wait(300);
          await this.gameArea.enemyCounterAttack(this.counterDamage);
        } else {
          await this.wait(800);
        }
        this.gameArea.heroLowerShield();
        break;

      case 'advance':
        await this.gameArea.heroAdvance();
        break;

      case 'repeat':
        for (let i = 0; i < 3; i++) {
          for (const innerRoot of block.inner) {
            await this.executeChain(innerRoot);
          }
        }
        break;

      case 'if-else':
        // RN-019 / PD-013: Implementação básica de condicional
        // Por enquanto, a condição é fixa: "inimigo ao alcance"
        if (this.gameArea.isEnemyInRange()) {
          for (const innerRoot of block.inner) {
            await this.executeChain(innerRoot);
          }
        }
        break;
    }
  }

  private async waitIfPaused(): Promise<void> {
    while (this.paused && !this.stopRequested) {
      await new Promise<void>((resolve) => setTimeout(resolve, WAIT_STEP_MS));
    }
  }

  private async wait(ms: number): Promise<void> {
    let left = ms;
    while (left > 0) {
      const step = Math.min(WAIT_STEP_MS, left);
      await new Promise<void>((resolve) => setTimeout(resolve, step));
      if (!this.paused) left -= step;
    }
  }
}