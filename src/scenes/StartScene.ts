import Phaser from 'phaser';
import { GAME_FONT, GAME_H, GAME_W } from '../config';
import { AddBackground } from '../game/AddBackground';
import { LEVELS, rotuloDaFase } from '../model/level';
import { clearProgress, getSavedProgress } from '../model/progress';
import { createNineSlicePanel } from '../ui/HandUi';

/**
 * Tela de Play do jogo (seção 4.5):
 * - Usa `botao_jogar_com_texto.png` (vermelho) e `botao_continuar_com_texto.png` (cinza).
 * - "Continuar" aparece quando há progresso salvo e retoma exatamente da fase salva.
 * - "Jogar" inicia do começo; se houver progresso salvo, pede confirmação na janela
 *   nova antes de apagar o progresso anterior.
 */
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

    // Botão JOGAR (pedra vermelha 3D com texto desenhado)
    this.playButton = this.createGraphicButton('ui_btn_jogar_texto', 310, () => {
      const currentSaved = getSavedProgress();
      if (currentSaved) {
        this.showNewGameConfirmation(currentSaved.faseId);
      } else {
        this.startNewGame();
      }
    });

    // Botão CONTINUAR (pedra cinza com musgo) — aparece quando há progresso salvo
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
    this.scene.start('BattleScene', { level: LEVELS[0] });
  }

  private showNewGameConfirmation(faseSalva: string): void {
    this.confirmModal?.remove();

    const overlay = document.createElement('div');
    overlay.className = 'wua-overlay';
    overlay.innerHTML = `
      <div class="wua-panel" role="dialog" aria-modal="true" aria-labelledby="wua-conf-title">
        <h2 id="wua-conf-title" class="wua-titulo">Começar de novo?</h2>
        <svg class="wua-divider" viewBox="0 0 340 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M 4 5.2 Q 86 4.1, 170 5.3 Q 254 6.1, 336 4.9"
                fill="none" stroke="var(--game-line)" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        <p class="wua-sub">
          Você parou na <strong>${rotuloDaFase(faseSalva)}</strong>.
          Iniciar do começo vai apagar o ponto salvo atual.
        </p>
        <div class="wua-actions">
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
      clearProgress();
      this.scene.start('BattleScene', { faseId: LEVELS[0].faseId });
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) fechar();
    });

    document.body.appendChild(overlay);
    this.confirmModal = overlay;
  }

  private updateLayout(): void {
    const screenWidth = this.scale.width;
    const screenHeight = this.scale.height;
    const scaleX = screenWidth / GAME_W;
    const scaleY = screenHeight / GAME_H;
    const zoom = Math.min(scaleX, scaleY);

    this.cameras.main.setZoom(zoom);
    this.cameras.main.centerOn(GAME_W / 2, GAME_H / 2);

    if (this.background) {
      this.background.setPosition(GAME_W / 2, GAME_H / 2);
      const effectiveWidth = screenWidth / zoom;
      const effectiveHeight = screenHeight / zoom;
      const bgScaleX = effectiveWidth / this.background.width;
      const bgScaleY = effectiveHeight / this.background.height;
      this.background.setScale(Math.max(bgScaleX, bgScaleY));
    }

    const hasContinue = Boolean(this.continueButton);

    if (this.logo) {
      this.logo.setScale(hasContinue ? 0.25 : 0.30);
      this.logo.setPosition(GAME_W / 2, (GAME_H / 2) - (hasContinue ? 178 : 120));
    }

    if (this.continueButton && this.savedChip) {
      this.continueButton.setPosition(GAME_W / 2, (GAME_H / 2) + 58);
      this.playButton.setPosition(GAME_W / 2, (GAME_H / 2) + 166);
      this.savedChip.setPosition(GAME_W / 2, (GAME_H / 2) + 248);
    } else if (this.playButton) {
      this.playButton.setPosition(GAME_W / 2, (GAME_H / 2) + 120);
    }
  }
}
