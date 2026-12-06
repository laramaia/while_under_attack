import Phaser from 'phaser';
import { showLoadingBar } from '../ui/loadingBar';

const HERO_ATTACK_FRAMES = 29;
const CURSED_KNIGHT_MOVE_FRAMES = 29;
const HERO_MOVE_FRAMES = 2;
const HERO_MOVE_FRAME_RATE = 6;
const ANIMATION_FRAME_RATE = 14;
const HERO_DEFEND_FRAMES = 1;
const HERO_DEFEND_FRAME_RATE = 6;

const pad = (n: number): string => String(n).padStart(4, '0');

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.error(
        `Falha ao carregar o recurso: ${file.key}`,
        file.src,
      );
    });
    this.loadAssets();
    showLoadingBar(this);
  }

  create(): void {
    this.createAnimations();
    const go = () => this.scene.start('LoginScene');
    if (document.fonts?.load) {
      Promise.race([
        document.fonts.load('28px "Good Dog Plain"'),
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]).finally(go);
    } else {
      go();
    }
  }

  private loadAssets(): void {
    this.load.image('background', 'assets/background.png');
    this.load.image('logo', 'assets/logo.png');
    this.load.image('panel_palette', 'assets/ui/panel/panel_palette.png');
    this.load.image('panel_workspace', 'assets/ui/panel/panel_workspace.png');
    this.load.image('panel_arrow', 'assets/ui/panel/panel_arrow.png');

    // Novos assets de UI desenhados à mão (ui-novo/)
    this.load.image('ui_panel_lt', 'ui-novo/painel/painel_grande_esquerda_superior.png');
    this.load.image('ui_panel_rt', 'ui-novo/painel/painel_grande_direita_superior.png');
    this.load.image('ui_panel_sm', 'ui-novo/painel/cabecalho_quadrado_pequeno.png');
    this.load.image('ui_banner_lg', 'ui-novo/banners/banner_vermelho_grande.png');
    this.load.image('ui_banner_sm', 'ui-novo/banners/banner_vermelho_pequeno.png');
    this.load.image('ui_btn_jogar_vazio', 'ui-novo/botoes_novos/botao_jogar_vazio.png');
    this.load.image('ui_btn_jogar_texto', 'ui-novo/botoes_novos/botao_jogar_com_texto.png');
    this.load.image('ui_btn_continuar_vazio', 'ui-novo/botoes_novos/botao_continuar_vazio.png');
    this.load.image('ui_btn_continuar_texto', 'ui-novo/botoes_novos/botao_continuar_com_texto.png');
    this.load.image('ui_icone_relogio', 'ui-novo/icones/icone_relogio_amarelo.png');
    this.load.image('ui_icone_bandeira', 'ui-novo/icones/icone_bandeira_vermelho.png');
    this.load.image('ui_check_verde', 'ui-novo/indicadores/check_verde.png');
    this.load.image('ui_circulo_verde', 'ui-novo/icones/base_vazia/circulo_vazio_verde.png');

    this.load.image(
      'hero_idle',
      'assets/characters/hero/hero_idle.png',
    );
    this.loadFrames(
      'hero_move',
      'assets/characters/hero/move',
      HERO_MOVE_FRAMES,
    );
    this.loadFrames(
      'hero_attack',
      'assets/characters/hero/attack',
      HERO_ATTACK_FRAMES,
    );
    this.loadFrames(
      'hero_defend',
      'assets/characters/hero/defend',
      HERO_DEFEND_FRAMES,
    );
    this.load.image(
      'enemy_idle',
      'assets/characters/enemies/enemy_idle.png',
    );
    this.loadFrames(
      'cursed_knight',
      'assets/characters/enemies/move',
      CURSED_KNIGHT_MOVE_FRAMES,
    );
  }

  private loadFrames(
    keyPrefix: string,
    path: string,
    totalFrames: number,
  ): void {
    for (let i = 1; i <= totalFrames; i++) {
      const frame = `${keyPrefix}_${pad(i)}`;

      this.load.image(
        frame,
        `${path}/${frame}.png`,
      );
    }
  }

  private createAnimation(
    key: string,
    framePrefix: string,
    totalFrames: number,
    frameRate: number,
    repeat?: number,
  ): void {
    if (this.anims.exists(key)) return;

    this.anims.create({
      key,
      frames: Array.from(
        { length: totalFrames },
        (_, i) => ({
          key: `${framePrefix}_${pad(i + 1)}`,
        }),
      ),
      frameRate,
      repeat,
    });
  }

  private createAnimations(): void {
    this.createAnimation(
      'hero_attack',
      'hero_attack',
      HERO_ATTACK_FRAMES,
      ANIMATION_FRAME_RATE,
    );

    this.createAnimation(
      'hero_move',
      'hero_move',
      HERO_MOVE_FRAMES,
      HERO_MOVE_FRAME_RATE,
      -1,
    );

    this.createAnimation(
      'hero_defend',
      'hero_defend',
      HERO_DEFEND_FRAMES,
      HERO_DEFEND_FRAME_RATE,
      -1,
    );

    this.createAnimation(
      'cursed_knight_move',
      'cursed_knight',
      CURSED_KNIGHT_MOVE_FRAMES,
      ANIMATION_FRAME_RATE,
    );
  }
}