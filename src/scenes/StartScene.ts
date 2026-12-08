import Phaser from 'phaser';
import { GAME_FONT, GAME_H, GAME_W } from '../config';
import { AddBackground } from '../game/AddBackground';
import { LEVELS, rotuloDaFase } from '../model/level';
import { clearProgress, getSavedProgress } from '../model/progress';
import { createNineSlicePanel } from '../ui/HandUi';
import { getVisibleArea } from '../utils/viewport';

export class StartScene extends Phaser.Scene {
  private background!: Phaser.GameObjects.Image;
  private logo!: Phaser.GameObjects.Image;
  private playButton!: Phaser.GameObjects.Image;
  private continueButton?: Phaser.GameObjects.Image;
  private savedChip?: Phaser.GameObjects.Container;
  private confirmModal?: HTMLDivElement;

  constructor() {
    super('StartScene');
  }

  preload(): void {
    if (!this.textures.exists('logo')) {
      this.load.image('logo', 'assets/logo.png');
    }
    if (!this.textures.exists('ui_btn_jogar_texto')) {
      this.load.image('ui_btn_jogar_texto', 'ui-novo/botoes_novos/botao_jogar_com_texto.png');
    }
    if (!this.textures.exists('ui_btn_continuar_texto')) {
      this.load.image('ui_btn_continuar_texto', 'ui-novo/botoes_novos/botao_continuar_com_texto.png');
    }
    if (!this.textures.exists('ui_panel_sm')) {
      this.load.image('ui_panel_sm', 'ui-novo/painel/cabecalho_quadrado_pequeno.png');
    }
    if (!this.textures.exists('ui_icone_bandeira')) {
      this.load.image('ui_icone_bandeira', 'ui-novo/icones/icone_bandeira_vermelho.png');
    }
  }

  create(): void {
    this.background = AddBackground(this);
    this.logo = this.add.image(0, 0, 'logo').setOrigin(0.5).setScale(0.30);

    const saved = getSavedProgress();

    this.playButton = this.createGraphicButton('ui_btn_jogar_texto', 310, () => {
      const currentSaved = getSavedProgress();
      if (currentSaved) {
        this.showNewGameConfirmation(currentSaved.faseId);
      } else {
        this.startNewGame();
      }
    });

    if (saved) {
      this.continueButton = this.createGraphicButton('ui_btn_continuar_texto', 290, () => {
        this.scene.start('BattleScene', { faseId: saved.faseId });
      });

      const chipBg = createNineSlicePanel(this, 0, 0, 210, 44, 'ui_panel_sm');
      const flag = this.add.image(-74, 0, 'ui_icone_bandeira').setDisplaySize(28, 28);
      const chipLabel = this.add
        .text(12, 0, rotuloDaFase(saved.faseId), {
          fontFamily: GAME_FONT,
          fontSize: '21px',
          color: '#2b2019',
        })
        .setOrigin(0.5)
        .setResolution(2);

      this.savedChip = this.add.container(0, 0, [chipBg, flag, chipLabel]);
    } else {
      this.continueButton = undefined;
      this.savedChip = undefined;
    }

    this.updateLayout();
    this.scale.on('resize', this.updateLayout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.updateLayout, this);
      this.confirmModal?.remove();
      this.confirmModal = undefined;
    });
  }

  private createGraphicButton(
    key: string,
    targetWidth: number,
    onClick: () => void,
  ): Phaser.GameObjects.Image {
    const btn = this.add.image(0, 0, key).setOrigin(0.5);
    const baseScale = targetWidth / btn.width;
    btn.setScale(baseScale);
    btn.setInteractive({ useHandCursor: true });

    let baseY = 0;

    btn.on('pointerover', () => {
      baseY = btn.y;
      btn.setScale(baseScale * 1.03);
      btn.setTint(0xfff5ec);
    });
    btn.on('pointerout', () => {
      btn.setScale(baseScale);
      btn.clearTint();
    });
    btn.on('pointerdown', () => {
      btn.setScale(baseScale * 0.98);
      btn.setTint(0xd8c8be);
    });
    btn.on('pointerup', () => {
      btn.setScale(baseScale);
      btn.clearTint();
      onClick();
    });

    void baseY;
    return btn;
  }

  private startNewGame(): void {
    clearProgress();
    console.log('[StartScene] iniciarDoComeco -> chamando BattleScene F01');
    this.scene.start('BattleScene', { faseId: LEVELS[0].faseId, level: LEVELS[0] });
  }

  private showNewGameConfirmation(faseSalva: string): void {
    this.confirmModal?.remove();

    const overlay = document.createElement('div');
    overlay.className = 'wua-overlay';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 50;
    `;

    overlay.innerHTML = `
      <div class="wua-panel" role="dialog" aria-modal="true" aria-labelledby="wua-conf-title"
           style="margin: 0 auto; text-align: center; display: flex; flex-direction: column; align-items: center;">
        <h2 id="wua-conf-title" class="wua-titulo" style="text-align: center; width: 100%;">Começar de novo?</h2>
        <svg class="wua-divider" viewBox="0 0 340 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 4 5.2 Q 86 4.1, 170 5.3 Q 254 6.1, 336 4.9"
                fill="none" stroke="var(--game-line)" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        <p class="wua-sub" style="text-align: center; max-width: 44ch;">
          Você parou na <strong>${rotuloDaFase(faseSalva)}</strong>.
          Iniciar do começo vai apagar o ponto salvo atual.
        </p>
        <div class="wua-actions"
             style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; width: 100%;">
          <button type="button" class="wua-btn wua-btn--gray" data-cancelar>Cancelar</button>
          <button type="button" class="wua-btn" data-confirmar>Começar do zero</button>
        </div>
      </div>`;

    const fechar = () => {
      overlay.remove();
      if (this.confirmModal === overlay) this.confirmModal = undefined;
    };

    overlay.querySelector('[data-cancelar]')?.addEventListener('click', fechar);
    overlay.querySelector('[data-confirmar]')?.addEventListener('click', () => {
      fechar();
      this.startNewGame();
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) fechar();
    });

    document.body.appendChild(overlay);
    this.confirmModal = overlay;
  }

  private updateLayout(): void {
    const { zoom, top, width, height } = getVisibleArea(this);
    const centerX = GAME_W / 2;
    const centerY = top + height / 2;

    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(GAME_W / 2, GAME_H / 2);

    if (this.background) {
      this.background
        .setOrigin(0.5, 1)
        .setPosition(centerX, top + height)
        .setScale(Math.max(width / this.background.width, height / this.background.height));
    }

    const hasContinue = Boolean(this.continueButton);
    const compact = height < 620 || width < 650;

    if (this.logo) {
      const logoScale = hasContinue ? (compact ? 0.2 : 0.24) : compact ? 0.24 : 0.3;
      const logoOffset = hasContinue ? (compact ? 140 : 172) : compact ? 95 : 120;
      this.logo.setScale(logoScale).setPosition(centerX, centerY - logoOffset);
    }

    if (this.continueButton && this.savedChip) {
      const step1 = compact ? 42 : 58;
      const step2 = compact ? 124 : 166;
      const step3 = compact ? 186 : 244;

      this.continueButton.setPosition(centerX, centerY + step1);
      this.playButton.setPosition(centerX, centerY + step2);
      this.savedChip.setPosition(centerX, centerY + step3);
    } else if (this.playButton) {
      this.playButton.setPosition(centerX, centerY + (compact ? 95 : 120));
    }
  }
}