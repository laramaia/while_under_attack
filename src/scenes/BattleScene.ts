import Phaser from 'phaser';
import { EditorPanel } from '../editor/EditorPanel';
import { BlockDragger } from '../editor/BlockDragger';
import { BlockInstance } from '../editor/BlockInstance';
import { GameArea } from '../game/GameArea';
import { createDefaultCatalog } from '../model/defaultCatalog';
import { AddBackground } from '../game/AddBackground';
import { FimDeExecucao, ProgramRunner } from '../model/ProgramRunner';
import { PlanTimer } from '../ui/PlanTimer';
import { DeathPopup } from '../ui/DeathPopup';
import { VictoryPopup } from '../ui/VictoryPopup';
import { InstructionPopup } from '../ui/InstructionPopup';
import { getVisibleArea } from '../utils/viewport';
import { GAME_H, GAME_W, GROUND_Y_BASE } from '../config';
import { telemetry } from '../telemetry/telemetry';
import { serializarPrograma } from '../telemetry/programa';
import { LEVELS, Level, getLevel, enemyHpOf, getNextLevel } from '../model/level';
import { clearProgress, saveProgress } from '../model/progress';
import { PauseMenu } from '../ui/PauseMenu';

export class BattleScene extends Phaser.Scene {
  private gameArea!: GameArea;
  private runner!: ProgramRunner;
  private editor!: EditorPanel;
  private background!: Phaser.GameObjects.Image;
  private timer!: PlanTimer;
  private deathPopup!: DeathPopup;
  private victoryPopup!: VictoryPopup;
  private instructionPopup!: InstructionPopup;

  private tentativaId: string | null = null;
  private ids = new Map<BlockInstance, string>();
  private editStart = 0;
  private execStart = 0;
  private currentLevel: Level = LEVELS[0];

  private pauseMenu!: PauseMenu;
  private paused = false;
  private pausedAt = 0;
  private pausedMs = 0;
  private exiting = false;

  constructor() {
    super('BattleScene');
  }

  init(data?: { faseId?: string; level?: Level }): void {
    if (data?.level) {
      this.currentLevel = data.level;
    } else if (data?.faseId) {
      this.currentLevel = getLevel(data.faseId) ?? LEVELS[0];
    } else {
      this.currentLevel = LEVELS[0];
    }
  }

  preload(): void {
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.error(
        `Falha ao carregar o recurso: ${file.key}`,
        file.src,
      );
    });
    this.load.image('button_play', 'assets/ui/button_play.png');
    this.load.image('button_pause', 'assets/ui/button_pause.png');
    this.load.image('button_restart', 'assets/ui/button_restart.png');
    this.load.image('palette_tab_background', 'assets/ui/panel/palette_tab_background.png');
    this.load.image('tab_event', 'assets/ui/panel/tab_event.png');
    this.load.image('tab_action', 'assets/ui/panel/tab_action.png');
    this.load.image('tab_repeat', 'assets/ui/panel/tab_repeat.png');
    this.load.image('tab_condition', 'assets/ui/panel/tab_condition.png');
    this.load.image('yellow_block_hat', 'assets/ui/panel/blocks/yellow_block_hat.png');
    this.load.image('blue_block_stack', 'assets/ui/panel/blocks/blue_block_stack.png');

    const blockColors = ['orange', 'purple'];
    const cParts = ['top', 'middle', 'bottom'];

    blockColors.forEach((color) => {
      cParts.forEach((part) => {
        const key = `${color}_block_${part}`;
        this.load.image(key, `assets/ui/panel/blocks/${key}.png`);
      });
    });
  }

  create(): void {
    this.background = AddBackground(this);

    const gameArea = new GameArea(this);
    this.gameArea = gameArea;
    const runner = new ProgramRunner(gameArea);
    this.runner = runner;

    this.paused = false;
    this.exiting = false;
    this.pausedMs = 0;
    this.tentativaId = null;

    this.pauseMenu = new PauseMenu(this, {
      onContinue: () => this.resumeGame(runner),
      onExit: () => this.exitToStart(runner),
    });
    gameArea.on('pause', () => this.pauseGame(runner));

    this.editor = new EditorPanel(this, createDefaultCatalog(this.currentLevel.blocks));
    this.editor.setDepth(500);
    this.add.existing(this.editor);

    runner.setCounterDamage(this.currentLevel.counterDamage ?? 0);

    this.timer = new PlanTimer(this);
    this.deathPopup = new DeathPopup(this);
    this.victoryPopup = new VictoryPopup(this);
    this.instructionPopup = new InstructionPopup(this);
    new BlockDragger(this, this.editor);

    const onResize = () => {
      this.adjustCameraToScreen();
      this.editor.onResize();
      this.timer.layout();
      this.deathPopup.layout();
      this.victoryPopup.layout();
      this.instructionPopup.layout();
    };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
      this.instructionPopup.hide();
    });

    this.adjustCameraToScreen();

    gameArea.on('play', () => this.onPlay(gameArea, runner, 'jogador'));
    runner.on('finished', (fim: FimDeExecucao) => void this.onFinished(gameArea, runner, fim));
    this.editor.workspace.on('restart', () => runner.stop());

    // Salva progresso da fase atual para habilitar o botão "Continuar" na tela de Play
    saveProgress(this.currentLevel.faseId);
    telemetry.registrar('fase_iniciada', { fase_id: this.currentLevel.faseId });
    this.startRound(gameArea, runner).catch((e) => console.error('[startRound]', e));
  }

  private async startRound(gameArea: GameArea, runner: ProgramRunner): Promise<void> {
    this.timer.stop();
    this.instructionPopup.hide();

    const level = this.currentLevel;
    runner.setCounterDamage(level.counterDamage ?? 0);
    gameArea.configureEncounters(level);
    gameArea.resetHp(enemyHpOf(level));
    gameArea.resetPositions();
    this.editor.close();

    gameArea.setPauseEnabled(true);
    await gameArea.enemyApproach(level.enemyStopX);
    gameArea.setPauseEnabled(false);
    if (this.exiting) return;

    if (level.instruction) {
      await this.instructionPopup.showAsync(level.instruction);
      if (this.exiting) return;
    }

    this.editor.open();
    this.editStart = performance.now();
    this.timer.start(level.planTimeMs, () => this.onPlay(gameArea, runner, 'tempo_esgotado'));
  }

  private onPlay(
    gameArea: GameArea,
    runner: ProgramRunner,
    disparo: 'jogador' | 'tempo_esgotado',
  ): void {
    if (runner.running || this.tentativaId) return;

    const roots = this.editor.workspace.roots;
    const executavel = runner.canRun(roots);
    if (!executavel && disparo === 'jogador') return;

    if (disparo === 'jogador') this.timer.stop();
    this.editor.close();

    const { programa, ids } = serializarPrograma(roots);
    this.tentativaId = crypto.randomUUID();
    this.ids = ids;
    this.execStart = performance.now();
    this.pausedMs = 0;

    telemetry.registrar('tentativa_executada', {
      tentativa_id: this.tentativaId,
      fase_id: this.currentLevel.faseId,
      programa,
      disparo,
      tempo_edicao_ms: Math.round(this.execStart - this.editStart),
    });

    if (executavel) {
      gameArea.setPauseEnabled(true);
      runner.run(roots);
    } else {
      void this.onFinished(gameArea, runner, {
        interrompida: false,
        programaConcluido: true,
        blocoEmExecucao: null,
      });
    }
  }

  private async onFinished(
    gameArea: GameArea,
    runner: ProgramRunner,
    fim: FimDeExecucao,
  ): Promise<void> {
    const tentativaId = this.tentativaId;
    if (!tentativaId) return;

    if (!fim.interrompida && !gameArea.allEnemiesDefeated && gameArea.heroHp > 0) {
      await gameArea.enemyAttacksUntilHeroDies();
    }

    const resultado = fim.interrompida
      ? 'interrompida'
      : gameArea.allEnemiesDefeated
        ? 'vitoria'
        : 'derrota';

    telemetry.registrar('tentativa_finalizada', {
      tentativa_id: tentativaId,
      fase_id: this.currentLevel.faseId,
      resultado,
      duracao_execucao_ms: Math.max(0, Math.round(performance.now() - this.execStart)),
      vida_guerreiro_final: Math.max(0, Math.round(gameArea.heroHp)),
      vida_inimigo_final: Math.max(0, Math.round(gameArea.enemyHp)),
      programa_concluido: fim.programaConcluido,
      bloco_em_execucao_id: fim.programaConcluido
        ? null
        : (fim.blocoEmExecucao ? this.ids.get(fim.blocoEmExecucao) ?? null : null),
    });

    this.tentativaId = null;
    this.timer.stop();

    if (this.exiting) {
      this.scene.start('StartScene');
      return;
    }

    if (resultado === 'vitoria') {
      const next = getNextLevel(this.currentLevel.faseId);
      if (next) {
        this.currentLevel = next;
        runner.setCounterDamage(next.counterDamage ?? 0);
        saveProgress(next.faseId);
        this.editor.workspace.clearBlocks();
        this.editor.updateCatalog(createDefaultCatalog(next.blocks));
        telemetry.registrar('fase_iniciada', { fase_id: this.currentLevel.faseId });
        await this.startRound(gameArea, runner);
      } else {
        clearProgress();
        this.victoryPopup.show(
          () => {
            this.currentLevel = LEVELS[0];
            runner.setCounterDamage(LEVELS[0].counterDamage ?? 0);
            saveProgress(LEVELS[0].faseId);
            this.editor.workspace.clearBlocks();
            this.editor.updateCatalog(createDefaultCatalog(LEVELS[0].blocks));
            telemetry.registrar('fase_iniciada', { fase_id: LEVELS[0].faseId });
            void this.startRound(gameArea, runner);
          },
          () => this.scene.start('StartScene'),
        );
      }
    } else if (gameArea.heroHp <= 0) {
      await gameArea.waitHeroDeath();
      this.deathPopup.show(
        () => {
          this.startRound(gameArea, runner)
            .catch((e) => console.error('[startRound]', e));
        },
        () => this.scene.start('StartScene'),
      );
    } else {
      await this.startRound(gameArea, runner);
    }
  }

  private adjustCameraToScreen(): void {
    const { zoom, top, width, height } = getVisibleArea(this);

    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(GAME_W / 2, GAME_H / 2);

    if (this.background) {
      this.background
        .setOrigin(0.5, 1)
        .setPosition(GAME_W / 2, top + height)
        .setScale(Math.max(width / this.background.width, height / this.background.height));

      this.placeGround();
    }
  }

  private pauseGame(runner: ProgramRunner): void {
    if (this.paused) return;

    this.paused = true;
    this.pausedAt = performance.now();
    runner.pause();
    this.tweens.pauseAll();
    this.anims.pauseAll();
    this.pauseMenu.show();
  }

  private resumeGame(runner: ProgramRunner): void {
    if (!this.paused) return;

    this.paused = false;
    this.pausedMs += performance.now() - this.pausedAt;
    this.pauseMenu.hide();
    this.anims.resumeAll();
    this.tweens.resumeAll();
    runner.resume();
  }

  private exitToStart(runner: ProgramRunner): void {
    this.exiting = true;
    this.instructionPopup.hide();
    saveProgress(this.currentLevel.faseId);
    this.resumeGame(runner);
    if (runner.running) {
      runner.stop();
    } else {
      this.scene.start('StartScene');
    }
  }

  private placeGround(): void {
    if (!this.gameArea) return;

    const bg = this.background;
    const ground = bg.y - (1 - GROUND_Y_BASE / GAME_H) * bg.displayHeight;

    this.gameArea.setGroundY(ground);
  }
}